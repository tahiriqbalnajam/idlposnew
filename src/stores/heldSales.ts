import { defineStore } from 'pinia'
import { ref } from 'vue'
import { useDatabase } from '@/composables/useDatabase'

export interface HeldSale {
  id: number
  userId: number
  customerId: number | null
  cartData: string
  notes: string | null
  createdAt: string
}

export const useHeldSalesStore = defineStore('heldSales', () => {
  const db = useDatabase()
  const heldSales = ref<HeldSale[]>([])
  const loading = ref(false)

  async function loadHeldSales(userId: number): Promise<void> {
    loading.value = true
    try {
      const rows = await db.query<HeldSale>(
        `SELECT id, user_id as userId, customer_id as customerId,
                cart_data as cartData, notes, created_at as createdAt
         FROM held_sales
         WHERE user_id = ?
         ORDER BY created_at DESC`,
        [userId]
      )
      heldSales.value = rows
    } finally {
      loading.value = false
    }
  }

  async function saveHeldSale(
    userId: number,
    cartData: string,
    customerId: number | null = null,
    notes: string | null = null
  ): Promise<{ success: boolean; heldSaleId?: number; message?: string }> {
    try {
      const result = await db.run(
        'INSERT INTO held_sales (user_id, customer_id, cart_data, notes) VALUES (?, ?, ?, ?)',
        [userId, customerId, cartData, notes]
      )
      return { success: true, heldSaleId: result.lastID }
    } catch (err) {
      console.error('saveHeldSale error:', err)
      return { success: false, message: 'Failed to hold sale' }
    }
  }

  async function deleteHeldSale(id: number): Promise<void> {
    await db.run('DELETE FROM held_sales WHERE id = ?', [id])
  }

  return {
    heldSales,
    loading,
    loadHeldSales,
    saveHeldSale,
    deleteHeldSale,
  }
})
