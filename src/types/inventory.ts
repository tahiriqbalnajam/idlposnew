export interface InventoryMovement {
  id: number
  productId: number
  variantId: number | null
  type: 'purchase' | 'sale' | 'return' | 'adjustment' | 'damage' | 'transfer'
  quantity: number
  reason: string | null
  referenceId: number | null
  userId: number | null
  createdAt: string
  productName?: string
}
