<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { ElMessage } from 'element-plus'
import type { Product, ProductVariant } from '@/types'
import { formatCurrency } from '@/utils/format'

interface Props {
  product: Product | null
}
const props = defineProps<Props>()
const emit = defineEmits<{
  (e: 'confirm', variant: ProductVariant): void
  (e: 'cancel'): void
}>()

const visible = computed({
  get: () => props.product !== null,
  set: (v: boolean) => {
    if (!v) emit('cancel')
  },
})

const selectedVariantId = ref<number>(0)

watch(
  () => props.product,
  (p) => {
    selectedVariantId.value = p?.variants?.[0]?.id ?? 0
  },
  { immediate: true }
)

const variants = computed(() => props.product?.variants ?? [])

function confirm() {
  const variant = variants.value.find((v) => v.id === selectedVariantId.value)
  if (!variant || selectedVariantId.value === 0) {
    ElMessage.warning('Please select a variant')
    return
  }
  emit('confirm', variant)
}

function getVariantPrice(variant: ProductVariant): number {
  if (!props.product) return 0
  return Number((props.product.price + variant.priceModifier).toFixed(2))
}
</script>

<template>
  <ElDialog v-model="visible" title="Select Variant" width="420px" align-center destroy-on-close>
    <div v-if="product" class="variant-dialog">
      <div class="product-title">{{ product.name }}</div>
      <div class="base-price">Base: {{ formatCurrency(product.price) }}</div>

      <ElRadioGroup v-model="selectedVariantId" class="variant-list">
        <ElCard
          v-for="variant in variants"
          :key="variant.id"
          :class="['variant-card', { selected: selectedVariantId === variant.id }]"
          shadow="never"
          body-style="padding: 0.5rem 0.75rem"
        >
          <div class="variant-row">
            <ElRadio :label="variant.id" :value="variant.id">
              <span class="variant-name">{{ variant.name }}</span>
            </ElRadio>
            <div class="variant-meta">
              <span class="variant-price">{{ formatCurrency(getVariantPrice(variant)) }}</span>
              <ElTag v-if="variant.stock <= 0" type="danger" size="small">Out</ElTag>
              <span v-else class="variant-stock">{{ variant.stock }} in stock</span>
            </div>
          </div>
        </ElCard>
      </ElRadioGroup>
    </div>

    <template #footer>
      <div class="dialog-footer">
        <ElButton @click="emit('cancel')">Cancel</ElButton>
        <ElButton type="primary" @click="confirm">Add to Cart</ElButton>
      </div>
    </template>
  </ElDialog>
</template>

<style scoped>
.variant-dialog {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.product-title {
  font-weight: 600;
  font-size: 1rem;
}

.base-price {
  font-size: 0.8rem;
  color: var(--text-secondary);
  margin-bottom: 0.25rem;
}

.variant-list {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  width: 100%;
}

.variant-card {
  border: 1px solid var(--border-color);
  border-radius: var(--el-border-radius-base);
  background: var(--bg-primary);
  cursor: pointer;
  transition: border-color 0.15s;
}

.variant-card:hover,
.variant-card.selected {
  border-color: var(--accent-primary);
}

.variant-card :deep(.el-radio__input) {
  align-self: center;
}

.variant-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 0.5rem;
}

.variant-name {
  font-size: 0.85rem;
  font-weight: 500;
}

.variant-meta {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.8rem;
}

.variant-price {
  font-weight: 600;
  color: var(--accent-primary);
}

.variant-stock {
  color: var(--text-secondary);
  font-size: 0.75rem;
  white-space: nowrap;
}

.dialog-footer {
  display: flex;
  justify-content: flex-end;
  gap: 0.5rem;
}
</style>
