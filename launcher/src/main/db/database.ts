import fs from 'node:fs'
import path from 'node:path'
import { app } from 'electron'
import initSqlJs, { type Database, type SqlJsStatic, type SqlValue } from 'sql.js'
import { runMigrations } from './migrations'

let SQL: SqlJsStatic
let db: Database
let dbPath = ''
let saveTimer: NodeJS.Timeout | null = null

export async function initDatabase(): Promise<void> {
  const wasmPath = require.resolve('sql.js/dist/sql-wasm.wasm')
  SQL = await initSqlJs({ locateFile: () => wasmPath })

  dbPath = path.join(app.getPath('userData'), 'launcher.db')
  if (fs.existsSync(dbPath)) {
    db = new SQL.Database(fs.readFileSync(dbPath))
  } else {
    db = new SQL.Database()
  }

  runMigrations()
  scheduleSave()
}

export function run(sql: string, params: SqlValue[] = []): void {
  db.run(sql, params)
  scheduleSave()
}

export function all<T>(sql: string, params: SqlValue[] = []): T[] {
  const stmt = db.prepare(sql)
  try {
    stmt.bind(params)
    const rows: T[] = []
    while (stmt.step()) rows.push(stmt.getAsObject() as T)
    return rows
  } finally {
    stmt.free()
  }
}

export function get<T>(sql: string, params: SqlValue[] = []): T | undefined {
  return all<T>(sql, params)[0]
}

function scheduleSave(): void {
  if (saveTimer) clearTimeout(saveTimer)
  saveTimer = setTimeout(saveNow, 200)
}

export function saveNow(): void {
  if (saveTimer) {
    clearTimeout(saveTimer)
    saveTimer = null
  }
  if (!db) return
  const data = db.export()
  fs.writeFileSync(dbPath, Buffer.from(data))
}

export function closeDatabase(): void {
  saveNow()
  db?.close()
}

/** Caminho do arquivo do banco (para snapshot/recuperação). */
export function getDatabasePath(): string {
  return dbPath
}