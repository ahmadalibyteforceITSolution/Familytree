<template>
  <div class="modal-backdrop" @click.self="$emit('close')">
    <div class="modal-card settings-modal" role="dialog" aria-modal="true">
      <div class="modal-header">
        <h2>{{ t('settingsTitle') }}</h2>
        <button type="button" class="btn btn-ghost btn-icon" :aria-label="t('close')" @click="$emit('close')">
          <X :size="20" />
        </button>
      </div>

      <div class="modal-body">
        <!-- Language Section -->
        <section class="settings-section">
          <h3>{{ t('languageSection') }}</h3>
          <p class="section-desc">{{ t('languageDesc') }}</p>
          <div class="lang-choices">
            <button
              type="button"
              class="lang-choice-btn"
              :class="{ active: state.language === 'ur' }"
              @click="setLanguage('ur')"
            >
              <span class="urdu-text">اردو (دائیں سے بائیں)</span>
            </button>
            <button
              type="button"
              class="lang-choice-btn"
              :class="{ active: state.language === 'en' }"
              @click="setLanguage('en')"
            >
              <span>English (Left-to-Right)</span>
            </button>
          </div>
        </section>

        <!-- Backup & Restore Section -->
        <section class="settings-section">
          <h3>{{ t('backupSection') }}</h3>
          <p class="section-desc">{{ t('backupDesc') }}</p>

          <div class="backup-actions">
            <button
              v-if="activeTree"
              type="button"
              class="btn btn-secondary"
              @click="exportBackup(true)"
            >
              <Download :size="16" />
              <span>{{ t('exportCurrent') }}</span>
            </button>
            <button type="button" class="btn btn-secondary" @click="exportBackup(false)">
              <Download :size="16" />
              <span>{{ t('exportAll') }}</span>
            </button>
            <label v-if="isAdmin" class="btn btn-primary import-label">
              <Upload :size="16" />
              <span>{{ t('importBackup') }}</span>
              <input
                ref="importRef"
                type="file"
                accept="application/json,.json"
                hidden
                @change="handleImport"
              />
            </label>
          </div>

          <div v-if="importError" class="form-error">{{ importError }}</div>

          <div class="storage-note">
            <ShieldCheck :size="18" class="note-icon" />
            <span>{{ t('storageNote') }}</span>
          </div>
        </section>
      </div>

      <div class="modal-footer">
        <button type="button" class="btn btn-primary" @click="$emit('close')">
          {{ t('close') }}
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { X, Download, Upload, ShieldCheck } from 'lucide-vue-next'
import { useFamilyStore } from '../composables/useFamilyStore'

defineEmits(['close'])

const { state, t, isAdmin, activeTree, setLanguage, exportBackup, importBackup } = useFamilyStore()

const importRef = ref(null)
const importError = ref('')

function handleImport(e) {
  importError.value = ''
  const file = e.target.files?.[0]
  if (!file) return
  const reader = new FileReader()
  reader.onload = (ev) => {
    const ok = importBackup(ev.target.result)
    if (!ok) {
      importError.value = t('importError')
    }
    if (importRef.value) importRef.value.value = ''
  }
  reader.readAsText(file)
}
</script>

<style scoped>
.settings-modal {
  max-width: 520px;
}

.settings-section {
  margin-bottom: 24px;
}

.settings-section:last-child {
  margin-bottom: 0;
}

.settings-section h3 {
  margin: 0 0 4px;
  font-size: 1.05rem;
}

.section-desc {
  margin: 0 0 12px;
  color: var(--text-secondary);
  font-size: 0.9rem;
}

.lang-choices {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 10px;
}

.lang-choice-btn {
  padding: 12px 14px;
  border-radius: 10px;
  border: 2px solid var(--border-light);
  background: var(--bg-surface);
  color: var(--text-primary);
  font-weight: 600;
  cursor: pointer;
  transition: all 0.15s ease;
}

.lang-choice-btn.active {
  border-color: var(--accent);
  background: var(--accent-soft);
  color: var(--accent);
}

.backup-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.import-label {
  cursor: pointer;
}

.storage-note {
  margin-top: 14px;
  padding: 12px;
  border-radius: 10px;
  background: var(--bg-subtle);
  border: 1px solid var(--border-light);
  color: var(--text-secondary);
  font-size: 0.86rem;
  display: flex;
  align-items: flex-start;
  gap: 10px;
}

.note-icon {
  color: var(--success);
  flex-shrink: 0;
  margin-top: 2px;
}

@media (max-width: 480px) {
  .lang-choices {
    grid-template-columns: 1fr;
  }

  .backup-actions {
    flex-direction: column;
  }

  .backup-actions .btn {
    width: 100%;
  }
}
</style>
