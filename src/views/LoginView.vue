<script setup lang="ts">
import { ref } from 'vue'
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()
const username = ref('admin')
const pin = ref('')
const loading = ref(false)
const error = ref('')

async function handleLogin() {
  if (!username.value || !pin.value) {
    error.value = 'Please enter username and PIN'
    return
  }

  loading.value = true
  error.value = ''

  try {
    const result = await auth.login(username.value, pin.value)
    if (!result.success) {
      error.value = result.message ?? 'Login failed'
    }
  } catch (err) {
    error.value = 'An unexpected error occurred'
    console.error(err)
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="login-view">
    <el-card class="login-card" shadow="always">
      <template #header>
        <h1 class="login-title">IDLPOS</h1>
        <p class="login-subtitle">Sign in with your username and PIN</p>
      </template>

      <el-alert v-if="error" :title="error" type="error" show-icon :closable="false" class="login-error" />

      <el-form label-position="top" @submit.prevent="handleLogin">
        <el-form-item label="Username">
          <el-input v-model="username" placeholder="admin" size="default" />
        </el-form-item>

        <el-form-item label="PIN">
          <el-input
            v-model="pin"
            type="password"
            placeholder="1234"
            size="default"
            show-password
            maxlength="6"
          />
        </el-form-item>

        <el-button type="primary" size="default" :loading="loading" class="login-button" @click="handleLogin">
          Sign In
        </el-button>
      </el-form>
    </el-card>
  </div>
</template>

<style scoped>
.login-view {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 100vh;
  padding: 1rem;
}

.login-card {
  width: 100%;
  max-width: 420px;
}

.login-title {
  margin: 0;
  text-align: center;
  font-size: 1.75rem;
  color: var(--el-color-primary);
}

.login-subtitle {
  margin: 0.5rem 0 0;
  text-align: center;
  color: var(--el-text-color-secondary);
}

.login-error {
  margin-bottom: 1rem;
}

.login-button {
  width: 100%;
}
</style>
