
<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { ElMessage } from 'element-plus'
import { useProductsStore } from '@/stores/products'
import { useDatabase } from '@/composables/useDatabase'
import type { Product, InventoryMovement } from '@/types'
import { formatDateTime, formatCurrency } from '@/utils/format'
import StockAdjustment from '@/components/inventory/StockAdjustment.vue'

const db = useDatabase()
const productsStore = useProductsStore()

const movements = ref<InventoryMovement[]>([])
const loadingMovements = ref(false)
const showAdjustment = ref(false)
const adjustmentProduct = ref<Product | null>(null)

const lowStockProducts = computed(() => productsStore.lowStockProducts)

onMounted(() => {
  void productsStore.loadProducts()
  void loadMovements()
})

async function loadMovements() {
  loadingMovements.value = true
  try {
    movements.value = await db.query<InventoryMovement>(`
      SELECT im.id, im.product_id as productId, im.type, im.quantity, im.reason,
             im.reference_id as referenceId, im.created_at as createdAt, p.name as productName
      FROM inventory_movements im
      LEFT JOIN products p ON im.product_id = p.id
      ORDER BY im.created_at DESC
      LIMIT 100
    `)
  } finally {
    loadingMovements.value = false
  }
}

function asProduct(row: unknown): Product {
  return row as Product
}

function handleAdjust(product: Product) {
  adjustmentProduct.value = product
  showAdjustment.value = true
}

function onAdjusted() {
  void productsStore.loadProducts()
  void loadMovements()
}

async function exportInventoryCsv() {
  const rows = productsStore.products.map((p) => ({
    SKU: p.sku,
    Name: p.name,
    Category: p.categoryName || '',
    Price: p.price,
    Cost: p.cost,
    Stock: p.stock,
    MinStock: p.minStock,
    Unit: p.unit,
  }))

  if (rows.length === 0) {
    ElMessage.warning('No products to export')
    return
  }

  const headers = Object.keys(rows[0])
  const csv = [
    headers.join(','),
    ...rows.map((row) =>
      headers.map((h) => `"${String(row[h as keyof typeof row]).replace(/"/g, '""')}"`).join(',')
    ),
  ].join('\n')

  const blob = new Blob([csv], { type: 'text/csv' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `inventory-${new Date().toISOString().split('T')[0]}.csv`
  a.click()
  URL.revokeObjectURL(url)
}
</script>

<template>
  <div class="inventory-view">
    <ElRow :gutter="16" class="inventory-stats">
      <ElCol :span="8">
        <ElCard shadow="hover">
          <template #header>Low Stock Alerts</template>
          <div class="stat-value">{{ lowStockProducts.length }}</div>
        </ElCard>
      </ElCol>
      <ElCol :span="8">
        <ElCard shadow="hover">
          <template #header>Total Products</template>
          <div class="stat-value">{{ productsStore.products.length }}</div>
        </ElCard>
      </ElCol>
      <ElCol :span="8">
        <ElCard shadow="hover">
          <template #header>Stock Value</template>
          <div class="stat-value">
            {{ formatCurrency(productsStore.products.reduce((sum, p) => sum + p.stock * p.cost, 0)) }}
          </div>
        </ElCard>
      </ElCol>
    </ElRow>

    <ElCard class="low-stock-card">
      <template #header>
        <div class="section-header">
          <span>Low Stock Items</span>
          <ElButton type="primary" size="small" @click="exportInventoryCsv">Export CSV</ElButton>
        </div>
      </template>

      <ElTable :data="lowStockProducts" height="250">
        <ElTableColumn prop="sku" label="SKU" />
        <ElTableColumn prop="name" label="Name" />
        <ElTableColumn label="Stock">
          <template #default="{ row }">
            <ElTag type="danger">{{ row.stock }} / {{ row.minStock }}</ElTag>
          </template>
        </ElTableColumn>
        <ElTableColumn label="Actions" width="140">
          <template #default="{ row }">
            <ElButton type="primary" size="small" @click="handleAdjust(asProduct(row))">Adjust</ElButton>
          </template>
        </ElTableColumn>
      </ElTable>
    </ElCard>

    <ElCard class="movements-card">
      <template #header>Stock Movement History</template>
      <ElTable v-loading="loadingMovements" :data="movements" height="300">
        <ElTableColumn prop="createdAt" label="Date" width="160">
          <template #default="{ row }">{{ formatDateTime(row.createdAt) }}</template>
        </ElTableColumn>
        <ElTableColumn prop="productName" label="Product" />
        <ElTableColumn prop="type" label="Type" width="120" />
        <ElTableColumn prop="quantity" label="Qty" width="100">
          <template #default="{ row }">
            <span :class="row.quantity >= 0 ? 'text-success' : 'text-danger'">
              {{ row.quantity > 0 ? `+${row.quantity}` : row.quantity }}
            </span>
          </template>
        </ElTableColumn>
        <ElTableColumn prop="reason" label="Reason" />
      </ElTable>
    </ElCard>

    <StockAdjustment
      v-model:visible="showAdjustment"
      :product="adjustmentProduct"
      @adjusted="onAdjusted"
    />
  </div>
</template>

<style scoped>
.inventory-view {
  padding: 1rem;
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.inventory-stats .stat-value {
  font-size: 1.75rem;
  font-weight: 700;
  color: var(--el-color-primary);
}

.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.text-success {
  color: var(--el-color-success);
}

.text-danger {
  color: var(--el-color-danger);
}

.low-stock-card,
.movements-card {
  margin-top: 0.5rem;
}
</style>
