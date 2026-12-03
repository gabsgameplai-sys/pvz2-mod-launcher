export type NavPage =
  | 'home'
  | 'explore'
  | 'mymods'
  | 'gardenless'
  | 'extractor'
  | 'planteditor'
  | 'zombieeditor'
  | 'developer'
  | 'studio'
  | 'community'
  | 'settings'

export type ThemeName = 'dark' | 'light'

export type Rarity = 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary'
export type UnlockKind = 'default' | 'level' | 'shop' | 'special'

export type AbilityKind =
  | 'projectile'
  | 'aoe'
  | 'freeze'
  | 'heal'
  | 'shield'
  | 'plantfood'
  | 'special'

export interface AbilityDesc {
  id: string
  kind: AbilityKind
  name: string
  params: Record<string, string | number | boolean>
}

export interface UpgradeLevel {
  level: number
  sunCost?: number
  damage?: number
  toughness?: number
  cooldown?: number
}

export interface VisualRefs {
  cardSprite: string
  seedPacket: string
  almanac: string
  sprites: string[]
  animations: string[]
  projectiles: string[]
  effects: string[]
}

export interface AnimFrame {
  frame: number
  path: string
  durationMs: number
}

export interface PlantDraft {
  codename: string
  name: string
  description: string
  sunCost: number
  damage: number
  toughness: number
  cooldown: number
  family: string
  rarity: Rarity
  unlock: UnlockKind
  unlockLevel: number
  unlockCost: number
  cardSprite: string
  obtainWorld: string
  typeTags: string[]
  abilities: AbilityDesc[]
  upgrades: UpgradeLevel[]
  visual: VisualRefs
  animFrames: AnimFrame[]
}

export interface PlantExportResult {
  dir: string
  files: string[]
  modUuid: string
}

export interface ValidationResult {
  ok: boolean
  errors: string[]
}

export type ZombieAbilityKind =
  | 'melee'
  | 'ranged'
  | 'aoe'
  | 'freeze'
  | 'summon'
  | 'armor'
  | 'special'

export interface ZombieAbility {
  id: string
  kind: ZombieAbilityKind
  name: string
  params: Record<string, string | number | boolean>
}

export interface ZombieDraft {
  codename: string
  name: string
  description: string
  toughness: number
  speed: number
  damage: number
  attackCooldown: number
  armor: number
  sunDrop: number
  family: string
  rarity: Rarity
  unlock: UnlockKind
  unlockLevel: number
  unlockCost: number
  cardSprite: string
  obtainWorld: string
  typeTags: string[]
  abilities: ZombieAbility[]
  upgrades: UpgradeLevel[]
  visual: VisualRefs
  animFrames: AnimFrame[]
}

export interface ZombieExportResult {
  dir: string
  files: string[]
  modUuid: string
}

export interface AppSettings {
  theme: ThemeName
  gardenlessPath: string | null
  senPath: string | null
  gpNextVersion: string | null
  dataRoot: string
  reduceMotion: boolean
}

export interface GardenlessStatus {
  detected: boolean
  version: string | null
  path: string | null
  rawPath: string | null
  dataDir: string | null
  valid: boolean
  sha256: string | null
  expectedSha256: string | null
  checkedAt: string | null
}

export interface GardenlessVersionRecord {
  version: string
  path: string | null
  sha256: string | null
  importedAt: string
  active: boolean
}

export interface GardenlessProgress {
  phase: 'detect' | 'copy' | 'hash' | 'validate'
  received: number
  total: number
}

/** Manifest do launcher (mod.json), derivado do pack.json do Gardenless. */
export interface ModManifest {
  uuid: string
  name: string
  version: string
  author: string | null
  description: string | null
  depends: string[]
  optionalDepends: string[]
  minGardenlessVersion: string | null
  formats: string[]
  packFormatVersion: number
  apiVersion: number | null
  requiredFeatures: string[]
}

export interface CompatResult {
  ok: boolean
  reason: string
}

export interface ModInfo extends ModManifest {
  installed: boolean
  sourcePath: string | null
  rawPath: string | null
  extractedPath: string | null
  installedPath: string | null
  packPath: string | null
  installedAt: string | null
  activeVersion: string | null
  missingDeps: string[]
  compat: CompatResult
}

export interface ModVersionRecord {
  version: string
  path: string | null
  importedAt: string
  active: boolean
}

export interface BackupRecord {
  id: number
  modUuid: string
  version: string | null
  kind: string
  path: string
  target: string | null
  reason: string
  createdAt: string
}

export interface Profile {
  id: number
  name: string
  isActive: boolean
  createdAt: string
  enabledMods: string[]
}

export interface PlayerStatus {
  profile: Profile
  gardenless: GardenlessStatus
  canRun: boolean
}

export interface ConflictEntry {
  file: string
  uuids: string[]
}

export interface CompatModReport {
  uuid: string
  name: string
  version: string
  installed: boolean
  missingDeps: string[]
  compat: CompatResult
  requiredFeatures: string[]
}

export interface CompatibilityReport {
  profile: Profile
  mods: CompatModReport[]
  conflicts: ConflictEntry[]
  ok: boolean
  summary: string
}

export interface TestRun {
  id: number
  profileId: number
  ts: string
  ok: boolean
  summary: string
  details: string
}

export interface DevDashboard {
  report: CompatibilityReport
  testRuns: TestRun[]
}

export type CommunitySource = 'local' | 'modrinth' | 'curseforge' | 'gardenest'

export interface CommunityMod {
  id: string
  name: string
  summary: string
  author: string | null
  source: CommunitySource
  url: string | null
  downloads: number
  followers: number
  tags: string[]
  versions: string[]
  featured: boolean
  updatedAt: string | null
  createdAt: string
  rating: number
  reviewCount: number
  downloadUrl?: string | null
}

export interface CommunityReview {
  id: number
  modId: string
  author: string
  rating: number
  body: string
  createdAt: string
}

export interface CommunityStatus {
  total: number
  featured: number
  sources: CommunitySource[]
  reviews: number
}

export type StudioFileKind = 'script' | 'json' | 'rton' | 'asset' | 'other'

export interface StudioEntry {
  path: string
  size: number
  kind: StudioFileKind
}

export interface CommunityVersion {
  id: string
  name: string
  versionNumber: string
  gameVersions: string[]
  loaders: string[]
  files: { url: string; filename: string; primary: boolean }[]
  datePublished: string
  downloads: number
}

export interface SnapshotRecord {
  id: number
  label: string | null
  path: string
  createdAt: string
}

export interface Diagnostics {
  appVersion: string
  electron: string
  node: string
  chrome: string
  dataRoot: string
  databasePath: string
  counts: {
    mods: number
    profiles: number
    communityMods: number
    reviews: number
    backups: number
    snapshots: number
  }
  gardenless: GardenlessStatus
  senConfigured: boolean
}

export type LogLevel = 'info' | 'warn' | 'error'

export interface LogEntry {
  id: number
  ts: string
  level: LogLevel
  module: string
  message: string
}

export interface AppInfo {
  version: string
  electron: string
  node: string
  chrome: string
}

/** Operação do SEN (template de argumentos contra o binário `sen` real). */
export interface SenOperation {
  id: string
  label: string
  subcommand: string
  args: string[]
  note?: string
}

export interface SenRunResult {
  ok: boolean
  exitCode: number
  stdout: string
  stderr: string
  durationMs: number
  file?: string
}

export interface SenStatus {
  configured: boolean
  available: boolean
  path: string | null
  version: string | null
  subcommands: string[]
}

export interface SenProbeResult extends SenStatus {
  help: string
}

export interface SenOperationVerification {
  id: string
  label: string
  verified: boolean
}