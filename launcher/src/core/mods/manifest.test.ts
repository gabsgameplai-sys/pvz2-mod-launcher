import { describe, expect, it } from 'vitest'
import { sanitizeSlug } from './manifest'

describe('mods/manifest', () => {
  it('sanitiza slug', () => {
    expect(sanitizeSlug('My Mod!!')).toBe('my-mod')
    expect(sanitizeSlug('  Hello  World ')).toBe('hello-world')
  })
})