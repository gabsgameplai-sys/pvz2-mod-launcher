import type { CompatResult } from '@shared/models'
import { isVersionAtLeast } from '../gardenless/version'

/** Retorna as dependências ausentes (uuid não presente no conjunto disponível). */
export function missingDependencies(depends: string[], available: Set<string>): string[] {
  return depends.filter((dep) => !available.has(dep))
}

/**
 * Verifica a compatibilidade com a versão do GP-Next instalado.
 * `gpNextVersion` do manifesto descreve a faixa do GP-Next (gerenciador), NÃO a
 * versão do jogo Gardenless. Se a versão do GP-Next for desconhecida, não é
 * possível verificar (retorna ok=true com aviso), evitando falso negativo.
 */
export function checkGpNextCompat(
  minGpNext: string | null,
  installedGpNext: string | null
): CompatResult {
  if (!minGpNext) return { ok: true, reason: 'sem requisito mínimo de GP-Next' }
  if (!installedGpNext || installedGpNext.trim() === '') {
    return { ok: true, reason: `requer GP-Next ${minGpNext} (versão instalada não configurada)` }
  }
  const ok = isVersionAtLeast(installedGpNext, minGpNext)
  return ok
    ? { ok: true, reason: `GP-Next v${installedGpNext} >= ${minGpNext}` }
    : { ok: false, reason: `GP-Next v${installedGpNext} < mínimo ${minGpNext}` }
}