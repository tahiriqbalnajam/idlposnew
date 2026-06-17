import { app, BrowserWindow } from 'electron'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { registerIpcHandlers } from './ipc'
import { logger } from './utils/logger'

// ESM replacement for __dirname so path resolution works in packaged builds.
const __dirname = path.dirname(fileURLToPath(import.meta.url))

// Keep a global reference to prevent GC from destroying the window.
let mainWindow: BrowserWindow | null = null

function createWindow(): void {
  mainWindow = new BrowserWindow({
    width: 1366,
    height: 768,
    minWidth: 1024,
    minHeight: 600,
    title: 'IDLPOS',
    show: false,
    autoHideMenuBar: true,
    webPreferences: {
      // Security: keep renderer isolated from Node.js
      contextIsolation: true,
      nodeIntegration: false,
      // Required for better-sqlite3 in the main process
      sandbox: false,
      preload: path.join(__dirname, '../preload/preload.cjs'),
    },
  })

  // Load the renderer entry based on environment.
  if (process.env.VITE_DEV_SERVER_URL) {
    mainWindow
      .loadURL(process.env.VITE_DEV_SERVER_URL)
      .catch((err) => logger.error('Failed to load dev server', err))
    mainWindow.webContents.openDevTools()
  } else {
    mainWindow
      .loadFile(path.join(__dirname, '../../dist/index.html'))
      .catch((err) => logger.error('Failed to load production build', err))
  }

  mainWindow.once('ready-to-show', () => {
    mainWindow?.show()
  })

  mainWindow.on('closed', () => {
    mainWindow = null
  })
}

app.whenReady().then(() => {
  registerIpcHandlers()
  createWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow()
    }
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})

app.on('before-quit', () => {
  logger.info('Application shutting down')
})
