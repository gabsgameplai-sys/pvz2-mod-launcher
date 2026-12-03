import fs from 'node:fs'
import path from 'node:path'
import { app } from 'electron'
import { get, getDatabasePath, saveNow } from '../db/database'
import {
  backupsRepo,
  communityRepo,
  gardenlessRepo,
  logRepo,
  modsRepo,
  profilesRepo,
  settingsRepo,
  snapshotsRepo
} from '../db/repositories'
import type { Diagnostics, SnapshotRecord } from '@shared/models'
import { resolveDataRoot } from './paths'

function snapshotDir(): string {
  const dir = path.join(resolveDataRoot(), 'backups', 'snapshots')
  fs.mkdirSync(dir, { recursive: true })
  return dir
}

/** Cria um snapshot do banco (cópia do launcher.db) para recuperação. */
export function createSnapshot(label?: string): SnapshotRecord {
  saveNow()
  const dest = path.join(snapshotDir(), `launcher-${Date.now()}.db`)
  fs.copyFileSync(getDatabasePath(), dest)
  const rec = snapshotsRepo.add(label?.trim() || null, dest)
  logRepo.add('info', 'recovery', `Snapshot #${rec.id} criado: ${dest}`)
  return rec
}

export function listSnapshots(): SnapshotRecord[] {
  return snapshotsRepo.list()
}

/** Restaura um snapshot sobrescrevendo o banco atual (requer reiniciar o app). */
export function restoreSnapshot(id: number): void {
  const rec = snapshotsRepo.get(id)
  if (!rec) throw new Error(`Snapshot não encontrado: #${id}`)
  if (!fs.existsSync(rec.path)) throw new Error(`Arquivo de snapshot ausente: ${rec.path}`)
  saveNow()
  fs.copyFileSync(rec.path, getDatabasePath())
  logRepo.add('warn', 'recovery', `Snapshot #${id} restaurado; reinicie o launcher`)
}

export function deleteSnapshot(id: number): void {
  const rec = snapshotsRepo.get(id)
  if (!rec) throw new Error(`Snapshot não encontrado: #${id}`)
  if (fs.existsSync(rec.path)) fs.rmSync(rec.path, { force: true })
  snapshotsRepo.remove(id)
  logRepo.add('info', 'recovery', `Snapshot #${id} removido`)
}

function count(table: string): number {
  return get<{ n: number }>(`SELECT COUNT(*) AS n FROM ${table}`)?.n ?? 0
}

/** Diagnóstico (sem segredos) para suporte e troubleshooting. */
export function getDiagnostics(): Diagnostics {
  return {
    appVersion: app.getVersion(),
    electron: process.versions.electron,
    node: process.versions.node,
    chrome: process.versions.chrome,
    dataRoot: resolveDataRoot(),
    databasePath: getDatabasePath(),
    counts: {
      mods: modsRepo.list().length,
      profiles: profilesRepo.list().length,
      communityMods: communityRepo.count(),
      reviews: count('community_reviews'),
      backups: backupsRepo.list().length,
      snapshots: snapshotsRepo.list().length
    },
    gardenless: gardenlessRepo.status(),
    senConfigured: settingsRepo.get().senPath !== null
  }
}