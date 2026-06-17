<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { Printer } from '@element-plus/icons-vue'
import { useSalesStore } from '@/stores/sales'
import { formatCurrency, formatDateTime } from '@/utils/format'
import type { Sale, SaleItem, ReturnRecord } from '@/types'

function asSaleItem(row: unknown): SaleItem {
  return row as SaleItem
}

function asPayment(row: unknown): { method: string; amount: number; reference: string | null } {
  return row as { method: string; amount: number; reference: string | null }
}

interface Props {
  saleId: number | null
  visible: boolean
}

const props = defineProps<Props>()
const emit = defineEmits<{
  (e: 'update:visible', value: boolean): void
}>()

const salesStore = useSalesStore()

const visible = computed({
  get: () => props.visible,
  set: (value: boolean) => {
    if (!value) {
      emit('update:visible', false)
    }
  },
})

const sale = ref<Sale | undefined>(undefined)
const saleItems = ref<SaleItem[]>([])
const salePayments = ref<Array<{ method: string; amount: number; reference: string | null }>>([])
const saleReturns = ref<{ record: ReturnRecord; items: { productName: string; quantity: number; refundAmount: number }[] }[]>([])
const loading = ref(false)

const itemDiscountTotal = computed(() =>
  saleItems.value.reduce((sum, item) => sum + item.discount * item.quantity, 0)
)

watch(
  () => props.saleId,
  async (id) => {
    if (!id) {
      sale.value = undefined
      saleItems.value = []
      salePayments.value = []
      saleReturns.value = []
      return
    }
    loading.value = true
    try {
      const detail = await salesStore.getSaleById(id)
      sale.value = detail.sale
      saleItems.value = detail.items
      salePayments.value = await salesStore.getSalePayments(id)
      const returns = await salesStore.getReturnsForSale(id)
      saleReturns.value = returns.map((r) => ({
        record: r.record,
        items: r.items.map((item) => ({
          productName: saleItems.value.find((si) => si.id === item.saleItemId)?.productName ?? '',
          quantity: item.quantity,
          refundAmount: item.refundAmount,
        })),
      }))
    } finally {
      loading.value = false
    }
  },
  { immediate: true }
)

function statusType(status: string): 'success' | 'danger' | 'warning' | 'info' {
  if (status === 'completed') return 'success'
  if (status === 'cancelled') return 'danger'
  if (status === 'returned' || status === 'partially_returned') return 'warning'
  return 'info'
}

function close() {
  emit('update:visible', false)
}
</script>

<template>
  <ElDrawer
    v-model="visible"
    :title="sale ? `Invoice ${sale.invoiceNo}` : 'Sale Details'"
    size="560px"
    @closed="close"
  >
    <div v-loading="loading" v-if="sale" class="sale-detail">
      <div class="detail-section">
        <div class="detail-line">
          <span>Status</span>
          <ElTag :type="statusType(sale.status)">
            {{ sale.status.replace(/_/g, ' ') }}
          </ElTag>
        </div>
        <div class="detail-line">
          <span>Date</span>
          <span>{{ formatDateTime(sale.createdAt) }}</span>
        </div>
        <div class="detail-line">
          <span>Customer</span>
          <span>{{ sale.customerName ?? 'Walk-in' }}</span>
        </div>
        <div class="detail-line">
          <span>Cashier</span>
          <span>{{ sale.cashierName ?? '-' }}</span>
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
          <span>{{ formatCurrency(sale.subtotal) }}</span>
        </div>
        <div v-if="itemDiscountTotal > 0" class="detail-line">
          <span>Item Discount</span>
          <span>-{{ formatCurrency(itemDiscountTotal) }}</span>
        </div>
        <div v-if="sale.discount > 0" class="detail-line">
          <span>Order Discount</span>
          <span>-{{ formatCurrency(sale.discount) }}</span>
        </div>
        <div class="detail-line">
          <span>Tax</span>
          <span>{{ formatCurrency(sale.taxAmount) }}</span>
        </div>
        <div class="detail-line grand">
          <span>Total</span>
          <span>{{ formatCurrency(sale.total) }}</span>
        </div>
        <div class="detail-line">
          <span>Paid</span>
          <span>{{ formatCurrency(sale.paidAmount) }}</span>
        </div>
        <div v-if="sale.changeAmount > 0" class="detail-line">
          <span>Change</span>
          <span>{{ formatCurrency(sale.changeAmount) }}</span>
        </div>
        <div class="detail-line">
          <span>Method</span>
          <span>{{ sale.paymentMethod }}</span>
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
        <ElButton @click="close">Close</ElButton>
        <ElButton type="primary" @click="close">
          <ElIcon><Printer /></ElIcon> Reprint
        </ElButton>
      </div>
    </div>
  </ElDrawer>
</template>

<style scoped>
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
