import { ipcMain } from 'electron'
import path from 'node:path'
import {
  copyDatabaseToPath,
  restoreDatabaseFromPath,
  generateBackupFilename,
  getBackupDirectory,
} from '../utils/backup'
import { closeDatabase } from '../db/connection'

/**
 * Backup/restore IPC handlers.
 * VACUUM INTO creates a snapshot. Restore uses a file picker + copy, then
 * closes the current DB so the app can reopen it on next start.
 */
export function registerBackupHandlers(): void {
  ipcMain.handle('backup:create', async (_event, targetPath?: string) => {
    const destPath = targetPath ?? path.join(getBackupDirectory(), generateBackupFilename())
    return copyDatabaseToPath(destPath)
  })

  ipcMain.handle('backup:restore', async (_event, sourcePath: string) => {
    const result = restoreDatabaseFromPath(sourcePath)
    if (result.success) {
      // Close DB so the app reopens the restored file on next access.
      closeDatabase()
    }
    return result
  })
}
