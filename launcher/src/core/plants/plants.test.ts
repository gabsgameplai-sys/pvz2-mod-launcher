import { describe, expect, it } from 'vitest'
import { createDefaultDraft, normalizeCodename, validateDraft } from './draft'
import { buildModFiles } from './export'
import { draftFromPlantFiles } from './import'

describe('plants', () => {
  it('normaliza codename e valida', () => {
    expect(normalizeCodename('My Plant!')).toBe('myplant')
    expect(validateDraft(createDefaultDraft()).ok).toBe(true)
    expect(validateDraft({ ...createDefaultDraft(), codename: '!!' }).ok).toBe(false)
  })

  it('exporta arquivos esperados', () => {
    const files = buildModFiles(createDefaultDraft())
    expect(Object.keys(files)).toContain('pack.json')
    expect(files['jsons/features/PlantFeatures.json']).toContain('PLANTS')
  })

  it('faz round-trip', () => {
    const draft = {
      ...createDefaultDraft(),
      codename: 'myplant',
      name: 'Pea Test',
      sunCost: 100,
      damage: 20,
      upgrades: [{ level: 2, sunCost: 75 }]
    }
    const back = draftFromPlantFiles(buildModFiles(draft))
    expect(back?.codename).toBe('myplant')
    expect(back?.sunCost).toBe(100)
    expect(back?.upgrades[0]?.sunCost).toBe(75)
  })

  it('retorna null sem features', () => {
    expect(draftFromPlantFiles({})).toBeNull()
  })
})