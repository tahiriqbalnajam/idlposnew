
<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { Plus, Search, FolderOpened } from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { useProductsStore } from '@/stores/products'
import { useSettingsStore } from '@/stores/settings'
import type { Product, Category } from '@/types'
import ProductForm from '@/components/inventory/ProductForm.vue'
import ProductTable from '@/components/inventory/ProductTable.vue'
import StockAdjustment from '@/components/inventory/StockAdjustment.vue'
import BulkImport from '@/components/inventory/BulkImport.vue'
import CategoryManagerDrawer from '@/components/inventory/CategoryManagerDrawer.vue'

const productsStore = useProductsStore()
const settingsStore = useSettingsStore()

const search = ref('')
const selectedCategory = ref<number>(0)
const showForm = ref(false)
const editingProduct = ref<Product | null>(null)
const showAdjustment = ref(false)
const adjustmentProduct = ref<Product | null>(null)
const showImport = ref(false)
const showCategoryManager = ref(false)

const categoryOptions = computed(() => [
  { label: 'All Categories', value: 0 },
  ...productsStore.categories.map((c: Category) => ({ label: c.name, value: c.id })),
])

const filteredProducts = computed(() => {
  let list = productsStore.products
  if (selectedCategory.value !== 0) {
    list = list.filter((p) => p.categoryId === selectedCategory.value)
  }
  if (search.value.trim()) {
    const q = search.value.toLowerCase()
    list = list.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        (p.barcode ?? '').toLowerCase().includes(q)
    )
  }
  return list
})

onMounted(() => {
  void productsStore.loadProducts()
  void productsStore.loadCategories()
  void settingsStore.loadSettings()
})

function reloadProducts() {
  void productsStore.loadProducts()
}

function handleAdd() {
  editingProduct.value = null
  showForm.value = true
}

async function handleEdit(product: Product) {
  const variants = await productsStore.getProductVariants(product.id)
  editingProduct.value = { ...product, variants }
  showForm.value = true
}

async function handleDelete(product: Product) {
  try {
    await ElMessageBox.confirm(
      `Delete ${product.name}? This will soft-delete the product.`,
      'Confirm Delete',
      { confirmButtonText: 'Delete', cancelButtonText: 'Cancel', type: 'warning' }
    )
    await productsStore.deleteProduct(product.id)
    ElMessage.success('Product deleted')
  } catch (err) {
    if (err !== 'cancel') {
      console.error(err)
      ElMessage.error('Delete failed')
    }
  }
}

function onSaved() {
  reloadProducts()
}

function onAdjusted() {
  reloadProducts()
}
</script>

<template>
  <div class="products-view">
    <div class="products-header">
      <ElInput
        v-model="search"
        placeholder="Search by name, SKU or barcode"
        clearable
        class="search-input"
      >
        <template #prefix>
          <ElIcon><Search /></ElIcon>
        </template>
      </ElInput>

      <ElSelect
        v-model="selectedCategory"
        placeholder="Category"
        clearable
        class="category-select"
        @clear="selectedCategory = 0"
      >
        <ElOption
          v-for="option in categoryOptions"
          :key="option.label"
          :label="option.label"
          :value="option.value"
        />
      </ElSelect>

      <ElButton type="primary" @click="handleAdd">
        <ElIcon><Plus /></ElIcon> Add Product
      </ElButton>
      <ElButton @click="showCategoryManager = true">
        <ElIcon><FolderOpened /></ElIcon> Categories
      </ElButton>
      <ElButton @click="showImport = true">Import CSV</ElButton>
    </div>

    <div class="product-table-host">
      <ProductTable
        :products="filteredProducts"
        :loading="productsStore.loading"
        @edit="handleEdit"
        @delete="handleDelete"
      />
    </div>

    <ProductForm
      v-model:visible="showForm"
      :product="editingProduct"
      @saved="onSaved"
    />

    <StockAdjustment
      v-model:visible="showAdjustment"
      :product="adjustmentProduct"
      @adjusted="onAdjusted"
    />

    <BulkImport
      v-model:visible="showImport"
      @imported="onSaved"
    />

    <CategoryManagerDrawer
      v-model:visible="showCategoryManager"
    />
  </div>
</template>

<style scoped>
.products-view {
  padding: 1rem;
  display: flex;
  flex-direction: column;
  gap: 1rem;
  height: 100%;
  overflow: hidden;
}

.products-header {
  display: flex;
  gap: 1rem;
  align-items: center;
  flex-shrink: 0;
}

.search-input {
  flex: 1;
  max-width: 400px;
}

.category-select {
  width: 200px;
}

.product-table-host {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
}
</style>
