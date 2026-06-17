export type UserRole = 'admin' | 'manager' | 'cashier'

export type MenuPath =
  | '/pos'
  | '/dashboard'
  | '/products'
  | '/inventory'
  | '/sales'
  | '/customers'
  | '/reports'
  | '/users'
  | '/settings'

export interface User {
  id: number
  username: string
  name: string
  role: UserRole
  active: boolean
  permissions: MenuPath[] | null
  lastLogin: string | null
  createdAt: string
  updatedAt: string
}

export interface UserSession {
  id: number
  username: string
  name: string
  role: UserRole
  permissions: MenuPath[]
}
