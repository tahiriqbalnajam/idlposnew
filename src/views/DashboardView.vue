<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { Money, ShoppingCart, Goods, Warning } from '@element-plus/icons-vue'
import { use } from 'echarts/core'
import { CanvasRenderer } from 'echarts/renderers'
import { LineChart } from 'echarts/charts'
import { GridComponent, TooltipComponent, LegendComponent } from 'echarts/components'
import VChart from 'vue-echarts'
import { useReportsStore } from '@/stores/reports'
import { useShiftStore } from '@/stores/shift'
import { formatCurrency } from '@/utils/format'
import dayjs from 'dayjs'
import type { SalesSummary, InventoryValuation } from '@/types'

use([CanvasRenderer, LineChart, GridComponent, TooltipComponent, LegendComponent])

const reportsStore = useReportsStore()
const shiftStore = useShiftStore()

const loading = ref(false)
const today = ref<SalesSummary>({
  totalSales: 0,
  totalTransactions: 0,
  totalItems: 0,
  totalTax: 0,
  totalDiscount: 0,
  totalItemDiscount: 0,
  averageOrderValue: 0,
})
const summary30 = ref<SalesSummary>({
  totalSales: 0,
  totalTransactions: 0,
  totalItems: 0,
  totalTax: 0,
  totalDiscount: 0,
  totalItemDiscount: 0,
  averageOrderValue: 0,
})
const last7Days = ref<Awaited<ReturnType<typeof reportsStore.getSalesByDay>>>([])
const inventory = ref<InventoryValuation>({
  totalCost: 0,
  totalRetail: 0,
  productCount: 0,
  lowStockCount: 0,
})
const lowStockCount = ref(0)

const todayFormatted = computed(() => dayjs().format('dddd, DD MMMM YYYY'))

const trendChartOption = computed(() => {
  const labels = last7Days.value.map((d) => dayjs(d.date).format('DD MMM'))
  const values = last7Days.value.map((d) => Number(d.total.toFixed(2)))

  return {
    tooltip: {
      trigger: 'axis',
      formatter: (params: Array<{ axisValue: string; value: number }>) => {
        const p = params[0]
        return `${p.axisValue}: ${formatCurrency(p.value)}`
      },
    },
    grid: {
      left: '3%',
      right: '4%',
      bottom: '3%',
      top: '10%',
      containLabel: true,
    },
    xAxis: {
      type: 'category',
      data: labels,
      boundaryGap: false,
    },
    yAxis: {
      type: 'value',
      axisLabel: {
        formatter: (value: number) => {
          if (value >= 1000) return `${(value / 1000).toFixed(1)}k`
          return value
        },
      },
    },
    series: [
      {
        name: 'Sales',
        type: 'line',
        smooth: true,
        data: values,
        areaStyle: {
          opacity: 0.2,
        },
        itemStyle: {
          color: '#64748b',
        },
      },
    ],
  }
})

async function loadData() {
  loading.value = true
  try {
    const todayStr = dayjs().format('YYYY-MM-DD')
    const thirtyDaysAgo = dayjs().subtract(29, 'day').format('YYYY-MM-DD')
    const sevenDaysAgo = dayjs().subtract(6, 'day').format('YYYY-MM-DD')

    const [todayResult, summaryResult, last7Result, invResult, lowStock] = await Promise.all([
      reportsStore.getSalesSummary({ startDate: todayStr, endDate: todayStr }),
      reportsStore.getSalesSummary({ startDate: thirtyDaysAgo, endDate: todayStr }),
      reportsStore.getSalesByDay({ startDate: sevenDaysAgo, endDate: todayStr }),
      reportsStore.getInventoryValuation(),
      reportsStore.getLowStockProducts(),
    ])

    today.value = todayResult
    summary30.value = summaryResult
    last7Days.value = last7Result
    inventory.value = invResult
    lowStockCount.value = lowStock.length
  } catch (err) {
    console.error('Dashboard load error:', err)
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  void loadData()
  void shiftStore.loadOpenShift()
})

async function handleOpenShift() {
  const result = await shiftStore.openShift(0)
  if (result.success) {
    // eslint-disable-next-line no-console
    console.log(result.message)
  } else {
    // eslint-disable-next-line no-console
    console.error(result.message)
  }
}
</script>

<template>
  <div v-loading="loading" class="dashboard-view">
    <div class="dashboard-header">
      <div>
        <h2 class="dashboard-title">Dashboard</h2>
        <p class="dashboard-date">{{ todayFormatted }}</p>
      </div>
      <div class="shift-actions">
        <ElAlert
          v-if="!shiftStore.hasOpenShift"
          title="No shift is currently open"
          type="warning"
          :closable="false"
          show-icon
          class="shift-alert"
        />
        <ElButton
          v-if="!shiftStore.hasOpenShift"
          type="primary"
          size="small"
          @click="handleOpenShift"
        >
          Open Shift (Rs. 0)
        </ElButton>
      </div>
    </div>

    <div class="kpi-grid">
      <ElCard class="kpi-card" shadow="never">
        <div class="kpi-content">
          <div class="kpi-icon today">
            <ElIcon><Money /></ElIcon>
          </div>
          <div class="kpi-details">
            <div class="kpi-label">Today's Sales</div>
            <div class="kpi-value">{{ formatCurrency(today.totalSales) }}</div>
            <div class="kpi-sub">{{ today.totalTransactions }} transactions</div>
          </div>
        </div>
      </ElCard>

      <ElCard class="kpi-card" shadow="never">
        <div class="kpi-content">
          <div class="kpi-icon items">
            <ElIcon><ShoppingCart /></ElIcon>
          </div>
          <div class="kpi-details">
            <div class="kpi-label">Items Sold</div>
            <div class="kpi-value">{{ today.totalItems }}</div>
            <div class="kpi-sub">30 days: {{ summary30.totalItems }}</div>
          </div>
        </div>
      </ElCard>

      <ElCard class="kpi-card" shadow="never">
        <div class="kpi-content">
          <div class="kpi-icon inventory">
            <ElIcon><Goods /></ElIcon>
          </div>
          <div class="kpi-details">
            <div class="kpi-label">Inventory Value</div>
            <div class="kpi-value">{{ formatCurrency(inventory.totalRetail) }}</div>
            <div class="kpi-sub">{{ inventory.productCount }} products</div>
          </div>
        </div>
      </ElCard>

      <ElCard class="kpi-card" shadow="never">
        <div class="kpi-content">
          <div class="kpi-icon warning">
            <ElIcon><Warning /></ElIcon>
          </div>
          <div class="kpi-details">
            <div class="kpi-label">Low Stock</div>
            <div class="kpi-value">{{ lowStockCount }}</div>
            <div class="kpi-sub">items need restocking</div>
          </div>
        </div>
      </ElCard>
    </div>

    <div class="dashboard-charts">
      <ElCard class="chart-card" shadow="never">
        <template #header>
          <div class="card-header">
            <span>Sales Trend (Last 7 Days)</span>
            <span class="card-sub">{{ formatCurrency(summary30.totalSales) }} / 30 days</span>
          </div>
        </template>
        <VChart class="trend-chart" :option="trendChartOption" autoresize />
      </ElCard>
    </div>
  </div>
</template>

<style scoped>
.dashboard-view {
  padding: 1rem;
  display: flex;
  flex-direction: column;
  gap: 1rem;
  height: 100%;
  overflow-y: auto;
}

.dashboard-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
}

.dashboard-title {
  margin: 0;
  font-size: 1.25rem;
  font-weight: 600;
}

.dashboard-date {
  margin: 0.25rem 0 0;
  color: var(--text-secondary);
  font-size: 0.85rem;
}

.shift-actions {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}

.shift-alert {
  max-width: 240px;
}

.kpi-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 1rem;
}

.kpi-card :deep(.el-card__body) {
  padding: 0.75rem;
}

.kpi-content {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}

.kpi-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  border-radius: 8px;
  font-size: 1.25rem;
}

.kpi-icon.today {
  background: linear-gradient(135deg, rgba(59, 130, 246, 0.25) 0%, rgba(37, 99, 235, 0.15) 100%);
  color: #60a5fa;
}

.kpi-icon.items {
  background: linear-gradient(135deg, rgba(139, 92, 246, 0.25) 0%, rgba(124, 58, 237, 0.15) 100%);
  color: #a78bfa;
}

.kpi-icon.inventory {
  background: linear-gradient(135deg, rgba(16, 185, 129, 0.25) 0%, rgba(5, 150, 105, 0.15) 100%);
  color: #34d399;
}

.kpi-icon.warning {
  background: linear-gradient(135deg, rgba(245, 158, 11, 0.25) 0%, rgba(217, 119, 6, 0.15) 100%);
  color: #fbbf24;
}

.kpi-details {
  flex: 1;
}

.kpi-label {
  font-size: 0.75rem;
  color: var(--text-secondary);
  text-transform: uppercase;
  letter-spacing: 0.3px;
}

.kpi-value {
  font-size: 1.25rem;
  font-weight: 700;
  margin: 0.15rem 0;
}

.kpi-sub {
  font-size: 0.75rem;
  color: var(--text-secondary);
}

.dashboard-charts {
  flex: 1;
  min-height: 0;
}

.chart-card {
  height: 100%;
  display: flex;
  flex-direction: column;
}

.chart-card :deep(.el-card__body) {
  flex: 1;
  min-height: 0;
  padding: 0.75rem;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.card-sub {
  font-size: 0.75rem;
  color: var(--text-secondary);
  font-weight: normal;
}

.trend-chart {
  width: 100%;
  height: 100%;
  min-height: 280px;
}

@media (max-width: 1200px) {
  .kpi-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}

@media (max-width: 768px) {
  .kpi-grid {
    grid-template-columns: 1fr;
  }
}
</style>
