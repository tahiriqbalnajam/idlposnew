export interface Category {
  id: number
  name: string
  parentId: number | null
  sortOrder: number
  active: boolean
}

export interface ProductVariant {
  id: number
  productId: number
  name: string
  sku: string | null
  barcode: string | null
  priceModifier: number
  stock: number
}

export interface Product {
  id: number
  sku: string
  barcode: string | null
  name: string
  description: string | null
  categoryId: number | null
  categoryName?: string
  price: number
  cost: number
  stock: number
  minStock: number
  unit: string
  imagePath: string | null
  taxRate: number
  discount: number
  active: boolean
  createdAt: string
  updatedAt: string
  variants?: ProductVariant[]
}
