<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { Search, Refresh, Printer, InfoFilled, Delete, Warning } from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { useSalesStore } from '@/stores/sales'
import { useSettingsStore } from '@/stores/settings'
import { useAuthStore } from '@/stores/auth'
import { formatCurrency, formatDateTime } from '@/utils/format'
import { SALE_STATUSES } from '@/utils/constants'
import dayjs from 'dayjs'
import ReceiptPreview from '@/components/pos/ReceiptPreview.vue'
import ReturnDialog from '@/components/sales/ReturnDialog.vue'
import type { Sale, SaleItem, CartItem } from '@/types'

function asSale(row: unknown): Sale {
  return row as Sale
}

function asSaleItem(row: unknown): SaleItem {
  return row as SaleItem
}

function asPayment(row: unknown): { method: string; amount: number; reference: string | null } {
  return row as { method: string; amount: number; reference: string | null }
}

const salesStore = useSalesStore()
const settingsStore = useSettingsStore()
const auth = useAuthStore()

const search = ref('')
const startDate = ref('')
const endDate = ref('')
const statusFilter = ref('')
const currentPage = ref(1)
const pageSize = ref(20)
const totalCount = ref(0)

const selectedSaleId = ref<number | null>(null)
const showDrawer = ref(false)
const showReceipt = ref(false)
const showReturn = ref(false)

const canCancel = computed(() => ['admin', 'manager'].includes(auth.userRole))

onMounted(() => {
  void settingsStore.loadSettings()
  resetDates()
  void loadPage()
})

function resetDates() {
  const today = dayjs().format('YYYY-MM-DD')
  startDate.value = today
  endDate.value = today
}

function buildDateTime(date: string, endOfDay = false): string {
  if (!date) return ''
  return endOfDay ? `${date} 23:59:59` : `${date} 00:00:00`
}

async function loadPage() {
  currentPage.value = 1
  await fetchSales()
}

async function fetchSales() {
  const offset = (currentPage.value - 1) * pageSize.value
  const options = {
    startDate: buildDateTime(startDate.value),
    endDate: buildDateTime(endDate.value, true),
    status: statusFilter.value || undefined,
    search: search.value || undefined,
    limit: pageSize.value,
    offset,
  }

  await salesStore.loadSales(options)
  totalCount.value = await salesStore.countSales({
    startDate: options.startDate,
    endDate: options.endDate,
    status: options.status,
    search: options.search,
  })
}

function onPageChange(page: number) {
  currentPage.value = page
  void fetchSales()
}

function onSizeChange(size: number) {
  pageSize.value = size
  currentPage.value = 1
  void fetchSales()
}

const selectedSale = computed(() => {
  if (!selectedSaleId.value) return null
  return salesStore.sales.find((s) => s.id === selectedSaleId.value) ?? null
})

const saleItems = ref<SaleItem[]>([])
const salePayments = ref<Array<{ method: string; amount: number; reference: string | null }>>([])
const saleReturns = ref<{ record: { id: number; refundAmount: number; reason: string | null; createdAt: string }; items: { productName: string; quantity: number; refundAmount: number }[] }[]>([])

const itemDiscountTotal = computed(() =>
  saleItems.value.reduce((sum, item) => sum + item.discount * item.quantity, 0)
)

async function openDetail(sale: Sale) {
  selectedSaleId.value = sale.id
  await loadSaleDetail(sale.id)
  showDrawer.value = true
}

async function loadSaleDetail(saleId: number) {
  const detail = await salesStore.getSaleById(saleId)
  saleItems.value = detail.items
  salePayments.value = await salesStore.getSalePayments(saleId)
  const returns = await salesStore.getReturnsForSale(saleId)
  saleReturns.value = returns.map((r) => ({
    record: r.record,
    items: r.items.map((ri) => {
      const original = detail.items.find((i) => i.id === ri.saleItemId)
      return {
        productName: original?.productName ?? 'Unknown',
        quantity: ri.quantity,
        refundAmount: ri.refundAmount,
      }
    }),
  }))
}

async function reprintFromTable(sale: Sale) {
  selectedSaleId.value = sale.id
  await loadSaleDetail(sale.id)
  showDrawer.value = false
  showReceipt.value = true
}

const receiptPayload = computed(() => {
  const sale = selectedSale.value
  if (!sale) return null
  return {
    saleId: sale.id,
    invoiceNo: sale.invoiceNo,
    items: saleItems.value as CartItem[],
    total: sale.total,
    subtotal: sale.subtotal,
    taxAmount: sale.taxAmount,
    discount: sale.discount,
    paidAmount: sale.paidAmount,
    changeAmount: sale.changeAmount,
    paymentMethod: sale.paymentMethod,
    createdAt: sale.createdAt,
  }
})

function reprintSale() {
  if (!receiptPayload.value) return
  showDrawer.value = false
  showReceipt.value = true
}

function onReturnCompleted() {
  showReturn.value = false
  showDrawer.value = false
  void fetchSales()
}

async function cancelSelectedSale() {
  if (!selectedSale.value) return
  try {
    await ElMessageBox.confirm(
      `Cancel invoice ${selectedSale.value.invoiceNo}? This restores stock.`,
      'Cancel Sale',
      { confirmButtonText: 'Cancel Sale', cancelButtonText: 'Keep Sale', type: 'warning' }
    )
    const result = await salesStore.cancelSale(selectedSale.value.id)
    if (result.success) {
      ElMessage.success('Sale cancelled')
      showDrawer.value = false
      void fetchSales()
    } else {
      ElMessage.error(result.message ?? 'Cancel failed')
    }
  } catch (err) {
    if (err !== 'cancel') {
      console.error(err)
    }
  }
}

function statusType(status: string): 'success' | 'warning' | 'danger' | 'info' | undefined {
  switch (status) {
    case 'completed':
      return 'success'
    case 'partially_returned':
      return 'warning'
    case 'returned':
      return 'info'
    case 'cancelled':
      return 'danger'
    default:
      return undefined
  }
}
</script>

<template>
  <div class="sales-view">
    <div class="sales-header">
      <div class="sales-filters">
        <ElInput
          v-model="search"
          placeholder="Search invoice, customer or phone"
          clearable
          class="search-input"
          @keyup.enter="loadPage"
        >
          <template #prefix>
            <ElIcon><Search /></ElIcon>
          </template>
        </ElInput>

        <ElDatePicker
          v-model="startDate"
          type="date"
          placeholder="Start date"
          value-format="YYYY-MM-DD"
          class="date-input"
        />
        <ElDatePicker
          v-model="endDate"
          type="date"
          placeholder="End date"
          value-format="YYYY-MM-DD"
          class="date-input"
        />

        <ElSelect v-model="statusFilter" placeholder="Status" clearable class="status-select" @clear="statusFilter = ''">
          <ElOption
            v-for="s in SALE_STATUSES"
            :key="s"
            :label="s.replace(/_/g, ' ')"
            :value="s"
          />
        </ElSelect>

        <ElButton type="primary" @click="loadPage">
          <ElIcon><Search /></ElIcon>
        </ElButton>
        <ElButton @click="resetDates(); loadPage()">
          <ElIcon><Refresh /></ElIcon>
        </ElButton>
      </div>

      <div class="sales-summary">
        <span>{{ totalCount }} sales</span>
        <span class="summary-total">
          {{ formatCurrency(salesStore.sales.reduce((sum, s) => sum + s.total, 0)) }}
        </span>
      </div>
    </div>

    <ElTable :data="salesStore.sales" v-loading="salesStore.loading" class="sales-table" height="calc(100% - 120px)">
      <ElTableColumn prop="invoiceNo" label="Invoice" width="180" />
      <ElTableColumn label="Date" width="160">
        <template #default="{ row }">
          {{ formatDateTime(asSale(row).createdAt) }}
        </template>
      </ElTableColumn>
      <ElTableColumn label="Customer" min-width="160">
        <template #default="{ row }">
          {{ asSale(row).customerName ?? 'Walk-in' }}
        </template>
      </ElTableColumn>
      <ElTableColumn label="Cashier" width="140">
        <template #default="{ row }">
          {{ asSale(row).cashierName ?? '-' }}
        </template>
      </ElTableColumn>
      <ElTableColumn label="Total" width="120" align="right">
        <template #default="{ row }">
          {{ formatCurrency(asSale(row).total) }}
        </template>
      </ElTableColumn>
      <ElTableColumn label="Status" width="140">
        <template #default="{ row }">
          <ElTag :type="statusType(asSale(row).status)">
            {{ asSale(row).status.replace(/_/g, ' ') }}
          </ElTag>
        </template>
      </ElTableColumn>
      <ElTableColumn label="Actions" width="180" fixed="right">
        <template #default="{ row }">
          <ElButton type="primary" size="small" circle @click="openDetail(asSale(row))">
            <ElIcon><InfoFilled /></ElIcon>
          </ElButton>
          <ElButton size="small" circle @click="reprintFromTable(asSale(row))">
            <ElIcon><Printer /></ElIcon>
          </ElButton>
        </template>
      </ElTableColumn>
    </ElTable>

    <ElPagination
      v-model:current-page="currentPage"
      v-model:page-size="pageSize"
      :total="totalCount"
      :page-sizes="[10, 20, 50, 100]"
      layout="total, sizes, prev, pager, next"
      class="sales-pagination"
      @current-change="onPageChange"
      @size-change="onSizeChange"
    />

    <ElDrawer
      v-model="showDrawer"
      :title="selectedSale ? `Invoice ${selectedSale.invoiceNo}` : 'Sale Details'"
      size="560px"
    >
      <div v-if="selectedSale" class="sale-detail">
        <div class="detail-section">
          <div class="detail-line">
            <span>Status</span>
            <ElTag :type="statusType(selectedSale.status)">
              {{ selectedSale.status.replace(/_/g, ' ') }}
            </ElTag>
          </div>
          <div class="detail-line">
            <span>Date</span>
            <span>{{ formatDateTime(selectedSale.createdAt) }}</span>
          </div>
          <div class="detail-line">
            <span>Customer</span>
            <span>{{ selectedSale.customerName ?? 'Walk-in' }}</span>
          </div>
          <div class="detail-line">
            <span>Cashier</span>
            <span>{{ selectedSale.cashierName ?? '-' }}</span>
          </div>
        </div>

        <h4>Items</h4>
        <ElTable :data="saleItems" size="small" class="detail-table">
          <ElTableColumn prop="productName" label="Product" />
          <ElTableColumn prop="quantity" label="Qty" width="70" />
          <ElTableColumn label="Price" width="90" align="right">
            <template #default="{ row }">
              {{ formatCurrency(asSaleItem(row).unitPrice) }}
            </template>
          </ElTableColumn>
          <ElTableColumn label="Disc" width="90" align="right">
            <template #default="{ row }">
              {{ asSaleItem(row).discount > 0 ? '-' + formatCurrency(asSaleItem(row).discount) : '-' }}
            </template>
          </ElTableColumn>
          <ElTableColumn label="Total" width="100" align="right">
            <template #default="{ row }">
              {{ formatCurrency(asSaleItem(row).lineTotal) }}
            </template>
          </ElTableColumn>
        </ElTable>

        <div class="detail-totals">
          <div class="detail-line">
            <span>Subtotal</span>
            <span>{{ formatCurrency(selectedSale.subtotal) }}</span>
          </div>
          <div v-if="itemDiscountTotal > 0" class="detail-line">
            <span>Item Discount</span>
            <span>-{{ formatCurrency(itemDiscountTotal) }}</span>
          </div>
          <div v-if="selectedSale.discount > 0" class="detail-line">
            <span>Order Discount</span>
            <span>-{{ formatCurrency(selectedSale.discount) }}</span>
          </div>
          <div class="detail-line">
            <span>Tax</span>
            <span>{{ formatCurrency(selectedSale.taxAmount) }}</span>
          </div>
          <div class="detail-line grand">
            <span>Total</span>
            <span>{{ formatCurrency(selectedSale.total) }}</span>
          </div>
          <div class="detail-line">
            <span>Paid</span>
            <span>{{ formatCurrency(selectedSale.paidAmount) }}</span>
          </div>
          <div v-if="selectedSale.changeAmount > 0" class="detail-line">
            <span>Change</span>
            <span>{{ formatCurrency(selectedSale.changeAmount) }}</span>
          </div>
          <div class="detail-line">
            <span>Method</span>
            <span>{{ selectedSale.paymentMethod }}</span>
          </div>
        </div>

        <template v-if="salePayments.length > 0">
          <h4>Payments</h4>
          <ElTable :data="salePayments" size="small" class="detail-table">
            <ElTableColumn prop="method" label="Method" />
            <ElTableColumn label="Amount" width="120" align="right">
              <template #default="{ row }">
                {{ formatCurrency(asPayment(row).amount) }}
              </template>
            </ElTableColumn>
            <ElTableColumn prop="reference" label="Reference" width="140" />
          </ElTable>
        </template>

        <template v-if="saleReturns.length > 0">
          <h4>Returns</h4>
          <div v-for="ret in saleReturns" :key="ret.record.id" class="return-block">
            <div class="detail-line">
              <span>{{ formatDateTime(ret.record.createdAt) }}</span>
              <span>{{ formatCurrency(ret.record.refundAmount) }}</span>
            </div>
            <div class="return-items">
              <div v-for="(item, idx) in ret.items" :key="idx" class="return-line">
                {{ item.productName }} × {{ item.quantity }} — {{ formatCurrency(item.refundAmount) }}
              </div>
            </div>
          </div>
        </template>

        <div class="drawer-actions">
          <ElButton @click="showDrawer = false">Close</ElButton>
          <ElButton type="primary" @click="reprintSale">
            <ElIcon><Printer /></ElIcon> Reprint
          </ElButton>
          <ElButton
            v-if="selectedSale.status === 'completed' || selectedSale.status === 'partially_returned'"
            type="warning"
            @click="showReturn = true"
          >
            <ElIcon><Warning /></ElIcon> Return
          </ElButton>
          <ElButton
            v-if="canCancel && selectedSale.status === 'completed'"
            type="danger"
            @click="cancelSelectedSale"
          >
            <ElIcon><Delete /></ElIcon> Cancel
          </ElButton>
        </div>
      </div>
    </ElDrawer>

    <ReceiptPreview
      v-if="receiptPayload"
      v-model:visible="showReceipt"
      :sale-id="receiptPayload.saleId"
      :invoice-no="receiptPayload.invoiceNo"
      :items="receiptPayload.items"
      :total="receiptPayload.total"
      :subtotal="receiptPayload.subtotal"
      :tax-amount="receiptPayload.taxAmount"
      :discount="receiptPayload.discount"
      :paid-amount="receiptPayload.paidAmount"
      :change-amount="receiptPayload.changeAmount"
      :payment-method="receiptPayload.paymentMethod"
      :created-at="receiptPayload.createdAt"
    />

    <ReturnDialog
      v-if="selectedSale"
      v-model:visible="showReturn"
      :sale="selectedSale"
      :items="saleItems"
      @completed="onReturnCompleted"
    />
  </div>
</template>

<style scoped>
.sales-view {
  padding: 1rem;
  display: flex;
  flex-direction: column;
  gap: 1rem;
  height: 100%;
}

.sales-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 1rem;
  flex-wrap: wrap;
}

.sales-filters {
  display: flex;
  gap: 0.75rem;
  align-items: center;
  flex-wrap: wrap;
}

.search-input {
  width: 260px;
}

.date-input {
  width: 150px;
}

.status-select {
  width: 160px;
}

.sales-summary {
  display: flex;
  gap: 1rem;
  align-items: center;
  font-weight: 600;
}

.summary-total {
  color: var(--el-color-primary);
}

.sales-table {
  flex: 1;
}

.sales-pagination {
  justify-content: flex-end;
}

.sale-detail {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.detail-section,
.detail-totals,
.return-block {
  background: var(--el-fill-color-light);
  border-radius: var(--el-border-radius-base);
  padding: 0.75rem 1rem;
}

.detail-line {
  display: flex;
  justify-content: space-between;
  padding: 0.25rem 0;
}

.detail-line.grand {
  font-weight: 700;
  font-size: 1.1rem;
  border-top: 1px dashed var(--el-border-color);
  margin-top: 0.5rem;
  padding-top: 0.5rem;
}

.detail-table {
  width: 100%;
}

.return-block {
  margin-bottom: 0.5rem;
}

.return-items {
  font-size: 0.9rem;
  color: var(--el-text-color-regular);
  padding-left: 0.5rem;
}

.return-line {
  padding: 0.15rem 0;
}

.drawer-actions {
  display: flex;
  gap: 0.75rem;
  justify-content: flex-end;
  margin-top: auto;
  padding-top: 1rem;
}
</style>
