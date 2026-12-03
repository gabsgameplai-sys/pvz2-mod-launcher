import { describe, expect, it } from 'vitest'
import {
  isPathInside,
  safeJoin,
  sanitizeCodename,
  sanitizeSegment
} from './paths'

describe('security/paths', () => {
  it('detecta caminhos internos e externos', () => {
    expect(isPathInside('D:/data', 'D:/data/mods/a')).toBe(true)
    expect(isPathInside('D:/data', 'D:/evil')).toBe(false)
  })

  it('safeJoin bloqueia traversal', () => {
    expect(safeJoin('D:/data', 'mods', 'a')).toBe('D:\\data\\mods\\a')
    expect(safeJoin('D:/data', '..', 'evil')).toBeNull()
  })

  it('sanitizeSegment remove separadores', () => {
    expect(sanitizeSegment('../../etc/passwd')).toBe('passwd')
  })

  it('sanitizeCodename normaliza', () => {
    expect(sanitizeCodename('My Plant!')).toBe('myplant')
  })
})