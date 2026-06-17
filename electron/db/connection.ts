import Database from 'better-sqlite3'
import { app } from 'electron'
import fs from 'node:fs'
import path from 'node:path'
import { logger } from '../utils/logger'
import { runMigrations } from './migrations/runner'

let db: Database.Database | null = null

/**
 * Returns the path to the SQLite database file.
 * In production it lives in the app's userData directory so it persists
 * across updates and is writable in packaged builds.
 */
export function getDatabasePath(): string {
  const userDataPath = app.getPath('userData')
  const dbDir = path.join(userDataPath, 'data')

  if (!fs.existsSync(dbDir)) {
    fs.mkdirSync(dbDir, { recursive: true })
  }

  return path.join(dbDir, 'idlpos.db')
}

/**
 * Get or create the singleton better-sqlite3 connection.
 * Enables WAL mode for better concurrent read/write performance and
 * foreign keys for referential integrity.
 */
export function getDatabase(): Database.Database {
  if (db) {
    return db
  }

  const dbPath = getDatabasePath()
  logger.info(`Opening database at ${dbPath}`)

  try {
    db = new Database(dbPath)

    // Performance and integrity settings required by the schema spec.
    db.pragma('journal_mode = WAL')
    db.pragma('foreign_keys = ON')

    // Sensible defaults for a desktop POS: synchronous writes, normal cache.
    db.pragma('synchronous = NORMAL')

    runMigrations(db)

    return db
  } catch (err) {
    logger.error('Failed to open database', err)
    throw err
  }
}

/**
 * Close the database connection gracefully.
 * Called before the app quits to ensure WAL files are checkpointed.
 */
export function closeDatabase(): void {
  if (db) {
    try {
      db.pragma('wal_checkpoint(TRUNCATE)')
      db.close()
      logger.info('Database closed')
    } catch (err) {
      logger.error('Error closing database', err)
    } finally {
      db = null
    }
  }
}

/**
 * Type-safe helper to prepare and run a SELECT that returns multiple rows.
 */
export function dbQuery<T = unknown>(
  sql: string,
  params?: Record<string, unknown> | unknown[]
): T[] {
  const database = getDatabase()
  const stmt = database.prepare(sql)
  return params !== undefined ? (stmt.all(params) as T[]) : (stmt.all() as T[])
}

/**
 * Type-safe helper to prepare and run a SELECT that returns one row or undefined.
 */
export function dbGet<T = unknown>(
  sql: string,
  params?: Record<string, unknown> | unknown[]
): T | undefined {
  const database = getDatabase()
  const stmt = database.prepare(sql)
  return params !== undefined ? (stmt.get(params) as T | undefined) : (stmt.get() as T | undefined)
}

/**
 * Type-safe helper to run an INSERT/UPDATE/DELETE and return { lastID, changes }.
 */
export function dbRun(
  sql: string,
  params?: Record<string, unknown> | unknown[]
): { lastID: number; changes: number } {
  const database = getDatabase()
  const stmt = database.prepare(sql)
  const result =
    params !== undefined ? stmt.run(params) : stmt.run()
  return {
    lastID: Number(result.lastInsertRowid),
    changes: result.changes,
  }
}

/**
 * Run multiple statements inside a single transaction.
 * If any statement fails, the entire transaction is rolled back atomically.
 */
export function dbTransaction<T = unknown>(
  queries: Array<{ sql: string; params?: Record<string, unknown> | unknown[] }>
): T[] {
  const database = getDatabase()
  const results: T[] = []

  const transactionFn = database.transaction((statements: typeof queries) => {
    for (const { sql, params } of statements) {
      const stmt = database.prepare(sql)
      const result = params !== undefined ? stmt.run(params) : stmt.run()
      results.push({
        lastID: Number(result.lastInsertRowid),
        changes: result.changes,
      } as unknown as T)
    }
  })

  transactionFn(queries)
  return results
}
