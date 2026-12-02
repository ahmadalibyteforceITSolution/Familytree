<template>
  <main class="admin-login-page">
    <div class="login-card">
      <div class="login-brand">
        <div class="brand-icon">
          <ShieldCheck :size="28" />
        </div>
        <h1>{{ t('adminLoginTitle') }}</h1>
        <p class="login-desc">{{ t('adminLoginDesc') }}</p>
      </div>

      <form class="login-form" @submit.prevent="handleLogin">
        <div class="form-group">
          <label class="form-label" for="route-admin-username">{{ t('usernameLabel') }}</label>
          <input
            id="route-admin-username"
            v-model="username"
            type="text"
            class="form-input latin-num"
            autocomplete="username"
            required
            autofocus
          />
        </div>

        <div class="form-group">
          <label class="form-label" for="route-admin-password">{{ t('passwordLabel') }}</label>
          <input
            id="route-admin-password"
            v-model="password"
            type="password"
            class="form-input latin-num"
            autocomplete="current-password"
            required
          />
        </div>

        <div v-if="errorMsg" class="form-error">{{ errorMsg }}</div>

        <button type="submit" class="btn btn-primary submit-btn" :disabled="submitting">
          <LogIn :size="17" />
          <span>{{ t('loginSubmit') }}</span>
        </button>
      </form>

      <div class="login-footer">
        <button type="button" class="btn btn-ghost btn-sm" @click="$emit('back-home')">
          <span>{{ t('appName') }}</span>
        </button>
        <button type="button" class="btn btn-ghost btn-sm" @click="toggleLanguage">
          <Languages :size="15" />
          <span>{{ t('switchLang') }}</span>
        </button>
      </div>
    </div>
  </main>
</template>

<script setup>
import { ref } from 'vue'
import { ShieldCheck, LogIn, Languages } from 'lucide-vue-next'
import { useFamilyStore } from '../composables/useFamilyStore'

const emit = defineEmits(['logged-in', 'back-home'])

const { t, loginAdmin, toggleLanguage } = useFamilyStore()

const username = ref('admin')
const password = ref('')
const errorMsg = ref('')
const submitting = ref(false)

async function handleLogin() {
  errorMsg.value = ''
  submitting.value = true
  const res = await loginAdmin(username.value, password.value)
  submitting.value = false
  if (res.ok) {
    emit('logged-in')
  } else {
    errorMsg.value = res.error || t('loginError')
  }
}
</script>

<style scoped>
.admin-login-page {
  min-height: 100%;
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
  background-color: var(--bg-canvas);
  background-image: radial-gradient(var(--canvas-dot) 1px, transparent 1px);
  background-size: 24px 24px;
}

.login-card {
  width: 100%;
  max-width: 420px;
  background: var(--bg-surface);
  border: 1px solid var(--border-light);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-lg);
  padding: 32px 28px 22px;
}

.login-brand {
  text-align: center;
  margin-bottom: 24px;
}

.brand-icon {
  width: 56px;
  height: 56px;
  border-radius: 16px;
  background: var(--accent-soft);
  color: var(--accent);
  margin: 0 auto 12px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.login-brand h1 {
  margin: 0 0 6px;
  font-size: 1.4rem;
}

.login-desc {
  margin: 0;
  color: var(--text-secondary);
  font-size: 0.9rem;
}

.submit-btn {
  width: 100%;
  margin-top: 8px;
  padding-block: 10px;
}

.login-footer {
  margin-top: 20px;
  padding-top: 14px;
  border-top: 1px solid var(--border-light);
  display: flex;
  align-items: center;
  justify-content: space-between;
}

@media (max-width: 480px) {
  .admin-login-page {
    padding: 14px;
  }

  .login-card {
    padding: 24px 18px 18px;
  }
}
</style>
