/**
 * Shared types between Electron main process and renderer.
 * These are used in IPC messages exposed through contextBridge.
 */

export interface ReceiptContent {
  storeName: string
  storeAddress?: string
  storePhone?: string
  invoiceNo: string
  date: string
  cashier: string
  customer?: string
  items: Array<{
    name: string
    qty: number
    unitPrice: number
    discount?: number
    lineTotal: number
  }>
  subtotal: number
  taxAmount: number
  taxRate: number
  taxName: string
  discount: number
  total: number
  paidAmount: number
  changeAmount: number
  paymentMethod: string
  header?: string
  footer?: string
}

export interface DialogFilter {
  name: string
  extensions: string[]
}

export interface OpenDialogOptions {
  title?: string
  defaultPath?: string
  buttonLabel?: string
  filters?: DialogFilter[]
  properties?: Array<'openFile' | 'openDirectory' | 'multiSelections' | 'showHiddenFiles'>
}

export interface SaveDialogOptions {
  title?: string
  defaultPath?: string
  buttonLabel?: string
  filters?: DialogFilter[]
}

export interface MessageDialogOptions {
  type?: 'none' | 'info' | 'error' | 'question' | 'warning'
  title?: string
  message: string
  detail?: string
  buttons?: string[]
  defaultId?: number
  cancelId?: number
}
