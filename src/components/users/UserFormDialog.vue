<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import type { User, MenuPath } from '@/types'
import { MENU_ITEMS, getDefaultMenusForRole } from '@/utils/menuRights'

const props = defineProps<{
  visible: boolean
  user: User | null
}>()

const emit = defineEmits<{
  'update:visible': [value: boolean]
  saved: [payload: Partial<User> & { id?: number; pin?: string; username?: string; permissions?: MenuPath[] }]
}>()

const ROLES: User['role'][] = ['admin', 'manager', 'cashier']

interface FormState {
  username: string
  name: string
  pin: string
  confirmPin: string
  role: User['role']
  active: boolean
  permissions: MenuPath[]
  useCustomPermissions: boolean
}

const form = ref<FormState>({
  username: '',
  name: '',
  pin: '',
  confirmPin: '',
  role: 'cashier',
  active: true,
  permissions: [],
  useCustomPermissions: false,
})
const errors = ref<Record<string, string>>({})

const isEdit = computed(() => Boolean(props.user))

function getInitialPermissions(user: User | null): { permissions: MenuPath[]; useCustom: boolean } {
  if (!user) {
    const defaults = getDefaultMenusForRole('cashier')
    return { permissions: defaults, useCustom: false }
  }
  const defaults = getDefaultMenusForRole(user.role)
  if (user.permissions) {
    const current = user.permissions
    const useCustom = JSON.stringify([...current].sort()) !== JSON.stringify([...defaults].sort())
    return { permissions: [...current], useCustom }
  }
  return { permissions: defaults, useCustom: false }
}

watch(
  () => props.visible,
  (visible) => {
    if (visible) {
      const { permissions, useCustom } = getInitialPermissions(props.user)
      if (props.user) {
        form.value = {
          username: props.user.username,
          name: props.user.name,
          pin: '',
          confirmPin: '',
          role: props.user.role,
          active: props.user.active,
          permissions,
          useCustomPermissions: useCustom,
        }
      } else {
        form.value = {
          username: '',
          name: '',
          pin: '',
          confirmPin: '',
          role: 'cashier',
          active: true,
          permissions,
          useCustomPermissions: false,
        }
      }
      errors.value = {}
    }
  },
  { immediate: true }
)

watch(
  () => form.value.role,
  (role) => {
    if (!form.value.useCustomPermissions) {
      form.value.permissions = [...getDefaultMenusForRole(role)]
    }
  }
)

function close() {
  emit('update:visible', false)
}

function validate(): boolean {
  errors.value = {}
  if (!form.value.username.trim()) errors.value.username = 'Username required'
  if (!form.value.name.trim()) errors.value.name = 'Name required'
  if (!isEdit.value && !form.value.pin) errors.value.pin = 'PIN required'
  if (form.value.pin && form.value.pin.length < 4) errors.value.pin = 'Minimum 4 digits'
  if (form.value.pin !== form.value.confirmPin) {
    errors.value.confirmPin = 'PINs do not match'
  }
  if (form.value.permissions.length === 0) {
    errors.value.permissions = 'At least one menu must be selected'
  }
  return Object.keys(errors.value).length === 0
}

function submit() {
  if (!validate()) return
  const payload: Partial<User> & { id?: number; pin?: string; username?: string; permissions?: MenuPath[] } = {
    id: props.user?.id,
    username: form.value.username.trim(),
    name: form.value.name.trim(),
    role: form.value.role,
    active: form.value.active,
    permissions: form.value.useCustomPermissions ? [...form.value.permissions] : undefined,
  }
  if (form.value.pin) payload.pin = form.value.pin
  emit('saved', payload)
  close()
}

function applyRoleDefaults() {
  form.value.useCustomPermissions = false
  form.value.permissions = [...getDefaultMenusForRole(form.value.role)]
}

function toggleAllPermissions(value: boolean) {
  form.value.useCustomPermissions = true
  form.value.permissions = value ? MENU_ITEMS.map((m) => m.path) : []
}

function isPermissionChecked(path: MenuPath): boolean {
  return form.value.permissions.includes(path)
}

function togglePermission(path: MenuPath) {
  form.value.useCustomPermissions = true
  if (isPermissionChecked(path)) {
    form.value.permissions = form.value.permissions.filter((p) => p !== path)
  } else {
    form.value.permissions = [...form.value.permissions, path]
  }
}
</script>

<template>
  <ElDialog
    v-model="props.visible"
    :title="isEdit ? 'Edit User' : 'Add User'"
    width="520px"
    :close-on-click-modal="false"
    @close="close"
  >
    <ElForm label-position="top" class="user-form">
      <div class="form-row two-col">
        <ElFormItem label="Username" :error="errors.username" class="flex-item">
          <ElInput v-model="form.username" :disabled="isEdit" />
        </ElFormItem>
        <ElFormItem label="Full Name" :error="errors.name" class="flex-item">
          <ElInput v-model="form.name" />
        </ElFormItem>
      </div>

      <div class="form-row two-col">
        <ElFormItem label="Role" :error="errors.role" class="flex-item">
          <ElSelect v-model="form.role" class="w-full">
            <ElOption
              v-for="role in ROLES"
              :key="role"
              :label="role.charAt(0).toUpperCase() + role.slice(1)"
              :value="role"
            />
          </ElSelect>
        </ElFormItem>
        <ElFormItem v-if="isEdit" label="Status" class="flex-item">
          <ElSwitch v-model="form.active" active-text="Active" inactive-text="Inactive" />
        </ElFormItem>
      </div>

      <div class="form-row two-col">
        <ElFormItem :label="isEdit ? 'New PIN (leave blank to keep)' : 'PIN'" :error="errors.pin" class="flex-item">
          <ElInput v-model="form.pin" type="password" show-password maxlength="8" />
        </ElFormItem>
        <ElFormItem label="Confirm PIN" :error="errors.confirmPin" class="flex-item">
          <ElInput v-model="form.confirmPin" type="password" show-password maxlength="8" />
        </ElFormItem>
      </div>

      <ElDivider content-position="left">Menu Rights</ElDivider>

      <ElFormItem :error="errors.permissions" class="permissions-form-item">
        <div class="permissions-header">
          <ElCheckbox v-model="form.useCustomPermissions" @change="(v: boolean | string | number) => { if (!v) applyRoleDefaults() }">
            Custom menu rights
          </ElCheckbox>
          <div class="permissions-actions">
            <ElButton size="small" @click="applyRoleDefaults">Role defaults</ElButton>
            <ElButton size="small" @click="toggleAllPermissions(true)">Select all</ElButton>
            <ElButton size="small" @click="toggleAllPermissions(false)">Clear all</ElButton>
          </div>
        </div>

        <ElCard shadow="never" class="permissions-card">
          <div class="permissions-list">
            <label
              v-for="item in MENU_ITEMS"
              :key="item.path"
              class="permission-item"
            >
              <ElCheckbox
                :model-value="isPermissionChecked(item.path)"
                @change="togglePermission(item.path)"
              >
                {{ item.label }}
              </ElCheckbox>
            </label>
          </div>
        </ElCard>
      </ElFormItem>
    </ElForm>

    <template #footer>
      <ElButton @click="close">Cancel</ElButton>
      <ElButton type="primary" @click="submit">{{ isEdit ? 'Update' : 'Create' }}</ElButton>
    </template>
  </ElDialog>
</template>

<style scoped>
.user-form {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}

.user-form :deep(.el-form-item) {
  margin-bottom: 12px;
}

.form-row {
  display: flex;
  gap: 0.75rem;
}

.flex-item {
  flex: 1;
  min-width: 0;
}

.w-full {
  width: 100%;
}

.permissions-form-item {
  margin-bottom: 0;
}

.permissions-form-item :deep(.el-form-item__content) {
  display: block;
}

.permissions-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  margin-bottom: 0.5rem;
}

.permissions-actions {
  display: flex;
  gap: 0.35rem;
}

.permissions-card :deep(.el-card__body) {
  padding: 0.75rem;
}

.permissions-list {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 0.35rem;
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
