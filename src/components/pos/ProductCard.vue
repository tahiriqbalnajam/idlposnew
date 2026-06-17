
<script setup lang="ts">
import { computed } from 'vue'
import type { Product } from '@/types'
import { formatCurrency } from '@/utils/format'

interface Props {
  product: Product
}

const props = defineProps<Props>()
const emit = defineEmits<{
  (e: 'click', product: Product): void
}>()

const isLowStock = computed(() => props.product.stock <= props.product.minStock)
const isOutOfStock = computed(() => props.product.stock <= 0)
</script>

<template>
  <div
    class="product-card"
    :class="{ disabled: isOutOfStock }"
    @click="!isOutOfStock && emit('click', product)"
  >
    <div class="product-card__image">
      <ElImage v-if="product.imagePath" :src="product.imagePath || undefined" fit="cover" class="product-img" />
      <div v-else class="product-img placeholder">
        {{ product.name.charAt(0).toUpperCase() }}
      </div>
    </div>
    <div class="product-card__name">{{ product.name }}</div>
    <div class="product-card__price">{{ formatCurrency(product.price) }}</div>
    <div v-if="isOutOfStock" class="stock-overlay">Out of Stock</div>
    <ElTag v-else-if="isLowStock" type="danger" size="small" class="stock-tag">Low Stock</ElTag>
  </div>
</template>

<style scoped>
.product-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.35rem;
  padding: 0.5rem;
  background: var(--bg-secondary);
  border: 1px solid var(--border-color);
  border-radius: var(--el-border-radius-base);
  cursor: pointer;
  transition: transform 0.15s, border-color 0.2s;
  position: relative;
  min-height: 130px;
  user-select: none;
}

.product-card:hover:not(.disabled) {
  transform: translateY(-2px);
  border-color: var(--accent-primary);
}

.product-card.disabled {
  opacity: 0.55;
  cursor: not-allowed;
  filter: grayscale(0.5);
}

.product-card__image {
  width: 64px;
  height: 64px;
  border-radius: var(--el-border-radius-base);
  overflow: hidden;
}

.product-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.product-img.placeholder {
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--bg-tertiary);
  color: var(--accent-primary);
  font-size: 1.5rem;
  font-weight: 700;
}

.product-card__name {
  text-align: center;
  font-weight: 500;
  font-size: 0.8rem;
  line-height: 1.2;
  max-height: 2.4em;
  overflow: hidden;
  text-overflow: ellipsis;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
}

.product-card__price {
  color: var(--accent-primary);
  font-size: 0.95rem;
  font-weight: 700;
  margin-top: auto;
}

.stock-tag {
  position: absolute;
  top: 0.5rem;
  right: 0.5rem;
}

.stock-overlay {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(0, 0, 0, 0.55);
  border-radius: var(--el-border-radius-base);
  color: #fff;
  font-weight: 700;
  font-size: 0.95rem;
  text-transform: uppercase;
}
</style>
