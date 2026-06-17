<script setup lang="ts">
import { computed, ref } from 'vue'
import { Edit, Delete } from '@element-plus/icons-vue'
import type { Product } from '@/types'
import { formatCurrency } from '@/utils/format'

interface Props {
  products: Product[]
  loading?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  loading: false,
})
const emit = defineEmits<{
  (e: 'edit', product: Product): void
  (e: 'delete', product: Product): void
}>()

const pageSize = ref(20)
const currentPage = ref(1)

const tableData = computed(() => {
  const start = (currentPage.value - 1) * pageSize.value
  return props.products.slice(start, start + pageSize.value)
})

const totalCount = computed(() => props.products.length)

function isLowStock(product: Product): boolean {
  return product.stock <= product.minStock
}

function asProduct(row: unknown): Product {
  return row as Product
}

function onPageChange(page: number) {
  currentPage.value = page
}

function onSizeChange(size: number) {
  pageSize.value = size
  currentPage.value = 1
}
</script>

<template>
  <div class="product-table-wrapper">
    <ElTable :data="tableData" v-loading="loading" style="width: 100%" class="product-table">
      <ElTableColumn prop="sku" label="SKU" width="120" />

      <ElTableColumn label="Image" width="80">
        <template #default="{ row }">
          <ElImage
            v-if="asProduct(row).imagePath"
            :src="asProduct(row).imagePath || undefined"
            fit="cover"
            style="width: 48px; height: 48px; border-radius: 4px"
          />
          <div v-else class="no-image">—</div>
        </template>
      </ElTableColumn>

      <ElTableColumn prop="name" label="Name" min-width="180" />

      <ElTableColumn prop="categoryName" label="Category" width="140">
        <template #default="{ row }">
          {{ asProduct(row).categoryName || '-' }}
        </template>
      </ElTableColumn>

      <ElTableColumn label="Price" width="120">
        <template #default="{ row }">
          {{ formatCurrency(asProduct(row).price) }}
        </template>
      </ElTableColumn>

      <ElTableColumn label="Stock" width="120">
        <template #default="{ row }">
          <ElTag :type="isLowStock(asProduct(row)) ? 'danger' : 'success'" size="small">
            {{ asProduct(row).stock }} {{ asProduct(row).unit }}
          </ElTag>
        </template>
      </ElTableColumn>

      <ElTableColumn label="Actions" width="140" fixed="right">
        <template #default="{ row }">
          <ElButton type="primary" size="small" @click="emit('edit', asProduct(row))">
            <ElIcon><Edit /></ElIcon>
          </ElButton>
          <ElButton type="danger" size="small" @click="emit('delete', asProduct(row))">
            <ElIcon><Delete /></ElIcon>
          </ElButton>
        </template>
      </ElTableColumn>
    </ElTable>

    <div class="table-pagination">
      <ElPagination
        v-model:current-page="currentPage"
        v-model:page-size="pageSize"
        :total="totalCount"
        :page-sizes="[10, 20, 50, 100]"
        layout="total, sizes, prev, pager, next, jumper"
        size="small"
        background
        @size-change="onSizeChange"
        @current-change="onPageChange"
      />
    </div>
  </div>
</template>

<style scoped>
.product-table-wrapper {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-height: 0;
  overflow: hidden;
}

.product-table {
  flex: 1;
  min-height: 0;
}

.table-pagination {
  padding: 0.75rem 0.25rem;
  border-top: 1px solid var(--border-color);
  flex-shrink: 0;
  display: flex;
  justify-content: flex-end;
}

.no-image {
  width: 48px;
  height: 48px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--el-fill-color-light);
  border-radius: 4px;
  color: var(--el-text-color-secondary);
}
</style>
