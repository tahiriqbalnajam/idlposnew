import { dbQuery, dbRun } from '../connection'
import type { InventoryMovement } from '../types'

export function getInventoryMovements(options: {
  productId?: number
  startDate?: string
  endDate?: string
  limit?: number
  offset?: number
} = {}): InventoryMovement[] {
  const conditions: string[] = []
  const params: unknown[] = []

  if (options.productId) {
    conditions.push('product_id = ?')
    params.push(options.productId)
  }
  if (options.startDate) {
    conditions.push('created_at >= ?')
    params.push(options.startDate)
  }
  if (options.endDate) {
    conditions.push('created_at <= ?')
    params.push(options.endDate)
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : ''
  const limitClause = options.limit !== undefined ? 'LIMIT ? OFFSET ?' : ''
  if (options.limit !== undefined) {
    params.push(options.limit, options.offset ?? 0)
  }

  return dbQuery<InventoryMovement>(`
    SELECT im.*, p.name as product_name
    FROM inventory_movements im
    LEFT JOIN products p ON im.product_id = p.id
    ${whereClause}
    ORDER BY im.created_at DESC
    ${limitClause}
  `, params)
}

export interface CreateMovementInput {
  product_id: number
  variant_id?: number | null
  type: InventoryMovement['type']
  quantity: number
  reason?: string | null
  reference_id?: number | null
  user_id?: number | null
}

export function createInventoryMovement(input: CreateMovementInput): number {
  const result = dbRun(
    `INSERT INTO inventory_movements
      (product_id, variant_id, type, quantity, reason, reference_id, user_id)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      input.product_id,
      input.variant_id ?? null,
      input.type,
      input.quantity,
      input.reason ?? null,
      input.reference_id ?? null,
      input.user_id ?? null,
    ]
  )
  return result.lastID
}
