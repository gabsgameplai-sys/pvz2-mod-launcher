import type { ZombieDraft } from './draft'
import { createDefaultZombieDraft } from './draft'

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

/** Reconstrói um ZombieDraft a partir dos arquivos jsons/ exportados. */
export function draftFromZombieFiles(files: Record<string, string>): ZombieDraft | null {
  const parse = (name: string): unknown => {
    const text = files[name]
    if (!text) return null
    try {
      return JSON.parse(text)
    } catch {
      return null
    }
  }

  const features = asRecord(parse('jsons/features/ZombieFeatures.json'))
  const zombies = asArray(features.ZOMBIES)
  if (zombies.length === 0) return null
  const zombie = asRecord(zombies[0])

  const draft = createDefaultZombieDraft()
  draft.codename = str(zombie.CODENAME, draft.codename)
  const name = asRecord(zombie.NAME)
  draft.name = str(name.en, draft.name)
  draft.cardSprite = str(zombie._CARDSPRITENAME, draft.cardSprite)
  draft.obtainWorld = str(zombie.OBTAINWORLD, draft.obtainWorld)
  if (Array.isArray(zombie.TYPE)) draft.typeTags = zombie.TYPE.filter((t): t is string => typeof t === 'string')

  const props = asRecord(asArray(asRecord(parse('jsons/objects/ZombieProps.json')).objects)[0])
  const objdata = asRecord(props.objdata)
  draft.toughness = num(objdata.Toughness, draft.toughness)
  draft.speed = num(objdata.Speed, draft.speed)
  draft.damage = num(objdata.Damage, draft.damage)
  draft.attackCooldown = num(objdata.AttackCooldown, draft.attackCooldown)
  draft.armor = num(objdata.Armor, draft.armor)
  draft.sunDrop = num(objdata.SunDrop, draft.sunDrop)
  draft.family = str(objdata.Family, draft.family)

  const almanac = asRecord(asArray(asRecord(parse('jsons/objects/ZombieAlmanac.json')).objects)[0])
  const almanacData = asRecord(almanac.objdata)
  const intro = asRecord(almanacData.Introduction)
  draft.description = str(intro.en, draft.description)

  const levels = asRecord(parse('jsons/extensions/zombie-levels.json'))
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

  const meta = asRecord(parse('zombie-editor.json'))
  if (Array.isArray(meta.abilities)) draft.abilities = meta.abilities as ZombieDraft['abilities']
  if (Array.isArray(meta.animations)) draft.animFrames = meta.animFrames as ZombieDraft['animFrames']
  const visual = asRecord(meta.visual)
  if (Object.keys(visual).length > 0) draft.visual = { ...draft.visual, ...visual } as ZombieDraft['visual']

  return draft
}