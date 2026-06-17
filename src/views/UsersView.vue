<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { Search, Plus, Edit, Delete, Menu } from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { useUsersStore } from '@/stores/users'
import { useAuthStore } from '@/stores/auth'
import { formatDateTime } from '@/utils/format'
import UserFormDialog from '@/components/users/UserFormDialog.vue'
import UserPermissionsDialog from '@/components/users/UserPermissionsDialog.vue'
import type { User, MenuPath } from '@/types'

function asUser(row: unknown): User {
  return row as User
}

const usersStore = useUsersStore()
const authStore = useAuthStore()

const search = ref('')
const showForm = ref(false)
const editingUser = ref<User | null>(null)
const showPermissions = ref(false)
const permissionsUser = ref<User | null>(null)

onMounted(() => {
  void usersStore.loadUsers()
})

const filteredUsers = computed(() => {
  const q = search.value.trim().toLowerCase()
  if (!q) return usersStore.users
  return usersStore.users.filter(
    (u) =>
      u.username.toLowerCase().includes(q) ||
      u.name.toLowerCase().includes(q) ||
      u.role.toLowerCase().includes(q)
  )
})

function handleAdd() {
  editingUser.value = null
  showForm.value = true
}

function handleEdit(user: User) {
  editingUser.value = user
  showForm.value = true
}

function handlePermissions(user: User) {
  permissionsUser.value = user
  showPermissions.value = true
}

async function handleDelete(user: User) {
  if (user.id === authStore.user?.id) {
    ElMessage.error('Cannot delete your own account')
    return
  }

  try {
    await ElMessageBox.confirm(
      `Delete user ${user.name}?`,
      'Confirm Delete',
      { confirmButtonText: 'Delete', cancelButtonText: 'Cancel', type: 'warning' }
    )
    const result = await usersStore.deleteUser(user.id)
    if (result.success) {
      ElMessage.success('User deleted')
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

async function onSaved(payload: Partial<User> & { id?: number; pin?: string; username?: string; name?: string; role?: string; active?: boolean; permissions?: MenuPath[] }) {
  if (payload.id) {
    const result = await usersStore.updateUser({
      id: payload.id,
      name: payload.name,
      role: payload.role as User['role'],
      active: payload.active,
      pin: payload.pin,
      permissions: payload.permissions,
    })
    if (result.success) {
      ElMessage.success('User updated')
    } else {
      ElMessage.error(result.message || 'Update failed')
    }
  } else {
    const result = await usersStore.createUser({
      username: payload.username ?? '',
      name: payload.name ?? '',
      pin: payload.pin ?? '',
      role: payload.role as User['role'] ?? 'cashier',
      permissions: payload.permissions,
    })
    if (result.success) {
      ElMessage.success('User created')
    } else {
      ElMessage.error(result.message || 'Create failed')
    }
  }
}

async function onPermissionsSaved(payload: { id: number; permissions: MenuPath[] }) {
  const result = await usersStore.updateUser({
    id: payload.id,
    permissions: payload.permissions,
  })
  if (result.success) {
    ElMessage.success('Menu rights saved')
  } else {
    ElMessage.error(result.message || 'Failed to save rights')
  }
}
</script>

<template>
  <div class="users-view">
    <div class="users-header">
      <ElInput
        v-model="search"
        placeholder="Search by username, name or role"
        clearable
        class="search-input"
      >
        <template #prefix>
          <ElIcon><Search /></ElIcon>
        </template>
      </ElInput>

      <ElButton type="primary" @click="handleAdd">
        <ElIcon><Plus /></ElIcon> Add User
      </ElButton>
    </div>

    <ElTable
      :data="filteredUsers"
      v-loading="usersStore.loading"
      class="users-table"
      height="calc(100% - 80px)"
    >
      <ElTableColumn prop="username" label="Username" min-width="140" sortable />
      <ElTableColumn prop="name" label="Name" min-width="160" sortable />
      <ElTableColumn prop="role" label="Role" width="110" sortable />
      <ElTableColumn label="Status" width="90" align="center">
        <template #default="{ row }">
          <ElTag :type="asUser(row).active ? 'success' : 'info'" size="small">
            {{ asUser(row).active ? 'Active' : 'Inactive' }}
          </ElTag>
        </template>
      </ElTableColumn>
      <ElTableColumn label="Last Login" width="150" sortable
        :sort-method="(a: User, b: User) => new Date(a.lastLogin || 0).getTime() - new Date(b.lastLogin || 0).getTime()"
      >
        <template #default="{ row }">
          {{ asUser(row).lastLogin ? formatDateTime(asUser(row).lastLogin as string) : 'Never' }}
        </template>
      </ElTableColumn>
      <ElTableColumn label="Created" width="150" sortable
        :sort-method="(a: User, b: User) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()"
      >
        <template #default="{ row }">
          {{ formatDateTime(asUser(row).createdAt) }}
        </template>
      </ElTableColumn>
      <ElTableColumn label="Actions" width="160" fixed="right">
        <template #default="{ row }">
          <ElButton size="small" circle @click="handleEdit(asUser(row))" title="Edit"
          >
            <ElIcon><Edit /></ElIcon>
          </ElButton>
          <ElButton
            size="small"
            circle
            @click="handlePermissions(asUser(row))"
            title="Menu rights"
          >
            <ElIcon><Menu /></ElIcon>
          </ElButton>
          <ElButton
            v-if="asUser(row).id !== authStore.user?.id"
            type="danger"
            size="small"
            circle
            @click="handleDelete(asUser(row))"
            title="Delete"
          >
            <ElIcon><Delete /></ElIcon>
          </ElButton>
        </template>
      </ElTableColumn>
    </ElTable>

    <UserFormDialog
      v-model:visible="showForm"
      :user="editingUser"
      @saved="onSaved"
    />

    <UserPermissionsDialog
      v-model:visible="showPermissions"
      :user="permissionsUser"
      @saved="onPermissionsSaved"
    />
  </div>
</template>

<style scoped>
.users-view {
  padding: 1rem;
  display: flex;
  flex-direction: column;
  gap: 1rem;
  height: 100%;
}

.users-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.search-input {
  flex: 1;
  max-width: 400px;
}

.users-table {
  flex: 1;
}
</style>
