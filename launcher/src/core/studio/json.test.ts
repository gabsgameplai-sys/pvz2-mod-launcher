import { describe, expect, it } from 'vitest'
import { detectKind, formatJson, minifyJson } from './json'

describe('studio/json', () => {
  it('detecta tipos por extensão', () => {
    expect(detectKind('main.js')).toBe('script')
    expect(detectKind('pack.json')).toBe('json')
    expect(detectKind('model.rton')).toBe('rton')
    expect(detectKind('sprite.png')).toBe('asset')
    expect(detectKind('readme')).toBe('other')
  })

  it('formata e minifica', () => {
    expect(formatJson('{"a":1}').ok).toBe(true)
    expect(minifyJson('{ "a": 1 }').value).toBe('{"a":1}')
    expect(formatJson('bad').ok).toBe(false)
  })
})