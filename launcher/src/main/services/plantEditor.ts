import fs from 'node:fs'
import path from 'node:path'
import { buildModFiles } from '@core/plants/export'
import { normalizeCodename, validateDraft, type PlantDraft } from '@core/plants/draft'
import type { PlantExportResult } from '@shared/models'
import { logRepo } from '../db/repositories'
import { resolveDataRoot } from './paths'
import { importMod } from './modManager'

/**
 * Exporta o draft como um mod Gardenless e o importa no Mod Manager.
 * Os arquivos gerados ficam em data/mods/<slug>-export/.
 */
export async function exportPlant(draft: PlantDraft): Promise<PlantExportResult> {
  const validation = validateDraft(draft)
  if (!validation.ok) {
    throw new Error(`Draft inválido: ${validation.errors.join('; ')}`)
  }

  const code = normalizeCodename(draft.codename)
  const files = buildModFiles(draft)
  const dir = path.join(resolveDataRoot(), 'mods', `${code}-export`)

  fs.mkdirSync(dir, { recursive: true })
  for (const [relative, content] of Object.entries(files)) {
    const full = path.join(dir, relative)
    fs.mkdirSync(path.dirname(full), { recursive: true })
    fs.writeFileSync(full, content, 'utf8')
  }

  logRepo.add('info', 'plants', `Planta ${code} exportada em ${dir}`)
  await importMod(dir)

  return { dir, files: Object.keys(files), modUuid: `custom.${code}` }
}

export type { PlantDraft }