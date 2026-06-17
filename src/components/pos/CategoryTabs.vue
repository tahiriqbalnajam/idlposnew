<script setup lang="ts">
import { computed } from 'vue'
import { useProductsStore } from '@/stores/products'

interface Props {
  modelValue: number | null
}

const props = defineProps<Props>()
const emit = defineEmits<{
  (e: 'update:modelValue', value: number | null): void
}>()

const productsStore = useProductsStore()

const tabs = computed(() => [
  { id: null as number | null, name: 'All' },
  ...productsStore.categories,
])

function isActive(id: number | null): boolean {
  return props.modelValue === id
}
</script>

<template>
  <div class="category-tabs">
    <button
      v-for="tab in tabs"
      :key="tab.name"
      :class="['category-tab', { active: isActive(tab.id) }]"
      @click="emit('update:modelValue', tab.id)"
    >
      {{ tab.name }}
    </button>
  </div>
</template>

<style scoped>
.category-tabs {
  display: flex;
  gap: 0.5rem;
  overflow-x: auto;
  padding-bottom: 0.25rem;
  flex-shrink: 0;
}

.category-tabs::-webkit-scrollbar {
  height: 4px;
}

.category-tabs::-webkit-scrollbar-thumb {
  background: var(--border-color);
  border-radius: 2px;
}

.category-tab {
  flex-shrink: 0;
  padding: 0.35rem 0.75rem;
  border-radius: var(--el-border-radius-base);
  border: 1px solid var(--border-color);
  background: var(--bg-secondary);
  color: var(--text-secondary);
  cursor: pointer;
  font-size: 0.8rem;
  transition: all 0.2s;
}

.category-tab:hover,
.category-tab.active {
  background: var(--bg-tertiary);
  color: var(--text-primary);
  border-color: var(--accent-primary);
}

.category-tab.active {
  box-shadow: 0 0 0 1px var(--accent-primary);
}
</style>
