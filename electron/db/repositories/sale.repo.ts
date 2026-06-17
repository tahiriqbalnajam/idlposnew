import { dbGet, dbQuery, dbRun, dbTransaction } from '../connection'
import type { Sale, SaleItem, Payment } from '../types'

export function getSaleById(id: number): Sale | undefined {
  return dbGet<Sale>('SELECT * FROM sales WHERE id = ?', [id])
}

export function getSaleByInvoice(invoiceNo: string): Sale | undefined {
  return dbGet<Sale>('SELECT * FROM sales WHERE invoice_no = ?', [invoiceNo])
}

export function getSales(options: {
  startDate?: string
  endDate?: string
  userId?: number
  customerId?: number
  status?: string
  limit?: number
  offset?: number
} = {}): Sale[] {
  const conditions: string[] = []
  const params: unknown[] = []

  if (options.startDate) {
    conditions.push('created_at >= ?')
    params.push(options.startDate)
  }
  if (options.endDate) {
    conditions.push('created_at <= ?')
    params.push(options.endDate)
  }
  if (options.userId) {
    conditions.push('user_id = ?')
    params.push(options.userId)
  }
  if (options.customerId) {
    conditions.push('customer_id = ?')
    params.push(options.customerId)
  }
  if (options.status) {
    conditions.push('status = ?')
    params.push(options.status)
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : ''
  const limitClause = options.limit !== undefined ? 'LIMIT ? OFFSET ?' : ''
  if (options.limit !== undefined) {
    params.push(options.limit, options.offset ?? 0)
  }

  return dbQuery<Sale>(`
    SELECT s.*, c.name as customer_name, u.name as cashier_name
    FROM sales s
    LEFT JOIN customers c ON s.customer_id = c.id
    LEFT JOIN users u ON s.user_id = u.id
    ${whereClause}
    ORDER BY s.created_at DESC
    ${limitClause}
  `, params)
}

export function getSaleItems(saleId: number): SaleItem[] {
  return dbQuery<SaleItem>('SELECT * FROM sale_items WHERE sale_id = ?', [saleId])
}

export function getSalePayments(saleId: number): Payment[] {
  return dbQuery<Payment>('SELECT * FROM payments WHERE sale_id = ?', [saleId])
}

export interface CreateSaleInput {
  invoice_no: string
  customer_id: number | null
  user_id: number
  shift_id: number | null
  subtotal: number
  tax_amount: number
  discount: number
  total: number
  paid_amount: number
  change_amount: number
  payment_method: string
  notes: string | null
  items: Array<Omit<SaleItem, 'id' | 'sale_id'>>
  payments?: Array<Omit<Payment, 'id' | 'sale_id'>>
}

export function createSale(input: CreateSaleInput): number {
  const saleResult = dbRun(
    `INSERT INTO sales
      (invoice_no, customer_id, user_id, shift_id, subtotal, tax_amount, discount, total,
       paid_amount, change_amount, payment_method, notes)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      input.invoice_no,
      input.customer_id,
      input.user_id,
      input.shift_id,
      input.subtotal,
      input.tax_amount,
      input.discount,
      input.total,
      input.paid_amount,
      input.change_amount,
      input.payment_method,
      input.notes,
    ]
  )
  const saleId = saleResult.lastID

  const insertItem = `INSERT INTO sale_items
    (sale_id, product_id, variant_id, product_name, sku, quantity, unit_price, discount, tax_rate, line_total)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`

  const itemQueries = input.items.map((item) => ({
    sql: insertItem,
    params: [
      saleId,
      item.product_id,
      item.variant_id ?? null,
      item.product_name,
      item.sku ?? null,
      item.quantity,
      item.unit_price,
      item.discount,
      item.tax_rate,
      item.line_total,
    ],
  }))

  const movementQueries = input.items.map((item) => ({
    sql: `INSERT INTO inventory_movements (product_id, variant_id, type, quantity, reference_id)
          VALUES (?, ?, 'sale', ?, ?)`,
    params: [item.product_id, item.variant_id ?? null, -item.quantity, saleId],
  }))

  const stockQueries = input.items.map((item) => ({
    sql: 'UPDATE products SET stock = stock - ? WHERE id = ?',
    params: [item.quantity, item.product_id],
  }))

  dbTransaction([...itemQueries, ...movementQueries, ...stockQueries])

  if (input.payments && input.payments.length > 0) {
    const insertPayment = 'INSERT INTO payments (sale_id, method, amount, reference) VALUES (?, ?, ?, ?)'
    const paymentQueries = input.payments.map((payment) => ({
      sql: insertPayment,
      params: [saleId, payment.method, payment.amount, payment.reference ?? null],
    }))
    dbTransaction(paymentQueries)
  }

  return saleId
}

export function updateSaleStatus(id: number, status: Sale['status']): void {
  dbRun('UPDATE sales SET status = ? WHERE id = ?', [status, id])
}
