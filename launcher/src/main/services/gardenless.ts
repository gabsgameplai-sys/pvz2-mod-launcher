import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { pipeline } from 'node:stream/promises'
import { app, BrowserWindow } from 'electron'
import { checksumMatches } from '@core/gardenless/checksum'
import { parseGardenlessVersion } from '@core/gardenless/version'
import { IPC } from '@shared/ipc-contract'
import type { GardenlessProgress, GardenlessStatus } from '@shared/models'
import { gardenlessRepo, logRepo, settingsRepo } from '../db/repositories'

function resolveDataRoot(): string {
  const configured = settingsRepo.get().dataRoot.trim()
  return configured || path.join(app.getPath('userData'), 'data')
}

function sendProgress(progress: GardenlessProgress): void {
  for (const win of BrowserWindow.getAllWindows()) {
    win.webContents.send(IPC.gardenlessProgress, progress)
  }
}

function detectDataDir(exePath: string): string | null {
  const dir = path.dirname(exePath)
  const candidates = [dir, path.join(dir, 'data')]
  for (const candidate of candidates) {
    try {
      if (fs.existsSync(path.join(candidate, 'packs'))) return candidate
    } catch {
      /* ignore */
    }
  }
  return fs.existsSync(dir) ? dir : null
}

async function hashFile(file: string, phase: GardenlessProgress['phase']): Promise<string> {
  const total = (await fs.promises.stat(file)).size
  const hash = crypto.createHash('sha256')
  let received = 0
  let lastPct = -1
  const stream = fs.createReadStream(file)
  stream.on('data', (chunk: string | Buffer) => {
    hash.update(chunk)
    received += chunk.length
    const pct = total ? Math.floor((received / total) * 100) : -1
    if (pct !== lastPct) {
      lastPct = pct
      sendProgress({ phase, received, total })
    }
  })
  await new Promise<void>((resolve, reject) => {
    stream.on('end', () => resolve())
    stream.on('error', reject)
  })
  sendProgress({ phase, received: total, total })
  return hash.digest('hex')
}

async function copyAndHash(src: string, dst: string): Promise<string> {
  const total = (await fs.promises.stat(src)).size
  const hash = crypto.createHash('sha256')
  await fs.promises.mkdir(path.dirname(dst), { recursive: true })
  const rs = fs.createReadStream(src)
  const ws = fs.createWriteStream(dst)
  let received = 0
  let lastPct = -1
  rs.on('data', (chunk: string | Buffer) => {
    hash.update(chunk)
    received += chunk.length
    const pct = total ? Math.floor((received / total) * 100) : -1
    if (pct !== lastPct) {
      lastPct = pct
      sendProgress({ phase: 'copy', received, total })
    }
  })
  await pipeline(rs, ws)
  sendProgress({ phase: 'hash', received: total, total })
  return hash.digest('hex')
}

export async function detectGardenless(pathArg?: string): Promise<GardenlessStatus> {
  const existing = gardenlessRepo.get()
  const target = (pathArg ?? existing?.path ?? settingsRepo.get().gardenlessPath ?? '').trim()

  if (!target) {
    sendProgress({ phase: 'detect', received: 0, total: 0 })
    return gardenlessRepo.status()
  }

  sendProgress({ phase: 'detect', received: 0, total: 0 })
  let exists = false
  try {
    exists = fs.existsSync(target) && fs.statSync(target).isFile()
  } catch {
    exists = false
  }

  const version = exists ? parseGardenlessVersion(path.basename(target)) : existing?.version ?? null
  const dataDir = exists ? detectDataDir(target) : existing?.data_dir ?? null
  const valid = exists && !!version
  const now = new Date().toISOString()

  gardenlessRepo.upsert({
    path: target,
    version,
    data_dir: dataDir,
    valid: valid ? 1 : 0,
    checked_at: now
  })
  if (target) settingsRepo.set({ gardenlessPath: target })

  logRepo.add(
    exists ? 'info' : 'warn',
    'gardenless',
    exists ? `Gardenless detectado: v${version ?? '?'} em ${target}` : `Não encontrado: ${target}`
  )

  return gardenlessRepo.status()
}

export async function importGardenless(pathArg?: string): Promise<GardenlessStatus> {
  const existing = gardenlessRepo.get()
  const src = (pathArg ?? existing?.path ?? settingsRepo.get().gardenlessPath ?? '').trim()

  let stat: fs.Stats
  try {
    stat = fs.statSync(src)
    if (!stat.isFile()) throw new Error('não é arquivo')
  } catch {
    throw new Error(`Arquivo do Gardenless não encontrado: ${src || '(vazio)'}`)
  }

  const version = parseGardenlessVersion(path.basename(src)) ?? 'unknown'
  const dataRoot = resolveDataRoot()
  const dst = path.join(dataRoot, 'gardenless', 'Raw', `pvzge-${version}.exe`)

  logRepo.add('info', 'gardenless', `Importando Gardenless v${version} (${stat.size} bytes)…`)
  const sha256 = await copyAndHash(src, dst)
  const now = new Date().toISOString()
  const dataDir = detectDataDir(src)

  gardenlessRepo.upsert({
    path: src,
    version,
    data_dir: dataDir,
    valid: 1,
    raw_path: dst,
    sha256,
    checked_at: now
  })
  gardenlessRepo.addVersion({ version, path: dst, sha256, importedAt: now, active: true })
  gardenlessRepo.setActive(version)
  settingsRepo.set({ gardenlessPath: src })

  logRepo.add('info', 'gardenless', `Gardenless v${version} importado (sha256 ${sha256.slice(0, 12)}…)`)
  return detectGardenless(src)
}

export async function validateGardenless(): Promise<GardenlessStatus> {
  const rec = gardenlessRepo.get()
  const file = rec?.raw_path || rec?.path
  if (!file) return detectGardenless()

  let exists = false
  try {
    exists = fs.existsSync(file)
  } catch {
    exists = false
  }
  if (!exists) {
    logRepo.add('error', 'gardenless', `Arquivo para validar não encontrado: ${file}`)
    return detectGardenless()
  }

  logRepo.add('info', 'gardenless', 'Validando integridade (SHA-256)…')
  const sha256 = await hashFile(file, 'validate')
  const stored = rec?.sha256 ?? null
  const expected = rec?.expected_sha256 ?? null
  const integrityOk = stored ? checksumMatches(sha256, stored) : true
  const expectedOk = expected ? checksumMatches(sha256, expected) : true
  const valid = integrityOk && expectedOk && !!rec?.version

  gardenlessRepo.upsert({ sha256, valid: valid ? 1 : 0, checked_at: new Date().toISOString() })
  logRepo.add(
    valid ? 'info' : 'error',
    'gardenless',
    valid
      ? `Integridade OK (sha256 ${sha256.slice(0, 12)}…)`
      : `Falha de integridade (esperado ${expected ?? stored ?? '—'})`
  )
  return detectGardenless()
}

export async function setGardenlessPath(pathArg: string): Promise<GardenlessStatus> {
  return detectGardenless(pathArg)
}

export async function setExpectedChecksum(sum: string): Promise<GardenlessStatus> {
  const rec = gardenlessRepo.get()
  gardenlessRepo.upsert({ expected_sha256: sum.trim() || null })
  logRepo.add('info', 'gardenless', `Checksum esperado definido: ${sum.trim() || '(removido)'}`)
  if (rec?.raw_path || rec?.path) return validateGardenless()
  return detectGardenless()
}

export function listGardenlessVersions() {
  return gardenlessRepo.listVersions()
}