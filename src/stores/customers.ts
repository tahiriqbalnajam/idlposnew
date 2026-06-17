import { defineStore } from 'pinia'
import { ref } from 'vue'
import { useDatabase } from '@/composables/useDatabase'
import type { Customer, CustomerTransaction } from '@/types'

export const useCustomersStore = defineStore('customers', () => {
  const db = useDatabase()

  const customers = ref<Customer[]>([])
  const loading = ref(false)

  async function loadCustomers(): Promise<void> {
    loading.value = true
    try {
      const rows = await db.query<Customer>(`
        SELECT id, name, phone, email, address, cnic, loyalty_points as loyaltyPoints,
               total_spent as totalSpent, visit_count as visitCount, balance,
               notes, created_at as createdAt
        FROM customers
        ORDER BY name
      `)
      customers.value = rows
    } finally {
      loading.value = false
    }
  }

  async function searchCustomers(query: string): Promise<Customer[]> {
    const pattern = `%${query.trim()}%`
    return await db.query<Customer>(`
      SELECT id, name, phone, email, address, cnic, loyalty_points as loyaltyPoints,
             total_spent as totalSpent, visit_count as visitCount, balance,
             notes, created_at as createdAt
      FROM customers
      WHERE name LIKE ? OR phone LIKE ? OR cnic LIKE ?
      ORDER BY name
      LIMIT 50
    `, [pattern, pattern, pattern])
  }

  async function getCustomerById(id: number): Promise<Customer | undefined> {
    return await db.get<Customer>(`
      SELECT id, name, phone, email, address, cnic, loyalty_points as loyaltyPoints,
             total_spent as totalSpent, visit_count as visitCount, balance,
             notes, created_at as createdAt
      FROM customers WHERE id = ?
    `, [id])
  }

  async function getCustomerByPhone(phone: string): Promise<Customer | undefined> {
    return await db.get<Customer>(`
      SELECT id, name, phone, email, address, cnic, loyalty_points as loyaltyPoints,
             total_spent as totalSpent, visit_count as visitCount, balance,
             notes, created_at as createdAt
      FROM customers WHERE phone = ?
    `, [phone])
  }

  async function createCustomer(input: Partial<Customer>): Promise<{ success: boolean; id?: number; message?: string }> {
    try {
      const result = await db.run(
        'INSERT INTO customers (name, phone, email, address, cnic, notes) VALUES (?, ?, ?, ?, ?, ?)',
        [input.name ?? '', input.phone ?? null, input.email ?? null, input.address ?? null, input.cnic ?? null, input.notes ?? null]
      )
      await loadCustomers()
      return { success: true, id: result.lastID }
    } catch (err) {
      console.error('createCustomer error:', err)
      return { success: false, message: 'Failed to create customer' }
    }
  }

  async function updateCustomer(input: Partial<Customer> & { id: number }): Promise<{ success: boolean; message?: string }> {
    try {
      const fields: string[] = []
      const values: unknown[] = []

      const mappings: Record<keyof Customer, string> = {
        id: 'id',
        name: 'name = ?',
        phone: 'phone = ?',
        email: 'email = ?',
        address: 'address = ?',
        cnic: 'cnic = ?',
        loyaltyPoints: 'loyalty_points = ?',
        totalSpent: 'total_spent = ?',
        visitCount: 'visit_count = ?',
        balance: 'balance = ?',
        notes: 'notes = ?',
        createdAt: 'created_at = ?',
      }

      for (const [key, value] of Object.entries(input)) {
        if (key === 'id') continue
        if (value !== undefined) {
          fields.push(mappings[key as keyof Customer])
          values.push(value)
        }
      }

      if (fields.length === 0) {
        return { success: true }
      }

      values.push(input.id)
      await db.run(`UPDATE customers SET ${fields.join(', ')} WHERE id = ?`, values)
      await loadCustomers()
      return { success: true }
    } catch (err) {
      console.error('updateCustomer error:', err)
      return { success: false, message: 'Failed to update customer' }
    }
  }

  async function deleteCustomer(id: number): Promise<void> {
    await db.run('DELETE FROM customers WHERE id = ?', [id])
    await loadCustomers()
  }

  async function recordPurchase(
    id: number,
    amount: number,
    loyaltyPoints: number
  ): Promise<void> {
    await db.run(
      `UPDATE customers
       SET total_spent = total_spent + ?,
           loyalty_points = loyalty_points + ?,
           visit_count = visit_count + 1
       WHERE id = ?`,
      [amount, loyaltyPoints, id]
    )
  }

  async function getTransactions(
    customerId: number,
    filters?: { types?: string[]; from?: string; to?: string }
  ): Promise<CustomerTransaction[]> {
    const conditions = ['customer_id = ?']
    const params: unknown[] = [customerId]

    if (filters?.types && filters.types.length > 0) {
      conditions.push(`type IN (${filters.types.map(() => '?').join(', ')})`)
      params.push(...filters.types)
    }
    if (filters?.from) {
      conditions.push('date(created_at) >= ?')
      params.push(filters.from)
    }
    if (filters?.to) {
      conditions.push('date(created_at) <= ?')
      params.push(filters.to)
    }

    return await db.query<CustomerTransaction>(`
      SELECT id, customer_id as customerId, type, amount, balance_after as balanceAfter,
             reference_id as referenceId, reference_type as referenceType,
             notes, created_at as createdAt
      FROM customer_transactions
      WHERE ${conditions.join(' AND ')}
      ORDER BY created_at DESC
    `, params)
  }

  async function addTransaction(
    customerId: number,
    type: 'debit' | 'credit' | 'payment',
    amount: number,
    notes: string | null = null,
    referenceId: number | null = null,
    referenceType: string | null = null
  ): Promise<{ success: boolean; message?: string }> {
    try {
      const delta = type === 'debit' ? amount : -amount
      await db.run(
        `UPDATE customers SET balance = balance + ? WHERE id = ?`,
        [delta, customerId]
      )
      await db.run(
        `INSERT INTO customer_transactions
         (customer_id, type, amount, balance_after, reference_id, reference_type, notes)
         SELECT ?, ?, ?, balance, ?, ?, ? FROM customers WHERE id = ?`,
        [customerId, type, amount, referenceId, referenceType, notes, customerId]
      )
      await loadCustomers()
      return { success: true }
    } catch (err) {
      console.error('addTransaction error:', err)
      return { success: false, message: 'Failed to record transaction' }
    }
  }

  return {
    customers,
    loading,
    loadCustomers,
    searchCustomers,
    getCustomerById,
    getCustomerByPhone,
    createCustomer,
    updateCustomer,
    deleteCustomer,
    recordPurchase,
    getTransactions,
    addTransaction,
  }
})
