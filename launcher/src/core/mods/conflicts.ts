import type { ConflictEntry } from '@shared/models'

export type { ConflictEntry }

export interface ModFiles {
  uuid: string
  files: string[]
}

/**
 * Detecta conflitos: arquivos (paths relativos) presentes em mais de um mod.
 * Retorna entradas ordenadas por caminho.
 */
export function computeFileConflicts(mods: ModFiles[]): ConflictEntry[] {
  const map = new Map<string, string[]>()
  for (const mod of mods) {
    for (const file of mod.files) {
      const list = map.get(file) ?? []
      if (!list.includes(mod.uuid)) list.push(mod.uuid)
      map.set(file, list)
    }
  }
  const conflicts: ConflictEntry[] = []
  for (const [file, uuids] of map) {
    if (uuids.length > 1) conflicts.push({ file, uuids })
  }
  return conflicts.sort((a, b) => a.file.localeCompare(b.file))
}