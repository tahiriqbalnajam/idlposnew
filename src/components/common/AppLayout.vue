<script setup lang="ts">
import AppSidebar from './AppSidebar.vue'
import AppHeader from './AppHeader.vue'
</script>

<template>
  <div class="app-layout">
    <AppSidebar class="app-layout__sidebar" />
    <div class="app-layout__body">
      <AppHeader class="app-layout__header" />
      <main class="app-layout__main">
        <RouterView />
      </main>
    </div>
  </div>
</template>

<style scoped>
.app-layout {
  display: grid;
  grid-template-columns: 52px 1fr;
  height: 100vh;
  width: 100vw;
  overflow: hidden;
}

.app-layout__sidebar {
  height: 100%;
}

.app-layout__body {
  display: flex;
  flex-direction: column;
  min-width: 0;
  overflow: hidden;
}

.app-layout__header {
  flex-shrink: 0;
}

.app-layout__main {
  flex: 1;
  min-height: 0;
  overflow: auto;
}
</style>
