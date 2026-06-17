export interface CartItem {
  productId: number
  variantId: number | null
  productName: string
  sku: string | null
  unitPrice: number
  quantity: number
  discount: number
  taxRate: number
  lineTotal: number
}

export interface PaymentInput {
  method: string
  amount: number
  reference?: string | null
}

export interface Sale {
  id: number
  invoiceNo: string
  customerId: number | null
  userId: number
  shiftId: number | null
  subtotal: number
  taxAmount: number
  discount: number
  total: number
  paidAmount: number
  changeAmount: number
  pendingAmount: number
  paymentMethod: string
  status: 'completed' | 'returned' | 'partially_returned' | 'cancelled'
  notes: string | null
  createdAt: string
  customerName?: string
  cashierName?: string
}

export interface SaleItem extends CartItem {
  id: number
  saleId: number
}

export interface ReturnItemInput {
  saleItemId: number
  productId: number
  variantId: number | null
  quantity: number
  refundAmount: number
}

export interface ReturnSaleInput {
  saleId: number
  userId: number
  reason: string | null
  items: ReturnItemInput[]
}

export interface ReturnRecord {
  id: number
  originalSaleId: number
  userId: number
  refundAmount: number
  reason: string | null
  createdAt: string
}

export interface ReturnItem {
  id: number
  returnId: number
  saleItemId: number
  quantity: number
  refundAmount: number
}
