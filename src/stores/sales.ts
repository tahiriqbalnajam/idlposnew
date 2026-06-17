import { defineStore } from 'pinia'
import { ref } from 'vue'
import { useDatabase } from '@/composables/useDatabase'
import type { Sale, SaleItem, PaymentInput, CartItem, ReturnSaleInput, ReturnRecord, ReturnItem } from '@/types'

export interface CreateSalePayload {
  invoiceNo: string
  customerId: number | null
  userId: number
  shiftId: number | null
  subtotal: number
  taxAmount: number
  discount: number
  total: number
  paidAmount: number
  changeAmount: number
  pendingAmount: number
  paymentMethod: string
  notes: string | null
  items: CartItem[]
  payments: PaymentInput[]
}

export interface LoadSalesOptions {
  startDate?: string
  endDate?: string
  userId?: number
  customerId?: number
  status?: string
  search?: string
  limit?: number
  offset?: number
}

export const useSalesStore = defineStore('sales', () => {
  const db = useDatabase()

  const sales = ref<Sale[]>([])
  const loading = ref(false)

  function buildWhere(options: LoadSalesOptions): { clause: string; params: unknown[] } {
    const conditions: string[] = []
    const params: unknown[] = []

    if (options.startDate) {
      conditions.push('s.created_at >= ?')
      params.push(options.startDate)
    }
    if (options.endDate) {
      conditions.push('s.created_at <= ?')
      params.push(options.endDate)
    }
    if (options.userId) {
      conditions.push('s.user_id = ?')
      params.push(options.userId)
    }
    if (options.customerId) {
      conditions.push('s.customer_id = ?')
      params.push(options.customerId)
    }
    if (options.status) {
      conditions.push('s.status = ?')
      params.push(options.status)
    }
    if (options.search?.trim()) {
      const pattern = `%${options.search.trim()}%`
      conditions.push(
        '(s.invoice_no LIKE ? OR c.name LIKE ? OR c.phone LIKE ? OR u.name LIKE ?)'
      )
      params.push(pattern, pattern, pattern, pattern)
    }

    const clause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : ''
    return { clause, params }
  }

  async function loadSales(options: LoadSalesOptions = {}): Promise<void> {
    loading.value = true
    try {
      const { clause, params } = buildWhere(options)
      const limitClause = options.limit !== undefined ? 'LIMIT ? OFFSET ?' : ''
      if (options.limit !== undefined) {
        params.push(options.limit, options.offset ?? 0)
      }

      const rows = await db.query<Sale>(`
        SELECT s.id, s.invoice_no as invoiceNo, s.customer_id as customerId, s.user_id as userId,
               s.shift_id as shiftId, s.subtotal, s.tax_amount as taxAmount, s.discount, s.total,
               s.paid_amount as paidAmount, s.change_amount as changeAmount, s.payment_method as paymentMethod,
               s.status, s.notes, s.created_at as createdAt,
               c.name as customerName, u.name as cashierName
        FROM sales s
        LEFT JOIN customers c ON s.customer_id = c.id
        LEFT JOIN users u ON s.user_id = u.id
        ${clause}
        ORDER BY s.created_at DESC
        ${limitClause}
      `, params)

      sales.value = rows
    } finally {
      loading.value = false
    }
  }

  async function countSales(options: Omit<LoadSalesOptions, 'limit' | 'offset'> = {}): Promise<number> {
    const { clause, params } = buildWhere(options)
    const row = await db.get<{ total: number }>(`
      SELECT COUNT(*) as total
      FROM sales s
      LEFT JOIN customers c ON s.customer_id = c.id
      LEFT JOIN users u ON s.user_id = u.id
      ${clause}
    `, params)
    return row?.total ?? 0
  }

  async function getSaleById(id: number): Promise<{
    sale: Sale | undefined
    items: SaleItem[]
  }> {
    const sale = await db.get<Sale>(`
      SELECT s.id, s.invoice_no as invoiceNo, s.customer_id as customerId, s.user_id as userId,
             s.shift_id as shiftId, s.subtotal, s.tax_amount as taxAmount, s.discount, s.total,
             s.paid_amount as paidAmount, s.change_amount as changeAmount, s.payment_method as paymentMethod,
             s.status, s.notes, s.created_at as createdAt,
             c.name as customerName, u.name as cashierName
      FROM sales s
      LEFT JOIN customers c ON s.customer_id = c.id
      LEFT JOIN users u ON s.user_id = u.id
      WHERE s.id = ?
    `, [id])

    const items = await db.query<SaleItem>(`
      SELECT id, sale_id as saleId, product_id as productId, variant_id as variantId,
             product_name as productName, sku, quantity, unit_price as unitPrice,
             discount, tax_rate as taxRate, line_total as lineTotal
      FROM sale_items WHERE sale_id = ?
    `, [id])

    return { sale, items }
  }

  async function createSale(payload: CreateSalePayload): Promise<{ success: boolean; saleId?: number; message?: string }> {
    try {
      const saleResult = await db.run(
        `INSERT INTO sales
          (invoice_no, customer_id, user_id, shift_id, subtotal, tax_amount, discount, total,
           paid_amount, change_amount, pending_amount, payment_method, notes)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          payload.invoiceNo,
          payload.customerId,
          payload.userId,
          payload.shiftId,
          payload.subtotal,
          payload.taxAmount,
          payload.discount,
          payload.total,
          payload.paidAmount,
          payload.changeAmount,
          payload.pendingAmount,
          payload.paymentMethod,
          payload.notes,
        ]
      )

      const saleId = saleResult.lastID

      const itemQueries = payload.items.map((item) => ({
        sql: `INSERT INTO sale_items
          (sale_id, product_id, variant_id, product_name, sku, quantity, unit_price, discount, tax_rate, line_total)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        params: [
          saleId,
          item.productId,
          item.variantId ?? null,
          item.productName,
          item.sku ?? null,
          item.quantity,
          item.unitPrice,
          item.discount,
          item.taxRate,
          item.lineTotal,
        ],
      }))

      const stockQueries = payload.items.map((item) => ({
        sql: 'UPDATE products SET stock = stock - ? WHERE id = ?',
        params: [item.quantity, item.productId],
      }))

      const movementQueries = payload.items.map((item) => ({
        sql: `INSERT INTO inventory_movements (product_id, variant_id, type, quantity, reference_id)
              VALUES (?, ?, 'sale', ?, ?)`,
        params: [item.productId, item.variantId ?? null, -item.quantity, saleId],
      }))

      const transactionQueries = [...itemQueries, ...stockQueries, ...movementQueries]

      if (payload.payments.length > 0) {
        for (const payment of payload.payments) {
          transactionQueries.push({
            sql: 'INSERT INTO payments (sale_id, method, amount, reference) VALUES (?, ?, ?, ?)',
            params: [saleId, payment.method, payment.amount, payment.reference ?? null],
          })
        }
      }

      // If customer has pending amount (udhar), record debit transaction and update balance.
      if (payload.customerId !== null && payload.pendingAmount > 0) {
        transactionQueries.push({
          sql: `UPDATE customers
                SET balance = balance + ?
                WHERE id = ?`,
          params: [payload.pendingAmount, payload.customerId],
        })
        transactionQueries.push({
          sql: `INSERT INTO customer_transactions
                (customer_id, type, amount, balance_after, reference_id, reference_type, notes)
                SELECT ?, 'debit', ?, balance, ?, 'sale', ?
                FROM customers WHERE id = ?`,
          params: [payload.customerId, payload.pendingAmount, saleId, payload.notes ?? null, payload.customerId],
        })
      }

      await db.transaction(transactionQueries)

      return { success: true, saleId }
    } catch (err) {
      console.error('createSale error:', err)
      return { success: false, message: 'Failed to save sale' }
    }
  }

  async function getSalePayments(saleId: number): Promise<Array<{ method: string; amount: number; reference: string | null }>> {
    return await db.query<{ method: string; amount: number; reference: string | null }>(
      'SELECT method, amount, reference FROM payments WHERE sale_id = ?',
      [saleId]
    )
  }

  async function getReturnsForSale(saleId: number): Promise<{ record: ReturnRecord; items: ReturnItem[] }[]> {
    const records = await db.query<ReturnRecord>(`
      SELECT id, original_sale_id as originalSaleId, user_id as userId, refund_amount as refundAmount,
             reason, created_at as createdAt
      FROM returns WHERE original_sale_id = ?
      ORDER BY created_at DESC
    `, [saleId])

    const result: { record: ReturnRecord; items: ReturnItem[] }[] = []
    for (const record of records) {
      const items = await db.query<ReturnItem>(`
        SELECT id, return_id as returnId, sale_item_id as saleItemId, quantity, refund_amount as refundAmount
        FROM return_items WHERE return_id = ?
      `, [record.id])
      result.push({ record, items })
    }
    return result
  }

  async function processReturn(input: ReturnSaleInput): Promise<{ success: boolean; message?: string }> {
    if (input.items.length === 0) {
      return { success: false, message: 'No items selected for return' }
    }

    const { sale, items: saleItems } = await getSaleById(input.saleId)
    if (!sale) {
      return { success: false, message: 'Sale not found' }
    }
    if (sale.status === 'cancelled') {
      return { success: false, message: 'Cannot return a cancelled sale' }
    }

    const saleItemMap = new Map(saleItems.map((i) => [i.id, i]))
    const refundTotal = input.items.reduce((sum, item) => sum + item.refundAmount, 0)

    for (const item of input.items) {
      const saleItem = saleItemMap.get(item.saleItemId)
      if (!saleItem) {
        return { success: false, message: 'Invalid sale item' }
      }
      if (item.quantity <= 0 || item.quantity > saleItem.quantity) {
        return { success: false, message: `Invalid return quantity for ${saleItem.productName}` }
      }
    }

    try {
      const returnResult = await db.run(
        'INSERT INTO returns (original_sale_id, user_id, refund_amount, reason) VALUES (?, ?, ?, ?)',
        [input.saleId, input.userId, refundTotal, input.reason ?? null]
      )
      const returnId = returnResult.lastID

      const returnItemQueries = input.items.map((item) => ({
        sql: 'INSERT INTO return_items (return_id, sale_item_id, quantity, refund_amount) VALUES (?, ?, ?, ?)',
        params: [returnId, item.saleItemId, item.quantity, item.refundAmount],
      }))

      const stockQueries = input.items.map((item) => ({
        sql: 'UPDATE products SET stock = stock + ? WHERE id = ?',
        params: [item.quantity, item.productId],
      }))

      const movementQueries = input.items.map((item) => ({
        sql: `INSERT INTO inventory_movements (product_id, variant_id, type, quantity, reference_id, user_id)
              VALUES (?, ?, 'return', ?, ?, ?)`,
        params: [item.productId, item.variantId ?? null, item.quantity, returnId, input.userId],
      }))

      await db.transaction([...returnItemQueries, ...stockQueries, ...movementQueries])

      // Recompute sale status based on original quantities vs returned quantities.
      const returnedTotals = await db.query<{ saleItemId: number; returned: number }>(`
        SELECT ri.sale_item_id as saleItemId, COALESCE(SUM(ri.quantity), 0) as returned
        FROM return_items ri
        JOIN returns r ON ri.return_id = r.id
        WHERE r.original_sale_id = ?
        GROUP BY ri.sale_item_id
      `, [input.saleId])

      const returnedMap = new Map(returnedTotals.map((r) => [r.saleItemId, r.returned]))
      let allReturned = true
      let anyReturned = false
      for (const item of saleItems) {
        const returned = returnedMap.get(item.id) ?? 0
        if (returned > 0) anyReturned = true
        if (returned < item.quantity) allReturned = false
      }

      let newStatus: Sale['status'] = sale.status
      if (allReturned && anyReturned) {
        newStatus = 'returned'
      } else if (anyReturned) {
        newStatus = 'partially_returned'
      }

      if (newStatus !== sale.status) {
        await db.run('UPDATE sales SET status = ? WHERE id = ?', [newStatus, input.saleId])
      }

      return { success: true }
    } catch (err) {
      console.error('processReturn error:', err)
      return { success: false, message: 'Failed to process return' }
    }
  }

  async function cancelSale(saleId: number): Promise<{ success: boolean; message?: string }> {
    try {
      const { sale, items } = await getSaleById(saleId)
      if (!sale) {
        return { success: false, message: 'Sale not found' }
      }
      if (sale.status === 'cancelled') {
        return { success: true }
      }
      if (sale.status !== 'completed') {
        return { success: false, message: 'Only completed sales can be cancelled' }
      }

      const stockQueries = items.map((item) => ({
        sql: 'UPDATE products SET stock = stock + ? WHERE id = ?',
        params: [item.quantity, item.productId],
      }))

      await db.transaction([
        { sql: "UPDATE sales SET status = 'cancelled' WHERE id = ?", params: [saleId] },
        ...stockQueries,
      ])

      return { success: true }
    } catch (err) {
      console.error('cancelSale error:', err)
      return { success: false, message: 'Failed to cancel sale' }
    }
  }

  return {
    sales,
    loading,
    loadSales,
    countSales,
    getSaleById,
    createSale,
    getSalePayments,
    getReturnsForSale,
    processReturn,
    cancelSale,
  }
})
