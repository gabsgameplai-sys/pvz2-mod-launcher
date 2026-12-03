import { describe, expect, it } from 'vitest'
import { parseJsonSafe, redactSecrets } from './json'

describe('security/json', () => {
  it('parseJsonSafe valida e limita tamanho', () => {
    expect(parseJsonSafe('{"a":1}').ok).toBe(true)
    expect(parseJsonSafe('nope').ok).toBe(false)
    expect(parseJsonSafe('x'.repeat(10), 5).ok).toBe(false)
  })

  it('redige segredos', () => {
    const red = redactSecrets({ token: 'abc', nested: { api_key: 'z', ok: 1 } }) as Record<
      string,
      unknown
    >
    expect(red.token).toBe('***')
    expect((red.nested as Record<string, unknown>).api_key).toBe('***')
    expect((red.nested as Record<string, unknown>).ok).toBe(1)
  })
})