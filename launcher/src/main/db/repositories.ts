import type {
  AppSettings,
  BackupRecord,
  CommunityMod,
  CommunityReview,
  CommunitySource,
  CommunityStatus,
  GardenlessStatus,
  GardenlessVersionRecord,
  LogEntry,
  LogLevel,
  ModVersionRecord,
  Profile,
  SnapshotRecord,
  TestRun
} from '@shared/models'
import { all, get, run } from './database'

const DEFAULT_SETTINGS: AppSettings = {
  theme: 'dark',
  gardenlessPath: null,
  senPath: null,
  gpNextVersion: null,
  dataRoot: '',
  reduceMotion: false
}

export const settingsRepo = {
  get(): AppSettings {
    const rows = all<{ key: string; value: string }>('SELECT key, value FROM settings')
    const stored: Record<string, string> = {}
    for (const r of rows) stored[r.key] = r.value
    return {
      ...DEFAULT_SETTINGS,
      theme: stored.theme === 'light' ? 'light' : 'dark',
      gardenlessPath: stored.gardenlessPath ?? null,
      senPath: stored.senPath ?? null,
      gpNextVersion: stored.gpNextVersion ?? null,
      dataRoot: stored.dataRoot ?? '',
      reduceMotion: stored.reduceMotion === 'true'
    }
  },

  set(patch: Partial<AppSettings>): AppSettings {
    const entries = Object.entries(patch).filter(([, v]) => v !== undefined)
    for (const [key, value] of entries) {
      run(
        `INSERT INTO settings(key, value) VALUES(?, ?)
         ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
        [key, String(value)]
      )
    }
    return this.get()
  }
}

interface GardenlessRow {
  id: number
  path: string | null
  version: string | null
  data_dir: string | null
  valid: number
  checked_at: string | null
  raw_path: string | null
  sha256: string | null
  expected_sha256: string | null
}

function stripUndefined<T extends object>(obj: Partial<T>): Partial<T> {
  const out: Partial<T> = {}
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) (out as Record<string, unknown>)[k] = v
  }
  return out
}

export const gardenlessRepo = {
  get(): GardenlessRow | undefined {
    return get<GardenlessRow>('SELECT * FROM gardenless WHERE id = 1')
  },

  status(): GardenlessStatus {
    const row = this.get()
    if (!row || !row.path) {
      return {
        detected: false,
        version: null,
        path: row?.path ?? null,
        rawPath: null,
        dataDir: null,
        valid: false,
        sha256: null,
        expectedSha256: null,
        checkedAt: null
      }
    }
    return {
      detected: true,
      version: row.version,
      path: row.path,
      rawPath: row.raw_path,
      dataDir: row.data_dir,
      valid: row.valid === 1,
      sha256: row.sha256,
      expectedSha256: row.expected_sha256,
      checkedAt: row.checked_at
    }
  },

  upsert(patch: Partial<Omit<GardenlessRow, 'id'>>): void {
    const current = this.get()
    const merged = { ...current, ...stripUndefined(patch) }
    run(
      `INSERT OR REPLACE INTO gardenless
        (id, path, version, data_dir, valid, checked_at, raw_path, sha256, expected_sha256)
       VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        merged.path ?? null,
        merged.version ?? null,
        merged.data_dir ?? null,
        merged.valid ? 1 : 0,
        merged.checked_at ?? null,
        merged.raw_path ?? null,
        merged.sha256 ?? null,
        merged.expected_sha256 ?? null
      ]
    )
  },

  addVersion(rec: GardenlessVersionRecord): void {
    run(
      `INSERT INTO gardenless_versions(version, path, sha256, imported_at, active)
       VALUES(?, ?, ?, ?, ?)`,
      [rec.version, rec.path, rec.sha256, rec.importedAt, rec.active ? 1 : 0]
    )
  },

  setActive(version: string): void {
    run(`UPDATE gardenless_versions SET active = 0`)
    run(`UPDATE gardenless_versions SET active = 1 WHERE version = ?`, [version])
  },

  listVersions(): GardenlessVersionRecord[] {
    return all<{
      version: string
      path: string | null
      sha256: string | null
      imported_at: string
      active: number
    }>(`SELECT version, path, sha256, imported_at, active FROM gardenless_versions
        ORDER BY imported_at DESC`).map((r) => ({
      version: r.version,
      path: r.path,
      sha256: r.sha256,
      importedAt: r.imported_at,
      active: r.active === 1
    }))
  }
}

export interface ModRow {
  uuid: string
  name: string
  version: string
  author: string | null
  description: string | null
  installed: number
  path: string | null
  installed_at: string | null
  raw_path: string | null
  extracted_path: string | null
  installed_path: string | null
  pack_path: string | null
  active_version: string | null
  meta: string | null
}

export const modsRepo = {
  get(uuid: string): ModRow | undefined {
    return get<ModRow>('SELECT * FROM mods WHERE uuid = ?', [uuid])
  },

  list(): ModRow[] {
    return all<ModRow>('SELECT * FROM mods ORDER BY name')
  },

  upsert(patch: Partial<Omit<ModRow, 'uuid'>> & { uuid: string }): void {
    const current = this.get(patch.uuid)
    const merged = { ...current, ...stripUndefined(patch) }
    run(
      `INSERT OR REPLACE INTO mods
        (uuid, name, version, author, description, installed, path, installed_at,
         raw_path, extracted_path, installed_path, pack_path, active_version, meta)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        patch.uuid,
        merged.name ?? patch.uuid,
        merged.version ?? '1.0.0',
        merged.author ?? null,
        merged.description ?? null,
        merged.installed ? 1 : 0,
        merged.path ?? null,
        merged.installed_at ?? null,
        merged.raw_path ?? null,
        merged.extracted_path ?? null,
        merged.installed_path ?? null,
        merged.pack_path ?? null,
        merged.active_version ?? null,
        merged.meta ?? null
      ]
    )
  },

  setInstalled(uuid: string, installed: boolean, installedAt: string | null, packPath: string | null): void {
    run(
      `UPDATE mods SET installed = ?, installed_at = ?, pack_path = ? WHERE uuid = ?`,
      [installed ? 1 : 0, installedAt, packPath, uuid]
    )
  },

  setActiveVersion(uuid: string, version: string, extractedPath: string | null): void {
    run(`UPDATE mods SET active_version = ?, extracted_path = ?, version = ? WHERE uuid = ?`, [
      version,
      extractedPath,
      version,
      uuid
    ])
    run(`UPDATE mod_versions SET active = 0 WHERE uuid = ?`, [uuid])
    run(`UPDATE mod_versions SET active = 1 WHERE uuid = ? AND version = ?`, [uuid, version])
  },

  addVersion(uuid: string, version: string, path: string | null, importedAt: string, active: boolean): void {
    run(`INSERT INTO mod_versions(uuid, version, path, imported_at, active) VALUES(?, ?, ?, ?, ?)`, [
      uuid,
      version,
      path,
      importedAt,
      active ? 1 : 0
    ])
  },

  listVersions(uuid: string): ModVersionRecord[] {
    return all<{
      version: string
      path: string | null
      imported_at: string
      active: number
    }>(`SELECT version, path, imported_at, active FROM mod_versions WHERE uuid = ?
        ORDER BY imported_at DESC`, [uuid]).map((r) => ({
      version: r.version,
      path: r.path,
      importedAt: r.imported_at,
      active: r.active === 1
    }))
  }
}

export const backupsRepo = {
  add(rec: Omit<BackupRecord, 'id'>): number {
    run(
      `INSERT INTO backups(mod_uuid, version, kind, path, target, reason, created_at)
       VALUES(?, ?, ?, ?, ?, ?, ?)`,
      [rec.modUuid, rec.version, rec.kind, rec.path, rec.target, rec.reason, rec.createdAt]
    )
    return get<{ id: number }>('SELECT last_insert_rowid() AS id')?.id ?? 0
  },

  get(id: number): BackupRecord | undefined {
    return get<BackupRecord>('SELECT * FROM backups WHERE id = ?', [id])
  },

  list(): BackupRecord[] {
    return all<BackupRecord>('SELECT * FROM backups ORDER BY id DESC')
  }
}

export const profilesRepo = {
  ensureDefault(): void {
    const any = get<{ id: number }>('SELECT id FROM profiles LIMIT 1')
    if (!any) {
      run(`INSERT INTO profiles(name, is_active, created_at) VALUES('Default', 1, ?)`, [
        new Date().toISOString()
      ])
    }
    const active = get<{ id: number }>('SELECT id FROM profiles WHERE is_active = 1 LIMIT 1')
    if (!active) {
      run(
        `UPDATE profiles SET is_active = CASE WHEN id = (SELECT MIN(id) FROM profiles) THEN 1 ELSE 0 END`
      )
    }
  },

  list(): Profile[] {
    return all<{ id: number; name: string; is_active: number; created_at: string }>(
      `SELECT id, name, is_active, created_at FROM profiles ORDER BY id`
    ).map((p) => ({
      id: p.id,
      name: p.name,
      isActive: p.is_active === 1,
      createdAt: p.created_at,
      enabledMods: this.enabledMods(p.id)
    }))
  },

  enabledMods(profileId: number): string[] {
    return all<{ uuid: string }>(
      `SELECT uuid FROM profile_mods WHERE profile_id = ? AND enabled = 1`,
      [profileId]
    ).map((r) => r.uuid)
  },

  get(id: number): Profile | undefined {
    const row = get<{ id: number; name: string; is_active: number; created_at: string }>(
      `SELECT id, name, is_active, created_at FROM profiles WHERE id = ?`,
      [id]
    )
    if (!row) return undefined
    return {
      id: row.id,
      name: row.name,
      isActive: row.is_active === 1,
      createdAt: row.created_at,
      enabledMods: this.enabledMods(row.id)
    }
  },

  getActive(): Profile | undefined {
    const row = get<{ id: number }>(`SELECT id FROM profiles WHERE is_active = 1 LIMIT 1`)
    return row ? this.get(row.id) : undefined
  },

  create(name: string): Profile {
    const now = new Date().toISOString()
    run(`INSERT INTO profiles(name, is_active, created_at) VALUES(?, 0, ?)`, [name, now])
    const row = get<{ id: number }>(`SELECT id FROM profiles WHERE name = ?`, [name])
    return this.get(row?.id ?? 0) as Profile
  },

  setActive(id: number): void {
    run(`UPDATE profiles SET is_active = 0`)
    run(`UPDATE profiles SET is_active = 1 WHERE id = ?`, [id])
  },

  setEnabled(profileId: number, uuid: string, enabled: boolean): void {
    run(
      `INSERT INTO profile_mods(profile_id, uuid, enabled) VALUES(?, ?, ?)
       ON CONFLICT(profile_id, uuid) DO UPDATE SET enabled = excluded.enabled`,
      [profileId, uuid, enabled ? 1 : 0]
    )
  }
}

export const testRunsRepo = {
  add(rec: { profileId: number; ts: string; ok: boolean; summary: string; details: string }): number {
    run(`INSERT INTO test_runs(profile_id, ts, ok, summary, details) VALUES(?, ?, ?, ?, ?)`, [
      rec.profileId,
      rec.ts,
      rec.ok ? 1 : 0,
      rec.summary,
      rec.details
    ])
    return get<{ id: number }>('SELECT last_insert_rowid() AS id')?.id ?? 0
  },

  list(limit = 20): TestRun[] {
    return all<{
      id: number
      profile_id: number
      ts: string
      ok: number
      summary: string
      details: string
    }>(`SELECT id, profile_id, ts, ok, summary, details FROM test_runs ORDER BY id DESC LIMIT ?`, [limit]).map(
      (r) => ({
        id: r.id,
        profileId: r.profile_id,
        ts: r.ts,
        ok: r.ok === 1,
        summary: r.summary,
        details: r.details
      })
    )
  }
}

interface CommunityModRow {
  id: string
  name: string
  summary: string | null
  author: string | null
  source: string
  url: string | null
  downloads: number
  followers: number
  tags: string | null
  versions: string | null
  featured: number
  updated_at: string | null
  created_at: string
}

function parseJsonArray(value: string | null): string[] {
  if (!value) return []
  try {
    const parsed = JSON.parse(value) as unknown
    return Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === 'string') : []
  } catch {
    return []
  }
}

function communityRowToMod(
  row: CommunityModRow,
  rating: number,
  reviewCount: number
): CommunityMod {
  return {
    id: row.id,
    name: row.name,
    summary: row.summary ?? '',
    author: row.author,
    source: row.source as CommunitySource,
    url: row.url,
    downloads: row.downloads,
    followers: row.followers,
    tags: parseJsonArray(row.tags),
    versions: parseJsonArray(row.versions),
    featured: row.featured === 1,
    updatedAt: row.updated_at,
    createdAt: row.created_at,
    rating,
    reviewCount
  }
}

export const communityRepo = {
  ratingMap(): Map<string, { rating: number; count: number }> {
    const rows = all<{ mod_id: string; avg: number | null; cnt: number }>(
      `SELECT mod_id, AVG(rating) AS avg, COUNT(*) AS cnt
         FROM community_reviews GROUP BY mod_id`
    )
    const map = new Map<string, { rating: number; count: number }>()
    for (const r of rows) {
      map.set(r.mod_id, {
        rating: r.avg === null ? 0 : Math.round(r.avg * 10) / 10,
        count: r.cnt
      })
    }
    return map
  },

  list(): CommunityMod[] {
    const ratings = this.ratingMap()
    return all<CommunityModRow>(`SELECT * FROM community_mods ORDER BY featured DESC, name`).map(
      (row) => {
        const agg = ratings.get(row.id)
        return communityRowToMod(row, agg?.rating ?? 0, agg?.count ?? 0)
      }
    )
  },

  get(id: string): CommunityMod | null {
    const row = get<CommunityModRow>(`SELECT * FROM community_mods WHERE id = ?`, [id])
    if (!row) return null
    const agg = this.ratingMap().get(id)
    return communityRowToMod(row, agg?.rating ?? 0, agg?.count ?? 0)
  },

  upsert(mod: CommunityMod): void {
    run(
      `INSERT INTO community_mods
        (id, name, summary, author, source, url, downloads, followers, tags, versions,
         featured, updated_at, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET
         name = excluded.name,
         summary = excluded.summary,
         author = excluded.author,
         source = excluded.source,
         url = excluded.url,
         downloads = excluded.downloads,
         followers = excluded.followers,
         tags = excluded.tags,
         versions = excluded.versions,
         featured = excluded.featured,
         updated_at = excluded.updated_at`,
      [
        mod.id,
        mod.name,
        mod.summary,
        mod.author,
        mod.source,
        mod.url,
        mod.downloads,
        mod.followers,
        JSON.stringify(mod.tags),
        JSON.stringify(mod.versions),
        mod.featured ? 1 : 0,
        mod.updatedAt,
        mod.createdAt
      ]
    )
  },

  setFeatured(id: string, featured: boolean): void {
    run(`UPDATE community_mods SET featured = ? WHERE id = ?`, [featured ? 1 : 0, id])
  },

  addReview(modId: string, author: string, rating: number, body: string): CommunityReview {
    const createdAt = new Date().toISOString()
    run(
      `INSERT INTO community_reviews(mod_id, author, rating, body, created_at)
       VALUES(?, ?, ?, ?, ?)`,
      [modId, author, rating, body, createdAt]
    )
    return {
      id: get<{ id: number }>('SELECT last_insert_rowid() AS id')?.id ?? 0,
      modId,
      author,
      rating,
      body,
      createdAt
    }
  },

  listReviews(modId: string): CommunityReview[] {
    return all<{
      id: number
      mod_id: string
      author: string
      rating: number
      body: string | null
      created_at: string
    }>(`SELECT * FROM community_reviews WHERE mod_id = ? ORDER BY id DESC`, [modId]).map((r) => ({
      id: r.id,
      modId: r.mod_id,
      author: r.author,
      rating: r.rating,
      body: r.body ?? '',
      createdAt: r.created_at
    }))
  },

  count(): number {
    return get<{ n: number }>(`SELECT COUNT(*) AS n FROM community_mods`)?.n ?? 0
  },

  status(): CommunityStatus {
    const sources = all<{ source: string }>(
      `SELECT DISTINCT source FROM community_mods ORDER BY source`
    ).map((r) => r.source as CommunitySource)
    return {
      total: this.count(),
      featured: get<{ n: number }>(`SELECT COUNT(*) AS n FROM community_mods WHERE featured = 1`)?.n ?? 0,
      sources,
      reviews: get<{ n: number }>(`SELECT COUNT(*) AS n FROM community_reviews`)?.n ?? 0
    }
  }
}

export const snapshotsRepo = {
  add(label: string | null, filePath: string): SnapshotRecord {
    const createdAt = new Date().toISOString()
    run(`INSERT INTO snapshots(label, path, created_at) VALUES(?, ?, ?)`, [
      label,
      filePath,
      createdAt
    ])
    const id = get<{ id: number }>('SELECT last_insert_rowid() AS id')?.id ?? 0
    return { id, label, path: filePath, createdAt }
  },

  list(): SnapshotRecord[] {
    return all<{ id: number; label: string | null; path: string; created_at: string }>(
      `SELECT id, label, path, created_at FROM snapshots ORDER BY id DESC`
    ).map((r) => ({ id: r.id, label: r.label, path: r.path, createdAt: r.created_at }))
  },

  get(id: number): SnapshotRecord | undefined {
    return get<SnapshotRecord>(`SELECT id, label, path, created_at FROM snapshots WHERE id = ?`, [
      id
    ])
  },

  remove(id: number): void {
    run(`DELETE FROM snapshots WHERE id = ?`, [id])
  }
}

export const logRepo = {
  add(level: LogLevel, module: string, message: string): void {
    run(`INSERT INTO activity_log(ts, level, module, message) VALUES(?, ?, ?, ?)`, [
      new Date().toISOString(),
      level,
      module,
      message
    ])
  },

  list(limit = 100): LogEntry[] {
    return all<{
      id: number
      ts: string
      level: string
      module: string
      message: string
    }>(`SELECT id, ts, level, module, message FROM activity_log ORDER BY id DESC LIMIT ?`, [limit]).map(
      (r) => ({
        id: r.id,
        ts: r.ts,
        level: r.level as LogLevel,
        module: r.module,
        message: r.message
      })
    )
  }
}