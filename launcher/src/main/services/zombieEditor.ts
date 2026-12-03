import fs from 'node:fs'
import path from 'node:path'
import { buildZombieFiles } from '@core/zombies/export'
import {
  normalizeCodename,
  validateZombieDraft,
  type ZombieDraft
} from '@core/zombies/draft'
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
  const dir = path.join(resolveDataRoot(), 'mods', `${code}-zombie-export`)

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