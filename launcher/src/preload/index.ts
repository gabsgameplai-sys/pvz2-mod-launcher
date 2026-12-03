import { contextBridge, ipcRenderer } from 'electron'
import { IPC, type LauncherApi } from '@shared/ipc-contract'
import type { GardenlessProgress } from '@shared/models'

const api: LauncherApi = {
  getAppInfo: () => ipcRenderer.invoke(IPC.appInfo),
  getSettings: () => ipcRenderer.invoke(IPC.settingsGet),
  setSettings: (patch) => ipcRenderer.invoke(IPC.settingsSet, patch),
  getGardenlessStatus: () => ipcRenderer.invoke(IPC.gardenlessStatus),
  detectGardenless: (path) => ipcRenderer.invoke(IPC.gardenlessDetect, path),
  importGardenless: (path) => ipcRenderer.invoke(IPC.gardenlessImport, path),
  validateGardenless: () => ipcRenderer.invoke(IPC.gardenlessValidate),
  setGardenlessPath: (path) => ipcRenderer.invoke(IPC.gardenlessSetPath, path),
  setExpectedChecksum: (sum) => ipcRenderer.invoke(IPC.gardenlessSetExpected, sum),
  listGardenlessVersions: () => ipcRenderer.invoke(IPC.gardenlessVersions),
  onGardenlessProgress: (cb: (p: GardenlessProgress) => void) => {
    const listener = (_e: unknown, p: GardenlessProgress): void => cb(p)
    ipcRenderer.on(IPC.gardenlessProgress, listener)
    return () => ipcRenderer.removeListener(IPC.gardenlessProgress, listener)
  },
  listMods: () => ipcRenderer.invoke(IPC.modsList),
  importMod: (path) => ipcRenderer.invoke(IPC.modsImport, path),
  installMod: (uuid) => ipcRenderer.invoke(IPC.modsInstall, uuid),
  uninstallMod: (uuid) => ipcRenderer.invoke(IPC.modsUninstall, uuid),
  getModInfo: (uuid) => ipcRenderer.invoke(IPC.modsInfo, uuid),
  setModVersion: (uuid, version) => ipcRenderer.invoke(IPC.modsSetVersion, uuid, version),
  listModVersions: (uuid) => ipcRenderer.invoke(IPC.modsVersions, uuid),
  listBackups: () => ipcRenderer.invoke(IPC.backupsList),
  restoreBackup: (id) => ipcRenderer.invoke(IPC.backupsRestore, id),
  getSenStatus: () => ipcRenderer.invoke(IPC.senStatus),
  probeSen: () => ipcRenderer.invoke(IPC.senProbe),
  listSenOperations: () => ipcRenderer.invoke(IPC.senOperations),
  verifySenOperations: (subcommands) => ipcRenderer.invoke(IPC.senVerify, subcommands),
  runSenRaw: (args) => ipcRenderer.invoke(IPC.senRunRaw, args),
  runSenBatch: (template, files, outDir) => ipcRenderer.invoke(IPC.senBatch, template, files, outDir),
  identifySenFormats: (files) => ipcRenderer.invoke(IPC.senFormats, files),
  listProfiles: () => ipcRenderer.invoke(IPC.profilesList),
  createProfile: (name) => ipcRenderer.invoke(IPC.profilesCreate, name),
  setActiveProfile: (id) => ipcRenderer.invoke(IPC.profilesSetActive, id),
  setModEnabled: (uuid, enabled) => ipcRenderer.invoke(IPC.playerSetEnabled, uuid, enabled),
  prepareMod: (uuid) => ipcRenderer.invoke(IPC.playerPrepare, uuid),
  launchGame: () => ipcRenderer.invoke(IPC.playerLaunch),
  getPlayerStatus: () => ipcRenderer.invoke(IPC.playerStatus),
  getDevDashboard: () => ipcRenderer.invoke(IPC.devDashboard),
  getModFiles: (uuid) => ipcRenderer.invoke(IPC.devFiles, uuid),
  runCompatibilityTest: () => ipcRenderer.invoke(IPC.devRunTest),
  listTestRuns: (limit) => ipcRenderer.invoke(IPC.devTestRuns, limit),
  requestReload: () => ipcRenderer.invoke(IPC.devReload),
  exportPlant: (draft) => ipcRenderer.invoke(IPC.plantExport, draft),
  validatePlant: (draft) => ipcRenderer.invoke(IPC.plantValidate, draft),
  exportZombie: (draft) => ipcRenderer.invoke(IPC.zombieExport, draft),
  validateZombie: (draft) => ipcRenderer.invoke(IPC.zombieValidate, draft),
  listCommunity: () => ipcRenderer.invoke(IPC.communityList),
  getCommunityMod: (id) => ipcRenderer.invoke(IPC.communityGet, id),
  listCommunityReviews: (modId) => ipcRenderer.invoke(IPC.communityReviews, modId),
  addCommunityReview: (modId, author, rating, body) =>
    ipcRenderer.invoke(IPC.communityAddReview, modId, author, rating, body),
  setCommunityFeatured: (id, featured) => ipcRenderer.invoke(IPC.communityFeatured, id, featured),
  importCommunityCatalog: (path) => ipcRenderer.invoke(IPC.communityImport, path),
  seedCommunityFromLocal: () => ipcRenderer.invoke(IPC.communitySeed),
  getCommunityStatus: () => ipcRenderer.invoke(IPC.communityStatus),
  listLogs: (limit) => ipcRenderer.invoke(IPC.logsList, limit)
}

contextBridge.exposeInMainWorld('api', api)