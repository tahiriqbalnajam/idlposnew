<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { useCartStore } from '@/stores/cart'
import { useAuthStore } from '@/stores/auth'
import { useShiftStore } from '@/stores/shift'
import { useSettingsStore } from '@/stores/settings'
import { useSalesStore } from '@/stores/sales'
import { useCustomersStore } from '@/stores/customers'
import { usePrinterStore } from '@/stores/printer'
import { formatCurrency, generateInvoiceNo } from '@/utils/format'
import { PAYMENT_METHODS } from '@/utils/constants'
import { Delete } from '@element-plus/icons-vue'
import CustomerQuickDialog from '@/components/customers/CustomerQuickDialog.vue'
import type { PaymentInput, CartItem, Customer } from '@/types'

interface Props {
  visible: boolean
}

const props = defineProps<Props>()
const emit = defineEmits<{
  (e: 'update:visible', value: boolean): void
  (e: 'sale-completed', payload: {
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
  }): void
}>()

const cart = useCartStore()
const auth = useAuthStore()
const shift = useShiftStore()
const settings = useSettingsStore()
const sales = useSalesStore()
const customers = useCustomersStore()
const printer = usePrinterStore()

const submitting = ref(false)
const notes = ref('')
const selectedCustomerId = ref<number | null>(null)
const showCustomerDialog = ref(false)
const method = ref<string>(PAYMENT_METHODS[0])
const amount = ref<number>(0)
const reference = ref('')
const splitPayments = ref<PaymentInput[]>([])
const showReceiptAfter = ref(false)
const lastSale = ref<{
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
} | null>(null)

const currentCustomer = computed(() =>
  customers.customers.find((c) => c.id === selectedCustomerId.value)
)
const currentCustomerName = computed(() => currentCustomer.value?.name ?? '')
const currentBalance = computed(() => currentCustomer.value?.balance ?? 0)

const total = computed(() => cart.total)
const subtotal = computed(() => cart.subtotal)
const taxAmount = computed(() => cart.taxAmount)
const discountAmount = computed(() => cart.discountAmount)
const itemDiscountTotal = computed(() => cart.itemDiscountTotal)

const isUdhar = computed(() => method.value === 'udhar')

const summaryPayments = computed(() => {
  if (method.value === 'split') return splitPayments.value
  if (isUdhar.value) {
    // Udhar records actual cash received; remainder becomes pending.
    return [{ method: 'udhar', amount: Number(amount.value.toFixed(2)), reference: reference.value || null }]
  }
  return [{ method: method.value, amount: Number(amount.value.toFixed(2)), reference: reference.value || null }]
})

const summaryPaid = computed(() => summaryPayments.value.reduce((sum, p) => sum + p.amount, 0))
const summaryPending = computed(() => {
  if (isUdhar.value) {
    return Number((total.value - summaryPaid.value).toFixed(2))
  }
  return 0
})
const summaryChange = computed(() => {
  if (isUdhar.value) return 0
  return Math.max(0, Number((summaryPaid.value - total.value).toFixed(2)))
})

const canSubmit = computed(() => {
  if (cart.items.length === 0) return false
  if (isUdhar.value) {
    if (!selectedCustomerId.value) return false
    return amount.value >= 0 && amount.value <= total.value
  }
  if (method.value === 'split') {
    const paid = splitPayments.value.reduce((sum, p) => sum + p.amount, 0)
    return paid >= total.value
  }
  return amount.value >= total.value
})

watch(
  () => props.visible,
  (visible) => {
    if (visible) {
      reset()
      showReceiptAfter.value = false
      lastSale.value = null
      amount.value = Number(total.value.toFixed(2))
      void customers.loadCustomers()
    }
  }
)

watch(
  () => method.value,
  () => {
    if (method.value !== 'split') {
      if (isUdhar.value) {
        amount.value = 0
      } else {
        amount.value = Number(total.value.toFixed(2))
      }
      splitPayments.value = []
    }
  }
)

onMounted(() => {
  void customers.loadCustomers()
})

function reset() {
  method.value = PAYMENT_METHODS[0]
  amount.value = 0
  reference.value = ''
  splitPayments.value = []
  notes.value = ''
  selectedCustomerId.value = null
  showReceiptAfter.value = false
  lastSale.value = null
}

function setCustomer(id: number | null) {
  selectedCustomerId.value = id
  if (id !== null) {
    cart.setCustomer(id)
  }
}

function onCustomerSelected(customer: Customer | null) {
  if (customer) {
    setCustomer(customer.id)
  } else {
    selectedCustomerId.value = null
  }
}

function close() {
  emit('update:visible', false)
}

function addSplitPayment() {
  const remaining = Number((total.value - splitPayments.value.reduce((sum, p) => sum + p.amount, 0)).toFixed(2))
  if (remaining <= 0) {
    ElMessage.warning('Total already covered')
    return
  }
  splitPayments.value.push({
    method: 'cash',
    amount: remaining,
    reference: null,
  })
}

function removeSplitPayment(index: number) {
  splitPayments.value.splice(index, 1)
}

async function submitCore() {
  if (!canSubmit.value) return null
  if (!auth.user) {
    ElMessage.error('Not authenticated')
    return null
  }

  submitting.value = true
  try {
    const nextInvoice = await settings.getNextInvoiceNumber()
    const invoiceNo = generateInvoiceNo(settings.settings.invoicePrefix, nextInvoice)

    const result = await sales.createSale({
      invoiceNo,
      customerId: selectedCustomerId.value,
      userId: auth.user.id,
      shiftId: shift.shift.id,
      subtotal: subtotal.value,
      taxAmount: taxAmount.value,
      discount: discountAmount.value,
      total: total.value,
      paidAmount: Number(summaryPaid.value.toFixed(2)),
      changeAmount: Number(summaryChange.value.toFixed(2)),
      pendingAmount: Number(summaryPending.value.toFixed(2)),
      paymentMethod: method.value === 'split' ? 'split' : method.value,
      notes: notes.value || null,
      items: cart.items.map((item) => ({ ...item })),
      payments: summaryPayments.value,
    })

    if (!result.success || result.saleId === undefined) {
      ElMessage.error(result.message ?? 'Sale failed')
      return null
    }

    await shift.addSaleToShift(total.value)

    if (selectedCustomerId.value !== null) {
      const loyaltyPoints = Number((total.value * settings.settings.loyaltyRate).toFixed(2))
      await customers.recordPurchase(selectedCustomerId.value, total.value, loyaltyPoints)
    }

    const customerName = currentCustomerName.value || undefined
    lastSale.value = {
      saleId: result.saleId,
      invoiceNo,
      items: cart.items.map((item) => ({ ...item })),
      total: total.value,
      subtotal: subtotal.value,
      taxAmount: taxAmount.value,
      discount: discountAmount.value,
      itemDiscountTotal: itemDiscountTotal.value,
      paidAmount: Number(summaryPaid.value.toFixed(2)),
      changeAmount: Number(summaryChange.value.toFixed(2)),
      paymentMethod: method.value === 'split' ? 'split' : method.value,
      createdAt: new Date().toISOString(),
      customerName,
    }

    emit('sale-completed', {
      saleId: result.saleId,
      invoiceNo,
      items: cart.items.map((item) => ({ ...item })),
      total: total.value,
      subtotal: subtotal.value,
      taxAmount: taxAmount.value,
      discount: discountAmount.value,
      itemDiscountTotal: itemDiscountTotal.value,
      paidAmount: Number(summaryPaid.value.toFixed(2)),
      changeAmount: Number(summaryChange.value.toFixed(2)),
      paymentMethod: method.value === 'split' ? 'split' : method.value,
      createdAt: new Date().toISOString(),
      customerName,
    })

    return result.saleId
  } catch (err) {
    console.error('Checkout error:', err)
    ElMessage.error('Checkout failed')
    return null
  } finally {
    submitting.value = false
  }
}

async function handleSubmit() {
  const saleId = await submitCore()
  if (saleId !== null) {
    ElMessage.success(`Sale saved: ${lastSale.value?.invoiceNo}`)
    close()
  }
}

async function handleSubmitAndPrint() {
  showReceiptAfter.value = true
  const saleId = await submitCore()
  if (saleId === null || !lastSale.value) {
    showReceiptAfter.value = false
    return
  }

  const printResult = await printer.printReceipt(
    {
      invoiceNo: lastSale.value.invoiceNo,
      items: lastSale.value.items,
      subtotal: lastSale.value.subtotal,
      taxAmount: lastSale.value.taxAmount,
      taxRate: settings.settings.taxRate,
      taxName: settings.settings.taxName,
      discount: lastSale.value.discount,
      total: lastSale.value.total,
      paidAmount: lastSale.value.paidAmount,
      changeAmount: lastSale.value.changeAmount,
      paymentMethod: lastSale.value.paymentMethod,
      customerName: lastSale.value.customerName,
    },
    settings.settings.defaultPrinterName || undefined
  )

  if (!printResult.success) {
    ElMessage.warning(printResult.message || 'Print failed')
  } else {
    ElMessage.success(`Sale saved & printed: ${lastSale.value.invoiceNo}`)
  }
}
</script>

<template>
  <ElDialog
    :model-value="visible"
    title="Payment"
    width="680px"
    :close-on-click-modal="false"
    @update:model-value="(v: boolean) => emit('update:visible', v)"
    @closed="close"
  >
    <div class="payment-body">
      <div class="payment-summary">
        <div class="summary-line">
          <span>Subtotal</span>
          <span>{{ formatCurrency(subtotal) }}</span>
        </div>
        <div v-if="itemDiscountTotal > 0" class="summary-line">
          <span>Item Discount</span>
          <span>-{{ formatCurrency(itemDiscountTotal) }}</span>
        </div>
        <div v-if="discountAmount > 0" class="summary-line">
          <span>Order Discount</span>
          <span>-{{ formatCurrency(discountAmount) }}</span>
        </div>
        <div class="summary-line">
          <span>Tax</span>
          <span>{{ formatCurrency(taxAmount) }}</span>
        </div>
        <div class="summary-line grand">
          <span>Total</span>
          <span>{{ formatCurrency(total) }}</span>
        </div>
      </div>

      <div class="payment-form">
        <ElForm label-position="top">
          <ElFormItem label="Customer">
            <div class="customer-field">
              <div class="customer-info">
                <span v-if="currentCustomerName" class="customer-name">{{ currentCustomerName }}</span>
                <span v-else class="customer-placeholder">Walk-in customer</span>
                <span v-if="currentCustomerName" class="customer-balance">
                  Balance: {{ formatCurrency(currentBalance) }}
                </span>
              </div>
              <ElButton link size="small" @click="showCustomerDialog = true">Change</ElButton>
            </div>
          </ElFormItem>

          <ElFormItem label="Payment Method">
            <ElSelect v-model="method" class="full-width">
              <ElOption
                v-for="m in PAYMENT_METHODS"
                :key="m"
                :label="m.charAt(0).toUpperCase() + m.slice(1)"
                :value="m"
              />
            </ElSelect>
          </ElFormItem>

          <template v-if="method !== 'split'">
            <ElFormItem label="Amount Received">
              <ElInputNumber
                v-model="amount"
                :min="0"
                :precision="2"
                :step="10"
                class="full-width"
                size="default"
              />
              <p v-if="summaryChange > 0" class="change-text">
                Change to return: {{ formatCurrency(summaryChange) }}
              </p>
              <p v-if="summaryPending > 0" class="pending-text">
                Pending / Udhar: {{ formatCurrency(summaryPending) }}
              </p>
            </ElFormItem>

            <ElFormItem label="Reference (optional)">
              <ElInput v-model="reference" placeholder="Card / transaction reference" />
            </ElFormItem>
          </template>

          <template v-else>
            <div class="split-section">
              <div class="split-header">
                <span>Split Payments</span>
                <ElButton type="primary" size="small" @click="addSplitPayment">Add</ElButton>
              </div>

              <div v-for="(payment, index) in splitPayments" :key="index" class="split-row">
                <ElSelect v-model="payment.method" class="split-method">
                  <ElOption
                    v-for="m in PAYMENT_METHODS.filter((x) => x !== 'split')"
                    :key="m"
                    :label="m.charAt(0).toUpperCase() + m.slice(1)"
                    :value="m"
                  />
                </ElSelect>
                <ElInputNumber
                  v-model="payment.amount"
                  :min="0"
                  :precision="2"
                  :step="10"
                  class="split-amount"
                />
                <ElInput v-model="payment.reference" placeholder="Ref" class="split-ref" />
                <ElButton type="danger" size="small" @click="removeSplitPayment(index)">
                  <ElIcon><component :is="Delete" /></ElIcon>
                </ElButton>
              </div>

              <ElAlert
                v-if="summaryPending > 0"
                :title="`Pending: ${formatCurrency(summaryPending)}`"
                type="warning"
                :closable="false"
                show-icon
              />
              <ElAlert
                v-else-if="summaryChange > 0"
                :title="`Change: ${formatCurrency(summaryChange)}`"
                type="success"
                :closable="false"
                show-icon
              />
            </div>
          </template>

          <ElAlert
            v-if="isUdhar && !selectedCustomerId"
            title="Please select a customer for Udhar sale"
            type="warning"
            :closable="false"
            show-icon
          />

          <ElFormItem label="Notes">
            <ElInput v-model="notes" type="textarea" :rows="2" placeholder="Internal notes" />
          </ElFormItem>
        </ElForm>
      </div>
    </div>

    <template #footer>
      <ElButton size="default" @click="close">Cancel</ElButton>
      <ElButton
        type="primary"
        size="default"
        :disabled="!canSubmit"
        :loading="submitting && !showReceiptAfter"
        @click="handleSubmit"
      >
        Complete Sale {{ formatCurrency(total) }}
      </ElButton>
      <ElButton
        type="success"
        size="default"
        :disabled="!canSubmit"
        :loading="submitting && showReceiptAfter"
        @click="handleSubmitAndPrint"
      >
        Complete & Print {{ formatCurrency(total) }}
      </ElButton>
    </template>
  </ElDialog>

  <CustomerQuickDialog
    v-model:visible="showCustomerDialog"
    v-model:selected-id="selectedCustomerId"
    @selected="onCustomerSelected"
  />
</template>

<style scoped>
.payment-body {
  display: grid;
  grid-template-columns: 1fr 1.4fr;
  gap: 1.5rem;
}

.payment-summary {
  background: var(--bg-secondary);
  border-radius: var(--el-border-radius-base);
  padding: 1rem;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  height: fit-content;
}

.summary-line {
  display: flex;
  justify-content: space-between;
  font-size: 1rem;
}

.summary-line.grand {
  font-size: 1.5rem;
  font-weight: 700;
  color: var(--el-color-primary);
  border-top: 1px solid var(--border-color);
  padding-top: 0.5rem;
  margin-top: 0.25rem;
}

.full-width {
  width: 100%;
}

.customer-field {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  min-height: 32px;
}

.customer-info {
  display: flex;
  flex-direction: column;
  gap: 0.15rem;
}

.customer-name {
  font-weight: 600;
}

.customer-placeholder {
  color: var(--el-text-color-placeholder);
}

.customer-balance {
  font-size: 0.8rem;
  color: var(--el-color-warning);
}

.change-text {
  margin: 0.25rem 0 0;
  color: var(--el-color-success);
  font-weight: 600;
}

.pending-text {
  margin: 0.25rem 0 0;
  color: var(--el-color-warning);
  font-weight: 600;
}

.split-section {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.split-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-weight: 600;
}

.split-row {
  display: grid;
  grid-template-columns: 110px 120px 1fr auto;
  gap: 0.5rem;
  align-items: center;
}

@media (max-width: 768px) {
  .payment-body {
    grid-template-columns: 1fr;
  }
}
</style>
