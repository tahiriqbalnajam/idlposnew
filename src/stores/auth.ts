import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import type { UserRole, MenuPath } from '@/types'
import { parsePermissions } from '@/utils/menuRights'

export interface UserSession {
  id: number
  username: string
  name: string
  role: UserRole
  permissions: MenuPath[]
}

const SESSION_TIMEOUT_MS = 15 * 60 * 1000 // 15 minutes idle
const MAX_FAILED_ATTEMPTS = 5
const LOCKOUT_DURATION_MS = 5 * 60 * 1000 // 5 minutes

export const useAuthStore = defineStore('auth', () => {
  const router = useRouter()

  // Hydrate session from localStorage on startup.
  const stored = localStorage.getItem('idlpos_session')
  const parsed: UserSession | null = stored ? (JSON.parse(stored) as UserSession) : null

  const user = ref<UserSession | null>(parsed)
  const failedAttempts = ref<Record<string, { count: number; lockedUntil: number }>>({})
  let idleTimer: number | undefined

  const isAuthenticated = computed(() => user.value !== null)
  const userRole = computed(() => user.value?.role ?? '')
  const userPermissions = computed<MenuPath[]>(() => user.value?.permissions ?? ['/pos'])

  function hasMenuPermission(path: string): boolean {
    return userPermissions.value.includes(path as MenuPath)
  }

  function persistSession(): void {
    if (user.value) {
      localStorage.setItem('idlpos_session', JSON.stringify(user.value))
    } else {
      localStorage.removeItem('idlpos_session')
    }
  }

  function resetIdleTimer(): void {
    if (idleTimer) {
      clearTimeout(idleTimer)
    }
    idleTimer = window.setTimeout(() => {
      if (user.value) {
        logout('Session expired due to inactivity')
      }
    }, SESSION_TIMEOUT_MS)
  }

  function trackActivity(): void {
    if (user.value) {
      resetIdleTimer()
    }
  }

  function isLocked(username: string): boolean {
    const record = failedAttempts.value[username]
    if (!record) return false
    return record.lockedUntil > Date.now()
  }

  async function login(
    username: string,
    pin: string
  ): Promise<{ success: boolean; message?: string }> {
    if (isLocked(username)) {
      return { success: false, message: 'Account temporarily locked. Try again later.' }
    }

    try {
      const result = await window.electronAPI.auth.login(username, pin)

      if (!result.success || !result.user) {
        const record = failedAttempts.value[username] ?? { count: 0, lockedUntil: 0 }
        record.count += 1
        if (record.count >= MAX_FAILED_ATTEMPTS) {
          record.lockedUntil = Date.now() + LOCKOUT_DURATION_MS
          record.count = 0
        }
        failedAttempts.value[username] = record

        return { success: false, message: result.message ?? 'Invalid username or PIN' }
      }

      failedAttempts.value[username] = { count: 0, lockedUntil: 0 }

      user.value = {
        id: result.user.id,
        username: result.user.username,
        name: result.user.name,
        role: result.user.role as UserRole,
        permissions: parsePermissions(result.user.permissions, result.user.role),
      }
      persistSession()
      resetIdleTimer()

      // Attach activity listeners once per session.
      window.addEventListener('mousemove', trackActivity)
      window.addEventListener('keydown', trackActivity)
      window.addEventListener('click', trackActivity)

      await router.push('/pos')
      return { success: true }
    } catch (err) {
      console.error('Login error:', err)
      return { success: false, message: 'Login failed' }
    }
  }

  async function changePin(
    currentPin: string,
    newPin: string
  ): Promise<{ success: boolean; message?: string }> {
    if (!user.value) {
      return { success: false, message: 'Not authenticated' }
    }

    try {
      const result = await window.electronAPI.auth.changePin(
        user.value.id,
        currentPin,
        newPin
      )
      return result
    } catch (err) {
      console.error('Change PIN error:', err)
      return { success: false, message: 'Failed to change PIN' }
    }
  }

  function logout(message?: string): void {
    if (idleTimer) {
      clearTimeout(idleTimer)
    }

    window.removeEventListener('mousemove', trackActivity)
    window.removeEventListener('keydown', trackActivity)
    window.removeEventListener('click', trackActivity)

    user.value = null
    persistSession()

    if (message) {
      // We avoid importing ElMessage here to keep stores framework-agnostic.
      // Components can react to route change or watch auth state instead.
      console.warn(message)
    }

    void router.push('/login')
  }

  return { user, isAuthenticated, userRole, userPermissions, hasMenuPermission, login, logout, changePin }
})
