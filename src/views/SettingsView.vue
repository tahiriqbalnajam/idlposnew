<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { Download, FolderOpened } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import { useSettingsStore } from '@/stores/settings'
import { useBackup } from '@/composables/useBackup'

const settingsStore = useSettingsStore()
const backup = useBackup()

const activeTab = ref('general')
const saving = ref(false)
const backingUp = ref(false)
const restoring = ref(false)

const form = ref({ ...settingsStore.settings })
const availablePrinters = ref<string[]>([])
const loadingPrinters = ref(false)

const hasChanges = computed(() => {
  return JSON.stringify(form.value) !== JSON.stringify(settingsStore.settings)
})

onMounted(() => {
  void settingsStore.loadSettings().then(() => {
    form.value = { ...settingsStore.settings }
    void refreshPrinters()
  })
})

async function refreshPrinters() {
  loadingPrinters.value = true
  try {
    const result = await window.electronAPI.printer.list()
    availablePrinters.value = Array.isArray(result) ? result : []
  } catch (err) {
    console.error('Failed to load printers:', err)
    availablePrinters.value = []
  } finally {
    loadingPrinters.value = false
  }
}

async function save() {
  saving.value = true
  try {
    await settingsStore.saveSettings({ ...form.value })
    ElMessage.success('Settings saved')
  } catch (err) {
    console.error(err)
    ElMessage.error('Failed to save settings')
  } finally {
    saving.value = false
  }
}

function reset() {
  form.value = { ...settingsStore.settings }
}

async function backupDatabase() {
  backingUp.value = true
  try {
    const filePath = await window.electronAPI.dialog.saveFile({
      title: 'Save Database Backup',
      defaultPath: `idlpos-backup-${new Date().toISOString().replace(/[:.]/g, '-')}.db`,
      filters: [{ name: 'SQLite Database', extensions: ['db'] }],
    })
    if (!filePath) return
    await backup.createBackup(filePath)
  } finally {
    backingUp.value = false
  }
}

async function restoreDatabase() {
  restoring.value = true
  try {
    const filePath = await window.electronAPI.dialog.openFile({
      title: 'Select Backup File',
      filters: [{ name: 'SQLite Database', extensions: ['db'] }],
      properties: ['openFile'],
    })
    if (!filePath || Array.isArray(filePath)) return
    await backup.restoreBackup(filePath)
  } finally {
    restoring.value = false
  }
}
</script>

<template>
  <div class="settings-view">
    <div class="settings-header">
      <h2>Settings</h2>
      <div class="header-actions">
        <ElButton v-if="hasChanges" @click="reset">Reset</ElButton>
        <ElButton type="primary" :loading="saving" @click="save">Save Settings</ElButton>
      </div>
    </div>

    <ElTabs v-model="activeTab" type="border-card" class="settings-tabs">
      <ElTabPane label="General" name="general">
        <div class="settings-form">
          <ElForm label-position="top">
            <ElFormItem label="Store Name">
              <ElInput v-model="form.storeName" />
            </ElFormItem>

            <ElFormItem label="Store Address">
              <ElInput v-model="form.storeAddress" type="textarea" :rows="2" />
            </ElFormItem>

            <ElFormItem label="Store Phone">
              <ElInput v-model="form.storePhone" />
            </ElFormItem>

            <ElFormItem label="Currency Symbol">
              <ElInput v-model="form.currencySymbol" />
            </ElFormItem>

            <ElFormItem label="Theme">
              <ElSelect v-model="form.theme" class="full-width">
                <ElOption label="Dark" value="dark" />
                <ElOption label="Light" value="light" />
              </ElSelect>
            </ElFormItem>
          </ElForm>
        </div>
      </ElTabPane>

      <ElTabPane label="Tax & Receipt" name="tax">
        <div class="settings-form">
          <ElForm label-position="top">
            <ElFormItem label="Tax Rate (%)">
              <ElInputNumber v-model="form.taxRate" :min="0" :max="100" :precision="2" class="full-width" />
            </ElFormItem>

            <ElFormItem label="Tax Name">
              <ElInput v-model="form.taxName" />
            </ElFormItem>

            <ElFormItem label="Receipt Header">
              <ElInput v-model="form.receiptHeader" type="textarea" :rows="2" />
            </ElFormItem>

            <ElFormItem label="Receipt Footer">
              <ElInput v-model="form.receiptFooter" type="textarea" :rows="2" />
            </ElFormItem>
          </ElForm>
        </div>
      </ElTabPane>

      <ElTabPane label="Invoice & Loyalty" name="invoice">
        <div class="settings-form">
          <ElForm label-position="top">
            <ElFormItem label="Invoice Prefix">
              <ElInput v-model="form.invoicePrefix" />
            </ElFormItem>

            <ElFormItem label="Next Invoice Number">
              <ElInputNumber v-model="form.nextInvoiceNumber" :min="1" :precision="0" class="full-width" />
            </ElFormItem>

            <ElFormItem label="Loyalty Rate">
              <ElInputNumber v-model="form.loyaltyRate" :min="0" :max="1" :precision="4" :step="0.01" class="full-width" />
            </ElFormItem>

            <ElFormItem label="Low Stock Threshold">
              <ElInputNumber v-model="form.lowStockThreshold" :min="0" :precision="2" class="full-width" />
            </ElFormItem>
          </ElForm>
        </div>
      </ElTabPane>

      <ElTabPane label="Printer" name="printer">
        <div class="settings-form">
          <ElForm label-position="top">
            <ElFormItem label="Printer Type">
              <ElSelect v-model="form.printerType" class="full-width">
                <ElOption label="Thermal" value="thermal" />
                <ElOption label="PDF" value="pdf" />
              </ElSelect>
            </ElFormItem>

            <ElFormItem label="Paper Width">
              <ElSelect v-model="form.printerPaperWidth" class="full-width">
                <ElOption label="58mm" value="58" />
                <ElOption label="80mm" value="80" />
              </ElSelect>
            </ElFormItem>

            <ElFormItem label="Default Printer">
              <div class="printer-field">
                <ElSelect
                  v-model="form.defaultPrinterName"
                  placeholder="Select system printer"
                  clearable
                  class="full-width"
                >
                  <ElOption
                    v-for="p in availablePrinters"
                    :key="p"
                    :label="p"
                    :value="p"
                  />
                </ElSelect>
                <ElButton size="small" @click="refreshPrinters">Refresh</ElButton>
              </div>
            </ElFormItem>
          </ElForm>
        </div>
      </ElTabPane>

      <ElTabPane label="Data" name="data">
        <div class="settings-form">
          <ElAlert
            title="Backup creates a snapshot of your database. Restore replaces all current data."
            type="info"
            :closable="false"
            show-icon
          />
          <div class="data-actions">
            <ElButton :loading="backingUp" :icon="Download" type="primary" @click="backupDatabase">Backup Database</ElButton>
            <ElButton :loading="restoring" :icon="FolderOpened" @click="restoreDatabase">Restore Database</ElButton>
          </div>
        </div>
      </ElTabPane>
    </ElTabs>
  </div>
</template>

<style scoped>
.settings-view {
  padding: 1rem;
  display: flex;
  flex-direction: column;
  gap: 1rem;
  height: 100%;
  overflow: hidden;
}

.settings-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.settings-header h2 {
  margin: 0;
  font-size: 1.25rem;
}

.header-actions {
  display: flex;
  gap: 0.5rem;
}

.settings-tabs {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
}

.settings-tabs :deep(.el-tabs__content) {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
}

.settings-form {
  max-width: 600px;
  padding: 0.5rem 0;
}

.full-width {
  width: 100%;
}

.data-actions {
  display: flex;
  gap: 0.75rem;
  margin-top: 1rem;
}
</style>
