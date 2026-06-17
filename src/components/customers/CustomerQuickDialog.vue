<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue'
import { Search, Plus, Check } from '@element-plus/icons-vue'
import { useCustomersStore } from '@/stores/customers'
import CustomerFormDialog from './CustomerFormDialog.vue'
import type { Customer } from '@/types'

interface Props {
  visible: boolean
  selectedId: number | null
}

const props = defineProps<Props>()
const emit = defineEmits<{
  (e: 'update:visible', value: boolean): void
  (e: 'update:selected-id', value: number | null): void
  (e: 'selected', customer: Customer | null): void
}>()

const customersStore = useCustomersStore()

const search = ref('')
const showAddForm = ref(false)

onMounted(() => {
  void customersStore.loadCustomers()
})

watch(
  () => props.visible,
  (visible) => {
    if (visible) {
      search.value = ''
      void customersStore.loadCustomers()
    }
  }
)

const filteredCustomers = computed(() => {
  const q = search.value.trim().toLowerCase()
  if (!q) return customersStore.customers
  return customersStore.customers.filter(
    (c) =>
      c.name.toLowerCase().includes(q) ||
      (c.phone ?? '').toLowerCase().includes(q) ||
      (c.cnic ?? '').toLowerCase().includes(q)
  )
})

function isSelected(customer: Customer): boolean {
  return props.selectedId !== null && customer.id === props.selectedId
}

function selectCustomer(customer: Customer | null) {
  emit('update:selected-id', customer?.id ?? null)
  emit('selected', customer)
  close()
}

function close() {
  emit('update:visible', false)
}

function onCustomerCreated() {
  void customersStore.loadCustomers()
}
</script>

<template>
  <ElDialog
    :model-value="visible"
    title="Select Customer"
    width="520px"
    :close-on-click-modal="false"
    @update:model-value="(v: boolean) => emit('update:visible', v)"
    @closed="close"
  >
    <div class="quick-customer-body">
      <div class="quick-customer-actions">
        <ElInput
          v-model="search"
          placeholder="Search customers"
          clearable
          class="quick-search"
        >
          <template #prefix>
            <ElIcon><Search /></ElIcon>
          </template>
        </ElInput>

        <ElButton type="primary" @click="showAddForm = true">
          <ElIcon><Plus /></ElIcon> New
        </ElButton>
      </div>

      <div class="customer-list">
        <div
          v-for="customer in filteredCustomers"
          :key="customer.id"
          :class="['customer-row', { active: isSelected(customer) }]"
          @click="selectCustomer(customer)"
        >
          <div class="customer-info">
            <div class="customer-name">{{ customer.name }}</div>
            <div v-if="customer.phone" class="customer-meta">{{ customer.phone }}</div>
          </div>
          <ElIcon v-if="isSelected(customer)" class="selected-icon"><Check /></ElIcon>
        </div>

        <ElEmpty v-if="filteredCustomers.length === 0" description="No customers found" />
      </div>

      <ElButton class="walk-in-btn" @click="selectCustomer(null)">
        Walk-in customer
      </ElButton>
    </div>

    <CustomerFormDialog
      v-model:visible="showAddForm"
      :customer="null"
      @saved="onCustomerCreated"
    />
  </ElDialog>
</template>

<style scoped>
.quick-customer-body {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.quick-customer-actions {
  display: flex;
  gap: 0.75rem;
}

.quick-search {
  flex: 1;
}

.customer-list {
  max-height: 360px;
  overflow-y: auto;
  border: 1px solid var(--el-border-color);
  border-radius: var(--el-border-radius-base);
}

.customer-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0.75rem 1rem;
  cursor: pointer;
  border-bottom: 1px solid var(--el-border-color);
  transition: background 0.15s;
}

.customer-row:last-child {
  border-bottom: none;
}

.customer-row:hover,
.customer-row.active {
  background: var(--el-fill-color-light);
}

.customer-name {
  font-weight: 600;
}

.customer-meta {
  font-size: 0.85rem;
  color: var(--el-text-color-regular);
}

.selected-icon {
  color: var(--el-color-primary);
}

.walk-in-btn {
  width: 100%;
}
</style>
