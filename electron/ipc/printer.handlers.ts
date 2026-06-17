import { ipcMain, webContents } from 'electron'
import type { ReceiptContent } from '../types'

/**
 * Printer IPC handlers.
 *
 * Supports:
 *   - Direct system printing when a default printer is configured.
 *   - Silent PDF printing to a hidden window for receipt layout.
 *   - Listing available system printers.
 */
export function registerPrinterHandlers(): void {
  ipcMain.handle(
    'printer:print',
    async (_event, content: ReceiptContent, printerName?: string) => {
      try {
        const sender = webContents.fromId(_event.sender.id)
        if (!sender) {
          return { success: false, message: 'Unable to access sender window' }
        }

        const printers = (await sender.getPrintersAsync()) as Array<{ name: string; isDefault: boolean }>

        const target = printerName
          ? printers.find((p: { name: string }) => p.name === printerName)
          : printers.find((p: { isDefault: boolean }) => p.isDefault)

        if (!target && printerName) {
          return {
            success: false,
            message: `Printer "${printerName}" not found`,
          }
        }

        // Open a hidden BrowserWindow, render the receipt HTML, and print.
        const { BrowserWindow } = await import('electron')
        const printWindow = new BrowserWindow({
          show: false,
          webPreferences: {
            contextIsolation: true,
            nodeIntegration: false,
          },
        })

        const html = buildReceiptHtml(content)
        await printWindow.loadURL(
          `data:text/html;charset=utf-8,${encodeURIComponent(html)}`
        )

        const printResult = await new Promise((resolve) => {
          printWindow.webContents.print(
            {
              silent: true,
              printBackground: false,
              deviceName: target?.name,
              margins: { marginType: 'none' },
            },
            (success, failureReason) => {
              printWindow.close()
              resolve({ success, failureReason })
            }
          )
        })

        const result = printResult as { success: boolean; failureReason?: string }
        if (!result.success) {
          return {
            success: false,
            message: result.failureReason || 'Print failed',
          }
        }

        return { success: true }
      } catch (err) {
        console.error('[Printer:print] error:', err)
        return {
          success: false,
          message: err instanceof Error ? err.message : 'Printing failed',
        }
      }
    }
  )

  ipcMain.handle('printer:test', async () => {
    return { success: false, message: 'Use system printer with default printer setting' }
  })

  ipcMain.handle('printer:list', async (_event) => {
    try {
      const dummyWindow = new (await import('electron')).BrowserWindow({
        show: false,
        webPreferences: { contextIsolation: true },
      })
      const printers = await dummyWindow.webContents.getPrintersAsync()
      dummyWindow.close()
      return printers.map((p) => p.name)
    } catch (err) {
      console.error('[Printer:list] error:', err)
      return []
    }
  })
}

function buildReceiptHtml(content: ReceiptContent): string {
  const itemDiscountTotal = content.items.reduce(
    (sum, item) => sum + (item.discount ?? 0) * item.qty,
    0
  )

  const itemRows = content.items
    .map(
      (item) => `
        <tr>
          <td style="text-align:left;padding:4px 0;">${escapeHtml(item.name)}</td>
          <td style="text-align:center;padding:4px 0;">${item.qty}</td>
          <td style="text-align:center;padding:4px 0;">${item.discount ? '-' + formatAmountPlain(item.discount) : '-'}</td>
          <td style="text-align:right;padding:4px 0;">${formatAmountPlain(item.lineTotal)}</td>
        </tr>
      `
    )
    .join('')

  return `
    <html>
      <head>
        <style>
          body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; margin: 0; padding: 16px; color: #000; background: #fff; }
          .receipt { max-width: 320px; margin: 0 auto; }
          .center { text-align: center; }
          .line { display: flex; justify-content: space-between; padding: 4px 0; }
          .total { font-weight: 700; border-top: 1px dashed #000; margin-top: 8px; padding-top: 8px; }
          table { width: 100%; border-collapse: collapse; margin-top: 8px; }
          th { text-align: left; border-bottom: 1px dashed #000; }
          .footer { margin-top: 16px; text-align: center; font-size: 0.9rem; }
        </style>
      </head>
      <body>
        <div class="receipt">
          <div class="center" style="font-weight:700;font-size:1.2rem;">${escapeHtml(content.storeName)}</div>
          <div class="center">${escapeHtml(content.storeAddress ?? '')}</div>
          <div class="center">${escapeHtml(content.storePhone ?? '')}</div>
          <div class="center" style="margin-top:8px;font-size:0.9rem;">${escapeHtml(content.header ?? '')}</div>
          <hr />
          <div class="line"><span>Invoice</span><span>${escapeHtml(content.invoiceNo)}</span></div>
          <div class="line"><span>Date</span><span>${escapeHtml(content.date)}</span></div>
          <div class="line"><span>Cashier</span><span>${escapeHtml(content.cashier)}</span></div>
          ${content.customer ? `<div class="line"><span>Customer</span><span>${escapeHtml(content.customer)}</span></div>` : ''}
          <table>
            <thead><tr><th>Item</th><th>Qty</th><th style="text-align:center">Disc</th><th style="text-align:right">Total</th></tr></thead>
            <tbody>${itemRows}</tbody>
          </table>
          <div class="line total"><span>Subtotal</span><span>${formatAmountPlain(content.subtotal)}</span></div>
          ${itemDiscountTotal > 0 ? `<div class="line"><span>Item Discount</span><span>-${formatAmountPlain(itemDiscountTotal)}</span></div>` : ''}
          ${content.discount > 0 ? `<div class="line"><span>Order Discount</span><span>-${formatAmountPlain(content.discount)}</span></div>` : ''}
          <div class="line"><span>Tax</span><span>${formatAmountPlain(content.taxAmount)}</span></div>
          <div class="line total"><span>Total</span><span>${formatAmountPlain(content.total)}</span></div>
          <div class="line"><span>Paid</span><span>${formatAmountPlain(content.paidAmount)}</span></div>
          ${content.changeAmount > 0 ? `<div class="line"><span>Change</span><span>${formatAmountPlain(content.changeAmount)}</span></div>` : ''}
          <div class="line"><span>Method</span><span>${escapeHtml(content.paymentMethod)}</span></div>
          <div class="footer">${escapeHtml(content.footer ?? '')}</div>
        </div>
      </body>
    </html>
  `
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;')
}

function formatAmountPlain(value: number): string {
  return Math.round(value).toLocaleString('en-PK')
}
