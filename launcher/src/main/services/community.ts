import fs from 'node:fs'
import {
  mergeCatalog,
  normalizeRating,
  parseCatalogJson
} from '@core/community/catalog'
import type { CommunitySourceAdapter } from '@core/community/source'
import type {
  CommunityMod,
  CommunityReview,
  CommunitySource,
  CommunityStatus
} from '@shared/models'
import {
  communityRepo,
  logRepo,
  modsRepo,
  type ModRow
} from '../db/repositories'

const localAdapter: CommunitySourceAdapter = {
  id: 'local',
  list: () => communityRepo.list(),
  get: (id: string) => communityRepo.get(id)
}

/**
 * Adaptadores online (Modrinth/CurseForge/Gardenest) ainda não configurados.
 * O ponto de extensão é este mapa: basta plugar um adaptador por fonte.
 */
const adapters: Partial<Record<CommunitySource, CommunitySourceAdapter>> = {
  local: localAdapter
}

export function getCommunityAdapter(source: CommunitySource): CommunitySourceAdapter | null {
  return adapters[source] ?? null
}

export function listCommunity(): CommunityMod[] {
  return communityRepo.list()
}

export function getCommunityMod(id: string): CommunityMod | null {
  return communityRepo.get(id)
}

export function listCommunityReviews(modId: string): CommunityReview[] {
  return communityRepo.listReviews(modId)
}

export function addCommunityReview(
  modId: string,
  author: string,
  rating: number,
  body: string
): CommunityReview {
  if (!communityRepo.get(modId)) throw new Error(`Mod não encontrado: ${modId}`)
  const normalized = normalizeRating(rating)
  if (normalized < 1) throw new Error('Avaliação deve ser de 1 a 5')
  const name = author.trim() || 'Anônimo'
  const review = communityRepo.addReview(modId, name, normalized, body.trim())
  logRepo.add('info', 'community', `Review ${normalized}★ em ${modId} por ${name}`)
  return review
}

export function setCommunityFeatured(id: string, featured: boolean): CommunityMod {
  if (!communityRepo.get(id)) throw new Error(`Mod não encontrado: ${id}`)
  communityRepo.setFeatured(id, featured)
  logRepo.add('info', 'community', `${featured ? 'Destaque' : 'Removeu destaque'}: ${id}`)
  return communityRepo.get(id) as CommunityMod
}

export function getCommunityStatus(): CommunityStatus {
  return communityRepo.status()
}

/** Importa um catálogo JSON (array ou { mods: [...] }) e mescla por id. */
export function importCommunityCatalog(filePath: string): number {
  const text = fs.readFileSync(filePath, 'utf8')
  const incoming = parseCatalogJson(text)
  const merged = mergeCatalog(communityRepo.list(), incoming)
  for (const mod of merged) communityRepo.upsert(mod)
  logRepo.add('info', 'community', `Catálogo importado: ${incoming.length} entrada(s) de ${filePath}`)
  return incoming.length
}

function modRowToCommunity(row: ModRow): CommunityMod {
  let formats: string[] = []
  if (row.meta) {
    try {
      const meta = JSON.parse(row.meta) as { formats?: unknown }
      if (Array.isArray(meta.formats)) {
        formats = meta.formats.filter((f): f is string => typeof f === 'string')
      }
    } catch {
      /* ignora meta inválido */
    }
  }
  const versions = modsRepo.listVersions(row.uuid).map((v) => v.version)
  const ts = row.installed_at ?? new Date().toISOString()
  return {
    id: row.uuid,
    name: row.name,
    summary: row.description ?? '',
    author: row.author,
    source: 'local',
    url: null,
    downloads: 0,
    followers: 0,
    tags: formats,
    versions: versions.length > 0 ? versions : [row.version],
    featured: false,
    updatedAt: row.installed_at,
    createdAt: ts,
    rating: 0,
    reviewCount: 0
  }
}

/** Popula o catálogo local a partir dos mods já importados (dados reais). */
export function seedCommunityFromLocal(): number {
  const existing = new Set(communityRepo.list().map((m) => m.id))
  let added = 0
  for (const row of modsRepo.list()) {
    if (existing.has(row.uuid)) continue
    communityRepo.upsert(modRowToCommunity(row))
    added += 1
  }
  if (added > 0) {
    logRepo.add('info', 'community', `${added} mod(s) local(is) adicionado(s) ao catálogo`)
  }
  return added
}