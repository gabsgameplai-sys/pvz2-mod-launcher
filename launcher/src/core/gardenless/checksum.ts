/** Normaliza um checksum (remove espaços, hífens e caixa). */
export function normalizeChecksum(value: string): string {
  return value.trim().toLowerCase().replace(/[^a-f0-9]/g, '')
}

/** Compara dois checksums SHA-256 normalizados. */
export function checksumMatches(actual: string, expected: string): boolean {
  const a = normalizeChecksum(actual)
  const e = normalizeChecksum(expected)
  return e.length === 64 && a === e
}

/** Formata um checksum para exibição curta. */
export function shortChecksum(value: string | null, size = 12): string {
  if (!value) return '—'
  const n = normalizeChecksum(value)
  return n.length > size * 2 ? `${n.slice(0, size)}…${n.slice(-size)}` : n
}