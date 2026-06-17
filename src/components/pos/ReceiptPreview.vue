<script setup lang="ts">
import { computed } from 'vue'
import { ElMessage } from 'element-plus'
import { useSettingsStore } from '@/stores/settings'
import { useAuthStore } from '@/stores/auth'
import { formatDateTime, formatAmountPlain } from '@/utils/format'
import type { CartItem } from '@/types'

interface Props {
  visible: boolean
  invoiceNo: string
  saleId: number
  items: CartItem[]
  total: number
  subtotal: number
  taxAmount: number
  discount: number
  paidAmount: number
  changeAmount: number
  paymentMethod: string
  createdAt: string
}

const props = withDefaults(defineProps<Props>(), {
  subtotal: 0,
  taxAmount: 0,
  discount: 0,
  paidAmount: 0,
  changeAmount: 0,
  paymentMethod: 'cash',
  createdAt: () => new Date().toISOString(),
})

const emit = defineEmits<{
  (e: 'update:visible', value: boolean): void
}>()

const itemDiscountTotal = computed(() =>
  props.items.reduce((sum, item) => sum + item.discount * item.quantity, 0)
)

const settings = useSettingsStore()
const auth = useAuthStore()

const storeName = computed(() => settings.settings.storeName)
const storeAddress = computed(() => settings.settings.storeAddress)
const storePhone = computed(() => settings.settings.storePhone)
const header = computed(() => settings.settings.receiptHeader)
const footer = computed(() => settings.settings.receiptFooter)

function close() {
  emit('update:visible', false)
}

function printFromWindow() {
  const printWindow = window.open('', '_blank')
  if (!printWindow) {
    ElMessage.error('Unable to open print window')
    return
  }

  const lines = props.items.map(
    (item) => `
      <tr>
        <td style="text-align:left; padding: 4px 0;">${item.productName}</td>
        <td style="text-align:center; padding: 4px 0;">${item.quantity}</td>
        <td style="text-align:center; padding: 4px 0;">${item.discount > 0 ? '-' + formatAmountPlain(item.discount) : '-'}</td>
        <td style="text-align:right; padding: 4px 0;">${formatAmountPlain(item.lineTotal)}</td>
      </tr>
    `
  )

  printWindow.document.write(`
    <html>
      <head>
        <title>Receipt ${props.invoiceNo}</title>
        <style>
          body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; margin: 0; padding: 16px; color: #000; background: #fff; }
          .receipt { max-width: 320px; margin: 0 auto; }
          .center { text-align: center; }
          .line { display: flex; justify-content: space-between; padding: 4px 0; }
          .total { font-weight: 700; font-size: 1.15rem; border-top: 1px dashed #000; margin-top: 8px; padding-top: 8px; }
          table { width: 100%; border-collapse: collapse; margin-top: 8px; }
          th { text-align: left; border-bottom: 1px dashed #000; }
          .footer { margin-top: 16px; text-align: center; font-size: 0.9rem; }
        </style>
      </head>
      <body>
        <div class="receipt">
          <div class="center" style="font-weight:700; font-size:1.2rem;">${storeName.value}</div>
          <div class="center">${storeAddress.value}</div>
          <div class="center">${storePhone.value}</div>
          <div class="center" style="margin-top:8px; font-size:0.9rem;">${header.value}</div>
          <hr />
          <div class="line"><span>Invoice</span><span>${props.invoiceNo}</span></div>
          <div class="line"><span>Date</span><span>${formatDateTime(props.createdAt)}</span></div>
          <div class="line"><span>Cashier</span><span>${auth.user?.name ?? ''}</span></div>
          <table>
            <thead><tr><th>Item</th><th>Qty</th><th style="text-align:center">Disc</th><th style="text-align:right">Total</th></tr></thead>
            <tbody>${lines.join('')}</tbody>
          </table>
          <div class="line total"><span>Subtotal</span><span>${formatAmountPlain(props.subtotal)}</span></div>
          ${itemDiscountTotal.value > 0 ? `<div class="line"><span>Item Discount</span><span>-${formatAmountPlain(itemDiscountTotal.value)}</span></div>` : ''}
          ${props.discount > 0 ? `<div class="line"><span>Order Discount</span><span>-${formatAmountPlain(props.discount)}</span></div>` : ''}
          <div class="line"><span>Tax</span><span>${formatAmountPlain(props.taxAmount)}</span></div>
          <div class="line total"><span>Total</span><span>${formatAmountPlain(props.total)}</span></div>
          <div class="line"><span>Paid</span><span>${formatAmountPlain(props.paidAmount)}</span></div>
          ${props.changeAmount > 0 ? `<div class="line"><span>Change</span><span>${formatAmountPlain(props.changeAmount)}</span></div>` : ''}
          <div class="line"><span>Method</span><span>${props.paymentMethod}</span></div>
          <div class="footer">${footer.value}</div>
          <div class="center" style="margin-top:8px; font-size:0.8rem;">Powered by IDLPOS</div>
        </div>
      </body>
    </html>
  `)
  printWindow.document.close()
  printWindow.focus()
  setTimeout(() => {
    printWindow.print()
  }, 200)
}
</script>

<template>
  <ElDialog
    :model-value="visible"
    title="Receipt"
    width="420px"
    :close-on-click-modal="false"
    @update:model-value="(v: boolean) => emit('update:visible', v)"
    @closed="close"
  >
    <div class="receipt-preview">
      <div class="receipt-store center">{{ storeName }}</div>
      <div class="receipt-address center">{{ storeAddress }}</div>
      <div class="receipt-phone center">{{ storePhone }}</div>
      <div class="receipt-header center">{{ header }}</div>

      <div class="receipt-divider" />

      <div class="receipt-line">
        <span>Invoice</span>
        <span>{{ invoiceNo }}</span>
      </div>
      <div class="receipt-line">
        <span>Date</span>
        <span>{{ formatDateTime(createdAt) }}</span>
      </div>
      <div class="receipt-line">
        <span>Cashier</span>
        <span>{{ auth.user?.name ?? '' }}</span>
      </div>

      <div class="receipt-divider" />

      <table class="receipt-table">
        <thead>
          <tr>
            <th style="text-align: left">Item</th>
            <th style="text-align: center">Qty</th>
            <th style="text-align: center">Disc</th>
            <th style="text-align: right">Total</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="item in items" :key="`${item.productId}-${item.variantId}`">
            <td>{{ item.productName }}</td>
            <td style="text-align: center">{{ item.quantity }}</td>
            <td style="text-align: center">{{ item.discount > 0 ? '-' + formatAmountPlain(item.discount) : '-' }}</td>
            <td style="text-align: right">{{ formatAmountPlain(item.lineTotal) }}</td>
          </tr>
        </tbody>
      </table>

      <div class="receipt-divider" />

      <div class="receipt-line">
        <span>Subtotal</span>
        <span>{{ formatAmountPlain(subtotal) }}</span>
      </div>
      <div v-if="itemDiscountTotal > 0" class="receipt-line">
        <span>Item Discount</span>
        <span>-{{ formatAmountPlain(itemDiscountTotal) }}</span>
      </div>
      <div v-if="discount > 0" class="receipt-line">
        <span>Order Discount</span>
        <span>-{{ formatAmountPlain(discount) }}</span>
      </div>
      <div class="receipt-line">
        <span>Tax</span>
        <span>{{ formatAmountPlain(taxAmount) }}</span>
      </div>
      <div class="receipt-line grand">
        <span>Total</span>
        <span>{{ formatAmountPlain(total) }}</span>
      </div>
      <div class="receipt-line">
        <span>Paid</span>
        <span>{{ formatAmountPlain(paidAmount) }}</span>
      </div>
      <div v-if="changeAmount > 0" class="receipt-line">
        <span>Change</span>
        <span>{{ formatAmountPlain(changeAmount) }}</span>
      </div>
      <div class="receipt-line">
        <span>Method</span>
        <span>{{ paymentMethod }}</span>
      </div>

      <div class="receipt-footer center">{{ footer }}</div>
      <div class="receipt-powered center">Powered by IDLPOS</div>
    </div>

    <template #footer>
      <ElButton size="default" @click="close">Close</ElButton>
      <ElButton type="primary" size="default" @click="printFromWindow">Print Receipt</ElButton>
    </template>
  </ElDialog>
</template>

<style scoped>
.receipt-preview {
  background: #fff;
  color: #000;
  padding: 1rem;
  border-radius: var(--el-border-radius-base);
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  font-size: 0.95rem;
}

.center {
  text-align: center;
}

.receipt-store {
  font-weight: 700;
  font-size: 1.2rem;
}

.receipt-address,
.receipt-phone,
.receipt-header {
  font-size: 0.9rem;
  margin-top: 2px;
}

.receipt-divider {
  border-top: 1px dashed #000;
  margin: 0.75rem 0;
}

.receipt-line {
  display: flex;
  justify-content: space-between;
  padding: 3px 0;
}

.receipt-line.grand {
  font-weight: 700;
  font-size: 1.15rem;
}

.receipt-table {
  width: 100%;
  border-collapse: collapse;
}

.receipt-table th {
  border-bottom: 1px dashed #000;
  padding: 4px 0;
}

.receipt-table td {
  padding: 4px 0;
}

.receipt-footer {
  margin-top: 1rem;
  font-size: 0.9rem;
}

.receipt-powered {
  margin-top: 0.25rem;
  font-size: 0.75rem;
  opacity: 0.7;
}
</style>