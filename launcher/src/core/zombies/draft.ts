import type {
  Rarity,
  UnlockKind,
  ValidationResult,
  ZombieAbilityKind,
  ZombieDraft
} from '@shared/models'
import { normalizeCodename } from '../plants/draft'

export type { Rarity, UnlockKind, ValidationResult, ZombieAbilityKind, ZombieDraft }

export const ZOMBIE_ABILITY_KINDS: ZombieAbilityKind[] = [
  'melee',
  'ranged',
  'aoe',
  'freeze',
  'summon',
  'armor',
  'special'
]

export function createDefaultZombieDraft(): ZombieDraft {
  return {
    codename: 'myzombie',
    name: 'My Zombie',
    description: '',
    toughness: 200,
    speed: 1,
    damage: 10,
    attackCooldown: 1,
    armor: 0,
    sunDrop: 0,
    family: 'Basic',
    rarity: 'common',
    unlock: 'default',
    unlockLevel: 1,
    unlockCost: 0,
    cardSprite: '',
    obtainWorld: 'market',
    typeTags: ['zombie'],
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

export { normalizeCodename }

/** Valida o draft do zumbi antes de exportar. */
export function validateZombieDraft(draft: ZombieDraft): ValidationResult {
  const errors: string[] = []
  const code = normalizeCodename(draft.codename)
  if (!code) errors.push('CODENAME é obrigatório (letras/números/_)')
  if (!draft.name.trim()) errors.push('Nome é obrigatório')
  if (draft.toughness < 0) errors.push('Toughness não pode ser negativo')
  if (draft.speed < 0) errors.push('Speed não pode ser negativo')
  if (draft.damage < 0) errors.push('Damage não pode ser negativo')
  if (draft.attackCooldown < 0) errors.push('AttackCooldown não pode ser negativo')
  if (draft.armor < 0) errors.push('Armor não pode ser negativo')
  if (draft.sunDrop < 0) errors.push('SunDrop não pode ser negativo')
  if (draft.unlock === 'level' && draft.unlockLevel < 1) errors.push('Nível de desbloqueio inválido')
  if (draft.unlock === 'shop' && draft.unlockCost < 0) errors.push('Custo de desbloqueio inválido')
  return { ok: errors.length === 0, errors }
}