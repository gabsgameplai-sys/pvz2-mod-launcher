import fs from 'node:fs'
import path from 'node:path'
import { detectKind, type StudioFileKind } from '@core/studio/json'
import { safeJoin } from '@core/security/paths'
import { logRepo, modsRepo } from '../db/repositories'
import { createBackup } from './backup'

export interface StudioEntry {
  path: string
  size: number
  kind: StudioFileKind
}

function resolveModDir(uuid: string): string {
  const row = modsRepo.get(uuid)
  if (!row) throw new Error(`Mod não encontrado: ${uuid}`)
  const dir = row.installed_path ?? row.extracted_path
  if (!dir || !fs.existsSync(dir)) throw new Error(`Arquivos do mod ausentes: ${uuid}`)
  return dir
}

function walk(root: string, base = root): StudioEntry[] {
  const out: StudioEntry[] = []
  for (const entry of fs.readdirSync(base, { withFileTypes: true })) {
    const full = path.join(base, entry.name)
    if (entry.isDirectory()) {
      out.push(...walk(root, full))
    } else {
      const rel = path.relative(root, full).split(path.sep).join('/')
      let size = 0
      try {
        size = fs.statSync(full).size
      } catch {
        /* ignora */
      }
      out.push({ path: rel, size, kind: detectKind(entry.name) })
    }
  }
  return out
}

export function listStudioFiles(uuid: string): StudioEntry[] {
  return walk(resolveModDir(uuid)).sort((a, b) => a.path.localeCompare(b.path))
}

export function listStudioAssets(uuid: string): StudioEntry[] {
  return listStudioFiles(uuid).filter((e) => e.kind === 'asset')
}

export function readStudioFile(uuid: string, relative: string): string {
  const root = resolveModDir(uuid)
  const full = safeJoin(root, relative)
  if (!full) throw new Error('Caminho inválido')
  if (!fs.existsSync(full) || fs.statSync(full).isDirectory()) {
    throw new Error(`Arquivo não encontrado: ${relative}`)
  }
  return fs.readFileSync(full, 'utf8')
}

export function writeStudioFile(uuid: string, relative: string, content: string): void {
  const root = resolveModDir(uuid)
  const full = safeJoin(root, relative)
  if (!full) throw new Error('Caminho inválido')
  fs.mkdirSync(path.dirname(full), { recursive: true })
  if (fs.existsSync(full)) {
    createBackup(uuid, modsRepo.get(uuid)?.version ?? null, 'file', full, full, 'studio edit')
  }
  fs.writeFileSync(full, content, 'utf8')
  logRepo.add('info', 'studio', `Arquivo salvo: ${uuid}/${relative}`)
}