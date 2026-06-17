<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { Plus, Edit, Delete } from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { useProductsStore } from '@/stores/products'
import type { Category } from '@/types'

interface Props {
  visible: boolean
}

const props = defineProps<Props>()
const emit = defineEmits<{
  'update:visible': [value: boolean]
}>()

const productsStore = useProductsStore()

const drawerVisible = computed({
  get: () => props.visible,
  set: (value: boolean) => emit('update:visible', value),
})

const editingCategory = ref<Category | null>(null)
const form = ref({
  name: '',
  sortOrder: 0,
  active: true,
})
const errors = ref<Record<string, string>>({})

const pageSize = 8
const currentPage = ref(1)

watch(
  () => props.visible,
  (visible) => {
    if (visible) {
      resetForm()
      currentPage.value = 1
    }
  }
)

function resetForm() {
  editingCategory.value = null
  form.value = { name: '', sortOrder: 0, active: true }
  errors.value = {}
}

function startEdit(category: Category) {
  editingCategory.value = category
  form.value = {
    name: category.name,
    sortOrder: category.sortOrder,
    active: category.active,
  }
  errors.value = {}
}

const paginatedCategories = computed(() => {
  const start = (currentPage.value - 1) * pageSize
  return productsStore.categories.slice(start, start + pageSize)
})

function validate(): boolean {
  errors.value = {}
  if (!form.value.name.trim()) {
    errors.value.name = 'Category name required'
  }
  return Object.keys(errors.value).length === 0
}

async function save() {
  if (!validate()) return

  const payload: Partial<Category> = {
    name: form.value.name.trim(),
    sortOrder: form.value.sortOrder,
    active: form.value.active,
  }

  if (editingCategory.value) {
    const result = await productsStore.updateCategory({
      ...payload,
      id: editingCategory.value.id,
    })
    if (result.success) {
      ElMessage.success('Category updated')
      resetForm()
    } else {
      ElMessage.error(result.message || 'Update failed')
    }
  } else {
    const result = await productsStore.createCategory(payload)
    if (result.success) {
      ElMessage.success('Category created')
      resetForm()
      currentPage.value = 1
    } else {
      ElMessage.error(result.message || 'Create failed')
    }
  }
}

async function remove(category: Category) {
  try {
    await ElMessageBox.confirm(
      `Delete category "${category.name}"?`,
      'Confirm Delete',
      { confirmButtonText: 'Delete', cancelButtonText: 'Cancel', type: 'warning' }
    )
    const result = await productsStore.deleteCategory(category.id)
    if (result.success) {
      ElMessage.success('Category deleted')
      const maxPage = Math.ceil(productsStore.categories.length / pageSize) || 1
      if (currentPage.value > maxPage) currentPage.value = maxPage
    } else {
      ElMessage.error(result.message || 'Delete failed')
    }
  } catch (err) {
    if (err !== 'cancel') {
      console.error(err)
      ElMessage.error('Delete failed')
    }
  }
}

function close() {
  emit('update:visible', false)
}
</script>

<template>
  <ElDrawer
    v-model="drawerVisible"
    title="Manage Categories"
    direction="rtl"
    size="480px"
    @close="close"
  >
    <div class="category-drawer">
      <div class="category-form-section">
        <ElForm label-position="top" class="category-form">
          <ElFormItem label="Category Name" :error="errors.name" class="flex-item">
            <ElInput v-model="form.name" placeholder="e.g. Beverages" />
          </ElFormItem>
          <ElFormItem label="Sort Order" class="narrow-item">
            <ElInputNumber v-model="form.sortOrder" :min="0" :precision="0" />
          </ElFormItem>
          <ElFormItem class="narrow-item">
            <ElSwitch v-model="form.active" active-text="Active" inactive-text="Inactive" />
          </ElFormItem>
          <ElFormItem class="actions-item">
            <ElButton type="primary" @click="save">
              <ElIcon><Plus v-if="!editingCategory" /><Edit v-else /></ElIcon>
              {{ editingCategory ? 'Update' : 'Add' }}
            </ElButton>
            <ElButton v-if="editingCategory" @click="resetForm">Cancel</ElButton>
          </ElFormItem>
        </ElForm>
      </div>

      <div class="category-table-section">
        <ElTable :data="paginatedCategories" size="small" class="category-table">
          <ElTableColumn prop="name" label="Name" min-width="150" />
          <ElTableColumn prop="sortOrder" label="Sort" width="60" align="center" />
          <ElTableColumn label="Status" width="70" align="center">
            <template #default="{ row }">
              <ElTag :type="(row as Category).active ? 'success' : 'info'" size="small">
                {{ (row as Category).active ? 'Active' : 'Inactive' }}
              </ElTag>
            </template>
          </ElTableColumn>
          <ElTableColumn label="Actions" width="110" fixed="right" align="center">
            <template #default="{ row }">
              <ElButton size="small" circle @click="startEdit(row as Category)">
                <ElIcon><Edit /></ElIcon>
              </ElButton>
              <ElButton type="danger" size="small" circle @click="remove(row as Category)">
                <ElIcon><Delete /></ElIcon>
              </ElButton>
            </template>
          </ElTableColumn>
        </ElTable>

        <div class="category-pagination">
          <ElPagination
            v-model:current-page="currentPage"
            :page-size="pageSize"
            :total="productsStore.categories.length"
            layout="prev, pager, next"
            size="small"
            hide-on-single-page
          />
        </div>
      </div>
    </div>
  </ElDrawer>
</template>

<style scoped>
.category-drawer {
  display: flex;
  flex-direction: column;
  height: 100%;
  gap: 1rem;
}

.category-form-section {
  flex-shrink: 0;
  padding-bottom: 0.75rem;
  border-bottom: 1px solid var(--border-color);
}

.category-form {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
  align-items: flex-end;
}

.category-form :deep(.el-form-item) {
  margin-bottom: 0;
}

.flex-item {
  flex: 1;
  min-width: 180px;
}

.narrow-item {
  flex-shrink: 0;
}

.actions-item {
  flex-basis: 100%;
}

.category-table-section {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.category-table {
  flex: 1;
  min-height: 0;
}

.category-pagination {
  display: flex;
  justify-content: center;
  padding-top: 0.5rem;
}
</style>
