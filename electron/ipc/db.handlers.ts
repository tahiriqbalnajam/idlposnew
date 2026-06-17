import { ipcMain } from 'electron'
import {
  dbQuery,
  dbGet,
  dbRun,
  dbTransaction,
  closeDatabase,
} from '../db/connection'
import { logger } from '../utils/logger'

/**
 * Database IPC handlers.
 * Exposes a safe subset of better-sqlite3 operations to the renderer.
 */
export function registerDbHandlers(): void {
  ipcMain.handle('db:query', async (_event, sql: string, params?: unknown[]) => {
    try {
      return dbQuery(sql, params)
    } catch (err) {
      logger.error('db:query error', { sql, params, err })
      throw err
    }
  })

  ipcMain.handle('db:get', async (_event, sql: string, params?: unknown[]) => {
    try {
      return dbGet(sql, params)
    } catch (err) {
      logger.error('db:get error', { sql, params, err })
      throw err
    }
  })

  ipcMain.handle(
    'db:run',
    async (_event, sql: string, params?: unknown[]) => {
      try {
        return dbRun(sql, params)
      } catch (err) {
        logger.error('db:run error', { sql, params, err })
        throw err
      }
    }
  )

  ipcMain.handle(
    'db:transaction',
    async (
      _event,
      queries: Array<{ sql: string; params: unknown[] }>
    ) => {
      try {
        return dbTransaction(queries)
      } catch (err) {
        logger.error('db:transaction error', { queries, err })
        throw err
      }
    }
  )

  // Development/lifecycle helper to close the DB cleanly before quit.
  ipcMain.handle('db:close', async () => {
    closeDatabase()
  })
}
