<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import {
  Pointer,
  Odometer,
  Goods,
  Box,
  List,
  User,
  TrendCharts,
  UserFilled,
  Setting,
  Shop,
  SwitchButton,
  QuestionFilled,
} from '@element-plus/icons-vue'
import ShortcutsDrawer from './ShortcutsDrawer.vue'
import { useAuthStore } from '@/stores/auth'
import { useShiftStore } from '@/stores/shift'
import type { Component } from 'vue'

const route = useRoute()
const auth = useAuthStore()
const shift = useShiftStore()

const showShortcuts = ref(false)

interface NavItem {
  name: string
  path: string
  icon: Component
  roleFallback?: string[]
}

const navItems = computed<NavItem[]>(() => [
  { name: 'POS', path: '/pos', icon: Pointer },
  { name: 'Dashboard', path: '/dashboard', icon: Odometer, roleFallback: ['admin', 'manager'] },
  { name: 'Products', path: '/products', icon: Goods, roleFallback: ['admin', 'manager'] },
  { name: 'Inventory', path: '/inventory', icon: Box, roleFallback: ['admin', 'manager'] },
  { name: 'Sales', path: '/sales', icon: List, roleFallback: ['admin', 'manager', 'cashier'] },
  { name: 'Customers', path: '/customers', icon: User, roleFallback: ['admin', 'manager', 'cashier'] },
  { name: 'Reports', path: '/reports', icon: TrendCharts, roleFallback: ['admin', 'manager'] },
  { name: 'Users', path: '/users', icon: UserFilled, roleFallback: ['admin'] },
  { name: 'Settings', path: '/settings', icon: Setting, roleFallback: ['admin'] },
])

const visibleNavItems = computed(() =>
  navItems.value.filter(
    (item) => auth.hasMenuPermission(item.path)
  )
)

function isActive(path: string): boolean {
  return route.path === path
}
</script>

<template>
  <aside class="app-sidebar">
    <div class="app-sidebar__brand">
      <el-icon size="28">
        <Shop />
      </el-icon>
    </div>

    <div class="app-sidebar__shift">
      <el-tooltip content="Shift status" placement="right">
        <el-tag
          :type="shift.hasOpenShift ? 'success' : 'danger'"
          effect="dark"
          size="small"
          class="app-sidebar__shift-tag"
        >
          <el-icon size="14">
            <component :is="shift.hasOpenShift ? 'CircleCheckFilled' : 'CircleCloseFilled'" />
          </el-icon>
        </el-tag>
      </el-tooltip>
    </div>

    <nav class="app-sidebar__nav">
      <el-tooltip
        v-for="item in visibleNavItems"
        :key="item.path"
        :content="item.name"
        placement="right"
      >
        <RouterLink
          :to="item.path"
          :class="['app-sidebar__link', { active: isActive(item.path) }]"
        >
          <el-icon size="22">
            <component :is="item.icon" />
          </el-icon>
        </RouterLink>
      </el-tooltip>
    </nav>

    <div class="app-sidebar__footer">
      <div class="footer-actions">
        <el-tooltip content="Keyboard shortcuts" placement="right">
          <button class="footer-icon-btn shortcut-btn" @click="showShortcuts = true">
            <el-icon><QuestionFilled /></el-icon>
          </button>
        </el-tooltip>
        <el-tooltip content="Logout" placement="right">
          <button class="footer-icon-btn logout-btn" @click="() => auth.logout()">
            <el-icon><SwitchButton /></el-icon>
          </button>
        </el-tooltip>
      </div>
    </div>

    <ShortcutsDrawer v-model:visible="showShortcuts" />
  </aside>
</template>

<style scoped>
.app-sidebar {
  display: flex;
  flex-direction: column;
  align-items: center;
  background: var(--bg-secondary);
  border-right: 1px solid var(--border-color);
  padding: 0.5rem 0.25rem;
  width: 52px;
  transition: background 0.2s, border-color 0.2s;
}

html:not(.dark) .app-sidebar {
  background: linear-gradient(180deg, #ffffff 0%, #f8faffc 100%);
}

.app-sidebar__brand {
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 0.5rem;
  height: 36px;
  color: var(--text-primary);
}

.app-sidebar__brand :deep(.el-icon) {
  font-size: 24px;
}

.app-sidebar__shift {
  margin-bottom: 0.75rem;
}

.app-sidebar__shift-tag {
  justify-content: center;
  padding: 0 0.3rem;
}

.app-sidebar__nav {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
  flex: 1;
  overflow-y: auto;
  width: 100%;
  align-items: center;
}

.app-sidebar__link {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  border-radius: var(--el-border-radius-base);
  color: var(--text-secondary);
  text-decoration: none;
  transition: background 0.2s, color 0.2s;
}

.app-sidebar__link :deep(.el-icon) {
  font-size: 18px;
}

.app-sidebar__link:hover,
.app-sidebar__link.active {
  background: rgba(59, 130, 246, 0.18);
  color: #60a5fa;
}

.app-sidebar__link.active {
  box-shadow: 0 0 0 1px rgba(59, 130, 246, 0.4);
}

.app-sidebar__footer {
  margin-top: auto;
  padding-top: 0.75rem;
  padding-bottom: 1.25rem;
  display: flex;
  justify-content: center;
}

.footer-actions {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.5rem;
}

.footer-icon-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  padding: 0;
  margin: 0;
  border-radius: 50%;
  border: 1px solid transparent;
  background: transparent;
  cursor: pointer;
  transition: background 0.2s, border-color 0.2s, color 0.2s;
  box-sizing: border-box;
}

.footer-icon-btn :deep(.el-icon) {
  width: 18px;
  height: 18px;
  font-size: 18px;
  margin: 0;
}

.shortcut-btn {
  color: #22d3ee;
  border-color: rgba(34, 211, 238, 0.35);
  background: rgba(34, 211, 238, 0.08);
}

.shortcut-btn:hover {
  background: rgba(34, 211, 238, 0.18);
  border-color: rgba(34, 211, 238, 0.6);
}

.logout-btn {
  color: #f87171;
  border-color: rgba(248, 113, 113, 0.35);
  background: rgba(248, 113, 113, 0.08);
}

.logout-btn:hover {
  background: rgba(248, 113, 113, 0.18);
  border-color: rgba(248, 113, 113, 0.6);
}
</style>
