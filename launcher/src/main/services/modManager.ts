import fs from 'node:fs'
import path from 'node:path'
import AdmZip from 'adm-zip'
import { checkGpNextCompat, missingDependencies } from '@core/mods/deps'
import { detectFormats } from '@core/mods/formats'
import { mergeFormats, parsePackJson, sanitizeSlug } from '@core/mods/manifest'
import type { ModInfo, ModManifest, ModVersionRecord } from '@shared/models'
import { gardenlessRepo, logRepo, modsRepo, settingsRepo, type ModRow } from '../db/repositories'
import { createBackup } from './backup'
import { resolveDataRoot } from './paths'

function listFilesRecursive(dir: string): string[] {
  const out: string[] = []
  const walk = (d: string): void => {
    for (const entry of fs.readdirSync(d, { withFileTypes: true })) {
      const full = path.join(d, entry.name)
      if (entry.isDirectory()) walk(full)
      else out.push(path.relative(dir, full))
    }
  }
  walk(dir)
  return out
}

/** Localiza a pasta que contém pack.json (raiz ou única subpasta). */
function findPackDir(root: string): string | null {
  if (fs.existsSync(path.join(root, 'pack.json'))) return root
  const dirs = fs.readdirSync(root, { withFileTypes: true }).filter((e) => e.isDirectory())
  if (dirs.length === 1) {
    const sub = path.join(root, dirs[0].name)
    if (fs.existsSync(path.join(sub, 'pack.json'))) return sub
  }
  return null
}

function manifestFromRow(row: ModRow): ModManifest {
  if (row.meta) {
    try {
      return JSON.parse(row.meta) as ModManifest
    } catch {
      /* fall through */
    }
  }
  return {
    uuid: row.uuid,
    name: row.name,
    version: row.version,
    author: row.author,
    description: row.description,
    depends: [],
    optionalDepends: [],
    minGardenlessVersion: null,
    formats: [],
    packFormatVersion: 1,
    apiVersion: null,
    requiredFeatures: []
  }
}

function buildInfo(row: ModRow, installed: Set<string>, gpNextVersion: string | null): ModInfo {
  const manifest = manifestFromRow(row)
  return {
    ...manifest,
    installed: row.installed === 1,
    sourcePath: row.path,
    rawPath: row.raw_path,
    extractedPath: row.extracted_path,
    installedPath: row.installed_path,
    packPath: row.pack_path,
    installedAt: row.installed_at,
    activeVersion: row.active_version,
    missingDeps: missingDependencies(manifest.depends, installed),
    compat: checkGpNextCompat(manifest.minGardenlessVersion, gpNextVersion)
  }
}

export function listMods(): ModInfo[] {
  const rows = modsRepo.list()
  const installed = new Set(rows.filter((r) => r.installed === 1).map((r) => r.uuid))
  const gpNextVersion = settingsRepo.get().gpNextVersion
  return rows.map((r) => buildInfo(r, installed, gpNextVersion))
}

export function getModInfo(uuid: string): ModInfo | null {
  const row = modsRepo.get(uuid)
  if (!row) return null
  const rows = modsRepo.list()
  const installed = new Set(rows.filter((r) => r.installed === 1).map((r) => r.uuid))
  return buildInfo(row, installed, settingsRepo.get().gpNextVersion)
}

export function listModVersions(uuid: string): ModVersionRecord[] {
  return modsRepo.listVersions(uuid)
}

export async function importMod(srcPath: string): Promise<ModInfo> {
  const src = srcPath.trim()
  if (!src) throw new Error('Caminho de importação vazio')

  let stat: fs.Stats
  try {
    stat = fs.statSync(src)
  } catch {
    throw new Error(`Caminho não encontrado: ${src}`)
  }
  const isZip = stat.isFile() && /\.zip$/i.test(src)
  if (!stat.isFile() && !stat.isDirectory()) {
    throw new Error('Formato de importação não suportado (use .zip ou pasta)')
  }

  const dataRoot = resolveDataRoot()
  const work = path.join(dataRoot, 'mods', '.import', `${Date.now()}`)
  fs.mkdirSync(work, { recursive: true })

  try {
    if (isZip) new AdmZip(src).extractAllTo(work, true)
    else fs.cpSync(src, work, { recursive: true })

    const packDir = findPackDir(work)
    if (!packDir) throw new Error('pack.json não encontrado (raiz ou única subpasta)')

    const packText = fs.readFileSync(path.join(packDir, 'pack.json'), 'utf8')
    const { manifest, warnings } = parsePackJson(packText)
    const slug = sanitizeSlug(manifest.uuid)
    const modDir = path.join(dataRoot, 'mods', slug)
    for (const sub of ['Raw', 'Assets', 'Config', 'Versions']) {
      fs.mkdirSync(path.join(modDir, sub), { recursive: true })
    }

    const version = manifest.version
    const versionDir = path.join(modDir, 'Versions', version)
    if (fs.existsSync(versionDir)) fs.rmSync(versionDir, { recursive: true, force: true })
    fs.cpSync(packDir, versionDir, { recursive: true })

    const detected = detectFormats(listFilesRecursive(versionDir))
    const finalManifest: ModManifest = { ...manifest, formats: mergeFormats(manifest.formats, detected) }

    const rawPath = isZip
      ? path.join(modDir, 'Raw', `${slug}-${version}.zip`)
      : path.join(modDir, 'Raw', slug)
    if (isZip) {
      fs.copyFileSync(src, rawPath)
    } else {
      if (fs.existsSync(rawPath)) fs.rmSync(rawPath, { recursive: true, force: true })
      fs.cpSync(src, rawPath, { recursive: true })
    }

    const now = new Date().toISOString()
    modsRepo.upsert({
      uuid: manifest.uuid,
      name: finalManifest.name,
      version,
      author: finalManifest.author,
      description: finalManifest.description,
      path: src,
      raw_path: rawPath,
      extracted_path: versionDir,
      active_version: version,
      meta: JSON.stringify(finalManifest)
    })
    const exists = modsRepo.listVersions(manifest.uuid).some((v) => v.version === version)
    if (!exists) modsRepo.addVersion(manifest.uuid, version, versionDir, now, true)
    modsRepo.setActiveVersion(manifest.uuid, version, versionDir)

    for (const w of warnings) logRepo.add('warn', 'mods', `${manifest.uuid}: ${w}`)
    logRepo.add('info', 'mods', `Importado ${manifest.uuid} v${version} (${detected.join(',') || 'sem formatos'})`)

    return getModInfo(manifest.uuid) as ModInfo
  } finally {
    fs.rmSync(work, { recursive: true, force: true })
  }
}

export async function installMod(uuid: string): Promise<ModInfo> {
  const row = modsRepo.get(uuid)
  if (!row) throw new Error(`Mod não encontrado: ${uuid}`)
  const extracted = row.extracted_path
  if (!extracted || !fs.existsSync(extracted)) {
    throw new Error('Versão extraída ausente; reimporte o mod')
  }

  const slug = sanitizeSlug(uuid)
  const installedPath = path.join(resolveDataRoot(), 'mods', slug, 'Installed')

  if (fs.existsSync(installedPath)) {
    createBackup(uuid, row.active_version, 'install', installedPath, installedPath, 'antes de instalar')
    fs.rmSync(installedPath, { recursive: true, force: true })
  }
  fs.cpSync(extracted, installedPath, { recursive: true })
  modsRepo.upsert({ uuid, installed_path: installedPath })

  let packPath: string | null = null
  const dataDir = gardenlessRepo.status().dataDir
  if (dataDir) {
    packPath = path.join(dataDir, 'packs', uuid)
    if (fs.existsSync(packPath)) {
      createBackup(uuid, row.active_version, 'install', packPath, packPath, 'antes de sincronizar packs/')
      fs.rmSync(packPath, { recursive: true, force: true })
    }
    fs.cpSync(extracted, packPath, { recursive: true })
  }

  modsRepo.setInstalled(uuid, true, new Date().toISOString(), packPath)
  logRepo.add(
    'info',
    'mods',
    `Instalado ${uuid} v${row.active_version}${packPath ? ' (sincronizado em packs/)' : ''}`
  )
  return getModInfo(uuid) as ModInfo
}

export async function uninstallMod(uuid: string): Promise<ModInfo> {
  const row = modsRepo.get(uuid)
  if (!row) throw new Error(`Mod não encontrado: ${uuid}`)

  const targets = [row.installed_path, row.pack_path].filter((t): t is string => !!t)
  for (const target of targets) {
    if (fs.existsSync(target)) {
      createBackup(uuid, row.active_version, 'uninstall', target, target, 'antes de desinstalar')
      fs.rmSync(target, { recursive: true, force: true })
    }
  }

  modsRepo.upsert({ uuid, installed_path: null, pack_path: null })
  modsRepo.setInstalled(uuid, false, null, null)
  logRepo.add('warn', 'mods', `Desinstalado ${uuid}`)
  return getModInfo(uuid) as ModInfo
}

export async function setModVersion(uuid: string, version: string): Promise<ModInfo> {
  const row = modsRepo.get(uuid)
  if (!row) throw new Error(`Mod não encontrado: ${uuid}`)
  const target = modsRepo.listVersions(uuid).find((v) => v.version === version)
  if (!target || !target.path || !fs.existsSync(target.path)) {
    throw new Error(`Versão não encontrada: ${version}`)
  }

  const wasInstalled = row.installed === 1
  const manifest = manifestFromRow(row)
  manifest.version = version
  modsRepo.upsert({ uuid, meta: JSON.stringify(manifest) })
  modsRepo.setActiveVersion(uuid, version, target.path)

  if (wasInstalled) return installMod(uuid)
  logRepo.add('info', 'mods', `Versão ativa de ${uuid} alterada para ${version}`)
  return getModInfo(uuid) as ModInfo
}