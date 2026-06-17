import { ElMessage, ElMessageBox } from 'element-plus'

export interface BackupResult {
  success: boolean
  path?: string
  message?: string
}

export function useBackup() {
  async function createBackup(targetPath?: string): Promise<BackupResult> {
    try {
      const result = await window.electronAPI.backup.create(targetPath)
      if (result.success) {
        ElMessage.success('Backup created successfully')
      } else {
        ElMessage.error(result.message || 'Backup failed')
      }
      return { ...result, path: targetPath }
    } catch (err) {
      console.error(err)
      ElMessage.error('Backup failed')
      return { success: false, message: 'Backup failed' }
    }
  }

  async function restoreBackup(sourcePath: string): Promise<BackupResult> {
    try {
      await ElMessageBox.confirm(
        'Restore will replace all current data. Continue?',
        'Confirm Restore',
        { confirmButtonText: 'Restore', cancelButtonText: 'Cancel', type: 'warning' }
      )
      const result = await window.electronAPI.backup.restore(sourcePath)
      if (result.success) {
        ElMessage.success('Database restored. Restart the app to finish.')
      } else {
        ElMessage.error(result.message || 'Restore failed')
      }
      return { ...result, path: sourcePath }
    } catch (err) {
      if (err !== 'cancel') {
        console.error(err)
        ElMessage.error('Restore failed')
      }
      return { success: false, message: 'Restore failed' }
    }
  }

  return { createBackup, restoreBackup }
}
