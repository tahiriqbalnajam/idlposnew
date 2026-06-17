import { dbGet, dbQuery, dbRun } from '../connection'
import type { User } from '../types'

/**
 * User repository.
 * Handles authentication lookup and CRUD for system users.
 */
export function getUserByUsername(username: string): User | undefined {
  return dbGet<User>('SELECT * FROM users WHERE username = ?', [username])
}

export function getUserById(id: number): User | undefined {
  return dbGet<User>('SELECT * FROM users WHERE id = ?', [id])
}

export function getAllUsers(): User[] {
  return dbQuery<User>('SELECT * FROM users ORDER BY created_at DESC')
}

export interface CreateUserInput {
  username: string
  name: string
  pin_hash: string
  role: User['role']
  permissions?: string | null
}

export function createUser(input: CreateUserInput): number {
  const result = dbRun(
    'INSERT INTO users (username, name, pin_hash, role, permissions) VALUES (?, ?, ?, ?, ?)',
    [input.username, input.name, input.pin_hash, input.role, input.permissions ?? null]
  )
  return result.lastID
}

export interface UpdateUserInput {
  id: number
  name?: string
  pin_hash?: string
  role?: User['role']
  active?: number
  permissions?: string | null
}

export function updateUser(input: UpdateUserInput): void {
  const fields: string[] = []
  const values: unknown[] = []

  if (input.name !== undefined) {
    fields.push('name = ?')
    values.push(input.name)
  }
  if (input.pin_hash !== undefined) {
    fields.push('pin_hash = ?')
    values.push(input.pin_hash)
  }
  if (input.role !== undefined) {
    fields.push('role = ?')
    values.push(input.role)
  }
  if (input.active !== undefined) {
    fields.push('active = ?')
    values.push(input.active)
  }
  if (input.permissions !== undefined) {
    fields.push('permissions = ?')
    values.push(input.permissions)
  }

  if (fields.length === 0) {
    return
  }

  fields.push('updated_at = CURRENT_TIMESTAMP')
  values.push(input.id)

  dbRun(`UPDATE users SET ${fields.join(', ')} WHERE id = ?`, values)
}

export function updateLastLogin(id: number): void {
  dbRun('UPDATE users SET last_login = CURRENT_TIMESTAMP WHERE id = ?', [id])
}

export function deleteUser(id: number): void {
  dbRun('DELETE FROM users WHERE id = ?', [id])
}
