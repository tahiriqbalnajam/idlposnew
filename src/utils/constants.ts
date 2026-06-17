export const APP_NAME = 'IDLPOS'

export const USER_ROLES = ['admin', 'manager', 'cashier'] as const

export const PAYMENT_METHODS = [
  'cash',
  'card',
  'jazzcash',
  'easypaisa',
  'udhar',
  'split',
] as const

export const INVENTORY_MOVEMENT_TYPES = [
  'purchase',
  'sale',
  'return',
  'adjustment',
  'damage',
  'transfer',
] as const

export const SALE_STATUSES = [
  'completed',
  'returned',
  'partially_returned',
  'cancelled',
] as const

export const DEFAULT_SETTINGS = {
  storeName: 'My Store',
  storeAddress: '',
  storePhone: '',
  storeLogo: '',
  currency: 'PKR',
  currencySymbol: 'Rs.',
  taxRate: 0,
  taxName: 'GST',
  receiptHeader: 'Thank you for shopping!',
  receiptFooter: 'Please come again',
  lowStockThreshold: 10,
  invoicePrefix: 'INV',
  nextInvoiceNumber: 1,
  printerType: 'thermal',
  printerPaperWidth: '80',
  loyaltyRate: 0.01,
  theme: 'dark',
  defaultPrinterName: '',
} as const
