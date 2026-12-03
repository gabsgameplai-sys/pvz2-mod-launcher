import type {
  AppInfo,
  AppSettings,
  BackupRecord,
  CompatibilityReport,
  CommunityMod,
  CommunityReview,
  CommunityStatus,
  CommunityVersion,
  DevDashboard,
  Diagnostics,
  GardenlessProgress,
  GardenlessStatus,
  GardenlessVersionRecord,
  LogEntry,
  ModInfo,
  ModVersionRecord,
  PlayerStatus,
  Profile,
  PlantDraft,
  PlantExportResult,
  SenOperation,
  SenOperationVerification,
  SenProbeResult,
  SenRunResult,
  SenStatus,
  SnapshotRecord,
  StudioEntry,
  TestRun,
  ValidationResult,
  ZombieDraft,
  ZombieExportResult
} from './models'

/** Canais IPC (canal -> tipo de retorno). */
export const IPC = {
  appInfo: 'app:info',
  settingsGet: 'settings:get',
  settingsSet: 'settings:set',
  gardenlessStatus: 'gardenless:status',
  gardenlessDetect: 'gardenless:detect',
  gardenlessImport: 'gardenless:import',
  gardenlessValidate: 'gardenless:validate',
  gardenlessSetPath: 'gardenless:setPath',
  gardenlessSetExpected: 'gardenless:setExpected',
  gardenlessVersions: 'gardenless:versions',
  gardenlessProgress: 'gardenless:progress',
  modsList: 'mods:list',
  modsImport: 'mods:import',
  modsInstall: 'mods:install',
  modsUninstall: 'mods:uninstall',
  modsInfo: 'mods:info',
  modsSetVersion: 'mods:setVersion',
  modsVersions: 'mods:versions',
  backupsList: 'backups:list',
  backupsRestore: 'backups:restore',
  senStatus: 'sen:status',
  senProbe: 'sen:probe',
  senOperations: 'sen:operations',
  senVerify: 'sen:verify',
  senRunRaw: 'sen:runRaw',
  senBatch: 'sen:batch',
  senFormats: 'sen:formats',
  profilesList: 'profiles:list',
  profilesCreate: 'profiles:create',
  profilesSetActive: 'profiles:setActive',
  playerSetEnabled: 'player:setEnabled',
  playerPrepare: 'player:prepare',
  playerLaunch: 'player:launch',
  playerStatus: 'player:status',
  devDashboard: 'dev:dashboard',
  devFiles: 'dev:files',
  devRunTest: 'dev:runTest',
  devTestRuns: 'dev:testRuns',
  devReload: 'dev:reload',
  plantExport: 'plant:export',
  plantValidate: 'plant:validate',
  plantImport: 'plant:import',
  zombieExport: 'zombie:export',
  zombieValidate: 'zombie:validate',
  zombieImport: 'zombie:import',
  communityList: 'community:list',
  communityGet: 'community:get',
  communityReviews: 'community:reviews',
  communityAddReview: 'community:addReview',
  communityFeatured: 'community:featured',
  communityImport: 'community:import',
  communitySeed: 'community:seed',
  communityStatus: 'community:status',
  communitySearchOnline: 'community:searchOnline',
  communityVersions: 'community:versions',
  communityDownload: 'community:download',
  recoverySnapshot: 'recovery:snapshot',
  recoveryList: 'recovery:list',
  recoveryRestore: 'recovery:restore',
  recoveryDelete: 'recovery:delete',
  recoveryDiagnostics: 'recovery:diagnostics',
  studioList: 'studio:list',
  studioRead: 'studio:read',
  studioWrite: 'studio:write',
  studioAssets: 'studio:assets',
  logsList: 'logs:list'
} as const

/** Superfície exposta em window.api (preload -> renderer). */
export interface LauncherApi {
  getAppInfo(): Promise<AppInfo>
  getSettings(): Promise<AppSettings>
  setSettings(patch: Partial<AppSettings>): Promise<AppSettings>
  getGardenlessStatus(): Promise<GardenlessStatus>
  detectGardenless(path?: string): Promise<GardenlessStatus>
  importGardenless(path?: string): Promise<GardenlessStatus>
  validateGardenless(): Promise<GardenlessStatus>
  setGardenlessPath(path: string): Promise<GardenlessStatus>
  setExpectedChecksum(sum: string): Promise<GardenlessStatus>
  listGardenlessVersions(): Promise<GardenlessVersionRecord[]>
  onGardenlessProgress(cb: (p: GardenlessProgress) => void): () => void
  listMods(): Promise<ModInfo[]>
  importMod(path: string): Promise<ModInfo>
  installMod(uuid: string): Promise<ModInfo>
  uninstallMod(uuid: string): Promise<ModInfo>
  getModInfo(uuid: string): Promise<ModInfo | null>
  setModVersion(uuid: string, version: string): Promise<ModInfo>
  listModVersions(uuid: string): Promise<ModVersionRecord[]>
  listBackups(): Promise<BackupRecord[]>
  restoreBackup(id: number): Promise<void>
  getSenStatus(): Promise<SenStatus>
  probeSen(): Promise<SenProbeResult>
  listSenOperations(): Promise<SenOperation[]>
  verifySenOperations(subcommands: string[]): Promise<SenOperationVerification[]>
  runSenRaw(args: string[]): Promise<SenRunResult>
  runSenBatch(template: string[], files: string[], outDir: string): Promise<SenRunResult[]>
  identifySenFormats(files: string[]): Promise<string[]>
  listProfiles(): Promise<Profile[]>
  createProfile(name: string): Promise<Profile>
  setActiveProfile(id: number): Promise<Profile>
  setModEnabled(uuid: string, enabled: boolean): Promise<Profile>
  prepareMod(uuid: string): Promise<Profile>
  launchGame(): Promise<void>
  getPlayerStatus(): Promise<PlayerStatus>
  getDevDashboard(): Promise<DevDashboard>
  getModFiles(uuid: string): Promise<string[]>
  runCompatibilityTest(): Promise<CompatibilityReport>
  listTestRuns(limit?: number): Promise<TestRun[]>
  requestReload(): Promise<void>
  exportPlant(draft: PlantDraft): Promise<PlantExportResult>
  validatePlant(draft: PlantDraft): Promise<ValidationResult>
  importPlant(dir: string): Promise<PlantDraft | null>
  exportZombie(draft: ZombieDraft): Promise<ZombieExportResult>
  validateZombie(draft: ZombieDraft): Promise<ValidationResult>
  importZombie(dir: string): Promise<ZombieDraft | null>
  listCommunity(): Promise<CommunityMod[]>
  getCommunityMod(id: string): Promise<CommunityMod | null>
  listCommunityReviews(modId: string): Promise<CommunityReview[]>
  addCommunityReview(modId: string, author: string, rating: number, body: string): Promise<CommunityReview>
  setCommunityFeatured(id: string, featured: boolean): Promise<CommunityMod>
  importCommunityCatalog(path: string): Promise<number>
  seedCommunityFromLocal(): Promise<number>
  getCommunityStatus(): Promise<CommunityStatus>
  searchCommunityOnline(query: string, limit?: number): Promise<CommunityMod[]>
  getCommunityVersions(id: string): Promise<CommunityVersion[]>
  downloadCommunityMod(id: string, versionId?: string): Promise<ModInfo>
  createSnapshot(label?: string): Promise<SnapshotRecord>
  listSnapshots(): Promise<SnapshotRecord[]>
  restoreSnapshot(id: number): Promise<void>
  deleteSnapshot(id: number): Promise<void>
  getDiagnostics(): Promise<Diagnostics>
  listStudioFiles(uuid: string): Promise<StudioEntry[]>
  readStudioFile(uuid: string, relative: string): Promise<string>
  writeStudioFile(uuid: string, relative: string, content: string): Promise<void>
  listStudioAssets(uuid: string): Promise<StudioEntry[]>
  listLogs(limit?: number): Promise<LogEntry[]>
}

declare global {
  interface Window {
    api: LauncherApi
  }
}