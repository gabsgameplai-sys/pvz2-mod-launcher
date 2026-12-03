import { spawn } from 'node:child_process'
import fs from 'node:fs'
import { missingDependencies } from '@core/mods/deps'
import type { PlayerStatus, Profile } from '@shared/models'
import { gardenlessRepo, logRepo, profilesRepo, settingsRepo } from '../db/repositories'
import { getModInfo, installMod } from './modManager'

export function listProfiles(): Profile[] {
  profilesRepo.ensureDefault()
  return profilesRepo.list()
}

export function getActiveProfile(): Profile {
  profilesRepo.ensureDefault()
  return profilesRepo.getActive() as Profile
}

export function createProfile(name: string): Profile {
  const trimmed = name.trim()
  if (!trimmed) throw new Error('Nome do perfil vazio')
  profilesRepo.ensureDefault()
  if (profilesRepo.list().some((p) => p.name === trimmed)) {
    throw new Error(`Já existe um perfil chamado "${trimmed}"`)
  }
  const profile = profilesRepo.create(trimmed)
  logRepo.add('info', 'player', `Perfil criado: ${trimmed}`)
  return profile
}

export function setActiveProfile(id: number): Profile {
  profilesRepo.setActive(id)
  const profile = profilesRepo.get(id)
  if (!profile) throw new Error(`Perfil não encontrado: ${id}`)
  logRepo.add('info', 'player', `Perfil ativo: ${profile.name}`)
  return profile
}

/** Ativa (prepara) ou desativa um mod no perfil ativo, checando dependências. */
export async function setModEnabled(uuid: string, enabled: boolean): Promise<Profile> {
  const profile = getActiveProfile()

  if (enabled) {
    const info = getModInfo(uuid)
    if (!info) throw new Error(`Mod não encontrado: ${uuid}`)
    if (!info.installed) await installMod(uuid)

    const available = new Set(profilesRepo.enabledMods(profile.id))
    const missing = missingDependencies(info.depends, available)
    if (missing.length > 0) {
      throw new Error(`Dependências ausentes no perfil "${profile.name}": ${missing.join(', ')}`)
    }
    profilesRepo.setEnabled(profile.id, uuid, true)
    logRepo.add('info', 'player', `Ativado ${uuid} no perfil ${profile.name}`)
  } else {
    profilesRepo.setEnabled(profile.id, uuid, false)
    logRepo.add('info', 'player', `Desativado ${uuid} no perfil ${profile.name}`)
  }

  return profilesRepo.get(profile.id) as Profile
}

/** Prepara um mod para o jogador: instala (com backup) e ativa no perfil. */
export function prepareMod(uuid: string): Promise<Profile> {
  return setModEnabled(uuid, true)
}

/** Inicia o executável do Gardenless (os mods ativos ficam em packs/). */
export function launchGame(): void {
  const exe = settingsRepo.get().gardenlessPath?.trim() || gardenlessRepo.status().path
  if (!exe) throw new Error('Gardenless não configurado (Settings → caminho do pvzge.exe)')
  if (!fs.existsSync(exe)) throw new Error(`Executável do Gardenless não encontrado: ${exe}`)

  const child = spawn(exe, [], { detached: true, stdio: 'ignore', windowsHide: true })
  child.unref()
  logRepo.add('info', 'player', `Gardenless iniciado: ${exe}`)
}

export function getPlayerStatus(): PlayerStatus {
  const profile = getActiveProfile()
  const gardenless = gardenlessRepo.status()
  let canRun = false
  try {
    canRun = !!gardenless.path && fs.existsSync(gardenless.path)
  } catch {
    canRun = false
  }
  return { profile, gardenless, canRun }
}