<script setup lang="ts">
import { computed, watch, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import AppLayout from '@/components/common/AppLayout.vue'
import { useShiftStore } from '@/stores/shift'
import { useSettingsStore } from '@/stores/settings'

const route = useRoute()
const router = useRouter()
const shift = useShiftStore()
const settings = useSettingsStore()

const hideLayout = computed(() => route.meta.hideLayout === true)

// On app mount, hydrate persisted settings and shift state.
onMounted(() => {
  void settings.loadSettings()
  void shift.loadOpenShift()
})

// Watch authentication and redirect if needed.
watch(
  () => shift.hasOpenShift,
  (hasShift) => {
    const routeMeta = router.currentRoute.value.meta
    if (routeMeta.requiresShift && !hasShift) {
      void router.push('/dashboard')
    }
  }
)
</script>

<template>
  <AppLayout v-if="!hideLayout" />
  <RouterView v-else />
</template>
