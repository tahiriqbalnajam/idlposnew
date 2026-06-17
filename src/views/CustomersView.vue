<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { Search, Plus, Edit, Delete, Wallet } from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { useCustomersStore } from '@/stores/customers'
import { useSettingsStore } from '@/stores/settings'
import { formatCurrency, formatDate } from '@/utils/format'
import CustomerFormDialog from '@/components/customers/CustomerFormDialog.vue'
import CustomerAccountDialog from '@/components/customers/CustomerAccountDialog.vue'
import type { Customer } from '@/types'

function asCustomer(row: unknown): Customer {
  return row as Customer
}

const customersStore = useCustomersStore()
const settingsStore = useSettingsStore()

const search = ref('')
const showForm = ref(false)
const editingCustomer = ref<Customer | null>(null)
const accountCustomer = ref<Customer | null>(null)
const showAccount = ref(false)

const hasSearch = computed(() => search.value.trim().length > 0)

function rowClassName({ row }: { row: unknown }): string {
  if (!hasSearch.value) return ''
  const first = filteredCustomers.value[0]
  if (!first) return ''
  return (row as Customer).id === first.id ? 'selected-row' : ''
}

function openFirstAccount() {
  const first = filteredCustomers.value[0]
  if (first) {
    openAccount(first)
  }
}

onMounted(() => {
  void settingsStore.loadSettings()
  void customersStore.loadCustomers()
})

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

function handleAdd() {
  editingCustomer.value = null
  showForm.value = true
}

function handleEdit(customer: Customer) {
  editingCustomer.value = customer
  showForm.value = true
}

function openAccount(customer: Customer) {
  accountCustomer.value = customer
  showAccount.value = true
}

async function handleDelete(customer: Customer) {
  try {
    await ElMessageBox.confirm(
      `Delete customer ${customer.name}?`,
      'Confirm Delete',
      { confirmButtonText: 'Delete', cancelButtonText: 'Cancel', type: 'warning' }
    )
    await customersStore.deleteCustomer(customer.id)
    ElMessage.success('Customer deleted')
  } catch (err) {
    if (err !== 'cancel') {
      console.error(err)
      ElMessage.error('Delete failed')
    }
  }
}

function onSaved() {
  void customersStore.loadCustomers()
}
</script>

<template>
  <div class="customers-view">
    <div class="customers-header">
      <ElInput
        v-model="search"
        placeholder="Search by name, phone or CNIC"
        clearable
        class="search-input"
        @keyup.enter="openFirstAccount"
      >
        <template #prefix>
          <ElIcon><Search /></ElIcon>
        </template>
      </ElInput>

      <ElButton type="primary" @click="handleAdd">
        <ElIcon><Plus /></ElIcon> Add Customer
      </ElButton>
    </div>

    <ElTable
      :data="filteredCustomers"
      v-loading="customersStore.loading"
      class="customers-table"
      height="calc(100% - 80px)"
      :row-class-name="rowClassName"
      @row-dblclick="openAccount(asCustomer($event))"
    >
      <ElTableColumn prop="name" label="Name" min-width="160" sortable />
      <ElTableColumn prop="phone" label="Phone" width="120" />
      <ElTableColumn prop="email" label="Email" min-width="160" />
      <ElTableColumn prop="address" label="Address" min-width="160" show-overflow-tooltip />
      <ElTableColumn label="Balance" width="110" align="right" sortable
        :sort-method="(a: Customer, b: Customer) => a.balance - b.balance"
      >
        <template #default="{ row }">
          <span :class="{ 'credit-balance': asCustomer(row).balance > 0 }">
            {{ formatCurrency(asCustomer(row).balance) }}
          </span>
        </template>
      </ElTableColumn>
      <ElTableColumn label="Total Spent" width="110" align="right" sortable
        :sort-method="(a: Customer, b: Customer) => a.totalSpent - b.totalSpent"
      >
        <template #default="{ row }">
          {{ formatCurrency(asCustomer(row).totalSpent) }}
        </template>
      </ElTableColumn>
      <ElTableColumn label="Loyalty" width="80" align="right" sortable
        :sort-method="(a: Customer, b: Customer) => a.loyaltyPoints - b.loyaltyPoints"
      >
        <template #default="{ row }">
          {{ Math.round(asCustomer(row).loyaltyPoints) }}
        </template>
      </ElTableColumn>
      <ElTableColumn prop="visitCount" label="Visits" width="70" align="center" sortable />
      <ElTableColumn label="Created" width="100" sortable
        :sort-method="(a: Customer, b: Customer) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()"
      >
        <template #default="{ row }">
          {{ formatDate(asCustomer(row).createdAt) }}
        </template>
      </ElTableColumn>
      <ElTableColumn label="Actions" width="180" fixed="right">
        <template #default="{ row }">
          <ElButton type="primary" size="small" circle @click="openAccount(asCustomer(row))"
            title="Account / Ledger"
          >
            <ElIcon><Wallet /></ElIcon>
          </ElButton>
          <ElButton size="small" circle @click="handleEdit(asCustomer(row))"
            title="Edit"
          >
            <ElIcon><Edit /></ElIcon>
          </ElButton>
          <ElButton type="danger" size="small" circle @click="handleDelete(asCustomer(row))"
            title="Delete"
          >
            <ElIcon><Delete /></ElIcon>
          </ElButton>
        </template>
      </ElTableColumn>
    </ElTable>

    <CustomerFormDialog
      v-model:visible="showForm"
      :customer="editingCustomer"
      @saved="onSaved"
    />

    <CustomerAccountDialog
      v-model:visible="showAccount"
      :customer="accountCustomer"
      @updated="onSaved"
      @closed="accountCustomer = null"
    />
  </div>
</template>

<style scoped>
.customers-view {
  padding: 1rem;
  display: flex;
  flex-direction: column;
  gap: 1rem;
  height: 100%;
}

.customers-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 1rem;
}

.search-input {
  flex: 1;
  max-width: 400px;
}

.customers-table {
  flex: 1;
}

.credit-balance {
  color: var(--el-color-success);
}

:deep(.el-table__row.selected-row) {
  background-color: var(--el-color-primary-light-9);
}
:deep(.el-table__row.selected-row > td) {
  background-color: inherit !important;
}
</style>
