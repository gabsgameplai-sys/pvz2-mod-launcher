import { all, run } from './database'

/** Cria as tabelas iniciais e aplica migrações idempotentes. */
export function runMigrations(): void {
  run(`CREATE TABLE IF NOT EXISTS settings (
    key   TEXT PRIMARY KEY,
    value TEXT NOT NULL
  )`)

  run(`CREATE TABLE IF NOT EXISTS gardenless (
    id         INTEGER PRIMARY KEY CHECK (id = 1),
    path       TEXT,
    version    TEXT,
    data_dir   TEXT,
    valid      INTEGER NOT NULL DEFAULT 0,
    checked_at TEXT
  )`)
  ensureColumn('gardenless', 'raw_path', 'TEXT')
  ensureColumn('gardenless', 'sha256', 'TEXT')
  ensureColumn('gardenless', 'expected_sha256', 'TEXT')

  run(`CREATE TABLE IF NOT EXISTS gardenless_versions (
    version     TEXT NOT NULL,
    path        TEXT,
    sha256      TEXT,
    imported_at TEXT NOT NULL,
    active      INTEGER NOT NULL DEFAULT 0
  )`)

  run(`CREATE TABLE IF NOT EXISTS mods (
    uuid         TEXT PRIMARY KEY,
    name         TEXT NOT NULL,
    version      TEXT NOT NULL,
    author       TEXT,
    installed    INTEGER NOT NULL DEFAULT 0,
    path         TEXT,
    installed_at TEXT
  )`)
  ensureColumn('mods', 'description', 'TEXT')
  ensureColumn('mods', 'raw_path', 'TEXT')
  ensureColumn('mods', 'extracted_path', 'TEXT')
  ensureColumn('mods', 'installed_path', 'TEXT')
  ensureColumn('mods', 'pack_path', 'TEXT')
  ensureColumn('mods', 'active_version', 'TEXT')
  ensureColumn('mods', 'meta', 'TEXT')

  run(`CREATE TABLE IF NOT EXISTS mod_versions (
    uuid        TEXT NOT NULL,
    version     TEXT NOT NULL,
    path        TEXT,
    imported_at TEXT NOT NULL,
    active      INTEGER NOT NULL DEFAULT 0
  )`)

  run(`CREATE TABLE IF NOT EXISTS backups (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    mod_uuid   TEXT NOT NULL,
    version    TEXT,
    kind       TEXT NOT NULL,
    path       TEXT NOT NULL,
    target     TEXT,
    reason     TEXT,
    created_at TEXT NOT NULL
  )`)

  run(`CREATE TABLE IF NOT EXISTS profiles (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    name       TEXT UNIQUE NOT NULL,
    is_active  INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL
  )`)

  run(`CREATE TABLE IF NOT EXISTS profile_mods (
    profile_id INTEGER NOT NULL,
    uuid       TEXT NOT NULL,
    enabled    INTEGER NOT NULL DEFAULT 1,
    PRIMARY KEY (profile_id, uuid)
  )`)

  run(`CREATE TABLE IF NOT EXISTS test_runs (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    profile_id INTEGER NOT NULL,
    ts         TEXT NOT NULL,
    ok         INTEGER NOT NULL,
    summary    TEXT NOT NULL,
    details    TEXT
  )`)

  run(`CREATE TABLE IF NOT EXISTS activity_log (
    id      INTEGER PRIMARY KEY AUTOINCREMENT,
    ts      TEXT NOT NULL,
    level   TEXT NOT NULL,
    module  TEXT NOT NULL,
    message TEXT NOT NULL
  )`)

  run(`CREATE TABLE IF NOT EXISTS community_mods (
    id         TEXT PRIMARY KEY,
    name       TEXT NOT NULL,
    summary    TEXT,
    author     TEXT,
    source     TEXT NOT NULL DEFAULT 'local',
    url        TEXT,
    downloads  INTEGER NOT NULL DEFAULT 0,
    followers  INTEGER NOT NULL DEFAULT 0,
    tags       TEXT,
    versions   TEXT,
    featured   INTEGER NOT NULL DEFAULT 0,
    updated_at TEXT,
    created_at TEXT NOT NULL
  )`)

  run(`CREATE TABLE IF NOT EXISTS community_reviews (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    mod_id     TEXT NOT NULL,
    author     TEXT NOT NULL,
    rating     INTEGER NOT NULL,
    body       TEXT,
    created_at TEXT NOT NULL
  )`)

  run(`CREATE TABLE IF NOT EXISTS snapshots (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    label      TEXT,
    path       TEXT NOT NULL,
    created_at TEXT NOT NULL
  )`)
}

/** Adiciona uma coluna se ela ainda não existir (SQLite não suporta ADD COLUMN IF NOT EXISTS). */
function ensureColumn(table: string, column: string, definition: string): void {
  const cols = all<{ name: string }>(`PRAGMA table_info(${table})`)
  if (!cols.some((c) => c.name === column)) {
    run(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`)
  }
}