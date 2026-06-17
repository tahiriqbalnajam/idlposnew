import { defineStore } from 'pinia'
import { ref, computed, watch } from 'vue'
import { useDatabase } from '@/composables/useDatabase'
import type { AppSettings } from '@/types'
import { DEFAULT_SETTINGS } from '@/utils/constants'

export const useSettingsStore = defineStore('settings', () => {
  const db = useDatabase()

  const settings = ref<AppSettings>({ ...DEFAULT_SETTINGS })
  const loaded = ref(false)

  const currencySymbol = computed(() => settings.value.currencySymbol)
  const taxRate = computed(() => settings.value.taxRate)
  const theme = computed(() => settings.value.theme)

  function applyTheme(newTheme: 'dark' | 'light') {
    if (newTheme === 'light') {
      document.documentElement.classList.remove('dark')
      localStorage.setItem('idlpos-theme', 'light')
    } else {
      document.documentElement.classList.add('dark')
      localStorage.setItem('idlpos-theme', 'dark')
    }
  }

  watch(
    () => settings.value.theme,
    (newTheme) => {
      applyTheme(newTheme)
    }
  )

  function mapRowToSettings(rows: Array<{ key: string; value: string | null }>): AppSettings {
    const map: Record<string, string | null> = {}
    for (const row of rows) {
      map[row.key] = row.value
    }

    return {
      storeName: map.store_name ?? DEFAULT_SETTINGS.storeName,
      storeAddress: map.store_address ?? DEFAULT_SETTINGS.storeAddress,
      storePhone: map.store_phone ?? DEFAULT_SETTINGS.storePhone,
      storeLogo: map.store_logo ?? DEFAULT_SETTINGS.storeLogo,
      currency: map.currency ?? DEFAULT_SETTINGS.currency,
      currencySymbol: map.currency_symbol ?? DEFAULT_SETTINGS.currencySymbol,
      taxRate: Number(map.tax_rate ?? DEFAULT_SETTINGS.taxRate),
      taxName: map.tax_name ?? DEFAULT_SETTINGS.taxName,
      receiptHeader: map.receipt_header ?? DEFAULT_SETTINGS.receiptHeader,
      receiptFooter: map.receipt_footer ?? DEFAULT_SETTINGS.receiptFooter,
      lowStockThreshold: Number(map.low_stock_threshold ?? DEFAULT_SETTINGS.lowStockThreshold),
      invoicePrefix: map.invoice_prefix ?? DEFAULT_SETTINGS.invoicePrefix,
      nextInvoiceNumber: Number(map.next_invoice_number ?? DEFAULT_SETTINGS.nextInvoiceNumber),
      printerType: (map.printer_type as AppSettings['printerType']) ?? DEFAULT_SETTINGS.printerType,
      printerPaperWidth: (map.printer_paper_width as AppSettings['printerPaperWidth']) ?? DEFAULT_SETTINGS.printerPaperWidth,
      loyaltyRate: Number(map.loyalty_rate ?? DEFAULT_SETTINGS.loyaltyRate),
      theme: (map.theme as AppSettings['theme']) ?? DEFAULT_SETTINGS.theme,
      defaultPrinterName: map.default_printer_name ?? DEFAULT_SETTINGS.defaultPrinterName,
    }
  }

  async function loadSettings(): Promise<void> {
    const rows = await db.query<{ key: string; value: string | null }>('SELECT key, value FROM settings')
    settings.value = mapRowToSettings(rows)
    applyTheme(settings.value.theme)
    loaded.value = true
  }

  async function saveSettings(patch: Partial<AppSettings>): Promise<void> {
    const keyMap: Partial<Record<keyof AppSettings, string>> = {
      storeName: 'store_name',
      storeAddress: 'store_address',
      storePhone: 'store_phone',
      storeLogo: 'store_logo',
      currency: 'currency',
      currencySymbol: 'currency_symbol',
      taxRate: 'tax_rate',
      taxName: 'tax_name',
      receiptHeader: 'receipt_header',
      receiptFooter: 'receipt_footer',
      lowStockThreshold: 'low_stock_threshold',
      invoicePrefix: 'invoice_prefix',
      nextInvoiceNumber: 'next_invoice_number',
      printerType: 'printer_type',
      printerPaperWidth: 'printer_paper_width',
      loyaltyRate: 'loyalty_rate',
      theme: 'theme',
      defaultPrinterName: 'default_printer_name',
    }

    const updates: Array<{ sql: string; params: unknown[] }> = []
    for (const [frontendKey, dbKey] of Object.entries(keyMap)) {
      if (patch[frontendKey as keyof AppSettings] !== undefined) {
        updates.push({
          sql: 'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = CURRENT_TIMESTAMP',
          params: [dbKey, String(patch[frontendKey as keyof AppSettings])],
        })
      }
    }

    if (updates.length > 0) {
      await db.transaction(updates)
      settings.value = { ...settings.value, ...patch }
    }
  }

  async function getNextInvoiceNumber(): Promise<number> {
    const next = settings.value.nextInvoiceNumber
    await saveSettings({ nextInvoiceNumber: next + 1 })
    return next
  }

  return {
    settings,
    loaded,
    currencySymbol,
    taxRate,
    theme,
    loadSettings,
    saveSettings,
    getNextInvoiceNumber,
  }
})
