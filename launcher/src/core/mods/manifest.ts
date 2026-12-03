import type { ModManifest } from '@shared/models'

interface RawPack {
  uuid?: unknown
  name?: unknown
  version?: unknown
  author?: unknown
  description?: unknown
  packFormatVersion?: unknown
  apiVersion?: unknown
  depends?: unknown
  optionalDepends?: unknown
  gpNextVersion?: unknown
  minGpNextVersion?: unknown
  maxGpNextVersion?: unknown
  requiredGpNextFeatures?: unknown
}

function asString(value: unknown): string | null {
  return typeof value === 'string' && value.trim() ? value.trim() : null
}

function asStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return []
  return value.filter((v): v is string => typeof v === 'string')
}

function asNumber(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback
}

/** Extrai a primeira versão X.Y.Z de uma expressão de range (ex.: "^1.5.0"). */
function firstVersion(value: string | null): string | null {
  if (!value) return null
  const match = value.match(/\d+\.\d+\.\d+/)
  return match ? match[0] : null
}

/** Converte o texto de um pack.json do Gardenless em um ModManifest do launcher. */
export function parsePackJson(text: string): { manifest: ModManifest; warnings: string[] } {
  const warnings: string[] = []
  let data: RawPack
  try {
    data = JSON.parse(text) as RawPack
  } catch {
    throw new Error('pack.json inválido (JSON não pôde ser lido)')
  }

  const uuid = asString(data.uuid)
  if (!uuid) throw new Error('pack.json sem campo "uuid" (obrigatório)')

  const name = asString(data.name) ?? uuid
  const version = asString(data.version) ?? '1.0.0'
  const minGardenlessVersion =
    asString(data.minGpNextVersion) ?? firstVersion(asString(data.gpNextVersion))

  if (data.packFormatVersion !== undefined && data.packFormatVersion !== 1) {
    warnings.push(`packFormatVersion ${String(data.packFormatVersion)} não suportado (esperado 1)`)
  }
  if (Array.isArray(data.depends) && data.depends.length > 0) {
    warnings.push(`dependências declaradas: ${data.depends.join(', ')}`)
  }

  const manifest: ModManifest = {
    uuid,
    name,
    version,
    author: asString(data.author),
    description: asString(data.description),
    depends: asStringArray(data.depends),
    optionalDepends: asStringArray(data.optionalDepends),
    minGardenlessVersion,
    formats: [],
    packFormatVersion: asNumber(data.packFormatVersion, 1),
    apiVersion: typeof data.apiVersion === 'number' ? data.apiVersion : null,
    requiredFeatures: asStringArray(data.requiredGpNextFeatures)
  }

  return { manifest, warnings }
}

/** Gera um slug de diretório seguro a partir do uuid. */
export function sanitizeSlug(uuid: string): string {
  const slug = uuid
    .replace(/[^a-zA-Z0-9._-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .toLowerCase()
  return slug || 'mod'
}

/** Une formatos declarados e detectados, sem duplicatas. */
export function mergeFormats(declared: string[], detected: string[]): string[] {
  return [...new Set([...declared, ...detected])].sort()
}