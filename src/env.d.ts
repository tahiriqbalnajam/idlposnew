/// <reference types="vite/client" />

import type {
  ReceiptContent,
  OpenDialogOptions,
  SaveDialogOptions,
  MessageDialogOptions,
} from '../electron/types'

declare global {
  interface Window {
    electronAPI: {
      db: {
        query: (sql: string, params?: unknown[]) => Promise<unknown[]>
        get: (sql: string, params?: unknown[]) => Promise<unknown>
        run: (
          sql: string,
          params?: unknown[]
        ) => Promise<{ lastID: number; changes: number }>
        transaction: (
          queries: Array<{ sql: string; params: unknown[] }>
        ) => Promise<unknown>
        close: () => Promise<void>
      }
      printer: {
        print: (content: ReceiptContent, printerName?: string) => Promise<{ success: boolean; error?: string }>
        test: () => Promise<boolean>
        list: () => Promise<string[]>
      }
      auth: {
        login: (username: string, pin: string) => Promise<{
          success: boolean
          user?: { id: number; username: string; name: string; role: string; permissions: string | null }
          message?: string
        }>
        changePin: (
          userId: number,
          currentPin: string,
          newPin: string
        ) => Promise<{ success: boolean; message?: string }>
      }

      dialog: {
        openFile: (options: OpenDialogOptions) => Promise<string | string[] | null>
        saveFile: (options: SaveDialogOptions) => Promise<string | null>
        message: (options: MessageDialogOptions) => Promise<number>
      }
      system: {
        getUserDataPath: () => Promise<string>
        openExternal: (url: string) => Promise<void>
        showItemInFolder: (path: string) => Promise<void>
        getVersion: () => Promise<string>
      }
      backup: {
        create: (targetPath?: string) => Promise<{ success: boolean; message?: string }>
        restore: (sourcePath: string) => Promise<{ success: boolean; message?: string }>
      }
    }
  }
}

export {}
