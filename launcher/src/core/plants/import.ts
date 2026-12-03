import type { PlantDraft } from './draft'
import { createDefaultDraft } from './draft'

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' ? (value as Record<string, unknown>) : {}
}

function asArray(value: unknown): unknown[] {
  return Array.isArray(value) ? value : []
}

function str(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback
}

function num(value: unknown, fallback = 0): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback
}

/**
 * Reconstrói um PlantDraft a partir dos arquivos jsons/ exportados.
 * Retorna null se não houver PlantFeatures reconhecível.
 */
export function draftFromPlantFiles(files: Record<string, string>): PlantDraft | null {
  const parse = (name: string): unknown => {
    const text = files[name]
    if (!text) return null
    try {
      return JSON.parse(text)
    } catch {
      return null
    }
  }

  const features = asRecord(parse('jsons/features/PlantFeatures.json'))
  const plants = asArray(features.PLANTS)
  if (plants.length === 0) return null
  const plant = asRecord(plants[0])

  const draft = createDefaultDraft()
  draft.codename = str(plant.CODENAME, draft.codename)
  const name = asRecord(plant.NAME)
  draft.name = str(name.en, draft.name)
  draft.cardSprite = str(plant._CARDSPRITENAME, draft.cardSprite)
  draft.obtainWorld = str(plant.OBTAINWORLD, draft.obtainWorld)
  if (Array.isArray(plant.TYPE)) draft.typeTags = plant.TYPE.filter((t): t is string => typeof t === 'string')

  const props = asRecord(asArray(asRecord(parse('jsons/objects/PlantProps.json')).objects)[0])
  const objdata = asRecord(props.objdata)
  draft.sunCost = num(objdata.SunCost, draft.sunCost)
  draft.damage = num(objdata.Damage, draft.damage)
  draft.cooldown = num(objdata.Cooldown, draft.cooldown)
  draft.toughness = num(objdata.Toughness, draft.toughness)
  draft.family = str(objdata.Family, draft.family)

  const almanac = asRecord(asArray(asRecord(parse('jsons/objects/PlantAlmanac.json')).objects)[0])
  const almanacData = asRecord(almanac.objdata)
  const intro = asRecord(almanacData.Introduction)
  draft.description = str(intro.en, draft.description)
  for (const el of asArray(almanacData.Elements)) {
    const [key, value] = str(el).split(':')
    const n = Number(value)
    if (key === 'SUNCOST' && Number.isFinite(n)) draft.sunCost = n
    if (key === 'RECHARGE' && Number.isFinite(n)) draft.cooldown = n
    if (key === 'DAMAGE' && Number.isFinite(n)) draft.damage = n
  }

  const levels = asRecord(parse('jsons/extensions/plant-levels.json'))
  draft.upgrades = asArray(levels.levels).map((raw) => {
    const u = asRecord(raw)
    return {
      level: num(u.LEVEL, 1),
      ...(u.SunCost !== undefined ? { sunCost: num(u.SunCost) } : {}),
      ...(u.Damage !== undefined ? { damage: num(u.Damage) } : {}),
      ...(u.Toughness !== undefined ? { toughness: num(u.Toughness) } : {}),
      ...(u.Cooldown !== undefined ? { cooldown: num(u.Cooldown) } : {})
    }
  })

  const meta = asRecord(parse('plant-editor.json'))
  if (Array.isArray(meta.abilities)) draft.abilities = meta.abilities as PlantDraft['abilities']
  if (Array.isArray(meta.animations)) draft.animFrames = meta.animations as PlantDraft['animFrames']
  const visual = asRecord(meta.visual)
  if (Object.keys(visual).length > 0) draft.visual = { ...draft.visual, ...visual } as PlantDraft['visual']

  return draft
}