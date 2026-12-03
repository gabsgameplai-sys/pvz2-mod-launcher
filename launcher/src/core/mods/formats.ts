const KNOWN = new Set([
  'json',
  'json5',
  'js',
  'mjs',
  'png',
  'ico',
  'jpg',
  'jpeg',
  'webp',
  'wav',
  'mp3',
  'ogg',
  'pam',
  'xfl',
  'rton',
  'ptx',
  'bnk',
  'wem',
  'popfx',
  'txt',
  'ttf',
  'css',
  'html',
  'xml',
  'yml',
  'yaml',
  'md'
])

/** Detecta formatos suportados a partir de uma lista de nomes de arquivos. */
export function detectFormats(files: string[]): string[] {
  const set = new Set<string>()
  for (const file of files) {
    const dot = file.lastIndexOf('.')
    if (dot < 0) continue
    const ext = file.slice(dot + 1).toLowerCase()
    if (KNOWN.has(ext)) set.add(ext)
  }
  return [...set].sort()
}