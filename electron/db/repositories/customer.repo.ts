import { dbGet, dbQuery, dbRun } from '../connection'
import type { Customer } from '../types'

export function getAllCustomers(): Customer[] {
  return dbQuery<Customer>('SELECT * FROM customers ORDER BY name')
}

export function getCustomerById(id: number): Customer | undefined {
  return dbGet<Customer>('SELECT * FROM customers WHERE id = ?', [id])
}

export function getCustomerByPhone(phone: string): Customer | undefined {
  return dbGet<Customer>('SELECT * FROM customers WHERE phone = ?', [phone])
}

export function searchCustomers(query: string): Customer[] {
  const pattern = `%${query}%`
  return dbQuery<Customer>(`
    SELECT * FROM customers
    WHERE name LIKE ? OR phone LIKE ? OR cnic LIKE ?
    ORDER BY name
    LIMIT 50
  `, [pattern, pattern, pattern])
}

export interface CreateCustomerInput {
  name: string
  phone?: string | null
  email?: string | null
  address?: string | null
  cnic?: string | null
  notes?: string | null
}

export function createCustomer(input: CreateCustomerInput): number {
  const result = dbRun(
    'INSERT INTO customers (name, phone, email, address, cnic, notes) VALUES (?, ?, ?, ?, ?, ?)',
    [input.name, input.phone ?? null, input.email ?? null, input.address ?? null, input.cnic ?? null, input.notes ?? null]
  )
  return result.lastID
}

export interface UpdateCustomerInput {
  id: number
  name?: string
  phone?: string | null
  email?: string | null
  address?: string | null
  cnic?: string | null
  notes?: string | null
}

export function updateCustomer(input: UpdateCustomerInput): void {
  const fields: string[] = []
  const values: unknown[] = []

  const mappings: Record<keyof UpdateCustomerInput, string> = {
    id: 'id',
    name: 'name = ?',
    phone: 'phone = ?',
    email: 'email = ?',
    address: 'address = ?',
    cnic: 'cnic = ?',
    notes: 'notes = ?',
  }

  for (const [key, value] of Object.entries(input)) {
    if (key === 'id') continue
    if (value !== undefined) {
      fields.push(mappings[key as keyof UpdateCustomerInput])
      values.push(value)
    }
  }

  if (fields.length === 0) {
    return
  }

  values.push(input.id)
  dbRun(`UPDATE customers SET ${fields.join(', ')} WHERE id = ?`, values)
}

export function updateCustomerLoyalty(id: number, points: number, spent: number): void {
  dbRun(
    `UPDATE customers
     SET loyalty_points = loyalty_points + ?,
         total_spent = total_spent + ?,
         visit_count = visit_count + 1
     WHERE id = ?`,
    [points, spent, id]
  )
}

export function deleteCustomer(id: number): void {
  dbRun('DELETE FROM customers WHERE id = ?', [id])
}
