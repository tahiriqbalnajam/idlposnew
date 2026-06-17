/**
 * Menu rights / permissions configuration.
 * Each menu path can be granted per user. Roles have default allowed menus.
 */

export const MENU_ITEMS = [
  { path: '/pos', label: 'POS' },
  { path: '/dashboard', label: 'Dashboard' },
  { path: '/products', label: 'Products' },
  { path: '/inventory', label: 'Inventory' },
  { path: '/sales', label: 'Sales' },
  { path: '/customers', label: 'Customers' },
  { path: '/reports', label: 'Reports' },
  { path: '/users', label: 'Users' },
  { path: '/settings', label: 'Settings' },
] as const

export type MenuPath = (typeof MENU_ITEMS)[number]['path']

export const DEFAULT_ROLE_MENUS: Record<string, MenuPath[]> = {
  admin: [
    '/pos',
    '/dashboard',
    '/products',
    '/inventory',
    '/sales',
    '/customers',
    '/reports',
    '/users',
    '/settings',
  ],
  manager: [
    '/pos',
    '/dashboard',
    '/products',
    '/inventory',
    '/sales',
    '/customers',
    '/reports',
  ],
  cashier: ['/pos', '/sales', '/customers'],
}

export function getDefaultMenusForRole(role: string): MenuPath[] {
  return (DEFAULT_ROLE_MENUS[role] ?? ['/pos']) as MenuPath[]
}

export function parsePermissions(value: string | null | undefined, role: string): MenuPath[] {
  if (!value) return getDefaultMenusForRole(role)
  try {
    const parsed = JSON.parse(value) as string[]
    return parsed.filter((p): p is MenuPath => MENU_ITEMS.some((m) => m.path === p))
  } catch {
    return getDefaultMenusForRole(role)
  }
}

export function serializePermissions(paths: MenuPath[]): string {
  return JSON.stringify(paths)
}
