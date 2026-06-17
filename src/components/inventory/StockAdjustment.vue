<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { ElMessage } from 'element-plus'
import type { Product } from '@/types'
import { useDatabase } from '@/composables/useDatabase'
import { useAuthStore } from '@/stores/auth'

interface Props {
  product: Product | null
  visible: boolean
}

const props = defineProps<Props>()
const emit = defineEmits<{
  (e: 'update:visible', value: boolean): void
  (e: 'adjusted'): void
}>()

const db = useDatabase()
const auth = useAuthStore()
const submitting = ref(false)
const adjustment = ref({
  quantity: 0,
  reason: 'adjustment',
  notes: '',
})

const reasons = [
  { label: 'Manual Adjustment', value: 'adjustment' },
  { label: 'Purchase', value: 'purchase' },
  { label: 'Damage', value: 'damage' },
  { label: 'Return', value: 'return' },
  { label: 'Transfer', value: 'transfer' },
]

const isIncrease = computed(() => adjustment.value.quantity >= 0)
const newStock = computed(() => {
  if (!props.product) return 0
  return props.product.stock + adjustment.value.quantity
})

watch(
  () => props.visible,
  (visible) => {
    if (visible) {
      adjustment.value = { quantity: 0, reason: 'adjustment', notes: '' }
    }
  }
)

async function handleSubmit() {
  if (!props.product) return
  if (adjustment.value.quantity === 0) {
    ElMessage.warning('Quantity cannot be zero')
    return
  }
  if (newStock.value < 0) {
    ElMessage.error('Resulting stock cannot be negative')
    return
  }

  submitting.value = true
  try {
    await db.transaction([
      {
        sql: 'UPDATE products SET stock = stock + ? WHERE id = ?',
        params: [adjustment.value.quantity, props.product.id],
      },
      {
        sql: `INSERT INTO inventory_movements
              (product_id, type, quantity, reason, reference_id, user_id)
              VALUES (?, ?, ?, ?, ?, ?)`,
        params: [
          props.product.id,
          adjustment.value.reason,
          adjustment.value.quantity,
          adjustment.value.notes,
          null,
          auth.user?.id ?? null,
        ],
      },
    ])

    ElMessage.success('Stock adjusted')
    emit('adjusted')
    emit('update:visible', false)
  } catch (err) {
    console.error(err)
    ElMessage.error('Adjustment failed')
  } finally {
    submitting.value = false
  }
}

function closeDialog() {
  emit('update:visible', false)
}
</script>

<template>
  <ElDialog
    :model-value="visible"
    title="Adjust Stock"
    width="500px"
    @update:model-value="(v: boolean) => emit('update:visible', v)"
    @close="closeDialog"
  >
    <div v-if="product" class="adjustment-summary">
      <p>
        <strong>{{ product.name }}</strong> ({{ product.sku }})
      </p>
      <p>Current Stock: {{ product.stock }} {{ product.unit }}</p>
    </div>

    <ElForm label-position="top">
      <ElFormItem label="Quantity">
        <ElInputNumber v-model="adjustment.quantity" :precision="3" class="full-width" />
        <p class="hint">Use positive numbers to add stock, negative to remove stock.</p>
      </ElFormItem>

      <ElFormItem label="Reason">
        <ElSelect v-model="adjustment.reason" class="full-width">
          <ElOption
            v-for="r in reasons"
            :key="r.value"
            :label="r.label"
            :value="r.value as string"
          />
        </ElSelect>
      </ElFormItem>

      <ElFormItem label="Notes">
        <ElInput v-model="adjustment.notes" type="textarea" :rows="2" />
      </ElFormItem>

      <ElAlert
        :type="isIncrease ? 'success' : 'warning'"
        :title="`New stock will be: ${newStock} ${product?.unit ?? ''}`"
        :closable="false"
        show-icon
      />
    </ElForm>

    <template #footer>
      <ElButton @click="closeDialog">Cancel</ElButton>
      <ElButton type="primary" :loading="submitting" @click="handleSubmit">Save Adjustment</ElButton>
    </template>
  </ElDialog>
</template>

<style scoped>
.full-width {
  width: 100%;
}

.adjustment-summary {
  margin-bottom: 1rem;
  padding: 0.75rem;
  background: var(--el-fill-color);
  border-radius: var(--el-border-radius-base);
}

.adjustment-summary p {
  margin: 0.25rem 0;
}

.hint {
  color: var(--el-text-color-secondary);
  font-size: 0.85rem;
  margin: 0.25rem 0 0;
}
</style>
