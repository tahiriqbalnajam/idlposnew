export interface AppSettings {
  storeName: string
  storeAddress: string
  storePhone: string
  storeLogo: string
  currency: string
  currencySymbol: string
  taxRate: number
  taxName: string
  receiptHeader: string
  receiptFooter: string
  lowStockThreshold: number
  invoicePrefix: string
  nextInvoiceNumber: number
  printerType: 'thermal' | 'pdf'
  printerPaperWidth: '58' | '80'
  loyaltyRate: number
  theme: 'dark' | 'light'
  defaultPrinterName: string
}
