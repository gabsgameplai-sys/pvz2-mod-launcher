import { describe, expect, it } from 'vitest'
import { createDefaultZombieDraft, validateZombieDraft } from './draft'
import { buildZombieFiles } from './export'
import { draftFromZombieFiles } from './import'

describe('zombies', () => {
  it('valida draft', () => {
    expect(validateZombieDraft(createDefaultZombieDraft()).ok).toBe(true)
    expect(validateZombieDraft({ ...createDefaultZombieDraft(), codename: '!!' }).ok).toBe(false)
  })

  it('exporta arquivos esperados', () => {
    const files = buildZombieFiles(createDefaultZombieDraft())
    expect(Object.keys(files)).toContain('pack.json')
    expect(files['jsons/features/ZombieFeatures.json']).toContain('ZOMBIES')
  })

  it('faz round-trip', () => {
    const draft = {
      ...createDefaultZombieDraft(),
      codename: 'conehead',
      name: 'Conehead',
      toughness: 370,
      armor: 370,
      upgrades: [{ level: 2, toughness: 740 }]
    }
    const back = draftFromZombieFiles(buildZombieFiles(draft))
    expect(back?.codename).toBe('conehead')
    expect(back?.armor).toBe(370)
    expect(back?.upgrades[0]?.toughness).toBe(740)
  })

  it('retorna null sem features', () => {
    expect(draftFromZombieFiles({})).toBeNull()
  })
})