
import { defineStore } from 'pinia'
import { useSettingsStore } from './settings'
import { useAuthStore } from './auth'
import { formatDateTime } from '@/utils/format'
import type { CartItem } from '@/types'

export interface ReceiptPayload {
  invoiceNo: string
  items: CartItem[]
  subtotal: number
  taxAmount: number
  taxRate: number
  taxName: string
  discount: number
  total: number
  paidAmount: number
  changeAmount: number
  paymentMethod: string
  customerName?: string
}

export const usePrinterStore = defineStore('printer', () => {
  const settings = useSettingsStore()
  const auth = useAuthStore()

  function buildReceiptContent(payload: ReceiptPayload) {
    return {
      storeName: settings.settings.storeName,
      storeAddress: settings.settings.storeAddress,
      storePhone: settings.settings.storePhone,
      invoiceNo: payload.invoiceNo,
      date: formatDateTime(new Date()),
      cashier: auth.user?.name ?? '',
      customer: payload.customerName,
      items: payload.items.map((item) => ({
        name: item.productName,
        qty: item.quantity,
        unitPrice: item.unitPrice,
        discount: item.discount,
        lineTotal: item.lineTotal,
      })),
      subtotal: payload.subtotal,
      taxAmount: payload.taxAmount,
      taxRate: payload.taxRate,
      taxName: payload.taxName,
      discount: payload.discount,
      total: payload.total,
      paidAmount: payload.paidAmount,
      changeAmount: payload.changeAmount,
      paymentMethod: payload.paymentMethod,
      header: settings.settings.receiptHeader,
      footer: settings.settings.receiptFooter,
    }
  }

  async function printReceipt(
    payload: ReceiptPayload,
    printerName?: string
  ): Promise<{ success: boolean; message?: string }> {
    try {
      const content = buildReceiptContent(payload)
      return await window.electronAPI.printer.print(content, printerName)
    } catch (err) {
      console.error('printReceipt error:', err)
      return { success: false, message: 'Printing failed' }
    }
  }

  async function testPrint(): Promise<{ success: boolean; message?: string }> {
    try {
      const result = await window.electronAPI.printer.test()
      if (typeof result === 'boolean') {
        return { success: result }
      }
      return result as { success: boolean; message?: string }
    } catch (err) {
      console.error('testPrint error:', err)
      return { success: false, message: 'Printer test failed' }
    }
  }

  return {
    buildReceiptContent,
    printReceipt,
    testPrint,
  }
})
