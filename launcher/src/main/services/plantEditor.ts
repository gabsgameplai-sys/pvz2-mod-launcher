import fs from 'node:fs'
import path from 'node:path'
import { buildModFiles } from '@core/plants/export'
import { normalizeCodename, validateDraft, type PlantDraft } from '@core/plants/draft'
import { draftFromPlantFiles } from '@core/plants/import'
import { safeJoin } from '@core/security/paths'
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
  const dir = safeJoin(resolveDataRoot(), 'mods', `${code}-export`)
  if (!dir) throw new Error('Destino de exportação inválido')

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

/** Lê uma pasta de mod e reconstrói o draft (round-trip). */
export function importPlantFromDir(dir: string): PlantDraft | null {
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
  return draftFromPlantFiles(files)
}