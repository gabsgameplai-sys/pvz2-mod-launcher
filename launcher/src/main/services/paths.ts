import path from 'node:path'
import { app } from 'electron'
import { settingsRepo } from '../db/repositories'

/** Diretório de dados do launcher (settings.dataRoot ou userData/data). */
export function resolveDataRoot(): string {
  const configured = settingsRepo.get().dataRoot.trim()
  return configured || path.join(app.getPath('userData'), 'data')
}