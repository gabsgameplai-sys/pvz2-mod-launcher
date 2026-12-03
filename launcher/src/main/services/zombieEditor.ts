import fs from 'node:fs'
import path from 'node:path'
import { buildZombieFiles } from '@core/zombies/export'
import {
  normalizeCodename,
  validateZombieDraft,
  type ZombieDraft
} from '@core/zombies/draft'
import { draftFromZombieFiles } from '@core/zombies/import'
import { safeJoin } from '@core/security/paths'
import type { ZombieExportResult } from '@shared/models'
import { logRepo } from '../db/repositories'
import { resolveDataRoot } from './paths'
import { importMod } from './modManager'

/**
 * Exporta o draft de zumbi como um mod Gardenless e o importa no Mod Manager.
 * Os arquivos ficam em data/mods/<slug>-zombie-export/.
 */
export async function exportZombie(draft: ZombieDraft): Promise<ZombieExportResult> {
  const validation = validateZombieDraft(draft)
  if (!validation.ok) {
    throw new Error(`Draft inválido: ${validation.errors.join('; ')}`)
  }

  const code = normalizeCodename(draft.codename)
  const files = buildZombieFiles(draft)
  const dir = safeJoin(resolveDataRoot(), 'mods', `${code}-zombie-export`)
  if (!dir) throw new Error('Destino de exportação inválido')

  fs.mkdirSync(dir, { recursive: true })
  for (const [relative, content] of Object.entries(files)) {
    const full = path.join(dir, relative)
    fs.mkdirSync(path.dirname(full), { recursive: true })
    fs.writeFileSync(full, content, 'utf8')
  }

  logRepo.add('info', 'zombies', `Zumbi ${code} exportado em ${dir}`)
  await importMod(dir)

  return { dir, files: Object.keys(files), modUuid: `custom.${code}` }
}

export type { ZombieDraft }

/** Lê uma pasta de mod e reconstrói o draft de zumbi (round-trip). */
export function importZombieFromDir(dir: string): ZombieDraft | null {
  if (!fs.existsSync(dir)) throw new Error(`Pasta não encontrada: ${dir}`)
  const files: Record<string, string> = {}
  const walk = (base: string): void => {
    for (const entry of fs.readdirSync(base, { withFileTypes: true })) {
      const full = path.join(base, entry.name)
      if (entry.isDirectory()) walk(full)
      else {
        const rel = path.relative(dir, full).split(path.sep).join('/')
        files[rel] = fs.readFileSync(full, 'utf8')
      }
    }
  }
  walk(dir)
  return draftFromZombieFiles(files)
}