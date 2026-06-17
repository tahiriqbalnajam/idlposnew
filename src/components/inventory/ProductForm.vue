<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { ElMessage } from 'element-plus'
import { Delete, Plus } from '@element-plus/icons-vue'
import type { Product, Category } from '@/types'
import { useProductsStore } from '@/stores/products'
import ImageUpload from './ImageUpload.vue'

interface Props {
  product?: Product | null
  visible: boolean
}

const props = defineProps<Props>()
const emit = defineEmits<{
  (e: 'update:visible', value: boolean): void
  (e: 'saved', productId: number): void
}>()

const productsStore = useProductsStore()
const isEdit = computed(() => !!props.product?.id)
const submitting = ref(false)

interface VariantDraft {
  id?: number | null
  name: string
  sku: string
  barcode: string
  priceModifier: number
  stock: number
}

const form = ref({
  sku: '',
  barcode: '',
  name: '',
  categoryId: null as number | null,
  price: 0,
  cost: 0,
  stock: 0,
  minStock: 5,
  unit: 'pcs',
  taxRate: 0,
  discount: 0,
  imagePath: null as string | null,
})
const variants = ref<VariantDraft[]>([])

watch(
  () => props.product,
  (p) => {
    if (p) {
      form.value = {
        sku: p.sku,
        barcode: p.barcode ?? '',
        name: p.name,
        categoryId: p.categoryId,
        price: p.price,
        cost: p.cost,
        stock: p.stock,
        minStock: p.minStock,
        unit: p.unit,
        taxRate: p.taxRate,
        discount: p.discount ?? 0,
        imagePath: p.imagePath,
      }
      if (p.variants?.length) {
        variants.value = p.variants.map((v) => ({
          id: v.id,
          name: v.name,
          sku: v.sku ?? '',
          barcode: v.barcode ?? '',
          priceModifier: v.priceModifier,
          stock: v.stock,
        }))
      } else {
        variants.value = []
      }
    } else {
      form.value = {
        sku: '',
        barcode: '',
        name: '',
        categoryId: null,
        price: 0,
        cost: 0,
        stock: 0,
        minStock: 5,
        unit: 'pcs',
        taxRate: 0,
        discount: 0,
        imagePath: null,
      }
      variants.value = []
    }
  },
  { immediate: true }
)

const rules = {
  sku: [{ required: true, message: 'SKU is required', trigger: 'blur' }],
  name: [{ required: true, message: 'Product name is required', trigger: 'blur' }],
  price: [{ required: true, message: 'Price is required', trigger: 'blur' }],
}

const formRef = ref()
const categoryOptions = computed(() =>
  productsStore.categories.map((c: Category) => ({ label: c.name, value: c.id }))
)

function addVariant() {
  variants.value.push({
    id: null,
    name: '',
    sku: '',
    barcode: '',
    priceModifier: 0,
    stock: 0,
  })
}

function removeVariant(index: number) {
  variants.value.splice(index, 1)
}

function validateVariants(): boolean {
  const usedSkus = new Set<string>()
  for (const v of variants.value) {
    if (!v.name.trim()) {
      ElMessage.error('Each variant needs a name (e.g. Red - Large)')
      return false
    }
    if (!v.sku.trim()) {
      ElMessage.error('Each variant needs a SKU')
      return false
    }
    if (usedSkus.has(v.sku.trim())) {
      ElMessage.error(`Duplicate variant SKU: ${v.sku}`)
      return false
    }
    usedSkus.add(v.sku.trim())
  }
  return true
}

async function handleSubmit() {
  const valid = await formRef.value?.validate().catch(() => false)
  if (!valid) return
  if (!validateVariants()) return

  submitting.value = true
  try {
    const payload: Partial<Product> & { variants: Partial<Product>['variants'] } = {
      sku: form.value.sku,
      barcode: form.value.barcode || null,
      name: form.value.name,
      categoryId: form.value.categoryId,
      price: Number(form.value.price),
      cost: Number(form.value.cost),
      stock: Number(form.value.stock),
      minStock: Number(form.value.minStock),
      unit: form.value.unit,
      taxRate: Number(form.value.taxRate),
      discount: Number(form.value.discount),
      imagePath: form.value.imagePath,
      variants: variants.value.map((v) => ({
        id: v.id ?? 0,
        productId: 0,
        name: v.name.trim(),
        sku: v.sku.trim() || null,
        barcode: v.barcode.trim() || null,
        priceModifier: Number(v.priceModifier),
        stock: Number(v.stock),
      })),
    }

    if (isEdit.value && props.product) {
      const result = await productsStore.updateProduct({ id: props.product.id, ...payload })
      if (result.success) {
        ElMessage.success('Product updated')
        emit('saved', props.product.id)
        emit('update:visible', false)
      } else {
        ElMessage.error(result.message || 'Update failed')
      }
    } else {
      const result = await productsStore.createProduct(payload)
      if (result.success && result.id) {
        ElMessage.success('Product created')
        emit('saved', result.id)
        emit('update:visible', false)
      } else {
        ElMessage.error(result.message || 'Create failed')
      }
    }
  } catch (err) {
    console.error(err)
    ElMessage.error('An unexpected error occurred')
  } finally {
    submitting.value = false
  }
}

function closeDialog() {
  emit('update:visible', false)
}
</script>

<template>
  <ElDrawer
    :model-value="visible"
    :title="isEdit ? 'Edit Product' : 'Add Product'"
    size="90%"
    direction="rtl"
    :with-header="true"
    :destroy-on-close="false"
    @update:model-value="(v: boolean) => emit('update:visible', v)"
    @close="closeDialog"
  >
    <div class="drawer-content">
      <ElForm ref="formRef" :model="form" :rules="rules" label-position="top" class="product-form">
        <div class="form-row">
          <ElFormItem label="SKU" prop="sku" class="flex-item">
            <ElInput v-model="form.sku" placeholder="SKU-001" />
          </ElFormItem>

          <ElFormItem label="Barcode" class="flex-item">
            <ElInput v-model="form.barcode" placeholder="Scan or type barcode" />
          </ElFormItem>
        </div>

        <ElFormItem label="Product Name" prop="name">
          <ElInput v-model="form.name" placeholder="Product name" />
        </ElFormItem>

        <div class="form-row">
          <ElFormItem label="Category" class="flex-item">
            <ElSelect v-model="form.categoryId" placeholder="Select category" clearable class="full-width">
              <ElOption
                v-for="option in categoryOptions"
                :key="option.value"
                :label="option.label"
                :value="option.value"
              />
            </ElSelect>
          </ElFormItem>

          <ElFormItem label="Unit" class="flex-item">
            <ElInput v-model="form.unit" placeholder="pcs" />
          </ElFormItem>
        </div>

        <div class="form-row four-col">
          <ElFormItem label="Price (Rs.)" prop="price" class="flex-item">
            <ElInputNumber v-model="form.price" :min="0" :precision="2" class="full-width" />
          </ElFormItem>

          <ElFormItem label="Cost (Rs.)" class="flex-item">
            <ElInputNumber v-model="form.cost" :min="0" :precision="2" class="full-width" />
          </ElFormItem>

          <ElFormItem label="Tax Rate (%)" class="flex-item">
            <ElInputNumber v-model="form.taxRate" :min="0" :max="100" :precision="2" class="full-width" />
          </ElFormItem>

          <ElFormItem label="Image" class="flex-item image-item">
            <ImageUpload v-model="form.imagePath" />
          </ElFormItem>
        </div>

        <div class="form-row three-col">
          <ElFormItem label="Stock" class="flex-item">
            <ElInputNumber v-model="form.stock" :min="0" :precision="3" class="full-width" />
          </ElFormItem>

          <ElFormItem label="Min Stock" class="flex-item">
            <ElInputNumber v-model="form.minStock" :min="0" :precision="2" class="full-width" />
          </ElFormItem>

          <ElFormItem label="Default Discount (Rs.)" class="flex-item">
            <ElInputNumber v-model="form.discount" :min="0" :precision="0" class="full-width" />
          </ElFormItem>
        </div>
      </ElForm>

      <ElDivider content-position="left">Variants (e.g. Color / Size)</ElDivider>

      <div class="variants-section">
        <div class="variants-header">
          <span class="variants-hint">Add variants if this product comes in multiple options.</span>
          <ElButton type="primary" size="small" @click="addVariant">
            <ElIcon><Plus /></ElIcon> Add Variant
          </ElButton>
        </div>

        <ElTable v-if="variants.length > 0" :data="variants" size="small" class="variants-table">
          <ElTableColumn label="Variant Name" min-width="140">
            <template #default="{ $index }">
              <ElInput v-model="variants[$index].name" placeholder="e.g. Red - Large" size="small" />
            </template>
          </ElTableColumn>
          <ElTableColumn label="SKU" min-width="120">
            <template #default="{ $index }">
              <ElInput v-model="variants[$index].sku" placeholder="SKU-RED-L" size="small" />
            </template>
          </ElTableColumn>
          <ElTableColumn label="Barcode" min-width="120">
            <template #default="{ $index }">
              <ElInput v-model="variants[$index].barcode" placeholder="Barcode" size="small" />
            </template>
          </ElTableColumn>
          <ElTableColumn label="Price +/-" width="110">
            <template #default="{ $index }">
              <ElInputNumber
                v-model="variants[$index].priceModifier"
                :min="-999999"
                :precision="2"
                size="small"
                class="full-width"
              />
            </template>
          </ElTableColumn>
          <ElTableColumn label="Stock" width="90">
            <template #default="{ $index }">
              <ElInputNumber
                v-model="variants[$index].stock"
                :min="0"
                :precision="0"
                size="small"
                class="full-width"
              />
            </template>
          </ElTableColumn>
          <ElTableColumn width="60" align="center">
            <template #default="{ $index }">
              <ElButton type="danger" size="small" circle @click="removeVariant($index)"
                title="Remove variant"
              >
                <ElIcon><Delete /></ElIcon>
              </ElButton>
            </template>
          </ElTableColumn>
        </ElTable>

        <ElAlert
          v-else
          title="No variants added."
          description="Leave empty if this product has only one option."
          type="info"
          :closable="false"
          show-icon
          class="variants-empty"
        />
      </div>
    </div>

    <template #footer>
      <div class="drawer-footer">
        <ElButton @click="closeDialog">Cancel</ElButton>
        <ElButton type="primary" :loading="submitting" @click="handleSubmit">
          {{ isEdit ? 'Update' : 'Create' }}
        </ElButton>
      </div>
    </template>
  </ElDrawer>
</template>

<style scoped>
.full-width {
  width: 100%;
}

.drawer-content {
  height: 100%;
  display: flex;
  flex-direction: column;
}

.product-form {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  padding-right: 0.5rem;
}

.form-row {
  display: flex;
  gap: 1rem;
}

.form-row.three-col {
  gap: 1rem;
}

.form-row.three-col .flex-item {
  flex: 1 1 0;
}

.form-row.two-col {
  gap: 1rem;
}

.form-row.two-col .flex-item {
  flex: 1 1 0;
}

.flex-item {
  flex: 1 1 0;
  min-width: 0;
}

.image-item :deep(.image-upload) {
  min-height: 90px;
}

.variants-section {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  padding-right: 0.5rem;
  flex: 1;
  min-height: 0;
}

.variants-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.variants-hint {
  font-size: 0.8rem;
  color: var(--text-secondary);
}

.variants-table {
  flex: 1;
  min-height: 0;
}

.variants-empty {
  margin-top: 0.5rem;
}

.drawer-footer {
  display: flex;
  justify-content: flex-end;
  gap: 0.75rem;
}

:deep(.el-drawer__body) {
  padding: 0.75rem 1rem;
  overflow-y: auto;
}

:deep(.el-form-item) {
  margin-bottom: 0.35rem;
}

:deep(.el-form-item__label) {
  padding-bottom: 0.15rem;
  line-height: 1.2;
}

:deep(.el-table__body-wrapper .el-input__wrapper),
:deep(.el-table__body-wrapper .el-input-number) {
  width: 100%;
}
</style>
