import { app, ipcMain } from 'electron'
import { IPC } from '@shared/ipc-contract'
import type { AppInfo, AppSettings, GardenlessStatus } from '@shared/models'
import { backupsRepo, gardenlessRepo, logRepo, settingsRepo } from './db/repositories'
import { restoreBackup } from './services/backup'
import {
  detectGardenless,
  importGardenless,
  listGardenlessVersions,
  setExpectedChecksum,
  setGardenlessPath,
  validateGardenless
} from './services/gardenless'
import {
  getModInfo,
  importMod,
  installMod,
  listMods,
  listModVersions,
  setModVersion,
  uninstallMod
} from './services/modManager'
import {
  getSenStatus,
  identifyFormats,
  listOperations,
  operationVerification,
  probeSen,
  runBatch,
  runRaw
} from './services/sen'
import {
  createProfile,
  getPlayerStatus,
  launchGame,
  listProfiles,
  prepareMod,
  setActiveProfile,
  setModEnabled
} from './services/playerBuild'
import {
  getDevDashboard,
  getModFiles,
  listTestRuns,
  requestReload,
  runCompatibilityTest
} from './services/devBuild'
import { exportPlant } from './services/plantEditor'
import { exportZombie } from './services/zombieEditor'
import {
  addCommunityReview,
  getCommunityMod,
  getCommunityStatus,
  importCommunityCatalog,
  listCommunity,
  listCommunityReviews,
  seedCommunityFromLocal,
  setCommunityFeatured
} from './services/community'
import { validateDraft, type PlantDraft } from '@core/plants/draft'
import { validateZombieDraft, type ZombieDraft } from '@core/zombies/draft'
import type { CommunityMod, CommunityReview, ValidationResult } from '@shared/models'

export function registerIpcHandlers(): void {
  ipcMain.handle(IPC.appInfo, (): AppInfo => ({
    version: app.getVersion(),
    electron: process.versions.electron,
    node: process.versions.node,
    chrome: process.versions.chrome
  }))

  ipcMain.handle(IPC.settingsGet, (): AppSettings => settingsRepo.get())

  ipcMain.handle(IPC.settingsSet, (_evt, patch: Partial<AppSettings>): AppSettings => {
    const next = settingsRepo.set(patch)
    logRepo.add('info', 'settings', 'Configurações atualizadas')
    return next
  })

  ipcMain.handle(IPC.gardenlessStatus, (): GardenlessStatus => gardenlessRepo.status())
  ipcMain.handle(IPC.gardenlessDetect, (_evt, path?: string) => detectGardenless(path))
  ipcMain.handle(IPC.gardenlessImport, (_evt, path?: string) => importGardenless(path))
  ipcMain.handle(IPC.gardenlessValidate, () => validateGardenless())
  ipcMain.handle(IPC.gardenlessSetPath, (_evt, path: string) => setGardenlessPath(path))
  ipcMain.handle(IPC.gardenlessSetExpected, (_evt, sum: string) => setExpectedChecksum(sum))
  ipcMain.handle(IPC.gardenlessVersions, () => listGardenlessVersions())

  ipcMain.handle(IPC.modsList, () => listMods())
  ipcMain.handle(IPC.modsImport, (_evt, path: string) => importMod(path))
  ipcMain.handle(IPC.modsInstall, (_evt, uuid: string) => installMod(uuid))
  ipcMain.handle(IPC.modsUninstall, (_evt, uuid: string) => uninstallMod(uuid))
  ipcMain.handle(IPC.modsInfo, (_evt, uuid: string) => getModInfo(uuid))
  ipcMain.handle(IPC.modsSetVersion, (_evt, uuid: string, version: string) => setModVersion(uuid, version))
  ipcMain.handle(IPC.modsVersions, (_evt, uuid: string) => listModVersions(uuid))

  ipcMain.handle(IPC.backupsList, () => backupsRepo.list())
  ipcMain.handle(IPC.backupsRestore, (_evt, id: number) => restoreBackup(id))

  ipcMain.handle(IPC.senStatus, () => getSenStatus())
  ipcMain.handle(IPC.senProbe, () => probeSen())
  ipcMain.handle(IPC.senOperations, () => listOperations())
  ipcMain.handle(IPC.senVerify, (_evt, subcommands: string[]) =>
    operationVerification(listOperations(), subcommands)
  )
  ipcMain.handle(IPC.senRunRaw, (_evt, args: string[]) => runRaw(args))
  ipcMain.handle(IPC.senBatch, (_evt, template: string[], files: string[], outDir: string) =>
    runBatch(template, files, outDir)
  )
  ipcMain.handle(IPC.senFormats, (_evt, files: string[]) => identifyFormats(files))

  ipcMain.handle(IPC.profilesList, () => listProfiles())
  ipcMain.handle(IPC.profilesCreate, (_evt, name: string) => createProfile(name))
  ipcMain.handle(IPC.profilesSetActive, (_evt, id: number) => setActiveProfile(id))
  ipcMain.handle(IPC.playerSetEnabled, (_evt, uuid: string, enabled: boolean) =>
    setModEnabled(uuid, enabled)
  )
  ipcMain.handle(IPC.playerPrepare, (_evt, uuid: string) => prepareMod(uuid))
  ipcMain.handle(IPC.playerLaunch, () => launchGame())
  ipcMain.handle(IPC.playerStatus, () => getPlayerStatus())

  ipcMain.handle(IPC.devDashboard, () => getDevDashboard())
  ipcMain.handle(IPC.devFiles, (_evt, uuid: string) => getModFiles(uuid))
  ipcMain.handle(IPC.devRunTest, () => runCompatibilityTest())
  ipcMain.handle(IPC.devTestRuns, (_evt, limit?: number) => listTestRuns(limit))
  ipcMain.handle(IPC.devReload, () => requestReload())

  ipcMain.handle(IPC.plantExport, (_evt, draft: PlantDraft) => exportPlant(draft))
  ipcMain.handle(IPC.plantValidate, (_evt, draft: PlantDraft): ValidationResult =>
    validateDraft(draft)
  )

  ipcMain.handle(IPC.zombieExport, (_evt, draft: ZombieDraft) => exportZombie(draft))
  ipcMain.handle(IPC.zombieValidate, (_evt, draft: ZombieDraft): ValidationResult =>
    validateZombieDraft(draft)
  )

  ipcMain.handle(IPC.communityList, () => listCommunity())
  ipcMain.handle(IPC.communityGet, (_evt, id: string) => getCommunityMod(id))
  ipcMain.handle(IPC.communityReviews, (_evt, modId: string) => listCommunityReviews(modId))
  ipcMain.handle(
    IPC.communityAddReview,
    (_evt, modId: string, author: string, rating: number, body: string): CommunityReview =>
      addCommunityReview(modId, author, rating, body)
  )
  ipcMain.handle(
    IPC.communityFeatured,
    (_evt, id: string, featured: boolean): CommunityMod => setCommunityFeatured(id, featured)
  )
  ipcMain.handle(IPC.communityImport, (_evt, path: string) => importCommunityCatalog(path))
  ipcMain.handle(IPC.communitySeed, () => seedCommunityFromLocal())
  ipcMain.handle(IPC.communityStatus, () => getCommunityStatus())

  ipcMain.handle(IPC.logsList, (_evt, limit?: number) => logRepo.list(limit))
}