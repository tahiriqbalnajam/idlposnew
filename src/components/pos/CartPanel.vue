<script setup lang="ts">
import { computed } from 'vue'
import { Delete, Money, FolderOpened, List } from '@element-plus/icons-vue'
import { useCartStore } from '@/stores/cart'
import { formatCurrency } from '@/utils/format'

const cart = useCartStore()

const subtotal = computed(() => cart.subtotal)
const taxAmount = computed(() => cart.taxAmount)
const total = computed(() => cart.total)
const discountAmount = computed(() => cart.discountAmount)
const itemDiscountTotal = computed(() => cart.itemDiscountTotal)

const emit = defineEmits<{
  (e: 'hold'): void
  (e: 'pay'): void
  (e: 'recall'): void
}>()

type CartLineItem = typeof cart.items[0]

function selectOnFocus(e: FocusEvent) {
  const target = e.target as HTMLInputElement | null
  if (target && typeof target.select === 'function') {
    target.select()
  }
}

function formatAmount(value: number): string {
  return value.toLocaleString('en-PK', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}

function updateQuantity(item: CartLineItem, quantity: number | string | undefined) {
  const qty = Number(quantity)
  if (Number.isNaN(qty)) return
  cart.updateQuantity(item.productId, qty, item.variantId)
}

function updateItemDiscount(item: CartLineItem, discount: number | string | undefined) {
  const value = Number(discount)
  if (Number.isNaN(value) || value < 0) return
  cart.updateItemDiscount(item.productId, value, item.variantId)
}

function remove(item: CartLineItem) {
  cart.removeItem(item.productId, item.variantId)
}

function clear() {
  cart.clearCart()
}

function setDiscountAmount(value: number | string | undefined) {
  const amount = Number(value)
  if (Number.isNaN(amount)) return
  cart.setDiscount(amount)
}
</script>

<template>
  <div class="cart-panel">
    <div class="cart-header">
      <h3>Cart ({{ cart.itemCount }} items)</h3>
      <ElButton link type="danger" size="small" class="clear-btn" @click="clear">Clear</ElButton>
    </div>

    <div v-if="cart.items.length === 0" class="cart-empty">No items yet</div>

    <template v-else>
      <div class="cart-table-header">
        <span class="header-cell name">Name</span>
        <span class="header-cell qty">Qty</span>
        <span class="header-cell disc">Disc</span>
        <span class="header-cell total">Total</span>
        <span class="header-cell action"></span>
      </div>

      <div class="cart-items">
        <div v-for="item in cart.items" :key="`${item.productId}-${item.variantId}`" class="cart-item">
          <div class="cart-table-row">
            <div class="row-cell name">
              <div class="product-name" :title="item.productName">{{ item.productName }}</div>
              <div class="product-unit-price">{{ formatCurrency(item.unitPrice) }}</div>
            </div>

            <div class="row-cell qty">
              <ElInputNumber
                :model-value="item.quantity"
                :min="1"
                :precision="0"
                :controls="false"
                size="small"
                class="qty-input compact-input"
                @change="(val: number | string | undefined) => updateQuantity(item, val)"
                @focus="selectOnFocus"
              />
            </div>

            <div class="row-cell disc">
              <ElInputNumber
                :model-value="item.discount"
                :min="0"
                :precision="0"
                :controls="false"
                size="small"
                class="discount-input compact-input"
                @change="(val: number | string | undefined) => updateItemDiscount(item, val)"
                @focus="selectOnFocus"
              />
            </div>

            <div class="row-cell total">{{ formatAmount(item.lineTotal) }}</div>

            <div class="row-cell action">
              <ElButton link type="danger" size="small" class="delete-btn" @click="remove(item)">
                <ElIcon><Delete /></ElIcon>
              </ElButton>
            </div>
          </div>
        </div>
      </div>
    </template>

    <div class="cart-footer">
      <div class="cart-discount">
        <label class="order-discount-label">Order Discount</label>
        <ElInputNumber
          :model-value="discountAmount"
          :min="0"
          :precision="0"
          :controls="false"
          size="small"
          class="discount-input compact-input order-discount-input"
          @change="setDiscountAmount"
          @focus="selectOnFocus"
        >
          <template #suffix>{{ formatCurrency(0).split(' ')[0] }}</template>
        </ElInputNumber>
      </div>

      <div class="cart-totals">
        <div class="cart-total-line">
          <span>Subtotal</span>
          <span>{{ formatCurrency(subtotal) }}</span>
        </div>
        <div v-if="itemDiscountTotal > 0" class="cart-total-line">
          <span>Item Discount</span>
          <span>-{{ formatCurrency(itemDiscountTotal) }}</span>
        </div>
        <div v-if="discountAmount > 0" class="cart-total-line">
          <span>Order Discount</span>
          <span>-{{ formatCurrency(discountAmount) }}</span>
        </div>
        <div class="cart-total-line">
          <span>Tax</span>
          <span>{{ formatCurrency(taxAmount) }}</span>
        </div>
        <div class="cart-total-line grand-total">
          <span>TOTAL</span>
          <span>{{ formatAmount(total) }}</span>
        </div>
      </div>

      <div class="cart-actions">
        <ElButtonGroup class="secondary-actions">
          <ElButton
            size="default"
            class="action-btn recall-btn"
            @click="emit('recall')"
          >
            <ElIcon><List /></ElIcon>
          </ElButton>
          <ElButton
            size="default"
            type="warning"
            class="action-btn hold-btn"
            :disabled="cart.items.length === 0"
            @click="emit('hold')"
          >
            <ElIcon><FolderOpened /></ElIcon>
            Hold
          </ElButton>
        </ElButtonGroup>
        <ElButton
          type="success"
          size="default"
          class="action-btn pay-btn"
          :disabled="cart.items.length === 0"
          @click="emit('pay')"
        >
          <ElIcon><Money /></ElIcon>
          PAY {{ formatAmount(total) }}
        </ElButton>
      </div>
    </div>
  </div>
</template>

<style scoped>
.cart-panel {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  height: 100%;
  padding: 0.5rem;
  background: var(--bg-secondary);
  border-left: 1px solid var(--border-color);
  overflow: hidden;
}

.cart-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-shrink: 0;
}

.clear-btn,
.delete-btn {
  color: #ef4444 !important;
}

.clear-btn:hover,
.delete-btn:hover {
  color: #f87171 !important;
}

html:not(.dark) .clear-btn,
html:not(.dark) .delete-btn {
  color: #fff !important;
}

html:not(.dark) .clear-btn:hover,
html:not(.dark) .delete-btn:hover {
  color: #b91c1c !important;
}

.cart-header h3 {
  margin: 0;
  font-size: 0.9rem;
}

.cart-empty {
  text-align: center;
  color: var(--text-secondary);
  padding: 1rem 0;
  flex: 1;
  overflow-y: auto;
}

.cart-table-header {
  display: grid;
  grid-template-columns: 1fr 65px 65px 60px 28px;
  gap: 0.25rem;
  align-items: center;
  padding: 0 0.4rem 0.25rem;
  border-bottom: 1px solid var(--border-color);
  font-size: 0.65rem;
  font-weight: 600;
  color: var(--text-secondary);
  text-transform: uppercase;
  letter-spacing: 0.3px;
  flex-shrink: 0;
}

.header-cell {
  text-align: center;
}

.header-cell.name {
  text-align: left;
}

.header-cell.total {
  text-align: right;
}

.cart-items {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  flex: 1;
  min-height: 0;
  overflow-y: auto;
}

.cart-item {
  padding: 0.35rem 0.4rem;
  background: var(--bg-primary);
  border-radius: var(--el-border-radius-base);
  flex-shrink: 0;
}

.cart-table-row {
  display: grid;
  grid-template-columns: 1fr 65px 65px 60px 28px;
  gap: 0.25rem;
  align-items: center;
}

.row-cell {
  min-width: 0;
  text-align: center;
}

.row-cell.name {
  text-align: left;
}

.row-cell.total {
  text-align: right;
  font-weight: 700;
  color: var(--accent-primary);
  font-size: 0.8rem;
}

.product-name {
  font-weight: 500;
  font-size: 0.8rem;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.product-unit-price {
  font-size: 0.7rem;
  color: var(--text-secondary);
}

.qty-input,
.discount-input {
  width: 100%;
}

.compact-input :deep(.el-input__wrapper) {
  padding: 0 2px;
  min-height: 24px;
}

.compact-input :deep(.el-input__inner) {
  height: 22px;
  line-height: 22px;
  font-size: 0.75rem;
  text-align: center;
  padding: 0 1px;
}

.compact-input :deep(.el-input__suffix) {
  font-size: 0.65rem;
}

.cart-footer {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  padding: 0.5rem 0.25rem 0.75rem;
  border-top: 1px solid var(--border-color);
  flex-shrink: 0;
}

.cart-discount {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.order-discount-label {
  font-size: 0.7rem;
  color: var(--text-secondary);
  text-transform: uppercase;
  letter-spacing: 0.3px;
  white-space: nowrap;
}

.order-discount-input {
  max-width: 120px;
}

.cart-totals {
  display: flex;
  flex-direction: column;
  gap: 0.2rem;
}

.cart-total-line {
  display: flex;
  justify-content: space-between;
  font-size: 0.8rem;
}

.grand-total {
  font-size: 1rem;
  font-weight: 700;
  margin-top: 0.2rem;
}

.cart-actions {
  display: grid;
  grid-template-columns: auto 1.5fr;
  gap: 0.5rem;
}

.secondary-actions {
  display: flex;
}

.secondary-actions :deep(.el-button:first-child) {
  padding-left: 0.5rem;
  padding-right: 0.5rem;
  min-width: 44px;
}

.action-btn {
  min-height: 40px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.35rem;
  font-size: 0.9rem;
}

html.dark .pay-btn,
.pay-btn {
  width: 100%;
  font-weight: 600;
  background: linear-gradient(135deg, #10b981 0%, #059669 100%) !important;
  border-color: transparent !important;
  color: #ffffff !important;
  box-shadow: 0 2px 6px rgba(5, 150, 105, 0.35) !important;
}

html.dark .pay-btn:hover,
.pay-btn:hover {
  background: linear-gradient(135deg, #34d399 0%, #10b981 100%) !important;
  box-shadow: 0 4px 10px rgba(5, 150, 105, 0.4) !important;
}

html.dark .pay-btn.is-disabled,
.pay-btn.is-disabled {
  background: linear-gradient(135deg, #6b7280 0%, #4b5563 100%) !important;
  color: #e5e7eb !important;
  box-shadow: none !important;
}

html.dark .hold-btn,
.hold-btn {
  background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%) !important;
  border-color: transparent !important;
  color: #ffffff !important;
  box-shadow: 0 2px 6px rgba(217, 119, 6, 0.35) !important;
}

html.dark .hold-btn:hover,
.hold-btn:hover {
  background: linear-gradient(135deg, #fbbf24 0%, #f59e0b 100%) !important;
  box-shadow: 0 4px 10px rgba(217, 119, 6, 0.4) !important;
}

html.dark .hold-btn.is-disabled,
.hold-btn.is-disabled {
  background: linear-gradient(135deg, #9ca3af 0%, #6b7280 100%) !important;
  color: #f3f4f6 !important;
  box-shadow: none !important;
}

.hold-btn :deep(.el-icon),
.recall-btn :deep(.el-icon) {
  font-size: 1rem;
}

.recall-btn {
  background: linear-gradient(135deg, #64748b 0%, #475569 100%) !important;
  border-color: transparent !important;
  color: #ffffff !important;
}

.recall-btn:hover {
  background: linear-gradient(135deg, #94a3b8 0%, #64748b 100%) !important;
}

/* Element Plus injects button-type colors through nested classes.
   Force our custom gradient and white text to win on the inner span too. */
.cart-actions :deep(.el-button.pay-btn > span),
.cart-actions :deep(.el-button.hold-btn > span) {
  background: transparent !important;
  color: #ffffff !important;
}

/* Ensure the gradient on the root button itself wins. */
.cart-actions :deep(.el-button.pay-btn) {
  background: linear-gradient(135deg, #10b981 0%, #059669 100%) !important;
  border-color: transparent !important;
}

.cart-actions :deep(.el-button.hold-btn) {
  background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%) !important;
  border-color: transparent !important;
}

/* Disabled states: muted gray, light text. */
.cart-actions :deep(.el-button.pay-btn.is-disabled),
.cart-actions :deep(.el-button.hold-btn.is-disabled),
.cart-actions :deep(.el-button.pay-btn.is-disabled > span),
.cart-actions :deep(.el-button.hold-btn.is-disabled > span) {
  background: linear-gradient(135deg, #9ca3af 0%, #6b7280 100%) !important;
  color: #f3f4f6 !important;
}
</style>
