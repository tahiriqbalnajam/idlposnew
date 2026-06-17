/**
 * Shared database entity types.
 * These mirror the SQLite schema and are returned by repositories.
 */

export interface User {
  id: number
  username: string
  name: string
  pin_hash: string
  role: 'admin' | 'manager' | 'cashier'
  active: number
  permissions: string | null
  last_login: string | null
  created_at: string
  updated_at: string
}

export interface Category {
  id: number
  name: string
  parent_id: number | null
  sort_order: number
  active: number
}

export interface Product {
  id: number
  sku: string
  barcode: string | null
  name: string
  description: string | null
  category_id: number | null
  category_name?: string
  price: number
  cost: number
  stock: number
  min_stock: number
  unit: string
  image_path: string | null
  tax_rate: number
  active: number
  created_at: string
  updated_at: string
}

export interface ProductVariant {
  id: number
  product_id: number
  name: string
  sku: string | null
  barcode: string | null
  price_modifier: number
  stock: number
}

export interface Customer {
  id: number
  name: string
  phone: string | null
  email: string | null
  address: string | null
  cnic: string | null
  loyalty_points: number
  total_spent: number
  visit_count: number
  notes: string | null
  created_at: string
}

export interface Shift {
  id: number
  user_id: number
  opened_at: string
  closed_at: string | null
  opening_cash: number
  closing_cash: number | null
  expected_cash: number | null
  cash_difference: number | null
  total_sales: number
  total_transactions: number
  status: 'open' | 'closed'
  notes: string | null
}

export interface Sale {
  id: number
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
  status: 'completed' | 'returned' | 'partially_returned' | 'cancelled'
  notes: string | null
  created_at: string
}

export interface SaleItem {
  id: number
  sale_id: number
  product_id: number
  variant_id: number | null
  product_name: string
  sku: string | null
  quantity: number
  unit_price: number
  discount: number
  tax_rate: number
  line_total: number
}

export interface Payment {
  id: number
  sale_id: number
  method: string
  amount: number
  reference: string | null
}

export interface HeldSale {
  id: number
  user_id: number
  customer_id: number | null
  cart_data: string
  notes: string | null
  created_at: string
}

export interface InventoryMovement {
  id: number
  product_id: number
  variant_id: number | null
  type: 'purchase' | 'sale' | 'return' | 'adjustment' | 'damage' | 'transfer'
  quantity: number
  reason: string | null
  reference_id: number | null
  user_id: number | null
  created_at: string
}

export interface ReturnRecord {
  id: number
  original_sale_id: number
  user_id: number
  refund_amount: number
  reason: string | null
  created_at: string
}

export interface ReturnItem {
  id: number
  return_id: number
  sale_item_id: number
  quantity: number
  refund_amount: number
}

export interface Setting {
  key: string
  value: string | null
  updated_at: string
}
