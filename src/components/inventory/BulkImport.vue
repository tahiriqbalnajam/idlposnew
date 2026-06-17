<script setup lang="ts">
import { ref } from 'vue'
import Papa from 'papaparse'
import { ElMessage } from 'element-plus'
import { useProductsStore } from '@/stores/products'

interface Props {
  visible: boolean
}

defineProps<Props>()
const emit = defineEmits<{
  (e: 'update:visible', value: boolean): void
  (e: 'imported'): void
}>()

const productsStore = useProductsStore()
const fileList = ref<File[]>([])
const parsing = ref(false)

import type { UploadFile } from 'element-plus'

function handleFileChange(uploadFile: UploadFile) {
  if (uploadFile.raw) {
    fileList.value = [uploadFile.raw]
  }
}

function closeDialog() {
  fileList.value = []
  emit('update:visible', false)
}

async function handleImport() {
  if (fileList.value.length === 0) {
    ElMessage.warning('Please select a CSV file')
    return
  }

  const file = fileList.value[0]
  parsing.value = true

  Papa.parse(file, {
    header: true,
    skipEmptyLines: true,
    complete: async (results) => {
      try {
        const rows = results.data as Array<Record<string, string>>
        let created = 0
        let failed = 0

        for (const row of rows) {
          const payload = {
            sku: row.sku?.trim(),
            barcode: row.barcode?.trim() || null,
            name: row.name?.trim(),
            description: row.description?.trim() || null,
            categoryId: row.categoryId ? Number(row.categoryId) : null,
            price: Number(row.price) || 0,
            cost: Number(row.cost) || 0,
            stock: Number(row.stock) || 0,
            minStock: Number(row.minStock) || 5,
            unit: row.unit?.trim() || 'pcs',
            taxRate: Number(row.taxRate) || 0,
          }

          if (!payload.sku || !payload.name) {
            failed++
            continue
          }

          const result = await productsStore.createProduct(payload)
          if (result.success) {
            created++
          } else {
            failed++
          }
        }

        ElMessage.success(`Imported ${created} products (${failed} failed)`)
        emit('imported')
        closeDialog()
      } catch (err) {
        console.error(err)
        ElMessage.error('Import failed')
      } finally {
        parsing.value = false
      }
    },
    error: (err) => {
      console.error(err)
      ElMessage.error('Failed to parse CSV')
      parsing.value = false
    },
  })
}

function downloadTemplate() {
  const headers = ['sku', 'barcode', 'name', 'description', 'categoryId', 'price', 'cost', 'stock', 'minStock', 'unit', 'taxRate']
  const sample = ['SKU001', '1234567890123', 'Sample Product', 'Description', '1', '100', '80', '50', '10', 'pcs', '0']
  const csv = [headers.join(','), sample.join(',')].join('\n')
  const blob = new Blob([csv], { type: 'text/csv' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = 'products-template.csv'
  a.click()
  URL.revokeObjectURL(url)
}
</script>

<template>
  <ElDialog
    :model-value="visible"
    title="Bulk Import Products"
    width="500px"
    @update:model-value="(v: boolean) => emit('update:visible', v)"
    @close="closeDialog"
  >
    <ElUpload
      drag
      :auto-upload="false"
      :limit="1"
      :on-change="handleFileChange"
      accept=".csv"
      class="upload-area"
    >
      <ElIcon class="el-icon--upload"><Upload /></ElIcon>
      <div class="el-upload__text">Drop CSV file here or <em>click to upload</em></div>
    </ElUpload>

    <div class="template-link">
      <ElButton link type="primary" @click="downloadTemplate">Download CSV template</ElButton>
    </div>

    <template #footer>
      <ElButton @click="closeDialog">Cancel</ElButton>
      <ElButton type="primary" :loading="parsing" @click="handleImport">Import</ElButton>
    </template>
  </ElDialog>
</template>

<style scoped>
.upload-area {
  width: 100%;
}

.template-link {
  text-align: center;
  margin-top: 0.75rem;
}
</style>
