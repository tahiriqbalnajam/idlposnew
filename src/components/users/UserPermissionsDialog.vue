<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { ElMessage } from 'element-plus'
import type { User, MenuPath } from '@/types'
import { MENU_ITEMS, getDefaultMenusForRole } from '@/utils/menuRights'

interface Props {
  user: User | null
}

const props = defineProps<Props>()
const emit = defineEmits<{
  'update:visible': [value: boolean]
  saved: [payload: { id: number; permissions: MenuPath[] }]
}>()

const selected = ref<MenuPath[]>([])
const useCustom = ref(false)

const visible = computed({
  get: () => props.user !== null,
  set: (value: boolean) => {
    if (!value) {
      emit('update:visible', false)
    }
  },
})

watch(
  () => props.user,
  (user) => {
    if (user) {
      const defaults = getDefaultMenusForRole(user.role)
      const current = user.permissions
      if (current) {
        selected.value = [...current]
        useCustom.value = JSON.stringify(current.sort()) !== JSON.stringify([...defaults].sort())
      } else {
        selected.value = [...defaults]
        useCustom.value = false
      }
    }
  },
  { immediate: true }
)

function close() {
  emit('update:visible', false)
}

function applyDefaults() {
  if (!props.user) return
  selected.value = [...getDefaultMenusForRole(props.user.role)]
  useCustom.value = false
}

function submit() {
  if (!props.user) return
  if (selected.value.length === 0) {
    ElMessage.warning('At least one menu must be selected')
    return
  }
  emit('saved', { id: props.user.id, permissions: [...selected.value] })
  close()
}

function toggleAll(value: boolean) {
  selected.value = value ? MENU_ITEMS.map((m) => m.path) : []
}

function isChecked(path: MenuPath): boolean {
  return selected.value.includes(path)
}

function toggle(path: MenuPath) {
  if (isChecked(path)) {
    selected.value = selected.value.filter((p) => p !== path)
  } else {
    selected.value = [...selected.value, path]
  }
}
</script>

<template>
  <ElDialog
    v-model="visible"
    title="Menu Rights"
    width="520px"
    :close-on-click-modal="false"
    @close="close"
  >
    <div v-if="user" class="permissions-dialog">
      <div class="permissions-header">
        <span class="permissions-user">{{ user.name }}</span>
        <span class="permissions-role">{{ user.role }}</span>
      </div>

      <ElAlert
        title="Select menus this user can access."
        type="info"
        :closable="false"
        show-icon
        class="permissions-hint"
      />

      <div class="permissions-actions">
        <ElButton size="small" @click="applyDefaults">Reset to role defaults</ElButton>
        <ElButton size="small" @click="toggleAll(true)">Select all</ElButton>
        <ElButton size="small" @click="toggleAll(false)">Clear all</ElButton>
      </div>

      <ElCard shadow="never" class="permissions-card">
        <div class="permissions-list">
          <label
            v-for="item in MENU_ITEMS"
            :key="item.path"
            class="permission-item"
          >
            <ElCheckbox
              :model-value="isChecked(item.path)"
              @change="toggle(item.path)"
            >
              {{ item.label }}
            </ElCheckbox>
          </label>
        </div>
      </ElCard>
    </div>

    <template #footer>
      <ElButton @click="close">Cancel</ElButton>
      <ElButton type="primary" @click="submit">Save Rights</ElButton>
    </template>
  </ElDialog>
</template>

<style scoped>
.permissions-dialog {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.permissions-header {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding-bottom: 0.5rem;
  border-bottom: 1px solid var(--border-color);
}

.permissions-user {
  font-weight: 600;
  font-size: 1.05rem;
}

.permissions-role {
  text-transform: capitalize;
  font-size: 0.8rem;
  color: var(--text-secondary);
}

.permissions-hint {
  margin: 0;
}

.permissions-actions {
  display: flex;
  gap: 0.5rem;
}

.permissions-card :deep(.el-card__body) {
  padding: 0.75rem;
}

.permissions-list {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 0.5rem;
}

.permission-item {
  display: flex;
  align-items: center;
  cursor: pointer;
}

.permission-item :deep(.el-checkbox__label) {
  padding-left: 0.35rem;
}
</style>
