
<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import { User } from '@element-plus/icons-vue'
import { useAuthStore } from '@/stores/auth'
import { useShiftStore } from '@/stores/shift'

const auth = useAuthStore()
const shift = useShiftStore()
const currentTime = ref(new Date())
let timer: number | undefined

onMounted(() => {
  timer = window.setInterval(() => {
    currentTime.value = new Date()
  }, 1000)
})

onUnmounted(() => {
  if (timer) {
    clearInterval(timer)
  }
})
</script>

<template>
  <header class="app-header">
    <div class="app-header__left">
      <el-tag :type="shift.hasOpenShift ? 'success' : 'danger'" effect="dark" size="small">
        {{ shift.hasOpenShift ? 'Shift Open' : 'No Shift Open' }}
      </el-tag>
      <span v-if="shift.hasOpenShift" class="app-header__shift-detail">
        Cash: Rs. {{ shift.shift.totalSales.toFixed(2) }} | Txn: {{ shift.shift.totalTransactions }}
      </span>
    </div>
    <div class="app-header__right">
      <span class="app-header__user">
        <el-icon><User /></el-icon>
        {{ auth.user?.name ?? 'Guest' }}
      </span>
      <span class="app-header__time">
        {{ currentTime.toLocaleTimeString() }}
      </span>
    </div>
  </header>
</template>

<style scoped>
.app-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0.5rem 1rem;
  background: linear-gradient(90deg, var(--bg-secondary) 0%, #172554 100%);
  border-bottom: 1px solid rgba(59, 130, 246, 0.25);
}

html:not(.dark) .app-header {
  background: linear-gradient(90deg, #ffffff 0%, #eff6ff 100%);
  border-bottom: 1px solid #dbeafe;
}

.app-header__left {
  display: flex;
  align-items: center;
  gap: 1rem;
}

.app-header__shift-detail {
  color: var(--text-secondary);
  font-size: 0.9rem;
}

.app-header__right {
  display: flex;
  align-items: center;
  gap: 1.5rem;
  color: var(--text-secondary);
}

.app-header__user {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.app-header__time {
  font-variant-numeric: tabular-nums;
}
</style>
