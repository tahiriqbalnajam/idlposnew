import { ipcMain, dialog, BrowserWindow } from 'electron'
import type { OpenDialogOptions, SaveDialogOptions, MessageDialogOptions } from '../types'

/**
 * Native dialog IPC handlers.
 * Phase 1: basic file open/save/message wrappers.
 */
export function registerDialogHandlers(): void {
  ipcMain.handle(
    'dialog:openFile',
    async (event, options: OpenDialogOptions) => {
      const win = BrowserWindow.fromWebContents(event.sender)
      const dialogOptions = {
        title: options.title,
        defaultPath: options.defaultPath,
        buttonLabel: options.buttonLabel,
        filters: options.filters,
        properties: options.properties ?? ['openFile'],
      }
      const result = win
        ? await dialog.showOpenDialog(win, dialogOptions)
        : await dialog.showOpenDialog(dialogOptions)

      if (result.canceled || result.filePaths.length === 0) {
        return null
      }

      return options.properties?.includes('multiSelections')
        ? result.filePaths
        : result.filePaths[0]
    }
  )

  ipcMain.handle(
    'dialog:saveFile',
    async (event, options: SaveDialogOptions) => {
      const win = BrowserWindow.fromWebContents(event.sender)
      const dialogOptions = {
        title: options.title,
        defaultPath: options.defaultPath,
        buttonLabel: options.buttonLabel,
        filters: options.filters,
      }
      const result = win
        ? await dialog.showSaveDialog(win, dialogOptions)
        : await dialog.showSaveDialog(dialogOptions)

      if (result.canceled || !result.filePath) {
        return null
      }

      return result.filePath
    }
  )

  ipcMain.handle(
    'dialog:message',
    async (event, options: MessageDialogOptions) => {
      const win = BrowserWindow.fromWebContents(event.sender)
      const dialogOptions = {
        type: options.type ?? 'info',
        title: options.title,
        message: options.message,
        detail: options.detail,
        buttons: options.buttons,
        defaultId: options.defaultId,
        cancelId: options.cancelId,
      }
      const result = win
        ? await dialog.showMessageBox(win, dialogOptions)
        : await dialog.showMessageBox(dialogOptions)

      return result.response
    }
  )
}
