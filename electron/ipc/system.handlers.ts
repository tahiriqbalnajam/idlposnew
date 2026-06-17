import { ipcMain, app, shell } from 'electron'

/**
 * System IPC handlers for app info and OS integration.
 */
export function registerSystemHandlers(): void {
  ipcMain.handle('system:getUserDataPath', () => {
    return app.getPath('userData')
  })

  ipcMain.handle('system:openExternal', async (_event, url: string) => {
    await shell.openExternal(url)
  })

  ipcMain.handle('system:showItemInFolder', async (_event, path: string) => {
    shell.showItemInFolder(path)
  })

  ipcMain.handle('system:getVersion', () => {
    return app.getVersion()
  })
}
