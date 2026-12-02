<template>
  <div class="modal-backdrop" @click.self="$emit('close')">
    <div class="modal-card login-modal" role="dialog" aria-modal="true">
      <div class="modal-header">
        <div class="login-title">
          <ShieldCheck :size="20" class="shield-icon" />
          <h2>{{ t('adminLoginTitle') }}</h2>
        </div>
        <button type="button" class="btn btn-ghost btn-icon" :aria-label="t('close')" @click="$emit('close')">
          <X :size="20" />
        </button>
      </div>

      <form class="modal-body" @submit.prevent="handleLogin">
        <p class="login-desc">{{ t('adminLoginDesc') }}</p>

        <div class="form-group">
          <label class="form-label" for="admin-username">{{ t('usernameLabel') }}</label>
          <input
            id="admin-username"
            v-model="username"
            type="text"
            class="form-input latin-num"
            autocomplete="username"
            required
            autofocus
          />
        </div>

        <div class="form-group">
          <label class="form-label" for="admin-password">{{ t('passwordLabel') }}</label>
          <input
            id="admin-password"
            v-model="password"
            type="password"
            class="form-input latin-num"
            autocomplete="current-password"
            required
          />
        </div>

        <div v-if="errorMsg" class="form-error">{{ errorMsg }}</div>
      </form>

      <div class="modal-footer">
        <button type="button" class="btn btn-secondary" @click="$emit('close')">
          {{ t('cancel') }}
        </button>
        <button type="button" class="btn btn-primary" :disabled="submitting" @click="handleLogin">
          <LogIn :size="16" />
          <span>{{ t('loginSubmit') }}</span>
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { ShieldCheck, LogIn, X } from 'lucide-vue-next'
import { useFamilyStore } from '../composables/useFamilyStore'

const emit = defineEmits(['close', 'logged-in'])

const { t, loginAdmin } = useFamilyStore()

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
    emit('close')
  } else {
    errorMsg.value = res.error || t('loginError')
  }
}
</script>

<style scoped>
.login-modal {
  max-width: 420px;
}

.login-title {
  display: flex;
  align-items: center;
  gap: 8px;
}

.shield-icon {
  color: var(--accent);
}

.login-desc {
  margin: 0 0 16px;
  color: var(--text-secondary);
  font-size: 0.92rem;
}
</style>
