<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { ElMessage } from 'element-plus'
import { useSalesStore } from '@/stores/sales'
import { useAuthStore } from '@/stores/auth'
import { formatCurrency } from '@/utils/format'
import type { Sale, SaleItem, ReturnItemInput } from '@/types'

function asReturnRow(row: unknown): ReturnRow {
  return row as ReturnRow
}

interface Props {
  visible: boolean
  sale: Sale
  items: SaleItem[]
}

const props = defineProps<Props>()
const emit = defineEmits<{
  (e: 'update:visible', value: boolean): void
  (e: 'completed'): void
}>()

const salesStore = useSalesStore()
const auth = useAuthStore()

const reason = ref('')
const submitting = ref(false)

interface ReturnRow {
  saleItem: SaleItem
  alreadyReturned: number
  returnQty: number
  refundAmount: number
}

const rows = ref<ReturnRow[]>([])

async function loadReturns() {
  const returns = await salesStore.getReturnsForSale(props.sale.id)
  const returnedMap = new Map<number, number>()
  for (const ret of returns) {
    for (const item of ret.items) {
      returnedMap.set(item.saleItemId, (returnedMap.get(item.saleItemId) ?? 0) + item.quantity)
    }
  }

  rows.value = props.items
    .filter((item) => item.quantity > (returnedMap.get(item.id) ?? 0))
    .map((item) => ({
      saleItem: item,
      alreadyReturned: returnedMap.get(item.id) ?? 0,
      returnQty: 0,
      refundAmount: 0,
    }))
}

watch(
  () => props.visible,
  (visible) => {
    if (visible) {
      reason.value = ''
      void loadReturns()
    }
  }
)

function maxReturn(row: ReturnRow): number {
  return Number((row.saleItem.quantity - row.alreadyReturned).toFixed(3))
}

function updateRefund(row: ReturnRow) {
  const unitRefund = row.saleItem.unitPrice * (1 - row.saleItem.discount / 100)
  row.refundAmount = Number((unitRefund * row.returnQty).toFixed(2))
}

function remaining(row: ReturnRow): number {
  return Number((row.saleItem.quantity - row.alreadyReturned - row.returnQty).toFixed(3))
}

const totalRefund = computed(() => {
  return Number(rows.value.reduce((sum, row) => sum + row.refundAmount, 0).toFixed(2))
})

const canSubmit = computed(() => {
  return rows.value.some((row) => row.returnQty > 0 && row.returnQty <= maxReturn(row))
})

function close() {
  emit('update:visible', false)
}

async function submitReturn() {
  if (!canSubmit.value) {
    ElMessage.warning('Enter valid return quantities')
    return
  }
  if (!auth.user) {
    ElMessage.error('Not authenticated')
    return
  }

  const returnItems: ReturnItemInput[] = rows.value
    .filter((row) => row.returnQty > 0)
    .map((row) => ({
      saleItemId: row.saleItem.id,
      productId: row.saleItem.productId,
      variantId: row.saleItem.variantId,
      quantity: row.returnQty,
      refundAmount: row.refundAmount,
    }))

  submitting.value = true
  try {
    const result = await salesStore.processReturn({
      saleId: props.sale.id,
      userId: auth.user.id,
      reason: reason.value || null,
      items: returnItems,
    })

    if (result.success) {
      ElMessage.success('Return processed')
      emit('completed')
    } else {
      ElMessage.error(result.message ?? 'Return failed')
    }
  } catch (err) {
    console.error(err)
    ElMessage.error('Return failed')
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <ElDialog
    :model-value="visible"
    title="Process Return"
    width="720px"
    :close-on-click-modal="false"
    @update:model-value="(v: boolean) => emit('update:visible', v)"
    @closed="close"
  >
    <div class="return-body">
      <div class="return-invoice">
        <span>Invoice: <strong>{{ sale.invoiceNo }}</strong></span>
        <span>Refund total: <strong>{{ formatCurrency(totalRefund) }}</strong></span>
      </div>

      <ElTable :data="rows" size="small" class="return-table">
        <ElTableColumn prop="saleItem.productName" label="Product" min-width="180" />
        <ElTableColumn label="Original" width="90" align="center">
          <template #default="{ row }">
            {{ asReturnRow(row).saleItem.quantity }}
          </template>
        </ElTableColumn>
        <ElTableColumn label="Returned" width="100" align="center">
          <template #default="{ row }">
            {{ asReturnRow(row).alreadyReturned }}
          </template>
        </ElTableColumn>
        <ElTableColumn label="Remaining" width="100" align="center">
          <template #default="{ row }">
            {{ remaining(asReturnRow(row)) }}
          </template>
        </ElTableColumn>
        <ElTableColumn label="Return Qty" width="150">
          <template #default="{ row }">
            <ElInputNumber
              v-model="asReturnRow(row).returnQty"
              :min="0"
              :max="maxReturn(asReturnRow(row))"
              :precision="3"
              :step="1"
              size="small"
              class="qty-input"
              @change="updateRefund(asReturnRow(row))"
            />
          </template>
        </ElTableColumn>
        <ElTableColumn label="Refund" width="140">
          <template #default="{ row }">
            <ElInputNumber
              v-model="asReturnRow(row).refundAmount"
              :min="0"
              :precision="2"
              size="small"
              class="refund-input"
            />
          </template>
        </ElTableColumn>
      </ElTable>

      <ElForm label-position="top" class="return-form">
        <ElFormItem label="Reason (optional)">
          <ElInput v-model="reason" placeholder="e.g. defective, customer request" />
        </ElFormItem>
      </ElForm>
    </div>

    <template #footer>
      <ElButton @click="close">Cancel</ElButton>
      <ElButton type="primary" :disabled="!canSubmit" :loading="submitting" @click="submitReturn">
        Process Return — {{ formatCurrency(totalRefund) }}
      </ElButton>
    </template>
  </ElDialog>
</template>

<style scoped>
.return-body {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.return-invoice {
  display: flex;
  justify-content: space-between;
  font-size: 1rem;
}

.return-table {
  width: 100%;
}

.qty-input,
.refund-input {
  width: 100%;
}

.return-form {
  margin-top: 0.5rem;
}
</style>
