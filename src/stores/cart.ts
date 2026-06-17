import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { CartItem, Product, ProductVariant } from '@/types'

export const useCartStore = defineStore('cart', () => {
  const items = ref<CartItem[]>([])
  const customerId = ref<number | null>(null)
  const discountAmount = ref(0)
  const taxRate = ref(0)

  const itemDiscountTotal = computed(() =>
    items.value.reduce((sum, item) => sum + item.discount * item.quantity, 0)
  )

  const subtotal = computed(() =>
    items.value.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0)
  )

  const taxableSubtotal = computed(() =>
    Math.max(0, subtotal.value - itemDiscountTotal.value)
  )

  const taxAmount = computed(() => {
    const taxable = Math.max(0, taxableSubtotal.value - discountAmount.value)
    return Number((taxable * (taxRate.value / 100)).toFixed(2))
  })

  const total = computed(() => {
    return Number((taxableSubtotal.value - discountAmount.value + taxAmount.value).toFixed(2))
  })

  const itemCount = computed(() =>
    items.value.reduce((sum, item) => sum + item.quantity, 0)
  )

  function recalculateLine(item: CartItem): void {
    const base = item.unitPrice * item.quantity
    const discount = item.discount * item.quantity
    const taxable = Math.max(0, base - discount)
    const tax = Number((taxable * (item.taxRate / 100)).toFixed(2))
    item.lineTotal = Number((taxable + tax).toFixed(2))
  }

  function recalculateAll(): void {
    items.value.forEach(recalculateLine)
  }

  function addProduct(product: Product, quantity = 1, variant?: ProductVariant): void {
    const variantId = variant?.id ?? null
    const existing = items.value.find(
      (item) => item.productId === product.id && item.variantId === variantId
    )

    const unitPrice = variant
      ? Number((product.price + variant.priceModifier).toFixed(2))
      : product.price
    const productName = variant ? `${product.name} (${variant.name})` : product.name
    const sku = variant?.sku ?? product.sku
    const taxRateValue = product.taxRate > 0 ? product.taxRate : taxRate.value
    const productDiscount = Math.max(0, product.discount ?? 0)

    if (existing) {
      existing.quantity += quantity
      if (productDiscount > 0) {
        existing.discount = productDiscount
      }
      recalculateLine(existing)
    } else {
      const newItem: CartItem = {
        productId: product.id,
        variantId,
        productName,
        sku,
        unitPrice,
        quantity,
        discount: productDiscount,
        taxRate: taxRateValue,
        lineTotal: 0,
      }
      recalculateLine(newItem)
      items.value.push(newItem)
    }
  }

  function updateQuantity(productId: number, quantity: number, variantId: number | null = null): void {
    const item = items.value.find(
      (i) => i.productId === productId && i.variantId === variantId
    )
    if (!item) return

    if (quantity <= 0) {
      removeItem(productId, variantId)
      return
    }

    item.quantity = quantity
    recalculateLine(item)
  }

  function updateItemDiscount(productId: number, discount: number, variantId: number | null = null): void {
    const item = items.value.find(
      (i) => i.productId === productId && i.variantId === variantId
    )
    if (!item) return

    item.discount = Math.max(0, discount)
    recalculateLine(item)
  }

  function removeItem(productId: number, variantId: number | null = null): void {
    const index = items.value.findIndex(
      (i) => i.productId === productId && i.variantId === variantId
    )
    if (index >= 0) {
      items.value.splice(index, 1)
    }
  }

  function clearCart(): void {
    items.value = []
    customerId.value = null
    discountAmount.value = 0
  }

  function setDiscount(amount: number): void {
    discountAmount.value = Math.max(0, amount)
  }

  function setTaxRate(rate: number): void {
    taxRate.value = rate
    recalculateAll()
  }

  function setCustomer(id: number | null): void {
    customerId.value = id
  }

  function getHeldCartData(): string {
    return JSON.stringify({
      items: items.value,
      customerId: customerId.value,
      discountAmount: discountAmount.value,
      taxRate: taxRate.value,
    })
  }

  function restoreHeldCartData(data: string): void {
    try {
      const parsed = JSON.parse(data) as {
        items: CartItem[]
        customerId: number | null
        discountAmount: number
        taxRate: number
      }
      items.value = parsed.items ?? []
      customerId.value = parsed.customerId ?? null
      discountAmount.value = parsed.discountAmount ?? 0
      taxRate.value = parsed.taxRate ?? 0
    } catch (err) {
      console.error('restoreHeldCartData error:', err)
      clearCart()
    }
  }

  return {
    items,
    customerId,
    discountAmount,
    itemDiscountTotal,
    taxRate,
    subtotal,
    taxAmount,
    total,
    itemCount,
    addProduct,
    updateQuantity,
    updateItemDiscount,
    removeItem,
    clearCart,
    setDiscount,
    setTaxRate,
    setCustomer,
    getHeldCartData,
    restoreHeldCartData,
  }
})
