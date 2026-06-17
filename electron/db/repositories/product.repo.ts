import { dbGet, dbQuery, dbRun, dbTransaction } from '../connection'
import type { Product, ProductVariant } from '../types'

export function getAllProducts(): Product[] {
  return dbQuery<Product>(`
    SELECT p.*, c.name as category_name
    FROM products p
    LEFT JOIN categories c ON p.category_id = c.id
    WHERE p.active = 1
    ORDER BY p.name
  `)
}

export function getProductById(id: number): Product | undefined {
  return dbGet<Product>(`
    SELECT p.*, c.name as category_name
    FROM products p
    LEFT JOIN categories c ON p.category_id = c.id
    WHERE p.id = ?
  `, [id])
}

export function getProductByBarcode(barcode: string): Product | undefined {
  return dbGet<Product>(`
    SELECT p.*, c.name as category_name
    FROM products p
    LEFT JOIN categories c ON p.category_id = c.id
    WHERE p.barcode = ? AND p.active = 1
  `, [barcode])
}

export function getProductBySku(sku: string): Product | undefined {
  return dbGet<Product>(`
    SELECT p.*, c.name as category_name
    FROM products p
    LEFT JOIN categories c ON p.category_id = c.id
    WHERE p.sku = ? AND p.active = 1
  `, [sku])
}

export function searchProducts(query: string): Product[] {
  const pattern = `%${query}%`
  return dbQuery<Product>(`
    SELECT p.*, c.name as category_name
    FROM products p
    LEFT JOIN categories c ON p.category_id = c.id
    WHERE p.active = 1
      AND (p.name LIKE ? OR p.sku LIKE ? OR p.barcode LIKE ?)
    ORDER BY p.name
    LIMIT 50
  `, [pattern, pattern, pattern])
}

export function getLowStockProducts(_threshold = 10): Product[] {
  return dbQuery<Product>(`
    SELECT p.*, c.name as category_name
    FROM products p
    LEFT JOIN categories c ON p.category_id = c.id
    WHERE p.active = 1 AND p.stock <= p.min_stock
    ORDER BY p.stock ASC
  `)
}

export interface CreateProductInput {
  sku: string
  barcode?: string | null
  name: string
  description?: string | null
  category_id?: number | null
  price: number
  cost?: number
  stock?: number
  min_stock?: number
  unit?: string
  image_path?: string | null
  tax_rate?: number
}

export function createProduct(input: CreateProductInput): number {
  const result = dbRun(
    `INSERT INTO products
      (sku, barcode, name, description, category_id, price, cost, stock, min_stock, unit, image_path, tax_rate)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      input.sku,
      input.barcode ?? null,
      input.name,
      input.description ?? null,
      input.category_id ?? null,
      input.price,
      input.cost ?? 0,
      input.stock ?? 0,
      input.min_stock ?? 5,
      input.unit ?? 'pcs',
      input.image_path ?? null,
      input.tax_rate ?? 0,
    ]
  )
  return result.lastID
}

export interface UpdateProductInput {
  id: number
  sku?: string
  barcode?: string | null
  name?: string
  description?: string | null
  category_id?: number | null
  price?: number
  cost?: number
  stock?: number
  min_stock?: number
  unit?: string
  image_path?: string | null
  tax_rate?: number
  active?: number
}

export function updateProduct(input: UpdateProductInput): void {
  const fields: string[] = []
  const values: unknown[] = []

  const mappings: Record<keyof UpdateProductInput, string> = {
    id: 'id',
    sku: 'sku = ?',
    barcode: 'barcode = ?',
    name: 'name = ?',
    description: 'description = ?',
    category_id: 'category_id = ?',
    price: 'price = ?',
    cost: 'cost = ?',
    stock: 'stock = ?',
    min_stock: 'min_stock = ?',
    unit: 'unit = ?',
    image_path: 'image_path = ?',
    tax_rate: 'tax_rate = ?',
    active: 'active = ?',
  }

  for (const [key, value] of Object.entries(input)) {
    if (key === 'id') continue
    if (value !== undefined) {
      fields.push(mappings[key as keyof UpdateProductInput])
      values.push(value)
    }
  }

  if (fields.length === 0) {
    return
  }

  fields.push('updated_at = CURRENT_TIMESTAMP')
  values.push(input.id)

  dbRun(`UPDATE products SET ${fields.join(', ')} WHERE id = ?`, values)
}

export function deleteProduct(id: number): void {
  dbRun('UPDATE products SET active = 0 WHERE id = ?', [id])
}

export function getProductVariants(productId: number): ProductVariant[] {
  return dbQuery<ProductVariant>(
    'SELECT * FROM product_variants WHERE product_id = ? ORDER BY name',
    [productId]
  )
}

export function createVariant(input: Omit<ProductVariant, 'id'>): number {
  const result = dbRun(
    'INSERT INTO product_variants (product_id, name, sku, barcode, price_modifier, stock) VALUES (?, ?, ?, ?, ?, ?)',
    [input.product_id, input.name, input.sku, input.barcode, input.price_modifier, input.stock]
  )
  return result.lastID
}

export function updateVariantStock(id: number, newStock: number): void {
  dbRun('UPDATE product_variants SET stock = ? WHERE id = ?', [newStock, id])
}

export function deleteVariant(id: number): void {
  dbRun('DELETE FROM product_variants WHERE id = ?', [id])
}

/**
 * Atomically decrement product stock and record an inventory movement.
 */
export function adjustProductStock(
  productId: number,
  delta: number,
  reason: string,
  referenceId: number | null,
  userId: number | null
): void {
  dbTransaction([
    {
      sql: 'UPDATE products SET stock = stock + ? WHERE id = ?',
      params: [delta, productId],
    },
    {
      sql: `INSERT INTO inventory_movements
        (product_id, type, quantity, reason, reference_id, user_id)
       VALUES (?, 'adjustment', ?, ?, ?, ?)`,
      params: [productId, delta, reason, referenceId, userId],
    },
  ])
}
