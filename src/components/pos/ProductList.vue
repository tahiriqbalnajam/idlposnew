
<script setup lang="ts">
import type { Product } from '@/types'
import { formatCurrency } from '@/utils/format'

interface Props {
  products: Product[]
  selectedIndex?: number
}

const props = withDefaults(defineProps<Props>(), {
  selectedIndex: -1,
})
const emit = defineEmits<{
  (e: 'click', product: Product): void
  (e: 'select', product: Product): void
}>()

function isOutOfStock(product: Product): boolean {
  return product.stock <= 0
}

function isLowStock(product: Product): boolean {
  return product.stock <= product.minStock
}
</script>

<template>
  <div class="product-list">
    <div
      v-for="(product, index) in props.products"
      :key="product.id"
      :class="[
        'product-list-item',
        { disabled: isOutOfStock(product), selected: index === props.selectedIndex },
      ]"
      @click="!isOutOfStock(product) && (emit('click', product), emit('select', product))"
    >
      <div class="list-image">
        <ElImage v-if="product.imagePath" :src="product.imagePath || undefined" fit="cover" class="list-img" />
        <div v-else class="list-img placeholder">
          {{ product.name.charAt(0).toUpperCase() }}
        </div>
      </div>

      <div class="list-info">
        <div class="list-name">{{ product.name }}</div>
        <div class="list-meta">
          <span class="list-sku">{{ product.sku }}</span>
          <ElTag v-if="isOutOfStock(product)" type="danger" size="small">Out</ElTag>
          <ElTag v-else-if="isLowStock(product)" type="warning" size="small">Low</ElTag>
          <span v-else class="list-stock">{{ product.stock }} {{ product.unit }}</span>
        </div>
      </div>

      <div class="list-price">{{ formatCurrency(product.price) }}</div>
    </div>
  </div>
</template>

<style scoped>
.product-list {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
  overflow-y: auto;
  padding-right: 0.5rem;
}

.product-list-item {
  display: grid;
  grid-template-columns: 44px 1fr auto;
  gap: 0.5rem;
  align-items: center;
  padding: 0.4rem 0.5rem;
  background: var(--bg-secondary);
  border: 1px solid var(--border-color);
  border-radius: var(--el-border-radius-base);
  cursor: pointer;
  transition: border-color 0.2s;
  user-select: none;
}

.product-list-item:hover:not(.disabled),
.product-list-item.selected {
  border-color: var(--accent-primary);
  background: var(--bg-tertiary);
}

.product-list-item.disabled {
  opacity: 0.55;
  cursor: not-allowed;
  filter: grayscale(0.5);
}

.list-image {
  width: 44px;
  height: 44px;
  border-radius: var(--el-border-radius-base);
  overflow: hidden;
}

.list-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.list-img.placeholder {
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--bg-tertiary);
  color: var(--accent-primary);
  font-size: 1.1rem;
  font-weight: 700;
}

.list-info {
  min-width: 0;
}

.list-name {
  font-weight: 500;
  font-size: 0.85rem;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.list-meta {
  display: flex;
  align-items: center;
  gap: 0.35rem;
  margin-top: 0.15rem;
}

.list-sku {
  font-size: 0.7rem;
  color: var(--text-secondary);
}

.list-stock {
  font-size: 0.7rem;
  color: var(--text-secondary);
}

.list-price {
  font-weight: 700;
  color: var(--accent-primary);
  font-size: 0.9rem;
  text-align: right;
  min-width: 60px;
}
</style>
