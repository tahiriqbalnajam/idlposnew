import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { useDatabase } from '@/composables/useDatabase'
import type { Product, Category, ProductVariant } from '@/types'

export const useProductsStore = defineStore('products', () => {
  const db = useDatabase()

  const products = ref<Product[]>([])
  const categories = ref<Category[]>([])
  const loading = ref(false)
  const searchQuery = ref('')

  const productsByCategory = computed(() => {
    const grouped: Record<number, Product[]> = {}
    for (const category of categories.value) {
      grouped[category.id] = []
    }
    for (const product of products.value) {
      const catId = product.categoryId ?? 0
      if (!grouped[catId]) {
        grouped[catId] = []
      }
      grouped[catId].push(product)
    }
    return grouped
  })

  const lowStockProducts = computed(() =>
    products.value.filter((p) => p.stock <= p.minStock)
  )

  async function loadProducts(limit = 50, offset = 0): Promise<void> {
    loading.value = true
    try {
      const rows = await db.query<Product>(`
        SELECT p.id, p.sku, p.barcode, p.name, p.description, p.category_id as categoryId,
               p.price, p.cost, p.stock, p.min_stock as minStock, p.unit, p.image_path as imagePath,
               p.tax_rate as taxRate, p.discount, p.active, p.created_at as createdAt, p.updated_at as updatedAt,
               c.name as categoryName
        FROM products p
        LEFT JOIN categories c ON p.category_id = c.id
        WHERE p.active = 1
        ORDER BY p.name
        LIMIT ? OFFSET ?
      `, [limit, offset])
      products.value = rows
    } finally {
      loading.value = false
    }
  }

  async function countProducts(categoryId?: number | null): Promise<number> {
    let sql = `
      SELECT COUNT(*) as total
      FROM products
      WHERE active = 1
    `
    const params: unknown[] = []
    if (categoryId !== undefined && categoryId !== null) {
      sql += ' AND category_id = ?'
      params.push(categoryId)
    }
    const row = await db.get<{ total: number }>(sql, params)
    return row?.total ?? 0
  }

  async function loadProductsPage(
    categoryId: number | null,
    page: number,
    pageSize: number
  ): Promise<void> {
    loading.value = true
    try {
      let sql = `
        SELECT p.id, p.sku, p.barcode, p.name, p.description, p.category_id as categoryId,
               p.price, p.cost, p.stock, p.min_stock as minStock, p.unit, p.image_path as imagePath,
               p.tax_rate as taxRate, p.discount, p.active, p.created_at as createdAt, p.updated_at as updatedAt,
               c.name as categoryName
        FROM products p
        LEFT JOIN categories c ON p.category_id = c.id
        WHERE p.active = 1
      `
      const params: unknown[] = []
      if (categoryId !== null) {
        sql += ' AND p.category_id = ?'
        params.push(categoryId)
      }
      sql += ' ORDER BY p.name LIMIT ? OFFSET ?'
      params.push(pageSize, (page - 1) * pageSize)

      const rows = await db.query<Product>(sql, params)
      products.value = rows
    } finally {
      loading.value = false
    }
  }

  async function loadCategories(): Promise<void> {
    const rows = await db.query<Category>(`
      SELECT id, name, parent_id as parentId, sort_order as sortOrder, active
      FROM categories
      ORDER BY sort_order, name
    `)
    categories.value = rows
  }

  async function searchProducts(query: string): Promise<Product[]> {
    if (!query.trim()) {
      return products.value
    }

    const pattern = `%${query.trim()}%`
    return await db.query<Product>(`
      SELECT p.id, p.sku, p.barcode, p.name, p.description, p.category_id as categoryId,
             p.price, p.cost, p.stock, p.min_stock as minStock, p.unit, p.image_path as imagePath,
             p.tax_rate as taxRate, p.discount, p.active, p.created_at as createdAt, p.updated_at as updatedAt,
             c.name as categoryName
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.id
      WHERE p.active = 1
        AND (p.name LIKE ? OR p.sku LIKE ? OR p.barcode LIKE ?)
      ORDER BY p.name
      LIMIT 50
    `, [pattern, pattern, pattern])
  }

  async function getProductById(id: number): Promise<Product | undefined> {
    return await db.get<Product>(`
      SELECT p.id, p.sku, p.barcode, p.name, p.description, p.category_id as categoryId,
             p.price, p.cost, p.stock, p.min_stock as minStock, p.unit, p.image_path as imagePath,
             p.tax_rate as taxRate, p.discount, p.active, p.created_at as createdAt, p.updated_at as updatedAt,
             c.name as categoryName
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.id
      WHERE p.id = ?
    `, [id])
  }

  async function getProductByBarcode(barcode: string): Promise<Product | undefined> {
    return await db.get<Product>(`
      SELECT p.id, p.sku, p.barcode, p.name, p.description, p.category_id as categoryId,
             p.price, p.cost, p.stock, p.min_stock as minStock, p.unit, p.image_path as imagePath,
             p.tax_rate as taxRate, p.discount, p.active, p.created_at as createdAt, p.updated_at as updatedAt,
             c.name as categoryName
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.id
      WHERE p.barcode = ? AND p.active = 1
    `, [barcode])
  }

  async function getProductVariants(productId: number): Promise<ProductVariant[]> {
    return await db.query<ProductVariant>(`
      SELECT id, product_id as productId, name, sku, barcode, price_modifier as priceModifier, stock
      FROM product_variants
      WHERE product_id = ?
      ORDER BY name
    `, [productId])
  }

  async function createProduct(
    input: Partial<Product> & { variants?: Partial<ProductVariant>[] }
  ): Promise<{ success: boolean; id?: number; message?: string }> {
    const queries: Array<{ sql: string; params: unknown[] }> = []

    queries.push({
      sql: `INSERT INTO products
        (sku, barcode, name, description, category_id, price, cost, stock, min_stock, unit, image_path, tax_rate, discount)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      params: [
        input.sku,
        input.barcode ?? null,
        input.name,
        input.description ?? null,
        input.categoryId ?? null,
        input.price ?? 0,
        input.cost ?? 0,
        input.stock ?? 0,
        input.minStock ?? 5,
        input.unit ?? 'pcs',
        input.imagePath ?? null,
        input.taxRate ?? 0,
        input.discount ?? 0,
      ],
    })

    if (input.variants?.length) {
      for (const v of input.variants) {
        queries.push({
          sql: `INSERT INTO product_variants
            (product_id, name, sku, barcode, price_modifier, stock)
            VALUES (last_insert_rowid(), ?, ?, ?, ?, ?)`,
          params: [
            v.name,
            v.sku ?? null,
            v.barcode ?? null,
            v.priceModifier ?? 0,
            v.stock ?? 0,
          ],
        })
      }
    }

    try {
      await db.transaction(queries)
      await loadProducts()
      const lastRow = await db.get<{ id: number }>('SELECT last_insert_rowid() as id')
      return { success: true, id: lastRow?.id }
    } catch (err) {
      console.error('createProduct error:', err)
      return { success: false, message: 'Failed to create product' }
    }
  }

  async function updateProduct(
    input: Partial<Product> & { id: number; variants?: Partial<ProductVariant>[] }
  ): Promise<{ success: boolean; message?: string }> {
    try {
      const productFields: string[] = []
      const productValues: unknown[] = []

      const mappings: Record<keyof Product, string> = {
        id: 'id',
        sku: 'sku = ?',
        barcode: 'barcode = ?',
        name: 'name = ?',
        description: 'description = ?',
        categoryId: 'category_id = ?',
        categoryName: 'categoryName = ?',
        price: 'price = ?',
        cost: 'cost = ?',
        stock: 'stock = ?',
        minStock: 'min_stock = ?',
        unit: 'unit = ?',
        imagePath: 'image_path = ?',
        taxRate: 'tax_rate = ?',
        discount: 'discount = ?',
        active: 'active = ?',
        createdAt: 'created_at = ?',
        updatedAt: 'updated_at = ?',
        variants: 'variants = ?',
      }

      for (const [key, value] of Object.entries(input)) {
        if (key === 'id' || key === 'variants') continue
        if (value !== undefined) {
          productFields.push(mappings[key as keyof Product])
          productValues.push(value)
        }
      }

      const queries: Array<{ sql: string; params: unknown[] }> = []

      if (productFields.length > 0) {
        productFields.push('updated_at = CURRENT_TIMESTAMP')
        productValues.push(input.id)
        queries.push({
          sql: `UPDATE products SET ${productFields.join(', ')} WHERE id = ?`,
          params: productValues,
        })
      }

      if (input.variants !== undefined) {
        queries.push({
          sql: 'DELETE FROM product_variants WHERE product_id = ?',
          params: [input.id],
        })
        for (const v of input.variants) {
          queries.push({
            sql: `INSERT INTO product_variants
              (product_id, name, sku, barcode, price_modifier, stock)
              VALUES (?, ?, ?, ?, ?, ?)`,
            params: [
              input.id,
              v.name,
              v.sku ?? null,
              v.barcode ?? null,
              v.priceModifier ?? 0,
              v.stock ?? 0,
            ],
          })
        }
      }

      if (queries.length === 0) {
        return { success: true }
      }

      await db.transaction(queries)
      await loadProducts()
      return { success: true }
    } catch (err) {
      console.error('updateProduct error:', err)
      return { success: false, message: 'Failed to update product' }
    }
  }

  async function deleteProduct(id: number): Promise<void> {
    await db.run('UPDATE products SET active = 0 WHERE id = ?', [id])
    await loadProducts()
  }

  async function createCategory(
    input: Partial<Category>
  ): Promise<{ success: boolean; id?: number; message?: string }> {
    try {
      const result = await db.run(
        'INSERT INTO categories (name, parent_id, sort_order, active) VALUES (?, ?, ?, ?)',
        [
          input.name,
          input.parentId ?? null,
          input.sortOrder ?? 0,
          input.active === false ? 0 : 1,
        ]
      )
      await loadCategories()
      return { success: true, id: result.lastID }
    } catch (err) {
      console.error('createCategory error:', err)
      return { success: false, message: 'Failed to create category' }
    }
  }

  async function updateCategory(
    input: Partial<Category> & { id: number }
  ): Promise<{ success: boolean; message?: string }> {
    try {
      const fields: string[] = []
      const values: unknown[] = []

      if (input.name !== undefined) {
        fields.push('name = ?')
        values.push(input.name)
      }
      if (input.parentId !== undefined) {
        fields.push('parent_id = ?')
        values.push(input.parentId)
      }
      if (input.sortOrder !== undefined) {
        fields.push('sort_order = ?')
        values.push(input.sortOrder)
      }
      if (input.active !== undefined) {
        fields.push('active = ?')
        values.push(input.active ? 1 : 0)
      }

      if (fields.length === 0) {
        return { success: true }
      }

      values.push(input.id)
      await db.run(`UPDATE categories SET ${fields.join(', ')} WHERE id = ?`, values)
      await loadCategories()
      return { success: true }
    } catch (err) {
      console.error('updateCategory error:', err)
      return { success: false, message: 'Failed to update category' }
    }
  }

  async function deleteCategory(id: number): Promise<{ success: boolean; message?: string }> {
    try {
      await db.run('DELETE FROM categories WHERE id = ?', [id])
      await loadCategories()
      return { success: true }
    } catch (err) {
      console.error('deleteCategory error:', err)
      return { success: false, message: 'Failed to delete category' }
    }
  }

  return {
    products,
    categories,
    loading,
    searchQuery,
    productsByCategory,
    lowStockProducts,
    loadProducts,
    loadCategories,
    loadProductsPage,
    countProducts,
    searchProducts,
    getProductById,
    getProductByBarcode,
    getProductVariants,
    createProduct,
    updateProduct,
    deleteProduct,
    createCategory,
    updateCategory,
    deleteCategory,
  }
})
