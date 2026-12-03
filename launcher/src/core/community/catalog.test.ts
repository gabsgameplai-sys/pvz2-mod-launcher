import { describe, expect, it } from 'vitest'
import {
  averageRating,
  mergeCatalog,
  normalizeRating,
  parseCatalogJson,
  toCommunityMod
} from './catalog'

describe('community/catalog', () => {
  it('faz parse de array e wrapper', () => {
    const arr = parseCatalogJson(JSON.stringify([{ id: 'a', name: 'Alpha' }]))
    expect(arr).toHaveLength(1)
    const wrapped = parseCatalogJson(JSON.stringify({ mods: [{ id: 'b', name: 'Beta' }] }))
    expect(wrapped[0].name).toBe('Beta')
  })

  it('normaliza campos', () => {
    const mod = toCommunityMod({ id: 'a', name: 'A', source: 'x', downloads: -5, tags: ['t', 2] })
    expect(mod.source).toBe('local')
    expect(mod.downloads).toBe(0)
    expect(mod.tags).toEqual(['t'])
  })

  it('mescla por id', () => {
    const merged = mergeCatalog(
      [{ id: 'a', name: 'A' } as never],
      [{ id: 'a', name: 'A2' } as never, { id: 'b', name: 'B' } as never]
    )
    expect(merged).toHaveLength(2)
    expect(merged.find((m) => m.id === 'a')?.name).toBe('A2')
  })

  it('calcula média e clamp', () => {
    expect(averageRating([{ rating: 5 }, { rating: 4 }, { rating: 1 }])).toBe(3.3)
    expect(averageRating([])).toBe(0)
    expect(normalizeRating(9)).toBe(5)
    expect(normalizeRating(0)).toBe(1)
  })

  it('rejeita JSON inválido', () => {
    expect(() => parseCatalogJson('nope')).toThrow()
    expect(() => parseCatalogJson(JSON.stringify({ x: 1 }))).toThrow()
  })
})