import { app } from 'electron'
import fs from 'node:fs'
import path from 'node:path'
import { getDatabasePath } from '../db/connection'
import { logger } from './logger'

/**
 * Database backup utilities.
 */
export function getBackupDirectory(): string {
  const backupDir = path.join(app.getPath('userData'), 'backups')
  if (!fs.existsSync(backupDir)) {
    fs.mkdirSync(backupDir, { recursive: true })
  }
  return backupDir
}

export function generateBackupFilename(): string {
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-')
  return `idlpos-backup-${timestamp}.db`
}

export function copyDatabaseToPath(destPath: string): { success: boolean; message?: string } {
  const sourcePath = getDatabasePath()
  try {
    fs.copyFileSync(sourcePath, destPath)
    logger.info(`Database backed up from ${sourcePath} to ${destPath}`)
    return { success: true }
  } catch (err) {
    logger.error('Database backup copy failed', err)
    return { success: false, message: 'Failed to copy database file' }
  }
}

export function restoreDatabaseFromPath(sourcePath: string): { success: boolean; message?: string } {
  const destPath = getDatabasePath()
  try {
    fs.copyFileSync(sourcePath, destPath)
    logger.info(`Database restored from ${sourcePath} to ${destPath}`)
    return { success: true }
  } catch (err) {
    logger.error('Database restore copy failed', err)
    return { success: false, message: 'Failed to restore database file' }
  }
}
