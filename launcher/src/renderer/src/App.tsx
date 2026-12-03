import { useCallback, useEffect, useState } from 'react'
import type {
  AppInfo,
  AppSettings,
  BackupRecord,
  CommunityMod,
  CommunityStatus,
  DevDashboard,
  Diagnostics,
  GardenlessProgress,
  GardenlessStatus,
  GardenlessVersionRecord,
  LogEntry,
  ModInfo,
  NavPage,
  PlayerStatus,
  Profile,
  SenOperation,
  SenStatus,
  SnapshotRecord
} from '@shared/models'
import { NAV_ITEMS, Sidebar } from './components/Sidebar'
import { Toaster } from './components/Toaster'
import { Topbar } from './components/Topbar'
import { CommunityPage } from './pages/CommunityPage'
import { DeveloperPage } from './pages/DeveloperPage'
import { DeveloperStudioPage } from './pages/DeveloperStudioPage'
import { ExplorePage } from './pages/ExplorePage'
import { ExtractorPage } from './pages/ExtractorPage'
import { GardenlessPage } from './pages/GardenlessPage'
import { HomePage } from './pages/HomePage'
import { MyModsPage } from './pages/MyModsPage'
import { PlaceholderPage } from './pages/PlaceholderPage'
import { PlantEditorPage } from './pages/PlantEditorPage'
import { SettingsPage } from './pages/SettingsPage'
import { ZombieEditorPage } from './pages/ZombieEditorPage'

const FALLBACK_SETTINGS: AppSettings = {
  theme: 'dark',
  gardenlessPath: null,
  senPath: null,
  gpNextVersion: null,
  dataRoot: '',
  reduceMotion: false
}

const EMPTY_GARDENLESS: GardenlessStatus = {
  detected: false,
  version: null,
  path: null,
  rawPath: null,
  dataDir: null,
  valid: false,
  sha256: null,
  expectedSha256: null,
  checkedAt: null
}

export function App(): JSX.Element {
  const [page, setPage] = useState<NavPage>('home')
  const [info, setInfo] = useState<AppInfo | null>(null)
  const [settings, setSettings] = useState<AppSettings>(FALLBACK_SETTINGS)
  const [gardenless, setGardenless] = useState<GardenlessStatus>(EMPTY_GARDENLESS)
  const [versions, setVersions] = useState<GardenlessVersionRecord[]>([])
  const [progress, setProgress] = useState<GardenlessProgress | null>(null)
  const [mods, setMods] = useState<ModInfo[]>([])
  const [backups, setBackups] = useState<BackupRecord[]>([])
  const [senStatus, setSenStatus] = useState<SenStatus>({
    configured: false,
    available: false,
    path: null,
    version: null,
    subcommands: []
  })
  const [senOps, setSenOps] = useState<SenOperation[]>([])
  const [profiles, setProfiles] = useState<Profile[]>([])
  const [player, setPlayer] = useState<PlayerStatus | null>(null)
  const [dashboard, setDashboard] = useState<DevDashboard | null>(null)
  const [communityMods, setCommunityMods] = useState<CommunityMod[]>([])
  const [communityStatus, setCommunityStatus] = useState<CommunityStatus>({
    total: 0,
    featured: 0,
    sources: [],
    reviews: 0
  })
  const [logs, setLogs] = useState<LogEntry[]>([])
  const [snapshots, setSnapshots] = useState<SnapshotRecord[]>([])
  const [diagnostics, setDiagnostics] = useState<Diagnostics | null>(null)

  const refreshLogs = useCallback(async () => {
    setLogs(await window.api.listLogs(50))
  }, [])

  const refreshSen = useCallback(async () => {
    const [s, o] = await Promise.all([window.api.getSenStatus(), window.api.listSenOperations()])
    setSenStatus(s)
    setSenOps(o)
  }, [])

  const refreshPlayer = useCallback(async () => {
    const [p, ps] = await Promise.all([window.api.getPlayerStatus(), window.api.listProfiles()])
    setPlayer(p)
    setProfiles(ps)
  }, [])

  const refreshDev = useCallback(async () => {
    setDashboard(await window.api.getDevDashboard())
  }, [])

  const refreshRecovery = useCallback(async () => {
    const [s, d] = await Promise.all([window.api.listSnapshots(), window.api.getDiagnostics()])
    setSnapshots(s)
    setDiagnostics(d)
  }, [])

  const refreshCommunity = useCallback(async () => {
    let mods = await window.api.listCommunity()
    if (mods.length === 0) {
      await window.api.seedCommunityFromLocal()
      mods = await window.api.listCommunity()
    }
    const status = await window.api.getCommunityStatus()
    setCommunityMods(mods)
    setCommunityStatus(status)
  }, [])

  const refreshVersions = useCallback(async () => {
    setVersions(await window.api.listGardenlessVersions())
  }, [])

  const refreshMods = useCallback(async () => {
    const [m, b] = await Promise.all([window.api.listMods(), window.api.listBackups()])
    setMods(m)
    setBackups(b)
  }, [])

  useEffect(() => {
    void (async () => {
      const [i, s, g] = await Promise.all([
        window.api.getAppInfo(),
        window.api.getSettings(),
        window.api.getGardenlessStatus()
      ])
      setInfo(i)
      setSettings(s)
      setGardenless(g)
      await refreshVersions()
      await refreshMods()
      await refreshSen()
      await refreshPlayer()
      await refreshDev()
      await refreshCommunity()
      await refreshRecovery()
      await refreshLogs()
    })()
  }, [
    refreshCommunity,
    refreshDev,
    refreshLogs,
    refreshMods,
    refreshPlayer,
    refreshRecovery,
    refreshSen,
    refreshVersions
  ])

  useEffect(() => {
    document.documentElement.dataset.theme = settings.theme
  }, [settings.theme])

  useEffect(() => {
    const off = window.api.onGardenlessProgress((p) => setProgress(p))
    return off
  }, [])

  const handleSave = useCallback(
    async (patch: Partial<AppSettings>) => {
      const next = await window.api.setSettings(patch)
      setSettings(next)
      await refreshLogs()
      return next
    },
    [refreshLogs]
  )

  function renderPage(): JSX.Element {
    switch (page) {
      case 'home':
        return <HomePage info={info} gardenless={gardenless} mods={mods} logs={logs} />
      case 'mymods':
        return (
          <MyModsPage
            mods={mods}
            backups={backups}
            onImport={(p) => window.api.importMod(p)}
            onInstall={(u) => window.api.installMod(u)}
            onUninstall={(u) => window.api.uninstallMod(u)}
            onSetVersion={(u, v) => window.api.setModVersion(u, v)}
            onListVersions={(u) => window.api.listModVersions(u)}
            onRestoreBackup={(id) => window.api.restoreBackup(id)}
            onRefresh={refreshMods}
          />
        )
      case 'gardenless':
        return (
          <GardenlessPage
            status={gardenless}
            versions={versions}
            progress={progress}
            onDetect={(p) => window.api.detectGardenless(p)}
            onImport={(p) => window.api.importGardenless(p)}
            onValidate={() => window.api.validateGardenless()}
            onSetPath={(p) => window.api.setGardenlessPath(p)}
            onSetExpected={(s) => window.api.setExpectedChecksum(s)}
            onRefreshVersions={refreshVersions}
          />
        )
      case 'explore':
        return player ? (
          <ExplorePage
            mods={mods}
            profiles={profiles}
            status={player}
            onPrepare={(u) => window.api.prepareMod(u)}
            onToggle={(u, e) => window.api.setModEnabled(u, e)}
            onLaunch={() => window.api.launchGame()}
            onCreateProfile={(n) => window.api.createProfile(n)}
            onSetActive={(id) => window.api.setActiveProfile(id)}
            onRefresh={refreshPlayer}
          />
        ) : (
          <PlaceholderPage title="Explore Mods" phase={5} description="Carregando…" bullets={[]} />
        )
      case 'developer':
        return dashboard ? (
          <DeveloperPage
            dashboard={dashboard}
            mods={mods}
            onRunTest={() => window.api.runCompatibilityTest()}
            onGetFiles={(u) => window.api.getModFiles(u)}
            onReload={() => window.api.requestReload()}
            onRefresh={refreshDev}
          />
        ) : (
          <PlaceholderPage title="Developer Build" phase={6} description="Carregando…" bullets={[]} />
        )
      case 'extractor':
        return (
          <ExtractorPage
            status={senStatus}
            operations={senOps}
            onProbe={() => window.api.probeSen()}
            onRunRaw={(a) => window.api.runSenRaw(a)}
            onRunBatch={(t, f, o) => window.api.runSenBatch(t, f, o)}
            onIdentifyFormats={(f) => window.api.identifySenFormats(f)}
            onVerify={(s) => window.api.verifySenOperations(s)}
            onRefresh={refreshSen}
          />
        )
      case 'planteditor':
        return (
          <PlantEditorPage
            onExport={(d) => window.api.exportPlant(d)}
            onValidate={(d) => window.api.validatePlant(d)}
            onImport={(dir) => window.api.importPlant(dir)}
          />
        )
      case 'studio':
        return (
          <DeveloperStudioPage
            mods={mods}
            onListFiles={(u) => window.api.listStudioFiles(u)}
            onRead={(u, r) => window.api.readStudioFile(u, r)}
            onWrite={(u, r, c) => window.api.writeStudioFile(u, r, c)}
            onListAssets={(u) => window.api.listStudioAssets(u)}
            onRunSenRaw={(a) => window.api.runSenRaw(a)}
          />
        )
      case 'community':
        return (
          <CommunityPage
            mods={communityMods}
            status={communityStatus}
            onImport={(p) => window.api.importCommunityCatalog(p)}
            onSeed={() => window.api.seedCommunityFromLocal()}
            onAddReview={(id, a, r, b) => window.api.addCommunityReview(id, a, r, b)}
            onToggleFeatured={(id, f) => window.api.setCommunityFeatured(id, f)}
            onListReviews={(id) => window.api.listCommunityReviews(id)}
            onSearchOnline={(q) => window.api.searchCommunityOnline(q)}
            onDownload={(id) => window.api.downloadCommunityMod(id)}
            onRefresh={refreshCommunity}
          />
        )
      case 'zombieeditor':
        return (
          <ZombieEditorPage
            onExport={(d) => window.api.exportZombie(d)}
            onValidate={(d) => window.api.validateZombie(d)}
            onImport={(dir) => window.api.importZombie(dir)}
          />
        )
      case 'settings':
        return (
          <SettingsPage
            settings={settings}
            onSave={handleSave}
            snapshots={snapshots}
            diagnostics={diagnostics}
            onCreateSnapshot={(l) => window.api.createSnapshot(l)}
            onRestoreSnapshot={(id) => window.api.restoreSnapshot(id)}
            onDeleteSnapshot={(id) => window.api.deleteSnapshot(id)}
            onRefreshRecovery={refreshRecovery}
          />
        )
      default: {
        const item = NAV_ITEMS.find((n) => n.id === page)
        return (
          <PlaceholderPage
            title={item?.label ?? page}
            phase={item?.phase ?? 1}
            description=""
            bullets={[]}
          />
        )
      }
    }
  }

  return (
    <div className={'app' + (settings.reduceMotion ? ' reduce-motion' : '')}>
      <Sidebar current={page} onNavigate={setPage} />
      <div className="main-wrap">
        <Topbar
          page={page}
          theme={settings.theme}
          onToggleTheme={() => void handleSave({ theme: settings.theme === 'dark' ? 'light' : 'dark' })}
        />
        <main className="main">{renderPage()}</main>
      </div>
      <Toaster />
    </div>
  )
}