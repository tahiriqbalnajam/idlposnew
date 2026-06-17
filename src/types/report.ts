export interface SalesSummary {
  totalSales: number
  totalTransactions: number
  totalItems: number
  totalTax: number
  totalDiscount: number
  totalItemDiscount: number
  averageOrderValue: number
}

export interface SalesByDay {
  date: string
  total: number
  transactions: number
  items: number
  discount: number
}

export interface SalesByProduct {
  productId: number
  productName: string
  sku: string | null
  quantity: number
  revenue: number
  discount: number
}

export interface SalesByCategory {
  categoryId: number | null
  categoryName: string
  revenue: number
  quantity: number
  transactions: number
  discount: number
}

export interface SalesByPaymentMethod {
  method: string
  amount: number
  transactions: number
}

export interface TopCustomer {
  customerId: number | null
  customerName: string
  totalSpent: number
  transactions: number
}

export interface InventoryValuation {
  totalCost: number
  totalRetail: number
  productCount: number
  lowStockCount: number
}

export interface LowStockProduct {
  id: number
  name: string
  sku: string | null
  stock: number
  minStock: number
  unit: string
  price: number
}
