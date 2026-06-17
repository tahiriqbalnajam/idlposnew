import { dbGet, dbQuery, dbRun } from '../connection'
import type { Shift } from '../types'

export function getOpenShiftByUser(userId: number): Shift | undefined {
  return dbGet<Shift>("SELECT * FROM shifts WHERE user_id = ? AND status = 'open' ORDER BY opened_at DESC LIMIT 1", [userId])
}

export function getShiftById(id: number): Shift | undefined {
  return dbGet<Shift>('SELECT * FROM shifts WHERE id = ?', [id])
}

export function getAllShifts(limit = 100): Shift[] {
  return dbQuery<Shift>('SELECT * FROM shifts ORDER BY opened_at DESC LIMIT ?', [limit])
}

export function openShift(userId: number, openingCash: number): number {
  const result = dbRun(
    'INSERT INTO shifts (user_id, opening_cash, status) VALUES (?, ?, ?)',
    [userId, openingCash, 'open']
  )
  return result.lastID
}

export interface CloseShiftInput {
  id: number
  closingCash: number
  expectedCash: number
  notes?: string | null
}

export function closeShift(input: CloseShiftInput): void {
  const cashDifference = input.closingCash - input.expectedCash
  dbRun(
    `UPDATE shifts
     SET closed_at = CURRENT_TIMESTAMP,
         closing_cash = ?,
         expected_cash = ?,
         cash_difference = ?,
         status = 'closed',
         notes = COALESCE(?, notes)
     WHERE id = ?`,
    [input.closingCash, input.expectedCash, cashDifference, input.notes ?? null, input.id]
  )
}

export function updateShiftTotals(id: number, saleAmount: number): void {
  dbRun(
    `UPDATE shifts
     SET total_sales = total_sales + ?,
         total_transactions = total_transactions + 1
     WHERE id = ?`,
    [saleAmount, id]
  )
}
