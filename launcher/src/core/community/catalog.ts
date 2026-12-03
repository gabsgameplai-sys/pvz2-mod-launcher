import type { CommunityMod, CommunityReview, CommunitySource } from '@shared/models'

export const COMMUNITY_SOURCES: CommunitySource[] = [
  'local',
  'modrinth',
  'curseforge',
  'gardenest'
]

function asString(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback
}

function asNumber(value: unknown, fallback = 0): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback
}

function asStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return []
  return value.filter((v): v is string => typeof v === 'string')
}

function asSource(value: unknown): CommunitySource {
  return COMMUNITY_SOURCES.includes(value as CommunitySource) ? (value as CommunitySource) : 'local'
}

/** Converte um objeto JSON (catálogo) em CommunityMod, normalizando campos. */
export function toCommunityMod(raw: unknown): CommunityMod {
  const obj = (raw ?? {}) as Record<string, unknown>
  const id = asString(obj.id).trim()
  if (!id) throw new Error('Entrada de catálogo sem id')
  return {
    id,
    name: asString(obj.name, id).trim() || id,
    summary: asString(obj.summary),
    author: asString(obj.author) || null,
    source: asSource(obj.source),
    url: asString(obj.url) || null,
    downloads: Math.max(0, asNumber(obj.downloads)),
    followers: Math.max(0, asNumber(obj.followers)),
    tags: asStringArray(obj.tags),
    versions: asStringArray(obj.versions),
    featured: obj.featured === true,
    updatedAt: asString(obj.updatedAt) || null,
    createdAt: asString(obj.createdAt) || new Date().toISOString(),
    rating: 0,
    reviewCount: 0
  }
}

/** Faz o parse de um arquivo de catálogo JSON (array de mods ou { mods: [...] }). */
export function parseCatalogJson(text: string): CommunityMod[] {
  let parsed: unknown
  try {
    parsed = JSON.parse(text)
  } catch {
    throw new Error('JSON inválido')
  }
  const list = Array.isArray(parsed)
    ? parsed
    : Array.isArray((parsed as { mods?: unknown }).mods)
      ? (parsed as { mods: unknown[] }).mods
      : null
  if (!list) throw new Error('Catálogo deve ser um array ou { mods: [...] }')
  return list.map(toCommunityMod)
}

/** Média das avaliações (0 quando não há reviews). */
export function averageRating(reviews: Pick<CommunityReview, 'rating'>[]): number {
  if (reviews.length === 0) return 0
  const sum = reviews.reduce((acc, r) => acc + r.rating, 0)
  return Math.round((sum / reviews.length) * 10) / 10
}

/** Mescla catálogos por id (entradas novas vencem), preservando ordem do existente. */
export function mergeCatalog(
  existing: CommunityMod[],
  incoming: CommunityMod[]
): CommunityMod[] {
  const byId = new Map<string, CommunityMod>()
  for (const mod of existing) byId.set(mod.id, mod)
  for (const mod of incoming) byId.set(mod.id, { ...byId.get(mod.id), ...mod })
  return [...byId.values()]
}

/** Valida uma nota de review (1..5). */
export function normalizeRating(value: number): number {
  if (!Number.isFinite(value)) return 0
  return Math.min(5, Math.max(1, Math.round(value)))
}