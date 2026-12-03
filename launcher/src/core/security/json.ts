export interface JsonParseResult<T = unknown> {
  ok: boolean
  value?: T
  error?: string
}

/** Faz parse de JSON com limite de tamanho (evita arquivos gigantes). */
export function parseJsonSafe<T = unknown>(
  text: string,
  maxBytes = 5 * 1024 * 1024
): JsonParseResult<T> {
  if (Buffer.byteLength(text, 'utf8') > maxBytes) {
    return { ok: false, error: `JSON excede ${maxBytes} bytes` }
  }
  try {
    return { ok: true, value: JSON.parse(text) as T }
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : 'JSON inválido' }
  }
}

/** Valida se um objeto é um array JSON serializável. */
export function isJsonArray(value: unknown): value is unknown[] {
  return Array.isArray(value)
}

/** Remove chaves de um objeto que contenham segredos aparentes. */
export function redactSecrets(input: unknown): unknown {
  const sensitive = /token|secret|password|apikey|api_key|authorization/i
  if (Array.isArray(input)) return input.map(redactSecrets)
  if (input && typeof input === 'object') {
    const out: Record<string, unknown> = {}
    for (const [k, v] of Object.entries(input as Record<string, unknown>)) {
      out[k] = sensitive.test(k) ? '***' : redactSecrets(v)
    }
    return out
  }
  return input
}