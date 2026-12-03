/** Versão do Gardenless extraída do nome do executável (pvzge-X.Y.Z[.N].exe). */
const VERSION_RE = /pvzge-(\d+\.\d+\.\d+(?:\.\d+)?)/i

export function parseGardenlessVersion(filename: string): string | null {
  const match = filename.match(VERSION_RE)
  return match ? match[1] : null
}

/** Compara duas versões numéricas. Retorna <0, 0 ou >0. */
export function compareVersions(a: string, b: string): number {
  const pa = a.split('.').map((n) => Number.parseInt(n, 10) || 0)
  const pb = b.split('.').map((n) => Number.parseInt(n, 10) || 0)
  const len = Math.max(pa.length, pb.length)
  for (let i = 0; i < len; i++) {
    const diff = (pa[i] ?? 0) - (pb[i] ?? 0)
    if (diff !== 0) return diff > 0 ? 1 : -1
  }
  return 0
}

/** true se `version` >= `min`. */
export function isVersionAtLeast(version: string, min: string): boolean {
  return compareVersions(version, min) >= 0
}