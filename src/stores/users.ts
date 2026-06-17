import { defineStore } from 'pinia'
import { ref } from 'vue'
import { useDatabase } from '@/composables/useDatabase'
import type { User, UserRole, MenuPath } from '@/types'
import { serializePermissions } from '@/utils/menuRights'

export interface CreateUserInput {
  username: string
  name: string
  pin: string
  role: UserRole
  permissions?: MenuPath[]
}

export interface UpdateUserInput {
  id: number
  name?: string
  role?: UserRole
  active?: boolean
  pin?: string
  permissions?: MenuPath[] | null
}

export const useUsersStore = defineStore('users', () => {
  const db = useDatabase()
  const users = ref<User[]>([])
  const loading = ref(false)

  async function loadUsers(): Promise<void> {
    loading.value = true
    try {
      const rows = await db.query<User & { permissions: string | null }>(`
        SELECT id, username, name, role, active, permissions,
               last_login as lastLogin,
               created_at as createdAt, updated_at as updatedAt
        FROM users
        ORDER BY created_at DESC
      `)
      users.value = rows.map((row) => ({
        ...row,
        permissions: row.permissions
          ? (JSON.parse(row.permissions) as MenuPath[])
          : null,
      }))
    } finally {
      loading.value = false
    }
  }

  async function createUser(
    input: CreateUserInput
  ): Promise<{ success: boolean; id?: number; message?: string }> {
    try {
      const result = await db.run(
        'INSERT INTO users (username, name, pin_hash, role, permissions) VALUES (?, ?, ?, ?, ?)',
        [
          input.username,
          input.name,
          input.pin,
          input.role,
          input.permissions ? serializePermissions(input.permissions) : null,
        ]
      )
      await loadUsers()
      return { success: true, id: result.lastID }
    } catch (err) {
      console.error('createUser error:', err)
      return { success: false, message: 'Failed to create user' }
    }
  }

  async function updateUser(
    input: UpdateUserInput
  ): Promise<{ success: boolean; message?: string }> {
    try {
      const fields: string[] = []
      const values: unknown[] = []

      if (input.name !== undefined) {
        fields.push('name = ?')
        values.push(input.name)
      }
      if (input.role !== undefined) {
        fields.push('role = ?')
        values.push(input.role)
      }
      if (input.active !== undefined) {
        fields.push('active = ?')
        values.push(input.active ? 1 : 0)
      }
      if (input.permissions !== undefined) {
        fields.push('permissions = ?')
        values.push(
          input.permissions ? serializePermissions(input.permissions) : null
        )
      }

      if (fields.length === 0 && !input.pin) {
        return { success: true }
      }

      if (input.pin) {
        fields.push('pin_hash = ?')
        values.push(input.pin)
      }

      fields.push('updated_at = CURRENT_TIMESTAMP')
      values.push(input.id)

      await db.run(`UPDATE users SET ${fields.join(', ')} WHERE id = ?`, values)
      await loadUsers()
      return { success: true }
    } catch (err) {
      console.error('updateUser error:', err)
      return { success: false, message: 'Failed to update user' }
    }
  }

  async function deleteUser(
    id: number
  ): Promise<{ success: boolean; message?: string }> {
    try {
      await db.run('DELETE FROM users WHERE id = ?', [id])
      await loadUsers()
      return { success: true }
    } catch (err) {
      console.error('deleteUser error:', err)
      return { success: false, message: 'Failed to delete user' }
    }
  }

  return {
    users,
    loading,
    loadUsers,
    createUser,
    updateUser,
    deleteUser,
  }
})
