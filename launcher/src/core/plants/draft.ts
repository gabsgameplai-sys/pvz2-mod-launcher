import type {
  AbilityKind,
  PlantDraft,
  Rarity,
  UnlockKind,
  ValidationResult
} from '@shared/models'

export type { AbilityKind, PlantDraft, Rarity, UnlockKind, ValidationResult }

export const ABILITY_KINDS: AbilityKind[] = [
  'projectile',
  'aoe',
  'freeze',
  'heal',
  'shield',
  'plantfood',
  'special'
]

export const RARITIES: Rarity[] = ['common', 'uncommon', 'rare', 'epic', 'legendary']
export const UNLOCK_KINDS: UnlockKind[] = ['default', 'level', 'shop', 'special']

export function createDefaultDraft(): PlantDraft {
  return {
    codename: 'myplant',
    name: 'My Plant',
    description: '',
    sunCost: 100,
    damage: 0,
    toughness: 300,
    cooldown: 5,
    family: 'Piercing',
    rarity: 'common',
    unlock: 'default',
    unlockLevel: 1,
    unlockCost: 0,
    cardSprite: '',
    obtainWorld: 'market',
    typeTags: ['plant'],
    abilities: [],
    upgrades: [],
    visual: {
      cardSprite: '',
      seedPacket: '',
      almanac: '',
      sprites: [],
      animations: [],
      projectiles: [],
      effects: []
    },
    animFrames: []
  }
}

/** Normaliza o codename para um slug válido. */
export function normalizeCodename(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_]+/g, '')
}

/** Valida o draft antes de exportar. */
export function validateDraft(draft: PlantDraft): ValidationResult {
  const errors: string[] = []
  const code = normalizeCodename(draft.codename)
  if (!code) errors.push('CODENAME é obrigatório (letras/números/_)')
  if (!draft.name.trim()) errors.push('Nome é obrigatório')
  if (draft.sunCost < 0) errors.push('SunCost não pode ser negativo')
  if (draft.damage < 0) errors.push('Damage não pode ser negativo')
  if (draft.toughness < 0) errors.push('Toughness não pode ser negativo')
  if (draft.cooldown < 0) errors.push('Cooldown não pode ser negativo')
  if (draft.unlock === 'level' && draft.unlockLevel < 1) errors.push('Nível de desbloqueio inválido')
  if (draft.unlock === 'shop' && draft.unlockCost < 0) errors.push('Custo de desbloqueio inválido')
  return { ok: errors.length === 0, errors }
}