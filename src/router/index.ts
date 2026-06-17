import { createRouter, createWebHashHistory } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
// Lazy-load views to keep initial bundle small and startup fast.
const LoginView = () => import('@/views/LoginView.vue')
const POSView = () => import('@/views/POSView.vue')
const DashboardView = () => import('@/views/DashboardView.vue')
const ProductsView = () => import('@/views/ProductsView.vue')
const InventoryView = () => import('@/views/InventoryView.vue')
const SalesView = () => import('@/views/SalesView.vue')
const CustomersView = () => import('@/views/CustomersView.vue')
const ReportsView = () => import('@/views/ReportsView.vue')
const UsersView = () => import('@/views/UsersView.vue')
const SettingsView = () => import('@/views/SettingsView.vue')

declare module 'vue-router' {
  interface RouteMeta {
    title?: string
    hideLayout?: boolean
    public?: boolean
    roles?: string[]
    requiresShift?: boolean
  }
}

export const routes = [
  { path: '/', redirect: '/pos' },
  {
    path: '/login',
    name: 'login',
    component: LoginView,
    meta: { hideLayout: true, public: true, title: 'Login' },
  },
  {
    path: '/pos',
    name: 'pos',
    component: POSView,
    meta: { title: 'POS', requiresShift: true },
  },
  {
    path: '/dashboard',
    name: 'dashboard',
    component: DashboardView,
    meta: { title: 'Dashboard', roles: ['admin', 'manager'] },
  },
  {
    path: '/products',
    name: 'products',
    component: ProductsView,
    meta: { title: 'Products', roles: ['admin', 'manager'] },
  },
  {
    path: '/inventory',
    name: 'inventory',
    component: InventoryView,
    meta: { title: 'Inventory', roles: ['admin', 'manager'] },
  },
  {
    path: '/sales',
    name: 'sales',
    component: SalesView,
    meta: { title: 'Sales' },
  },
  {
    path: '/customers',
    name: 'customers',
    component: CustomersView,
    meta: { title: 'Customers' },
  },
  {
    path: '/reports',
    name: 'reports',
    component: ReportsView,
    meta: { title: 'Reports', roles: ['admin', 'manager'] },
  },
  {
    path: '/users',
    name: 'users',
    component: UsersView,
    meta: { title: 'Users', roles: ['admin'] },
  },
  {
    path: '/settings',
    name: 'settings',
    component: SettingsView,
    meta: { title: 'Settings', roles: ['admin'] },
  },
]

export const router = createRouter({
  history: createWebHashHistory(),
  routes,
})

router.beforeEach((to, _from, next) => {
  const auth = useAuthStore()

  // Public routes skip authentication.
  if (to.meta.public) {
    next()
    return
  }

  // Authenticated routes require a logged-in user.
  if (!auth.isAuthenticated) {
    next('/login')
    return
  }

  // Role-restricted routes fall back to POS for unauthorized users.
  if (to.meta.roles?.includes(auth.userRole) === false) {
    next('/pos')
    return
  }

  // Menu-rights check: users can only visit paths they have permission for.
  if (!auth.hasMenuPermission(to.path)) {
    next('/pos')
    return
  }

  next()
})
