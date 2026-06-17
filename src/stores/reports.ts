import { defineStore } from 'pinia'
import { ref } from 'vue'
import { useDatabase } from '@/composables/useDatabase'
import type {
  SalesSummary,
  SalesByDay,
  SalesByProduct,
  SalesByCategory,
  SalesByPaymentMethod,
  TopCustomer,
  InventoryValuation,
  LowStockProduct,
} from '@/types'

export interface DateRange {
  startDate: string
  endDate: string
}

function dateToSql(date: string | Date): string {
  if (typeof date === 'string') return date.split('T')[0]
  return date.toISOString().split('T')[0]
}

export const useReportsStore = defineStore('reports', () => {
  const db = useDatabase()
  const loading = ref(false)
  const error = ref<string | null>(null)

  async function getSalesSummary(range: DateRange): Promise<SalesSummary> {
    const start = dateToSql(range.startDate)
    const end = dateToSql(range.endDate)

    const row = await db.get<{
      totalSales: number
      totalTransactions: number
      totalItems: number
      totalTax: number
      totalDiscount: number
      totalItemDiscount: number
      averageOrderValue: number
    }>(
      `
      SELECT
        COALESCE(SUM(total), 0) as totalSales,
        COUNT(*) as totalTransactions,
        COALESCE(SUM(si.total_qty), 0) as totalItems,
        COALESCE(SUM(tax_amount), 0) as totalTax,
        COALESCE(SUM(discount), 0) as totalDiscount,
        COALESCE(SUM(si.total_item_discount), 0) as totalItemDiscount,
        COALESCE(AVG(total), 0) as averageOrderValue
      FROM sales s
      LEFT JOIN (
        SELECT sale_id,
               SUM(quantity) as total_qty,
               SUM(discount * quantity) as total_item_discount
        FROM sale_items
        GROUP BY sale_id
      ) si ON s.id = si.sale_id
      WHERE date(s.created_at) >= ? AND date(s.created_at) <= ?
        AND s.status IN ('completed', 'partially_returned')
      `,
      [start, end]
    )

    return {
      totalSales: row?.totalSales ?? 0,
      totalTransactions: row?.totalTransactions ?? 0,
      totalItems: row?.totalItems ?? 0,
      totalTax: row?.totalTax ?? 0,
      totalDiscount: row?.totalDiscount ?? 0,
      totalItemDiscount: row?.totalItemDiscount ?? 0,
      averageOrderValue: row?.averageOrderValue ?? 0,
    }
  }

  async function getSalesByDay(range: DateRange): Promise<SalesByDay[]> {
    const start = dateToSql(range.startDate)
    const end = dateToSql(range.endDate)

    return await db.query<SalesByDay>(
      `
      SELECT
        DATE(s.created_at) as date,
        COALESCE(SUM(s.total), 0) as total,
        COUNT(*) as transactions,
        COALESCE(SUM(si.total_qty), 0) as items,
        COALESCE(SUM(si.total_item_discount), 0) as discount
      FROM sales s
      LEFT JOIN (
        SELECT sale_id,
               SUM(quantity) as total_qty,
               SUM(discount * quantity) as total_item_discount
        FROM sale_items
        GROUP BY sale_id
      ) si ON s.id = si.sale_id
      WHERE date(s.created_at) >= ? AND date(s.created_at) <= ?
        AND s.status IN ('completed', 'partially_returned')
      GROUP BY DATE(s.created_at)
      ORDER BY date ASC
      `,
      [start, end]
    )
  }

  async function getSalesByProduct(range: DateRange): Promise<SalesByProduct[]> {
    const start = dateToSql(range.startDate)
    const end = dateToSql(range.endDate)

    return await db.query<SalesByProduct>(
      `
      SELECT
        si.product_id as productId,
        si.product_name as productName,
        si.sku,
        COALESCE(SUM(si.quantity), 0) as quantity,
        COALESCE(SUM(si.line_total), 0) as revenue,
        COALESCE(SUM(si.discount * si.quantity), 0) as discount
      FROM sale_items si
      JOIN sales s ON si.sale_id = s.id
      WHERE date(s.created_at) >= ? AND date(s.created_at) <= ?
        AND s.status IN ('completed', 'partially_returned')
      GROUP BY si.product_id, si.product_name, si.sku
      ORDER BY revenue DESC
      `,
      [start, end]
    )
  }

  async function getSalesByCategory(range: DateRange): Promise<SalesByCategory[]> {
    const start = dateToSql(range.startDate)
    const end = dateToSql(range.endDate)

    return await db.query<SalesByCategory>(
      `
      SELECT
        p.category_id as categoryId,
        COALESCE(c.name, 'Uncategorized') as categoryName,
        COALESCE(SUM(s.total), 0) as revenue,
        COALESCE(SUM(si.quantity), 0) as quantity,
        COUNT(DISTINCT s.id) as transactions,
        COALESCE(SUM(si.discount * si.quantity), 0) as discount
      FROM sales s
      JOIN sale_items si ON s.id = si.sale_id
      JOIN products p ON si.product_id = p.id
      LEFT JOIN categories c ON p.category_id = c.id
      WHERE date(s.created_at) >= ? AND date(s.created_at) <= ?
        AND s.status IN ('completed', 'partially_returned')
      GROUP BY p.category_id, c.name
      ORDER BY revenue DESC
      `,
      [start, end]
    )
  }

  async function getSalesByPaymentMethod(range: DateRange): Promise<SalesByPaymentMethod[]> {
    const start = dateToSql(range.startDate)
    const end = dateToSql(range.endDate)

    return await db.query<SalesByPaymentMethod>(
      `
      SELECT
        s.payment_method as method,
        COALESCE(SUM(s.total), 0) as amount,
        COUNT(*) as transactions
      FROM sales s
      WHERE date(s.created_at) >= ? AND date(s.created_at) <= ?
        AND s.status IN ('completed', 'partially_returned')
      GROUP BY s.payment_method
      ORDER BY amount DESC
      `,
      [start, end]
    )
  }

  async function getTopCustomers(range: DateRange): Promise<TopCustomer[]> {
    const start = dateToSql(range.startDate)
    const end = dateToSql(range.endDate)

    return await db.query<TopCustomer>(
      `
      SELECT
        s.customer_id as customerId,
        COALESCE(c.name, 'Walk-in') as customerName,
        COALESCE(SUM(s.total), 0) as totalSpent,
        COUNT(*) as transactions
      FROM sales s
      LEFT JOIN customers c ON s.customer_id = c.id
      WHERE date(s.created_at) >= ? AND date(s.created_at) <= ?
        AND s.status IN ('completed', 'partially_returned')
      GROUP BY s.customer_id, c.name
      ORDER BY totalSpent DESC
      LIMIT 20
      `,
      [start, end]
    )
  }

  async function getInventoryValuation(): Promise<InventoryValuation> {
    const row = await db.get<{
      totalCost: number
      totalRetail: number
      productCount: number
      lowStockCount: number
    }>(
      `
      SELECT
        COALESCE(SUM(cost * stock), 0) as totalCost,
        COALESCE(SUM(price * stock), 0) as totalRetail,
        COUNT(*) as productCount,
        SUM(CASE WHEN stock <= min_stock THEN 1 ELSE 0 END) as lowStockCount
      FROM products
      WHERE active = 1
      `
    )

    return {
      totalCost: row?.totalCost ?? 0,
      totalRetail: row?.totalRetail ?? 0,
      productCount: row?.productCount ?? 0,
      lowStockCount: row?.lowStockCount ?? 0,
    }
  }

  async function getLowStockProducts(): Promise<LowStockProduct[]> {
    return await db.query<LowStockProduct>(
      `
      SELECT
        id,
        name,
        sku,
        stock,
        min_stock as minStock,
        unit,
        price
      FROM products
      WHERE active = 1 AND stock <= min_stock
      ORDER BY stock ASC
      `
    )
  }

  async function loadDashboardData(): Promise<{
    summary: SalesSummary
    today: SalesSummary
    last7Days: SalesByDay[]
    lowStockCount: number
    inventory: InventoryValuation
  }> {
    loading.value = true
    error.value = null
    try {
      const today = new Date().toISOString().split('T')[0]
      const sevenDaysAgo = new Date(Date.now() - 6 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
      const thirtyDaysAgo = new Date(Date.now() - 29 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]

      const [summary, todaySummary, last7Days, lowStock, inventory] = await Promise.all([
        getSalesSummary({ startDate: thirtyDaysAgo, endDate: today }),
        getSalesSummary({ startDate: today, endDate: today }),
        getSalesByDay({ startDate: sevenDaysAgo, endDate: today }),
        getLowStockProducts(),
        getInventoryValuation(),
      ])

      return {
        summary,
        today: todaySummary,
        last7Days,
        lowStockCount: lowStock.length,
        inventory,
      }
    } catch (err) {
      error.value = err instanceof Error ? err.message : 'Failed to load reports'
      throw err
    } finally {
      loading.value = false
    }
  }

  return {
    loading,
    error,
    getSalesSummary,
    getSalesByDay,
    getSalesByProduct,
    getSalesByCategory,
    getSalesByPaymentMethod,
    getTopCustomers,
    getInventoryValuation,
    getLowStockProducts,
    loadDashboardData,
  }
})
