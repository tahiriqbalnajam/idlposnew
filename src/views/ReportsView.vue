<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue'
import { Download } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import { use } from 'echarts/core'
import { CanvasRenderer } from 'echarts/renderers'
import { PieChart, BarChart } from 'echarts/charts'
import { GridComponent, TooltipComponent, LegendComponent } from 'echarts/components'
import VChart from 'vue-echarts'
import dayjs from 'dayjs'
import { useReportsStore } from '@/stores/reports'
import { formatCurrency, formatDate } from '@/utils/format'
import { downloadCsv } from '@/utils/export'
import type { SalesByDay, SalesByProduct, SalesByCategory, SalesByPaymentMethod, TopCustomer, LowStockProduct, SalesSummary, InventoryValuation } from '@/types'

use([CanvasRenderer, PieChart, BarChart, GridComponent, TooltipComponent, LegendComponent])

const reportsStore = useReportsStore()
const activeTab = ref('summary')

const today = dayjs()
const startDate = ref(today.subtract(29, 'day').format('YYYY-MM-DD'))
const endDate = ref(today.format('YYYY-MM-DD'))

const dateRange = computed(() => ({
  startDate: startDate.value,
  endDate: endDate.value,
}))

const loading = ref(false)
const loadError = ref('')
const summary = ref<SalesSummary>({
  totalSales: 0,
  totalTransactions: 0,
  totalItems: 0,
  totalTax: 0,
  totalDiscount: 0,
  totalItemDiscount: 0,
  averageOrderValue: 0,
})
const salesByDay = ref<SalesByDay[]>([])
const salesByProduct = ref<SalesByProduct[]>([])
const salesByCategory = ref<SalesByCategory[]>([])
const salesByPayment = ref<SalesByPaymentMethod[]>([])
const topCustomers = ref<TopCustomer[]>([])
const inventory = ref<InventoryValuation>({
  totalCost: 0,
  totalRetail: 0,
  productCount: 0,
  lowStockCount: 0,
})
const lowStock = ref<LowStockProduct[]>([])

const dailyChartOption = computed(() => {
  return {
    tooltip: { trigger: 'axis' },
    grid: { left: '3%', right: '4%', bottom: '3%', top: '10%', containLabel: true },
    xAxis: { type: 'category', data: salesByDay.value.map((d) => dayjs(d.date).format('DD MMM')) },
    yAxis: { type: 'value' },
    series: [{
      type: 'bar',
      data: salesByDay.value.map((d) => Number(d.total.toFixed(2))),
      itemStyle: { color: '#64748b' },
    }],
  }
})

const categoryChartOption = computed(() => {
  return {
    tooltip: { trigger: 'item', formatter: (p: { name: string; value: number }) => `${p.name}: ${formatCurrency(p.value)}` },
    legend: { type: 'scroll', orient: 'vertical', right: 0, top: 'middle' },
    series: [{
      type: 'pie',
      radius: ['40%', '70%'],
      center: ['35%', '50%'],
      data: salesByCategory.value.map((c) => ({ name: c.categoryName, value: Number(c.revenue.toFixed(2)) })),
      label: { show: false },
    }],
  }
})

const paymentChartOption = computed(() => {
  return {
    tooltip: { trigger: 'item' },
    series: [{
      type: 'pie',
      radius: '60%',
      data: salesByPayment.value.map((p) => ({ name: p.method, value: Number(p.amount.toFixed(2)) })),
      label: { formatter: (p: { name: string; percent: number }) => `${p.name}\n${p.percent}%` },
    }],
  }
})

async function loadAll() {
  loading.value = true
  loadError.value = ''
  try {
    const [
      summaryResult,
      dayResult,
      productResult,
      categoryResult,
      paymentResult,
      customerResult,
      invResult,
      lowStockResult,
    ] = await Promise.all([
      reportsStore.getSalesSummary(dateRange.value),
      reportsStore.getSalesByDay(dateRange.value),
      reportsStore.getSalesByProduct(dateRange.value),
      reportsStore.getSalesByCategory(dateRange.value),
      reportsStore.getSalesByPaymentMethod(dateRange.value),
      reportsStore.getTopCustomers(dateRange.value),
      reportsStore.getInventoryValuation(),
      reportsStore.getLowStockProducts(),
    ])

    summary.value = summaryResult
    salesByDay.value = dayResult
    salesByProduct.value = productResult
    salesByCategory.value = categoryResult
    salesByPayment.value = paymentResult
    topCustomers.value = customerResult
    inventory.value = invResult
    lowStock.value = lowStockResult
  } catch (err) {
    loadError.value = err instanceof Error ? err.message : String(err)
    console.error('Reports load error:', err)
    ElMessage.error(`Reports failed: ${loadError.value}`)
  } finally {
    loading.value = false
  }
}

function exportDaily() {
  downloadCsv(
    salesByDay.value.map((d) => ({
      Date: d.date,
      Sales: d.total.toFixed(2),
      Transactions: d.transactions,
      Items: d.items,
      Discount: d.discount.toFixed(2),
    })),
    `sales-daily-${startDate.value}-to-${endDate.value}.csv`
  )
}

function exportProducts() {
  downloadCsv(
    salesByProduct.value.map((p) => ({
      Name: p.productName,
      SKU: p.sku,
      Quantity: p.quantity,
      Revenue: p.revenue.toFixed(2),
      Discount: p.discount.toFixed(2),
    })),
    `sales-products-${startDate.value}-to-${endDate.value}.csv`
  )
}

function exportCategories() {
  downloadCsv(
    salesByCategory.value.map((c) => ({
      Category: c.categoryName,
      Revenue: c.revenue.toFixed(2),
      Quantity: c.quantity,
      Transactions: c.transactions,
      Discount: c.discount.toFixed(2),
    })),
    `sales-categories-${startDate.value}-to-${endDate.value}.csv`
  )
}

function exportPayments() {
  downloadCsv(
    salesByPayment.value.map((p) => ({
      Method: p.method,
      Amount: p.amount.toFixed(2),
      Transactions: p.transactions,
    })),
    `sales-payments-${startDate.value}-to-${endDate.value}.csv`
  )
}

function exportCustomers() {
  downloadCsv(
    topCustomers.value.map((c) => ({
      Customer: c.customerName,
      'Total Spent': c.totalSpent.toFixed(2),
      Transactions: c.transactions,
    })),
    `top-customers-${startDate.value}-to-${endDate.value}.csv`
  )
}

function exportLowStock() {
  downloadCsv(
    lowStock.value.map((p) => ({
      Name: p.name,
      SKU: p.sku,
      Stock: p.stock,
      'Min Stock': p.minStock,
      Unit: p.unit,
      Price: p.price.toFixed(2),
    })),
    `low-stock-${dayjs().format('YYYY-MM-DD')}.csv`
  )
}

onMounted(() => {
  void loadAll()
})

watch(dateRange, () => {
  void loadAll()
}, { deep: true })
</script>

<template>
  <div v-loading="loading" class="reports-view">
    <ElAlert
      v-if="loadError"
      :title="loadError"
      type="error"
      :closable="false"
      show-icon
      class="reports-error"
    />
    <div class="reports-header">
      <h2 class="reports-title">Reports</h2>

      <div class="date-filters">
        <ElDatePicker
          v-model="startDate"
          type="date"
          placeholder="Start date"
          size="small"
          value-format="YYYY-MM-DD"
          class="date-input"
        />
        <span class="date-separator">to</span>
        <ElDatePicker
          v-model="endDate"
          type="date"
          placeholder="End date"
          size="small"
          value-format="YYYY-MM-DD"
          class="date-input"
        />
      </div>
    </div>

    <ElTabs v-model="activeTab" type="border-card" class="report-tabs">
      <ElTabPane label="Summary" name="summary">
        <div class="summary-cards">
          <ElCard shadow="never" class="summary-card card-blue">
            <div class="summary-label">Total Sales</div>
            <div class="summary-value">{{ formatCurrency(summary.totalSales) }}</div>
          </ElCard>
          <ElCard shadow="never" class="summary-card card-cyan">
            <div class="summary-label">Transactions</div>
            <div class="summary-value">{{ summary.totalTransactions }}</div>
          </ElCard>
          <ElCard shadow="never" class="summary-card card-purple">
            <div class="summary-label">Items Sold</div>
            <div class="summary-value">{{ summary.totalItems }}</div>
          </ElCard>
          <ElCard shadow="never" class="summary-card card-green">
            <div class="summary-label">Avg Order</div>
            <div class="summary-value">{{ formatCurrency(summary.averageOrderValue) }}</div>
          </ElCard>
          <ElCard shadow="never" class="summary-card card-amber">
            <div class="summary-label">Tax</div>
            <div class="summary-value">{{ formatCurrency(summary.totalTax) }}</div>
          </ElCard>
          <ElCard shadow="never" class="summary-card card-rose">
            <div class="summary-label">Order Discount</div>
            <div class="summary-value">{{ formatCurrency(summary.totalDiscount) }}</div>
          </ElCard>
          <ElCard shadow="never" class="summary-card card-orange">
            <div class="summary-label">Item Discount</div>
            <div class="summary-value">{{ formatCurrency(summary.totalItemDiscount) }}</div>
          </ElCard>
        </div>

        <ElCard shadow="never" class="report-card">
          <template #header>
            <div class="card-header">
              <span>Daily Sales</span>
              <ElButton link size="small" :icon="Download" @click="exportDaily">Export</ElButton>
            </div>
          </template>
          <div class="chart-row">
            <VChart class="bar-chart" :option="dailyChartOption" autoresize />
          </div>
          <ElTable :data="salesByDay" size="small" height="240">
            <ElTableColumn label="Date" min-width="100">
              <template #default="{ row }">{{ formatDate(row.date) }}</template>
            </ElTableColumn>
            <ElTableColumn prop="transactions" label="Txns" width="70" />
            <ElTableColumn prop="items" label="Items" width="70" />
            <ElTableColumn label="Sales" width="100" align="right">
              <template #default="{ row }">{{ formatCurrency(row.total) }}</template>
            </ElTableColumn>
            <ElTableColumn label="Discount" width="100" align="right">
              <template #default="{ row }">{{ formatCurrency(row.discount) }}</template>
            </ElTableColumn>
          </ElTable>
        </ElCard>
      </ElTabPane>

      <ElTabPane label="Products" name="products">
        <ElCard shadow="never" class="report-card">
          <template #header>
            <div class="card-header">
              <span>Sales by Product</span>
              <ElButton link size="small" :icon="Download" @click="exportProducts">Export</ElButton>
            </div>
          </template>
          <ElTable :data="salesByProduct" size="small" height="calc(100vh - 280px)">
            <ElTableColumn type="index" width="40" />
            <ElTableColumn label="Product" min-width="160">
              <template #default="{ row }">
                <div class="product-cell">
                  <div class="product-cell-name">{{ row.productName }}</div>
                  <div class="product-cell-sku">{{ row.sku ?? '-' }}</div>
                </div>
              </template>
            </ElTableColumn>
            <ElTableColumn prop="quantity" label="Qty" width="70" align="right" />
            <ElTableColumn label="Revenue" width="100" align="right">
              <template #default="{ row }">{{ formatCurrency(row.revenue) }}</template>
            </ElTableColumn>
            <ElTableColumn label="Discount" width="90" align="right">
              <template #default="{ row }">{{ formatCurrency(row.discount) }}</template>
            </ElTableColumn>
          </ElTable>
        </ElCard>
      </ElTabPane>

      <ElTabPane label="Categories" name="categories">
        <ElCard shadow="never" class="report-card">
          <template #header>
            <div class="card-header">
              <span>Sales by Category</span>
              <ElButton link size="small" :icon="Download" @click="exportCategories">Export</ElButton>
            </div>
          </template>
          <div class="chart-row">
            <VChart class="pie-chart" :option="categoryChartOption" autoresize />
          </div>
          <ElTable :data="salesByCategory" size="small" height="240">
            <ElTableColumn prop="categoryName" label="Category" min-width="140" />
            <ElTableColumn prop="quantity" label="Qty" width="70" align="right" />
            <ElTableColumn prop="transactions" label="Txns" width="70" align="right" />
            <ElTableColumn label="Revenue" width="110" align="right">
              <template #default="{ row }">{{ formatCurrency(row.revenue) }}</template>
            </ElTableColumn>
            <ElTableColumn label="Discount" width="100" align="right">
              <template #default="{ row }">{{ formatCurrency(row.discount) }}</template>
            </ElTableColumn>
          </ElTable>
        </ElCard>
      </ElTabPane>

      <ElTabPane label="Payments" name="payments">
        <ElCard shadow="never" class="report-card">
          <template #header>
            <div class="card-header">
              <span>Sales by Payment Method</span>
              <ElButton link size="small" :icon="Download" @click="exportPayments">Export</ElButton>
            </div>
          </template>
          <div class="chart-row">
            <VChart class="pie-chart" :option="paymentChartOption" autoresize />
          </div>
          <ElTable :data="salesByPayment" size="small" height="240">
            <ElTableColumn prop="method" label="Method" min-width="120" />
            <ElTableColumn prop="transactions" label="Txns" width="70" align="right" />
            <ElTableColumn label="Amount" width="110" align="right">
              <template #default="{ row }">{{ formatCurrency(row.amount) }}</template>
            </ElTableColumn>
          </ElTable>
        </ElCard>
      </ElTabPane>

      <ElTabPane label="Customers" name="customers">
        <ElCard shadow="never" class="report-card">
          <template #header>
            <div class="card-header">
              <span>Top Customers</span>
              <ElButton link size="small" :icon="Download" @click="exportCustomers">Export</ElButton>
            </div>
          </template>
          <ElTable :data="topCustomers" size="small" height="calc(100vh - 280px)">
            <ElTableColumn type="index" width="40" />
            <ElTableColumn prop="customerName" label="Customer" min-width="160" />
            <ElTableColumn prop="transactions" label="Txns" width="70" align="right" />
            <ElTableColumn label="Total Spent" width="110" align="right">
              <template #default="{ row }">{{ formatCurrency(row.totalSpent) }}</template>
            </ElTableColumn>
          </ElTable>
        </ElCard>
      </ElTabPane>

      <ElTabPane label="Inventory" name="inventory">
        <div class="summary-cards">
          <ElCard shadow="never" class="summary-card">
            <div class="summary-label">Retail Value</div>
            <div class="summary-value">{{ formatCurrency(inventory.totalRetail) }}</div>
          </ElCard>
          <ElCard shadow="never" class="summary-card">
            <div class="summary-label">Cost Value</div>
            <div class="summary-value">{{ formatCurrency(inventory.totalCost) }}</div>
          </ElCard>
          <ElCard shadow="never" class="summary-card">
            <div class="summary-label">Potential Profit</div>
            <div class="summary-value">{{ formatCurrency(inventory.totalRetail - inventory.totalCost) }}</div>
          </ElCard>
          <ElCard shadow="never" class="summary-card">
            <div class="summary-label">Low Stock Items</div>
            <div class="summary-value">{{ inventory.lowStockCount }}</div>
          </ElCard>
        </div>

        <ElCard shadow="never" class="report-card">
          <template #header>
            <div class="card-header">
              <span>Low Stock Products</span>
              <ElButton link size="small" :icon="Download" @click="exportLowStock">Export</ElButton>
            </div>
          </template>
          <ElTable :data="lowStock" size="small" height="calc(100vh - 360px)">
            <ElTableColumn prop="name" label="Product" min-width="160" />
            <ElTableColumn prop="sku" label="SKU" min-width="100" />
            <ElTableColumn prop="stock" label="Stock" width="70" align="right" />
            <ElTableColumn prop="minStock" label="Min" width="60" align="right" />
            <ElTableColumn prop="unit" label="Unit" width="60" />
            <ElTableColumn label="Price" width="90" align="right">
              <template #default="{ row }">{{ formatCurrency(row.price) }}</template>
            </ElTableColumn>
          </ElTable>
        </ElCard>
      </ElTabPane>
    </ElTabs>
  </div>
</template>

<style scoped>
.reports-view {
  padding: 1rem;
  display: flex;
  flex-direction: column;
  gap: 1rem;
  height: 100%;
  overflow: hidden;
}

.reports-error {
  flex-shrink: 0;
}

.reports-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.reports-title {
  margin: 0;
  font-size: 1.25rem;
  font-weight: 600;
}

.date-filters {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.date-input {
  width: 140px;
}

.date-separator {
  font-size: 0.8rem;
  color: var(--text-secondary);
}

.report-tabs {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
}

.report-tabs :deep(.el-tabs__content) {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding-top: 0.75rem;
}

.summary-cards {
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  gap: 0.5rem;
  margin-bottom: 1rem;
}

.summary-card :deep(.el-card__body) {
  padding: 0.5rem 0.35rem;
  text-align: center;
  background: transparent !important;
  border-radius: var(--el-border-radius-base);
}

.summary-card :deep(.el-card) {
  border: none !important;
}

.summary-label {
  font-size: 0.6rem;
  text-transform: uppercase;
  letter-spacing: 0.3px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  opacity: 0.85;
}

.summary-value {
  font-size: 0.95rem;
  font-weight: 700;
  margin-top: 0.15rem;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.summary-card.card-blue :deep(.el-card__body) {
  background: linear-gradient(135deg, rgba(59, 130, 246, 0.22) 0%, rgba(37, 99, 235, 0.1) 100%) !important;
  color: #93c5fd;
}

.summary-card.card-cyan :deep(.el-card__body) {
  background: linear-gradient(135deg, rgba(34, 211, 238, 0.22) 0%, rgba(8, 145, 178, 0.1) 100%) !important;
  color: #67e8f9;
}

.summary-card.card-purple :deep(.el-card__body) {
  background: linear-gradient(135deg, rgba(139, 92, 246, 0.22) 0%, rgba(124, 58, 237, 0.1) 100%) !important;
  color: #c4b5fd;
}

.summary-card.card-green :deep(.el-card__body) {
  background: linear-gradient(135deg, rgba(16, 185, 129, 0.22) 0%, rgba(5, 150, 105, 0.1) 100%) !important;
  color: #6ee7b7;
}

.summary-card.card-amber :deep(.el-card__body) {
  background: linear-gradient(135deg, rgba(245, 158, 11, 0.22) 0%, rgba(217, 119, 6, 0.1) 100%) !important;
  color: #fcd34d;
}

.summary-card.card-rose :deep(.el-card__body) {
  background: linear-gradient(135deg, rgba(244, 63, 94, 0.22) 0%, rgba(225, 29, 72, 0.1) 100%) !important;
  color: #fda4af;
}

.summary-card.card-orange :deep(.el-card__body) {
  background: linear-gradient(135deg, rgba(249, 115, 22, 0.22) 0%, rgba(194, 65, 12, 0.1) 100%) !important;
  color: #fdba74;
}

.report-card {
  margin-bottom: 1rem;
}

.report-card :deep(.el-card__body) {
  padding: 0.75rem;
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.chart-row {
  width: 100%;
  height: 220px;
}

.bar-chart,
.pie-chart {
  width: 100%;
  height: 100%;
}

.product-cell-name {
  font-weight: 500;
  font-size: 0.85rem;
}

.product-cell-sku {
  font-size: 0.75rem;
  color: var(--text-secondary);
}

@media (max-width: 1200px) {
  .summary-cards {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
}

@media (max-width: 768px) {
  .summary-cards {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  .reports-header {
    flex-direction: column;
    align-items: flex-start;
    gap: 0.75rem;
  }
}
</style>
