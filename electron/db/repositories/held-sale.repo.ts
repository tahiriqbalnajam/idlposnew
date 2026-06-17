import { dbGet, dbQuery, dbRun } from '../connection'
import type { HeldSale } from '../types'

export function getHeldSalesByUser(userId: number): HeldSale[] {
  return dbQuery<HeldSale>(
    'SELECT * FROM held_sales WHERE user_id = ? ORDER BY created_at DESC',
    [userId]
  )
}

export function getHeldSaleById(id: number): HeldSale | undefined {
  return dbGet<HeldSale>('SELECT * FROM held_sales WHERE id = ?', [id])
}

export interface CreateHeldSaleInput {
  user_id: number
  customer_id?: number | null
  cart_data: string
  notes?: string | null
}

export function createHeldSale(input: CreateHeldSaleInput): number {
  const result = dbRun(
    'INSERT INTO held_sales (user_id, customer_id, cart_data, notes) VALUES (?, ?, ?, ?)',
    [input.user_id, input.customer_id ?? null, input.cart_data, input.notes ?? null]
  )
  return result.lastID
}

export function deleteHeldSale(id: number): void {
  dbRun('DELETE FROM held_sales WHERE id = ?', [id])
}
