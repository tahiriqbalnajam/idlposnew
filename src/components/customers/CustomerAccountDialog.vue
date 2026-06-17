<script setup lang="ts">
import { ref, computed, watch, nextTick } from 'vue'
import { ElMessage } from 'element-plus'
import { Printer } from '@element-plus/icons-vue'
import { useCustomersStore } from '@/stores/customers'
import { useSettingsStore } from '@/stores/settings'
import { useAuthStore } from '@/stores/auth'
import { formatCurrency, formatDateTime, formatDate, formatAmountPlain } from '@/utils/format'
import SaleDetailDrawer from '@/components/sales/SaleDetailDrawer.vue'
import type { Customer, CustomerTransaction } from '@/types'

interface Props {
  customer: Customer | null
  visible: boolean
}

const props = defineProps<Props>()
const emit = defineEmits<{
  (e: 'update:visible', value: boolean): void
  (e: 'updated'): void
  (e: 'closed'): void
}>()

const customersStore = useCustomersStore()
const settingsStore = useSettingsStore()
const authStore = useAuthStore()

const visible = computed({
  get: () => props.visible,
  set: (value: boolean) => {
    if (!value) {
      emit('update:visible', false)
    }
  },
})

const transactions = ref<CustomerTransaction[]>([])
const loading = ref(false)
const typeSelectRef = ref<InstanceType<typeof import('element-plus').ElSelect> | null>(null)

const transactionType = ref<'debit' | 'credit' | 'payment'>('payment')
const transactionAmount = ref<number>(0)
const transactionNotes = ref('')

const filterTypes = ref<string[]>([])
const filterFrom = ref('')
const filterTo = ref('')

const selectedSaleId = ref<number | null>(null)
const showSaleDetail = ref(false)

const balance = computed(() => props.customer?.balance ?? 0)
const isCreditBalance = computed(() => balance.value > 0)

const filteredTransactions = computed(() => {
  let rows = transactions.value
  if (filterTypes.value.length > 0) {
    rows = rows.filter((t) => filterTypes.value.includes(t.type))
  }
  if (filterFrom.value) {
    const from = new Date(filterFrom.value)
    rows = rows.filter((t) => new Date(t.createdAt) >= from)
  }
  if (filterTo.value) {
    const to = new Date(filterTo.value)
    to.setHours(23, 59, 59, 999)
    rows = rows.filter((t) => new Date(t.createdAt) <= to)
  }
  return rows
})

async function loadTransactions() {
  if (!props.customer) return
  loading.value = true
  try {
    transactions.value = await customersStore.getTransactions(props.customer.id, {
      types: filterTypes.value.length > 0 ? filterTypes.value : undefined,
      from: filterFrom.value || undefined,
      to: filterTo.value || undefined,
    })
  } finally {
    loading.value = false
  }
}

watch(
  () => props.customer,
  () => {
    transactionType.value = 'payment'
    transactionAmount.value = 0
    transactionNotes.value = ''
    void loadTransactions()
  }
)

watch(
  () => props.visible,
  async (isVisible) => {
    if (isVisible) {
      await nextTick()
      typeSelectRef.value?.focus()
    }
  }
)

function close() {
  emit('update:visible', false)
}

function applyFilters() {
  void loadTransactions()
}

function resetFilters() {
  filterTypes.value = []
  filterFrom.value = ''
  filterTo.value = ''
  void loadTransactions()
}

async function recordTransaction() {
  if (!props.customer) return
  if (transactionAmount.value <= 0) {
    ElMessage.warning('Enter a valid amount')
    return
  }

  const result = await customersStore.addTransaction(
    props.customer.id,
    transactionType.value,
    transactionAmount.value,
    transactionNotes.value || null
  )

  if (result.success) {
    ElMessage.success('Transaction recorded')
    transactionAmount.value = 0
    transactionNotes.value = ''
    await loadTransactions()
    emit('updated')
  } else {
    ElMessage.error(result.message || 'Failed to record transaction')
  }
}

function transactionClass(type: string): string {
  if (type === 'debit') return 'debit'
  if (type === 'credit') return 'credit'
  return 'payment'
}

function transactionLabel(type: string): string {
  if (type === 'debit') return 'Debit (Udhar +)'
  if (type === 'credit') return 'Credit (Advance -)'
  return 'Payment'
}

function viewSale(transaction: CustomerTransaction) {
  if (!transaction.referenceId) return
  selectedSaleId.value = transaction.referenceId
  showSaleDetail.value = true
}

function buildLedgerPrintHtml(): string {
  const rows = filteredTransactions.value.map(
    (t) => `
      <tr>
        <td style="text-align:left;padding:4px 0;">${formatDateTime(t.createdAt)}</td>
        <td style="text-align:center;padding:4px 0;">${transactionLabel(t.type)}</td>
        <td style="text-align:right;padding:4px 0;">${formatAmountPlain(t.amount)}</td>
        <td style="text-align:right;padding:4px 0;">${formatAmountPlain(t.balanceAfter)}</td>
        <td style="text-align:left;padding:4px 0;">${escapeHtml(t.notes ?? '')}</td>
      </tr>
    `
  )

  return `
    <html>
      <head>
        <style>
          body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; margin: 0; padding: 8px; color: #000; background: #fff; font-size: 11px; }
          .receipt { max-width: 280px; margin: 0 auto; }
          .center { text-align: center; }
          .line { display: flex; justify-content: space-between; padding: 2px 0; }
          .total { font-weight: 700; border-top: 1px dashed #000; margin-top: 6px; padding-top: 6px; }
          table { width: 100%; border-collapse: collapse; margin-top: 6px; font-size: 10px; }
          th { text-align: left; border-bottom: 1px dashed #000; padding: 2px 0; }
          td { padding: 2px 0; }
          .footer { margin-top: 12px; text-align: center; font-size: 0.9rem; }
        </style>
      </head>
      <body>
        <div class="receipt">
          <div class="center" style="font-weight:700;font-size:13px;">${escapeHtml(settingsStore.settings.storeName)}</div>
          <div class="center">${escapeHtml(settingsStore.settings.storeAddress ?? '')}</div>
          <div class="center">${escapeHtml(settingsStore.settings.storePhone ?? '')}</div>
          <hr />
          <div class="center" style="font-weight:600;font-size:12px;">Customer Ledger</div>
          <div class="line"><span>Customer</span><span>${escapeHtml(props.customer?.name ?? '')}</span></div>
          <div class="line"><span>Phone</span><span>${escapeHtml(props.customer?.phone ?? '')}</span></div>
          <div class="line"><span>Date</span><span>${formatDate(new Date())}</span></div>
          <div class="line"><span>Cashier</span><span>${escapeHtml(authStore.user?.name ?? '')}</span></div>
          <div class="line total"><span>Current Balance</span><span>${formatAmountPlain(balance.value)}</span></div>
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th style="text-align:center">Type</th>
                <th style="text-align:right">Amount</th>
                <th style="text-align:right">Balance</th>
                <th>Notes</th>
              </tr>
            </thead>
            <tbody>${rows.join('')}</tbody>
          </table>
          <div class="center" style="margin-top:16px;font-size:0.8rem;">Powered by IDLPOS</div>
        </div>
      </body>
    </html>
  `
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;')
}

function openPrintWindow() {
  const printWindow = window.open('', '_blank')
  if (!printWindow) {
    ElMessage.error('Unable to open print window')
    return
  }
  printWindow.document.write(buildLedgerPrintHtml())
  printWindow.document.close()
  printWindow.focus()
  setTimeout(() => printWindow.print(), 200)
}
</script>

<template>
  <ElDrawer
    v-model="visible"
    direction="rtl"
    size="70%"
    @closed="close(); emit('closed')"
  >
    <template #header v-if="customer">
      <div class="drawer-header">
        <div class="drawer-title">
          <div class="customer-name">{{ customer.name }}</div>
          <div v-if="customer.phone" class="customer-phone">{{ customer.phone }}</div>
        </div>
        <div
          class="balance-badge"
          :class="{ 'credit-balance': isCreditBalance }"
        >
          <div class="balance-label">Current Balance</div>
          <div class="balance-value">{{ formatCurrency(balance) }}</div>
        </div>
      </div>
    </template>

    <div v-if="customer" class="account-dialog">
      <div class="account-hint">
        Negative balance = customer owes shop (udhar / amount to collect). Positive balance = shop owes customer (advance / credit to buy).
      </div>

      <ElCard shadow="never" class="transaction-card">
        <template #header>
          <span>Record Transaction</span>
        </template>
        <div class="transaction-form">
          <ElSelect ref="typeSelectRef" v-model="transactionType" class="txn-type">
            <ElOption label="Payment / Settlement" value="payment" />
            <ElOption label="Debit (Add Udhar)" value="debit" />
            <ElOption label="Credit (Add Advance)" value="credit" />
          </ElSelect>
          <ElInputNumber
            v-model="transactionAmount"
            :min="0"
            :precision="2"
            :step="10"
            placeholder="Amount"
            class="txn-amount"
            @keyup.enter="recordTransaction"
          />
          <ElInput
            v-model="transactionNotes"
            placeholder="Notes"
            class="txn-notes"
            @keyup.enter="recordTransaction"
          />
          <ElButton type="primary" @click="recordTransaction">Record</ElButton>
        </div>
      </ElCard>

      <ElCard shadow="never" class="filters-card">
        <div class="filters-form">
          <ElSelect v-model="filterTypes" multiple collapse-tags placeholder="All types" class="filter-type">
            <ElOption label="Payment" value="payment" />
            <ElOption label="Debit" value="debit" />
            <ElOption label="Credit" value="credit" />
          </ElSelect>
          <ElDatePicker v-model="filterFrom" type="date" placeholder="From" value-format="YYYY-MM-DD" class="filter-date" />
          <ElDatePicker v-model="filterTo" type="date" placeholder="To" value-format="YYYY-MM-DD" class="filter-date" />
          <ElButton type="primary" @click="applyFilters">Apply</ElButton>
          <ElButton @click="resetFilters">Reset</ElButton>
          <ElButton type="info" plain @click="openPrintWindow">
            <ElIcon class="print-icon"><Printer /></ElIcon> Print
          </ElButton>
        </div>
      </ElCard>

      <ElTable v-loading="loading" :data="filteredTransactions" size="small" height="calc(100% - 280px)">
        <ElTableColumn label="Date" width="150">
          <template #default="{ row }">{{ formatDateTime(row.createdAt) }}</template>
        </ElTableColumn>
        <ElTableColumn label="Type" width="110">
          <template #default="{ row }">
            <span :class="transactionClass(row.type)">{{ transactionLabel(row.type) }}</span>
          </template>
        </ElTableColumn>
        <ElTableColumn label="Amount" width="100" align="right">
          <template #default="{ row }">{{ formatCurrency(row.amount) }}</template>
        </ElTableColumn>
        <ElTableColumn label="Balance" width="110" align="right">
          <template #default="{ row }">{{ formatCurrency(row.balanceAfter) }}</template>
        </ElTableColumn>
        <ElTableColumn prop="notes" label="Notes" min-width="120" show-overflow-tooltip />
        <ElTableColumn label="" width="80" align="center">
          <template #default="{ row }">
            <ElButton
              v-if="(row as CustomerTransaction).referenceType === 'sale'"
              type="primary"
              link
              size="small"
              @click="viewSale(row as CustomerTransaction)"
            >
              View Sale
            </ElButton>
          </template>
        </ElTableColumn>
      </ElTable>

      <SaleDetailDrawer
        v-model:visible="showSaleDetail"
        :sale-id="selectedSaleId"
      />
    </div>
  </ElDrawer>
</template>

<style scoped>
.account-dialog {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.drawer-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 1rem;
  width: 100%;
  padding-right: 2rem;
}

.drawer-title {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}

.customer-name {
  font-size: 1.25rem;
  font-weight: 700;
  color: var(--el-text-color-primary);
}

.customer-phone {
  font-size: 0.9rem;
  color: var(--text-secondary);
}

.balance-badge {
  background: var(--el-color-success-light-9);
  border: 1px solid var(--el-color-success-light-5);
  border-radius: 8px;
  padding: 0.5rem 1rem;
  text-align: center;
}

.balance-badge.credit-balance {
  background: var(--el-color-warning-light-9);
  border-color: var(--el-color-warning-light-5);
}

.balance-label {
  font-size: 0.7rem;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--text-secondary);
}

.balance-value {
  font-size: 1.25rem;
  font-weight: 700;
  color: var(--el-color-success);
}

.balance-badge.credit-balance .balance-value {
  color: var(--el-color-warning);
}

.account-hint {
  font-size: 0.75rem;
  color: var(--text-secondary);
}

.transaction-card :deep(.el-card__body),
.filters-card :deep(.el-card__body) {
  padding: 0.75rem;
}

.transaction-form,
.filters-form {
  display: flex;
  gap: 0.5rem;
  align-items: center;
  flex-wrap: wrap;
}

.txn-type {
  width: 170px;
  flex-shrink: 0;
}

.txn-amount {
  width: 120px;
  flex-shrink: 0;
}

.txn-notes {
  flex: 1;
  min-width: 140px;
}

.filter-type {
  width: 180px;
  flex-shrink: 0;
}

.filter-date {
  width: 150px;
  flex-shrink: 0;
}

.print-icon {
  margin-right: 0.35rem;
}

.debit {
  color: var(--el-color-warning);
  font-weight: 600;
}

.credit {
  color: var(--el-color-success);
  font-weight: 600;
}

.payment {
  color: var(--el-color-info);
}
</style>
