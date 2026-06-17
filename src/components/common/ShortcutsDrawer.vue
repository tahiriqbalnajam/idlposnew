<script setup lang="ts">
import { computed } from 'vue'

interface Props {
  visible: boolean
}

const props = defineProps<Props>()
const emit = defineEmits<{
  'update:visible': [value: boolean]
}>()

interface Shortcut {
  keys: string
  description: string
}

interface Section {
  name: string
  shortcuts: Shortcut[]
}

const sections: Section[] = [
  {
    name: 'POS',
    shortcuts: [
      { keys: 'F5', description: 'Focus product search box' },
      { keys: 'F6', description: 'Open payment / checkout' },
      { keys: 'F3', description: 'Clear cart' },
      { keys: '↑ / ↓', description: 'Navigate search suggestions' },
      { keys: 'Enter', description: 'Add selected product to cart' },
      { keys: 'Esc', description: 'Close suggestions / clear search' },
    ],
  },
  {
    name: 'Cart',
    shortcuts: [
      { keys: 'Del', description: 'Remove focused product from cart' },
      { keys: 'Tab', description: 'Move between qty and discount fields' },
      { keys: 'Click / Enter', description: 'Click qty or discount to edit; value auto-selects' },
      { keys: 'Hold', description: 'Hold current cart for later' },
      { keys: 'Recall', description: 'Open list of held carts' },
      { keys: 'Pay', description: 'Complete sale' },
    ],
  },
  {
    name: 'Search Products',
    shortcuts: [
      { keys: 'Type name', description: 'Live suggestions appear below search' },
      { keys: 'Type barcode', description: 'Press Enter to add matching product' },
      { keys: 'Grid / List', description: 'Toggle product display mode' },
      { keys: 'Category tabs', description: 'Filter products by category' },
    ],
  },
  {
    name: 'Navigation',
    shortcuts: [
      { keys: 'Sidebar icons', description: 'Jump between POS, Sales, Reports, Settings, etc.' },
      { keys: '?', description: 'Open this shortcuts help drawer' },
    ],
  },
]

const drawerVisible = computed({
  get: () => props.visible,
  set: (value: boolean) => emit('update:visible', value),
})

function close() {
  emit('update:visible', false)
}
</script>

<template>
  <ElDrawer
    v-model="drawerVisible"
    title="Keyboard Shortcuts"
    direction="rtl"
    size="400px"
    :close-on-click-modal="true"
    @close="close"
  >
    <div class="shortcuts-drawer">
      <div
        v-for="section in sections"
        :key="section.name"
        class="shortcut-section"
      >
        <div class="section-title">{{ section.name }}</div>
        <div class="shortcut-list">
          <div
            v-for="item in section.shortcuts"
            :key="item.keys + item.description"
            class="shortcut-row"
          >
            <div class="shortcut-keys">
              <span
                v-for="key in item.keys.split(' / ')"
                :key="key"
                class="key-badge"
              >{{ key }}</span>
            </div>
            <div class="shortcut-desc">{{ item.description }}</div>
          </div>
        </div>
      </div>
    </div>
  </ElDrawer>
</template>

<style scoped>
.shortcuts-drawer {
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
  padding: 0.5rem 0;
}

.shortcut-section {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.section-title {
  font-weight: 600;
  font-size: 0.95rem;
  color: var(--text-primary);
  border-bottom: 1px solid var(--border-color);
  padding-bottom: 0.35rem;
}

.shortcut-list {
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
}

.shortcut-row {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}

.shortcut-keys {
  display: flex;
  gap: 0.25rem;
  flex-shrink: 0;
  width: 100px;
  justify-content: flex-start;
}

.key-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 24px;
  padding: 0.1rem 0.4rem;
  border-radius: var(--el-border-radius-small);
  background: var(--bg-tertiary);
  border: 1px solid var(--border-color);
  font-size: 0.75rem;
  font-weight: 600;
  color: var(--text-primary);
}

.shortcut-desc {
  font-size: 0.85rem;
  color: var(--text-secondary);
}
</style>
