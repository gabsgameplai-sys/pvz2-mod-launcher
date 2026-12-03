import fs from 'node:fs'
import path from 'node:path'
import { computeFileConflicts, type ModFiles } from '@core/mods/conflicts'
import { checkGpNextCompat, missingDependencies } from '@core/mods/deps'
import type {
  CompatModReport,
  CompatibilityReport,
  DevDashboard,
  TestRun
} from '@shared/models'
import { logRepo, modsRepo, profilesRepo, settingsRepo, testRunsRepo } from '../db/repositories'
import { getModInfo } from './modManager'
import { getActiveProfile } from './playerBuild'

function listFilesRecursive(dir: string): string[] {
  const out: string[] = []
  const walk = (d: string): void => {
    for (const entry of fs.readdirSync(d, { withFileTypes: true })) {
      const full = path.join(d, entry.name)
      if (entry.isDirectory()) walk(full)
      else out.push(path.relative(dir, full))
    }
  }
  walk(dir)
  return out
}

/** Lista os arquivos (paths relativos) da versão extraída de um mod. */
export function getModFiles(uuid: string): string[] {
  const dir = modsRepo.get(uuid)?.extracted_path
  if (!dir) return []
  try {
    if (!fs.existsSync(dir)) return []
    return listFilesRecursive(dir)
  } catch {
    return []
  }
}

/** Calcula o relatório de compatibilidade do perfil ativo (sem persistir). */
export function computeReport(): CompatibilityReport {
  const profile = getActiveProfile()
  const enabled = profilesRepo.enabledMods(profile.id)
  const enabledSet = new Set(enabled)
  const gpNext = settingsRepo.get().gpNextVersion

  const mods: CompatModReport[] = enabled
    .map((uuid) => getModInfo(uuid))
    .filter((info): info is NonNullable<typeof info> => info !== null)
    .map((info) => ({
      uuid: info.uuid,
      name: info.name,
      version: info.version,
      installed: info.installed,
      missingDeps: missingDependencies(info.depends, enabledSet),
      compat: checkGpNextCompat(info.minGardenlessVersion, gpNext),
      requiredFeatures: info.requiredFeatures
    }))

  const filesByMod: ModFiles[] = mods.map((m) => ({ uuid: m.uuid, files: getModFiles(m.uuid) }))
  const conflicts = computeFileConflicts(filesByMod)

  const ok =
    mods.length > 0 &&
    mods.every((m) => m.installed && m.missingDeps.length === 0 && m.compat.ok) &&
    conflicts.length === 0

  const incompatible = mods.filter((m) => !m.compat.ok).length
  const summary = `${mods.length} mod(s) ativo(s), ${conflicts.length} conflito(s), ${incompatible} incompatível(is)`

  return { profile, mods, conflicts, ok, summary }
}

/** Executa e persiste um teste de compatibilidade, registrando no histórico. */
export function runCompatibilityTest(): CompatibilityReport {
  const report = computeReport()
  testRunsRepo.add({
    profileId: report.profile.id,
    ts: new Date().toISOString(),
    ok: report.ok,
    summary: report.summary,
    details: JSON.stringify({ mods: report.mods, conflicts: report.conflicts })
  })
  logRepo.add(report.ok ? 'info' : 'warn', 'dev', `Teste: ${report.summary}`)
  return report
}

export function listTestRuns(limit = 20): TestRun[] {
  return testRunsRepo.list(limit)
}

export function getDevDashboard(): DevDashboard {
  return { report: computeReport(), testRuns: listTestRuns() }
}

/** Recarga de recursos: suportada apenas dentro do GP-Next (F9). Aqui apenas registra. */
export function requestReload(): void {
  logRepo.add(
    'info',
    'dev',
    'Recarga de recursos deve ser feita no GP-Next (F9 → Diagnostics/Reiniciar). Não é possível disparar remotamente.'
  )
}