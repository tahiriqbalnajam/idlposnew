import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { useDatabase } from '@/composables/useDatabase'
import { useAuthStore } from '@/stores/auth'
import type { Shift } from '@/types'

export interface ShiftState {
  id: number | null
  userId: number | null
  openedAt: string | null
  openingCash: number
  totalSales: number
  totalTransactions: number
  status: 'open' | 'closed' | null
}

export const useShiftStore = defineStore('shift', () => {
  const db = useDatabase()
  const auth = useAuthStore()

  const shift = ref<ShiftState>({
    id: null,
    userId: null,
    openedAt: null,
    openingCash: 0,
    totalSales: 0,
    totalTransactions: 0,
    status: null,
  })

  const hasOpenShift = computed(() => shift.value.status === 'open' && shift.value.id !== null)
  const isShiftRequired = computed(() => auth.isAuthenticated && !hasOpenShift.value)

  function setActiveShift(record: Shift): void {
    shift.value = {
      id: record.id,
      userId: record.user_id,
      openedAt: record.opened_at,
      openingCash: record.opening_cash,
      totalSales: record.total_sales,
      totalTransactions: record.total_transactions,
      status: record.status,
    }
  }

  function clearShift(): void {
    shift.value = {
      id: null,
      userId: null,
      openedAt: null,
      openingCash: 0,
      totalSales: 0,
      totalTransactions: 0,
      status: null,
    }
  }

  async function loadOpenShift(): Promise<void> {
    if (!auth.user) {
      clearShift()
      return
    }

    const row = await db.get<Shift>(
      "SELECT * FROM shifts WHERE user_id = ? AND status = 'open' ORDER BY opened_at DESC LIMIT 1",
      [auth.user.id]
    )

    if (row) {
      setActiveShift(row)
    } else {
      clearShift()
    }
  }

  async function openShift(openingCash: number): Promise<{ success: boolean; message?: string }> {
    if (!auth.user) {
      return { success: false, message: 'You must be logged in to open a shift' }
    }
    if (hasOpenShift.value) {
      return { success: false, message: 'A shift is already open' }
    }

    try {
      const result = await db.run(
        'INSERT INTO shifts (user_id, opening_cash, status) VALUES (?, ?, ?)',
        [auth.user.id, openingCash, 'open']
      )

      await loadOpenShift()
      return { success: true, message: `Shift #${result.lastID} opened` }
    } catch (err) {
      console.error('openShift error:', err)
      return { success: false, message: 'Failed to open shift' }
    }
  }

  async function closeShift(
    closingCash: number,
    notes?: string
  ): Promise<{ success: boolean; message?: string; expectedCash?: number; difference?: number }> {
    if (!hasOpenShift.value || !shift.value.id) {
      return { success: false, message: 'No open shift to close' }
    }

    try {
      const expectedCash = shift.value.openingCash + shift.value.totalSales
      const cashDifference = closingCash - expectedCash

      await db.run(
        `UPDATE shifts
         SET closed_at = CURRENT_TIMESTAMP,
             closing_cash = ?,
             expected_cash = ?,
             cash_difference = ?,
             status = 'closed',
             notes = COALESCE(?, notes)
         WHERE id = ?`,
        [closingCash, expectedCash, cashDifference, notes ?? null, shift.value.id]
      )

      clearShift()
      return {
        success: true,
        message: 'Shift closed successfully',
        expectedCash,
        difference: cashDifference,
      }
    } catch (err) {
      console.error('closeShift error:', err)
      return { success: false, message: 'Failed to close shift' }
    }
  }

  async function addSaleToShift(amount: number): Promise<void> {
    if (!hasOpenShift.value || !shift.value.id) {
      return
    }

    await db.run(
      `UPDATE shifts
       SET total_sales = total_sales + ?,
           total_transactions = total_transactions + 1
       WHERE id = ?`,
      [amount, shift.value.id]
    )

    shift.value.totalSales += amount
    shift.value.totalTransactions += 1
  }

  return {
    shift,
    hasOpenShift,
    isShiftRequired,
    loadOpenShift,
    openShift,
    closeShift,
    addSaleToShift,
    clearShift,
  }
})
