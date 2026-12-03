import fs from 'node:fs'
import path from 'node:path'
import type { BackupRecord } from '@shared/models'
import { backupsRepo, logRepo } from '../db/repositories'
import { resolveDataRoot } from './paths'

/** Cria um backup de um caminho (arquivo ou pasta) antes de uma alteração. */
export function createBackup(
  modUuid: string,
  version: string | null,
  kind: string,
  sourcePath: string | null,
  target: string | null,
  reason: string
): BackupRecord | null {
  if (!sourcePath || !fs.existsSync(sourcePath)) return null
  const dir = path.join(resolveDataRoot(), 'backups', modUuid)
  fs.mkdirSync(dir, { recursive: true })
  const dest = path.join(dir, `${kind}-${Date.now()}`)
  fs.cpSync(sourcePath, dest, { recursive: true })
  const id = backupsRepo.add({
    modUuid,
    version,
    kind,
    path: dest,
    target,
    reason,
    createdAt: new Date().toISOString()
  })
  logRepo.add('info', 'backup', `Backup ${kind} de ${modUuid}${version ? ' v' + version : ''} -> ${dest}`)
  return backupsRepo.get(id) ?? null
}

/** Restaura um backup para o destino registrado (substitui o alvo atual). */
export function restoreBackup(id: number): void {
  const rec = backupsRepo.get(id)
  if (!rec) throw new Error(`Backup não encontrado: #${id}`)
  if (!fs.existsSync(rec.path)) throw new Error(`Arquivo de backup ausente: ${rec.path}`)
  const target = rec.target
  if (!target) throw new Error('Backup sem destino registrado')

  if (fs.existsSync(target)) fs.rmSync(target, { recursive: true, force: true })
  fs.mkdirSync(path.dirname(target), { recursive: true })
  fs.cpSync(rec.path, target, { recursive: true })
  logRepo.add('warn', 'backup', `Backup #${id} restaurado para ${target}`)
}