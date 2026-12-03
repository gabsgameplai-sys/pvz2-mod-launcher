import fs from 'node:fs'
import path from 'node:path'
import {
  getModrinthVersions,
  hitToCommunityMod,
  searchModrinth
} from '@core/community/online/modrinth'
import { safeJoin, sanitizeSegment } from '@core/security/paths'
import type { CommunityMod, CommunityVersion, ModInfo } from '@shared/models'
import { logRepo } from '../db/repositories'
import { resolveDataRoot } from './paths'
import { importMod } from './modManager'

/** Busca mods online (Modrinth) e converte para CommunityMod. */
export async function searchCommunityOnline(
  query: string,
  limit = 20
): Promise<CommunityMod[]> {
  const hits = await searchModrinth(query, limit)
  return hits.map(hitToCommunityMod)
}

/** Lista versões online de um projeto (id do Modrinth). */
export async function getCommunityVersions(id: string): Promise<CommunityVersion[]> {
  return getModrinthVersions(id)
}

/** Baixa o arquivo principal de uma versão e importa como mod local. */
export async function downloadCommunityMod(
  projectId: string,
  versionId?: string
): Promise<ModInfo> {
  const versions = await getModrinthVersions(projectId)
  if (versions.length === 0) throw new Error('Nenhuma versão disponível')
  const version = versionId ? versions.find((v) => v.id === versionId) ?? versions[0] : versions[0]
  const file = version.files.find((f) => f.primary) ?? version.files[0]
  if (!file) throw new Error('Nenhum arquivo na versão')

  const res = await fetch(file.url)
  if (!res.ok) throw new Error(`Falha no download (HTTP ${res.status})`)
  const buffer = Buffer.from(await res.arrayBuffer())

  const dir = path.join(resolveDataRoot(), 'mods', 'downloads')
  fs.mkdirSync(dir, { recursive: true })
  const dest = safeJoin(dir, sanitizeSegment(file.filename))
  if (!dest) throw new Error('Nome de arquivo inválido')
  fs.writeFileSync(dest, buffer)

  logRepo.add('info', 'community', `Download ${file.filename} (${buffer.length} bytes) de ${projectId}`)
  return importMod(dest)
}