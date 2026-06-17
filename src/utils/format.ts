import dayjs from 'dayjs'

/**
 * Format a number as Pakistani Rupees.
 */
export function formatCurrency(value: number, symbol = 'Rs.'): string {
  const formatted = value.toLocaleString('en-PK', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
  return `${symbol} ${formatted}`
}

export function formatAmountPlain(value: number): string {
  return Math.round(value).toLocaleString('en-PK')
}

/**
 * Format a number as quantity with up to 3 decimal places.
 */
export function formatQuantity(value: number): string {
  return value.toLocaleString('en-PK', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 3,
  })
}

/**
 * Format an ISO date string to a readable local date/time.
 */
export function formatDateTime(value: string | Date): string {
  return dayjs(value).format('DD/MM/YYYY hh:mm A')
}

/**
 * Format a date only.
 */
export function formatDate(value: string | Date): string {
  return dayjs(value).format('DD/MM/YYYY')
}

/**
 * Generate the next invoice number based on prefix and sequence.
 */
export function generateInvoiceNo(
  prefix: string,
  nextNumber: number,
  date = new Date()
): string {
  const datePart = dayjs(date).format('YYYYMMDD')
  const padded = String(nextNumber).padStart(4, '0')
  return `${prefix}-${datePart}-${padded}`
}
