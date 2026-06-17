import { registerDbHandlers } from './db.handlers'
import { registerAuthHandlers } from './auth.handlers'
import { registerPrinterHandlers } from './printer.handlers'
import { registerDialogHandlers } from './dialog.handlers'
import { registerSystemHandlers } from './system.handlers'
import { registerBackupHandlers } from './backup.handlers'

/**
 * Register all IPC handlers in one place.
 * Called from main.ts when the app is ready.
 */
export function registerIpcHandlers(): void {
  registerDbHandlers()
  registerAuthHandlers()
  registerPrinterHandlers()
  registerDialogHandlers()
  registerSystemHandlers()
  registerBackupHandlers()
}
