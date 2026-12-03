import type { CommunityMod } from '@shared/models'

const API = 'https://api.modrinth.com/v2'

export interface ModrinthHit {
  projectId: string
  slug: string
  title: string
  description: string
  author: string | null
  downloads: number
  follows: number
  iconUrl: string | null
  updatedAt: string | null
  categories: string[]
}

export interface ModrinthFile {
  url: string
  filename: string
  primary: boolean
}

export interface ModrinthVersion {
  id: string
  name: string
  versionNumber: string
  gameVersions: string[]
  loaders: string[]
  files: ModrinthFile[]
  datePublished: string
  downloads: number
}

interface RawHit {
  project_id: string
  slug: string
  title: string
  description: string
  author?: string
  downloads: number
  follows: number
  icon_url?: string | null
  date_modified?: string
  categories?: string[]
}

interface RawVersion {
  id: string
  name: string
  version_number: string
  game_versions?: string[]
  loaders?: string[]
  files?: { url: string; filename: string; primary?: boolean }[]
  date_published: string
  downloads: number
}

async function getJson<T>(url: string): Promise<T> {
  const res = await fetch(url, {
    headers: { 'User-Agent': 'pvz2-mod-launcher/0.2.0 (community online)' }
  })
  if (!res.ok) throw new Error(`Modrinth HTTP ${res.status}`)
  return (await res.json()) as T
}

/** Busca mods no Modrinth (API pública v2, sem chave). */
export async function searchModrinth(query: string, limit = 20): Promise<ModrinthHit[]> {
  const facets = encodeURIComponent(JSON.stringify([['project_type:mod']]))
  const url = `${API}/search?query=${encodeURIComponent(query)}&limit=${limit}&facets=${facets}`
  const data = await getJson<{ hits: RawHit[] }>(url)
  return (data.hits ?? []).map((h) => ({
    projectId: h.project_id,
    slug: h.slug,
    title: h.title,
    description: h.description ?? '',
    author: h.author ?? null,
    downloads: h.downloads ?? 0,
    follows: h.follows ?? 0,
    iconUrl: h.icon_url ?? null,
    updatedAt: h.date_modified ?? null,
    categories: h.categories ?? []
  }))
}

/** Lista versões de um projeto do Modrinth. */
export async function getModrinthVersions(projectId: string): Promise<ModrinthVersion[]> {
  const data = await getJson<RawVersion[]>(`${API}/project/${encodeURIComponent(projectId)}/version`)
  return (data ?? []).map((v) => ({
    id: v.id,
    name: v.name,
    versionNumber: v.version_number,
    gameVersions: v.game_versions ?? [],
    loaders: v.loaders ?? [],
    files: (v.files ?? []).map((f) => ({ url: f.url, filename: f.filename, primary: f.primary === true })),
    datePublished: v.date_published,
    downloads: v.downloads ?? 0
  }))
}

/** Converte um hit do Modrinth em CommunityMod. */
export function hitToCommunityMod(hit: ModrinthHit): CommunityMod {
  return {
    id: hit.projectId,
    name: hit.title,
    summary: hit.description,
    author: hit.author,
    source: 'modrinth',
    url: `https://modrinth.com/mod/${hit.slug}`,
    downloads: hit.downloads,
    followers: hit.follows,
    tags: hit.categories,
    versions: [],
    featured: false,
    updatedAt: hit.updatedAt,
    createdAt: hit.updatedAt ?? new Date().toISOString(),
    rating: 0,
    reviewCount: 0
  }
}