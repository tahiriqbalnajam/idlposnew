import { ipcMain } from 'electron'
import bcrypt from 'bcrypt'
import * as userRepo from '../db/repositories/user.repo'
import { logger } from '../utils/logger'
import type { User } from '../db/types'

type UserRole = User['role']

export interface AuthResult {
  success: boolean
  user?: {
    id: number
    username: string
    name: string
    role: UserRole
    permissions: string | null
  }
  message?: string
}

/**
 * Verify a username + PIN against the SQLite users table.
 * Returns a safe, minimal user object on success.
 */
export function registerAuthHandlers(): void {
  ipcMain.handle(
    'auth:login',
    async (_event, username: string, pin: string): Promise<AuthResult> => {
      try {
        const user = userRepo.getUserByUsername(username)

        if (!user || user.active !== 1) {
          return { success: false, message: 'Invalid username or PIN' }
        }

        const valid = bcrypt.compareSync(pin, user.pin_hash)
        if (!valid) {
          return { success: false, message: 'Invalid username or PIN' }
        }

        userRepo.updateLastLogin(user.id)

        return {
          success: true,
          user: {
            id: user.id,
            username: user.username,
            name: user.name,
            role: user.role,
            permissions: user.permissions,
          },
        }
      } catch (err) {
        logger.error('auth:login error', { username, err })
        return { success: false, message: 'Authentication error' }
      }
    }
  )

  ipcMain.handle(
    'auth:changePin',
    async (
      _event,
      userId: number,
      currentPin: string,
      newPin: string
    ): Promise<{ success: boolean; message?: string }> => {
      try {
        const user = userRepo.getUserById(userId)
        if (!user) {
          return { success: false, message: 'User not found' }
        }

        const valid = bcrypt.compareSync(currentPin, user.pin_hash)
        if (!valid) {
          return { success: false, message: 'Current PIN is incorrect' }
        }

        if (newPin.length < 4 || newPin.length > 6) {
          return { success: false, message: 'PIN must be 4-6 digits' }
        }

        const newHash = bcrypt.hashSync(newPin, 10)
        userRepo.updateUser({ id: userId, pin_hash: newHash })

        return { success: true }
      } catch (err) {
        logger.error('auth:changePin error', { userId, err })
        return { success: false, message: 'Failed to change PIN' }
      }
    }
  )
}
