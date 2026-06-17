import { contextBridge, ipcRenderer } from 'electron'
import type {
  ReceiptContent,
  OpenDialogOptions,
  SaveDialogOptions,
  MessageDialogOptions,
} from './types'

/**
 * Securely expose a minimal API to the renderer process.
 * No Node.js APIs are exposed directly; all calls route through ipcRenderer.invoke.
 */
contextBridge.exposeInMainWorld('electronAPI', {
  db: {
    query: (sql: string, params?: unknown[]) =>
      ipcRenderer.invoke('db:query', sql, params),
    get: (sql: string, params?: unknown[]) =>
      ipcRenderer.invoke('db:get', sql, params),
    run: (sql: string, params?: unknown[]) =>
      ipcRenderer.invoke('db:run', sql, params),
    transaction: (queries: Array<{ sql: string; params: unknown[] }>) =>
      ipcRenderer.invoke('db:transaction', queries),
    close: () => ipcRenderer.invoke('db:close'),
  },

  printer: {
    print: (content: ReceiptContent, printerName?: string) =>
      ipcRenderer.invoke('printer:print', content, printerName),
    test: () => ipcRenderer.invoke('printer:test'),
    list: () => ipcRenderer.invoke('printer:list'),
  },

  dialog: {
    openFile: (options: OpenDialogOptions) =>
      ipcRenderer.invoke('dialog:openFile', options),
    saveFile: (options: SaveDialogOptions) =>
      ipcRenderer.invoke('dialog:saveFile', options),
    message: (options: MessageDialogOptions) =>
      ipcRenderer.invoke('dialog:message', options),
  },

  auth: {
    login: (username: string, pin: string) =>
      ipcRenderer.invoke('auth:login', username, pin),
    changePin: (userId: number, currentPin: string, newPin: string) =>
      ipcRenderer.invoke('auth:changePin', userId, currentPin, newPin),
  },

  system: {
    getUserDataPath: () => ipcRenderer.invoke('system:getUserDataPath'),
    openExternal: (url: string) =>
      ipcRenderer.invoke('system:openExternal', url),
    showItemInFolder: (path: string) =>
      ipcRenderer.invoke('system:showItemInFolder', path),
    getVersion: () => ipcRenderer.invoke('system:getVersion'),
  },

  backup: {
    create: (targetPath?: string) => ipcRenderer.invoke('backup:create', targetPath),
    restore: (sourcePath: string) => ipcRenderer.invoke('backup:restore', sourcePath),
  },
})
