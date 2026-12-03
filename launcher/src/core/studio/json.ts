export type StudioFileKind = 'script' | 'json' | 'rton' | 'asset' | 'other'

const SCRIPT_EXT = new Set(['.js', '.ts', '.mjs', '.cjs'])
const JSON_EXT = new Set(['.json'])
const RTON_EXT = new Set(['.rton'])
const ASSET_EXT = new Set([
  '.png',
  '.jpg',
  '.jpeg',
  '.gif',
  '.webp',
  '.svg',
  '.ico',
  '.pam',
  '.ptx',
  '.popfx',
  '.bnk',
  '.wem',
  '.ogg',
  '.mp3',
  '.wav'
])

export function detectKind(fileName: string): StudioFileKind {
  const dot = fileName.lastIndexOf('.')
  const ext = dot >= 0 ? fileName.slice(dot).toLowerCase() : ''
  if (SCRIPT_EXT.has(ext)) return 'script'
  if (JSON_EXT.has(ext)) return 'json'
  if (RTON_EXT.has(ext)) return 'rton'
  if (ASSET_EXT.has(ext)) return 'asset'
  return 'other'
}

export interface JsonFormatResult {
  ok: boolean
  value?: string
  error?: string
}

/** Formata (pretty) um texto JSON. */
export function formatJson(text: string, indent = 2): JsonFormatResult {
  try {
    return { ok: true, value: JSON.stringify(JSON.parse(text), null, indent) }
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : 'JSON inválido' }
  }
}

/** Minifica um texto JSON. */
export function minifyJson(text: string): JsonFormatResult {
  try {
    return { ok: true, value: JSON.stringify(JSON.parse(text)) }
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : 'JSON inválido' }
  }
}