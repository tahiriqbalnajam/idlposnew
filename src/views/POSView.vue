
<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, watch } from 'vue'
import { Search, Grid, List } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import { useProductsStore } from '@/stores/products'
import { useCartStore } from '@/stores/cart'
import { useSettingsStore } from '@/stores/settings'
import { useShiftStore } from '@/stores/shift'
import { useHeldSalesStore } from '@/stores/heldSales'
import { useAuthStore } from '@/stores/auth'
import CategoryTabs from '@/components/pos/CategoryTabs.vue'
import ProductCard from '@/components/pos/ProductCard.vue'
import ProductList from '@/components/pos/ProductList.vue'
import CartPanel from '@/components/pos/CartPanel.vue'
import PaymentModal from '@/components/pos/PaymentModal.vue'
import ReceiptPreview from '@/components/pos/ReceiptPreview.vue'
import VariantSelectorDialog from '@/components/pos/VariantSelectorDialog.vue'
import type { Product, CartItem, ProductVariant } from '@/types'

const productsStore = useProductsStore()
const cartStore = useCartStore()
const settingsStore = useSettingsStore()
const shiftStore = useShiftStore()
const heldSalesStore = useHeldSalesStore()
const authStore = useAuthStore()

const search = ref('')
const selectedCategory = ref<number | null>(null)
const searchInput = ref<HTMLInputElement | null>(null)
const showPayment = ref(false)
const showReceipt = ref(false)
const showHeldSales = ref(false)
const viewMode = ref<'grid' | 'list'>('list')
const selectedSuggestionIndex = ref(-1)
const variantSelectorProduct = ref<Product | null>(null)
const posPageSize = ref(30)
const posCurrentPage = ref(1)
const posTotalCount = ref(0)
const lastSale = ref<{
  saleId: number
  invoiceNo: string
  items: CartItem[]
  total: number
  subtotal: number
  taxAmount: number
  discount: number
  paidAmount: number
  changeAmount: number
  paymentMethod: string
  createdAt: string
} | null>(null)

const baseProducts = computed(() => productsStore.products)

const searchQuery = computed(() => search.value.trim().toLowerCase())

const hasActiveSearch = computed(() => searchQuery.value.length > 0)

const suggestedProducts = computed(() => {
  if (!hasActiveSearch.value) return []
  const q = searchQuery.value
  const products = baseProducts.value
    .filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        (p.barcode ?? '').toLowerCase().includes(q)
    )
    .slice(0, 10)
  return products
})

const displayedProducts = computed(() => {
  if (hasActiveSearch.value) return suggestedProducts.value
  return baseProducts.value
})

async function loadPosPage(page = 1) {
  posCurrentPage.value = page
  await productsStore.loadProductsPage(selectedCategory.value, page, posPageSize.value)
  posTotalCount.value = await productsStore.countProducts(selectedCategory.value)
}

function refreshPos() {
  void loadPosPage(1)
}

onMounted(() => {
  void loadPosPage(1)
  void productsStore.loadCategories()
  void settingsStore.loadSettings()
  void shiftStore.loadOpenShift()

  watch(
    () => settingsStore.loaded,
    (loaded) => {
      if (loaded) {
        cartStore.setTaxRate(settingsStore.taxRate)
      }
    },
    { immediate: true }
  )

  watch(
    () => suggestedProducts.value,
    () => {
      selectedSuggestionIndex.value = suggestedProducts.value.length > 0 ? 0 : -1
    }
  )

  watch(
    () => selectedCategory.value,
    () => {
      void loadPosPage(1)
    }
  )

  focusSearch()
  window.addEventListener('keydown', handleKeyDown)
})

onUnmounted(() => {
  window.removeEventListener('keydown', handleKeyDown)
})

function focusSearch() {
  searchInput.value?.focus()
}

function addToCart(product: Product) {
  if (product.stock <= 0) {
    ElMessage.warning(`${product.name} is out of stock`)
    return
  }

  if (product.variants && product.variants.length > 0) {
    variantSelectorProduct.value = product
    return
  }

  cartStore.addProduct(product)
  clearSearch()
}

function onVariantSelected(variant: ProductVariant) {
  const product = variantSelectorProduct.value
  if (!product) return
  if (variant.stock <= 0) {
    ElMessage.warning(`${variant.name} is out of stock`)
    return
  }
  cartStore.addProduct(product, 1, variant)
  variantSelectorProduct.value = null
  clearSearch()
}

function clearSearch() {
  search.value = ''
  selectedSuggestionIndex.value = -1
  focusSearch()
}

function onSearchEnter() {
  if (suggestedProducts.value.length === 0) return
  const index = selectedSuggestionIndex.value >= 0 ? selectedSuggestionIndex.value : 0
  const product = suggestedProducts.value[index]
  if (product) {
    addToCart(product)
  }
}

function handleKeyDown(event: KeyboardEvent) {
  const target = event.target as HTMLElement
  const isInput =
    target.tagName === 'INPUT' ||
    target.tagName === 'TEXTAREA' ||
    target.isContentEditable

  if (event.key === 'F5') {
    event.preventDefault()
    search.value = ''
    selectedSuggestionIndex.value = -1
    focusSearch()
    return
  }

  if (event.key === 'F6') {
    event.preventDefault()
    if (cartStore.items.length > 0) {
      openPayment()
    }
    return
  }

  if (event.key === 'F3') {
    event.preventDefault()
    cartStore.clearCart()
    ElMessage.info('Cart cleared')
    return
  }

  if (isInput && hasActiveSearch.value) {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      selectedSuggestionIndex.value = Math.min(
        selectedSuggestionIndex.value + 1,
        suggestedProducts.value.length - 1
      )
      scrollSelectedIntoView()
      return
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault()
      selectedSuggestionIndex.value = Math.max(selectedSuggestionIndex.value - 1, 0)
      scrollSelectedIntoView()
      return
    }
    if (event.key === 'Escape') {
      search.value = ''
      selectedSuggestionIndex.value = -1
      focusSearch()
      return
    }
  }
}

const suggestionListRef = ref<HTMLElement | null>(null)

function scrollSelectedIntoView() {
  if (!suggestionListRef.value) return
  const items = suggestionListRef.value.querySelectorAll('.product-list-item')
  const item = items[selectedSuggestionIndex.value]
  if (item) {
    item.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }
}

function openPayment() {
  if (cartStore.items.length === 0) {
    ElMessage.warning('Cart is empty')
    return
  }
  showPayment.value = true
}

async function holdCart() {
  if (cartStore.items.length === 0) {
    ElMessage.warning('Cart is empty')
    return
  }
  if (!authStore.user) {
    ElMessage.error('Not authenticated')
    return
  }

  try {
    const result = await heldSalesStore.saveHeldSale(
      authStore.user.id,
      cartStore.getHeldCartData(),
      cartStore.customerId,
      null
    )

    if (result.success) {
      ElMessage.success('Cart held successfully')
      cartStore.clearCart()
    } else {
      ElMessage.error(result.message || 'Failed to hold cart')
    }
  } catch (err) {
    console.error('holdCart error:', err)
    ElMessage.error('Failed to hold cart')
  }
}

async function openHeldSales() {
  if (!authStore.user) return
  await heldSalesStore.loadHeldSales(authStore.user.id)
  showHeldSales.value = true
}

async function recallHeldSale(heldSale: { id: number; cartData: string }) {
  cartStore.restoreHeldCartData(heldSale.cartData)
  await heldSalesStore.deleteHeldSale(heldSale.id)
  showHeldSales.value = false
  ElMessage.success('Cart recalled')
}

function onSaleCompleted(payload: {
  saleId: number
  invoiceNo: string
  items: CartItem[]
  total: number
  subtotal: number
  taxAmount: number
  discount: number
  itemDiscountTotal: number
  paidAmount: number
  changeAmount: number
  paymentMethod: string
  createdAt: string
  customerName?: string
}) {
  lastSale.value = {
    saleId: payload.saleId,
    invoiceNo: payload.invoiceNo,
    items: payload.items,
    total: payload.total,
    subtotal: payload.subtotal,
    taxAmount: payload.taxAmount,
    discount: payload.discount,
    paidAmount: payload.paidAmount,
    changeAmount: payload.changeAmount,
    paymentMethod: payload.paymentMethod,
    createdAt: payload.createdAt,
  }
  cartStore.clearCart()
  void loadPosPage(posCurrentPage.value)
  showReceipt.value = true
}
</script>

<template>
  <div class="pos-view">
    <div class="pos-products">
      <div class="pos-toolbar">
        <ElInput
          ref="searchInput"
          v-model="search"
          placeholder="Scan barcode or type product name (F5)"
          size="default"
          clearable
          class="pos-search"
          @keyup.enter="onSearchEnter"
        >
          <template #prefix>
            <ElIcon><Search /></ElIcon>
          </template>
        </ElInput>

        <ElButtonGroup class="view-toggle">
          <ElButton
            :type="viewMode === 'grid' ? 'primary' : 'default'"
            size="small"
            @click="viewMode = 'grid'"
          >
            <ElIcon><Grid /></ElIcon>
          </ElButton>
          <ElButton
            :type="viewMode === 'list' ? 'primary' : 'default'"
            size="small"
            @click="viewMode = 'list'"
          >
            <ElIcon><List /></ElIcon>
          </ElButton>
        </ElButtonGroup>
      </div>

      <div v-if="hasActiveSearch" ref="suggestionListRef" class="suggestions-panel">
        <div class="suggestions-header">
          {{ suggestedProducts.length }} result{{ suggestedProducts.length === 1 ? '' : 's' }}
        </div>
        <ProductList
          :products="suggestedProducts"
          :selected-index="selectedSuggestionIndex"
          @select="addToCart"
        />
      </div>

      <template v-else>
        <CategoryTabs v-model="selectedCategory" />

        <div v-if="viewMode === 'grid'" class="pos-grid">
          <ProductCard
            v-for="product in displayedProducts"
            :key="product.id"
            :product="product"
            @click="addToCart"
          />
        </div>

        <ProductList
          v-else
          :products="displayedProducts"
          @click="addToCart"
        />

        <div v-if="posTotalCount > posPageSize" class="pos-pagination">
          <ElPagination
            v-model:current-page="posCurrentPage"
            v-model:page-size="posPageSize"
            :total="posTotalCount"
            :page-sizes="[20, 30, 50]"
            layout="prev, pager, next"
            size="small"
            background
            @size-change="(size: number) => { posPageSize = size; refreshPos() }"
            @current-change="loadPosPage"
          />
        </div>
      </template>
    </div>

    <CartPanel
      class="pos-cart"
      @hold="holdCart"
      @pay="openPayment"
      @recall="openHeldSales"
    />

    <PaymentModal v-model:visible="showPayment" @sale-completed="onSaleCompleted" />

    <ElDialog v-model="showHeldSales" title="Held Carts" width="500px">
      <div v-if="heldSalesStore.heldSales.length === 0" class="held-empty">No held carts</div>
      <div v-else class="held-list">
        <div
          v-for="held in heldSalesStore.heldSales"
          :key="held.id"
          class="held-item"
        >
          <div class="held-info">
            <div class="held-title">#{{ held.id }} — {{ held.customerId ? 'Customer ' + held.customerId : 'Walk-in' }}</div>
            <div class="held-meta">{{ new Date(held.createdAt).toLocaleString() }}</div>
          </div>
          <ElButton type="primary" size="small" @click="recallHeldSale(held)">Recall</ElButton>
        </div>
      </div>
    </ElDialog>

    <ReceiptPreview
      v-if="lastSale"
      v-model:visible="showReceipt"
      :sale-id="lastSale.saleId"
      :invoice-no="lastSale.invoiceNo"
      :items="lastSale.items"
      :total="lastSale.total"
      :subtotal="lastSale.subtotal"
      :tax-amount="lastSale.taxAmount"
      :discount="lastSale.discount"
      :paid-amount="lastSale.paidAmount"
      :change-amount="lastSale.changeAmount"
      :payment-method="lastSale.paymentMethod"
      :created-at="lastSale.createdAt"
    />

    <VariantSelectorDialog
      :product="variantSelectorProduct"
      @confirm="onVariantSelected"
      @cancel="variantSelectorProduct = null"
    />
  </div>
</template>

<style scoped>
.pos-view {
  display: grid;
  grid-template-columns: 1fr 420px;
  gap: 0;
  height: 100%;
  overflow: hidden;
}

.pos-products {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  padding: 0.75rem;
  overflow: hidden;
  min-width: 0;
}

.pos-products > * {
  flex-shrink: 0;
}

.pos-products .pos-grid,
.pos-products .product-list {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
}

.pos-toolbar {
  display: flex;
  gap: 0.5rem;
  align-items: center;
}

.pos-search {
  flex: 1;
}

.view-toggle {
  flex-shrink: 0;
}

.suggestions-panel {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  flex: 1;
  overflow: hidden;
}

.suggestions-header {
  font-size: 0.75rem;
  color: var(--text-secondary);
}

.pos-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(130px, 1fr));
  gap: 0.5rem;
  overflow-y: auto;
  padding-right: 0.5rem;
}

.pos-cart {
  height: 100%;
}

.pos-pagination {
  display: flex;
  justify-content: flex-end;
  padding: 0.5rem 0.25rem;
  flex-shrink: 0;
}

:deep(.pos-pagination .el-pagination) {
  flex-wrap: wrap;
  justify-content: flex-end;
}

.held-empty {
  text-align: center;
  color: var(--text-secondary);
  padding: 1.5rem 0;
}

.held-list {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.held-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0.75rem;
  background: var(--bg-primary);
  border-radius: var(--el-border-radius-base);
  border: 1px solid var(--border-color);
}

.held-title {
  font-weight: 500;
  font-size: 0.9rem;
}

.held-meta {
  font-size: 0.75rem;
  color: var(--text-secondary);
  margin-top: 0.25rem;
}
</style>
