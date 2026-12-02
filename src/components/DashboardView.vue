<template>
  <main class="dashboard-page">
    <div class="dashboard-container">
      <!-- Top Hero Row -->
      <div class="dashboard-header">
        <div>
          <h1>{{ t('dashboardTitle') }}</h1>
          <p class="dashboard-desc">{{ t('dashboardDesc') }}</p>
        </div>
        <div v-if="isAdmin" class="dashboard-cta-group">
          <button type="button" class="btn btn-secondary" @click="handleLoadSample">
            <Sparkles :size="17" />
            <span>{{ t('loadSampleTree') }}</span>
          </button>
          <button type="button" class="btn btn-primary" @click="showCreateModal = true">
            <Plus :size="18" />
            <span>{{ t('createNewTree') }}</span>
          </button>
        </div>
      </div>

      <!-- Empty State -->
      <div v-if="state.trees.length === 0" class="empty-dashboard">
        <div class="empty-dash-icon">
          <GitFork :size="40" />
        </div>
        <h2>{{ t('emptyDashboardTitle') }}</h2>
        <p>{{ t('emptyDashboardDesc') }}</p>
        <div v-if="isAdmin" class="empty-dash-actions">
          <button type="button" class="btn btn-primary" @click="showCreateModal = true">
            <Plus :size="18" />
            <span>{{ t('createNewTree') }}</span>
          </button>
          <button type="button" class="btn btn-secondary" @click="handleLoadSample">
            <Sparkles :size="17" />
            <span>{{ t('loadSampleTree') }}</span>
          </button>
        </div>
        <p v-else class="form-hint">{{ t('adminOnlyHint') }}</p>
      </div>

      <!-- Grid of Saved Family Trees -->
      <div v-else class="trees-grid">
        <article
          v-for="tree in state.trees"
          :key="tree.id"
          class="tree-card"
          @click="handleOpenTree(tree.id)"
        >
          <div class="tree-card-top">
            <div class="tree-icon">
              <Network :size="22" />
            </div>
            <button
              v-if="isAdmin"
              type="button"
              class="btn btn-ghost btn-icon delete-tree-btn"
              :title="t('deleteTree')"
              :aria-label="t('deleteTree')"
              @click.stop="handleDeleteTree(tree.id)"
            >
              <Trash2 :size="17" />
            </button>
          </div>

          <h3 class="tree-title" :class="{ 'urdu-text': hasUrduScript(tree.title) }">
            {{ tree.title }}
          </h3>

          <div class="tree-meta">
            <span class="meta-item">
              <Users :size="15" />
              <span class="latin-num">{{ getTreeMemberCount(tree.id) }}</span>
              <span>{{ t('membersCount') }}</span>
            </span>
            <span class="meta-item latin-num">
              <Calendar :size="14" />
              <span>{{ formatDate(tree.updated_at) }}</span>
            </span>
          </div>

          <div class="tree-card-footer">
            <span class="open-link">
              <span>{{ t('openTree') }}</span>
              <ArrowRight v-if="!isRtl" :size="16" />
              <ArrowLeft v-else :size="16" />
            </span>
          </div>
        </article>
      </div>
    </div>

    <!-- Create New Tree Modal -->
    <div v-if="showCreateModal" class="modal-backdrop" @click.self="closeCreateModal">
      <div class="modal-card create-tree-modal" role="dialog" aria-modal="true">
        <div class="modal-header">
          <h2>{{ t('createNewTree') }}</h2>
          <button type="button" class="btn btn-ghost btn-icon" @click="closeCreateModal">
            <X :size="20" />
          </button>
        </div>

        <form class="modal-body" @submit.prevent="submitCreateTree">
          <div class="form-group">
            <label class="form-label" for="new-tree-title">{{ t('treeTitleLabel') }} *</label>
            <input
              id="new-tree-title"
              v-model="newTreeTitle"
              type="text"
              dir="auto"
              class="form-input"
              :class="{ 'urdu-text': hasUrduScript(newTreeTitle) }"
              :placeholder="t('newTreeTitlePlaceholder')"
              autofocus
            />
            <div v-if="createError" class="form-error">{{ createError }}</div>
          </div>
        </form>

        <div class="modal-footer">
          <button type="button" class="btn btn-secondary" @click="closeCreateModal">
            {{ t('cancel') }}
          </button>
          <button type="button" class="btn btn-primary" @click="submitCreateTree">
            <Plus :size="17" />
            <span>{{ t('createNewTree') }}</span>
          </button>
        </div>
      </div>
    </div>
  </main>
</template>

<script setup>
import { ref } from 'vue'
import {
  Plus,
  Sparkles,
  GitFork,
  Network,
  Users,
  Calendar,
  Trash2,
  ArrowRight,
  ArrowLeft,
  X,
} from 'lucide-vue-next'
import { useFamilyStore } from '../composables/useFamilyStore'
import { hasUrduScript } from '../i18n/translations'

const emit = defineEmits(['open-workspace'])

const {
  state,
  t,
  isRtl,
  isAdmin,
  createTree,
  loadSampleTree,
  openTree,
  deleteTree,
  getTreeMemberCount,
} = useFamilyStore()

const showCreateModal = ref(false)
const newTreeTitle = ref('')
const createError = ref('')

function closeCreateModal() {
  showCreateModal.value = false
  newTreeTitle.value = ''
  createError.value = ''
}

function submitCreateTree() {
  if (!newTreeTitle.value.trim()) {
    createError.value = t('treeTitleRequired')
    return
  }
  createTree(newTreeTitle.value)
  closeCreateModal()
  emit('open-workspace')
}

function handleOpenTree(treeId) {
  openTree(treeId)
  emit('open-workspace')
}

function handleLoadSample() {
  loadSampleTree()
  emit('open-workspace')
}

function handleDeleteTree(treeId) {
  if (window.confirm(t('confirmDeleteTree'))) {
    deleteTree(treeId)
  }
}

function formatDate(iso) {
  if (!iso) return ''
  return iso.slice(0, 10)
}
</script>

<style scoped>
.dashboard-page {
  flex: 1;
  overflow-y: auto;
  padding: 28px 20px 48px;
}

.dashboard-container {
  max-width: 1080px;
  margin: 0 auto;
}

.dashboard-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  flex-wrap: wrap;
  margin-bottom: 28px;
}

.dashboard-header h1 {
  margin: 0 0 6px;
  font-size: 1.65rem;
}

[dir='rtl'] .dashboard-header h1 {
  font-size: 2rem;
}

.dashboard-desc {
  margin: 0;
  color: var(--text-secondary);
}

.dashboard-cta-group {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.empty-dashboard {
  background: var(--bg-surface);
  border: 1px dashed var(--border-medium);
  border-radius: var(--radius-lg);
  padding: 48px 24px;
  text-align: center;
}

.empty-dash-icon {
  width: 72px;
  height: 72px;
  margin: 0 auto 14px;
  border-radius: 50%;
  background: var(--accent-soft);
  color: var(--accent);
  display: flex;
  align-items: center;
  justify-content: center;
}

.empty-dash-actions {
  display: flex;
  justify-content: center;
  gap: 12px;
  margin-top: 20px;
  flex-wrap: wrap;
}

.trees-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(290px, 1fr));
  gap: 18px;
}

.tree-card {
  background: var(--bg-surface);
  border: 1px solid var(--border-light);
  border-radius: var(--radius-lg);
  padding: 20px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  cursor: pointer;
  box-shadow: var(--shadow-sm);
  transition: transform 0.15s ease, box-shadow 0.15s ease, border-color 0.15s ease;
}

.tree-card:hover {
  transform: translateY(-2px);
  box-shadow: var(--shadow-md);
  border-color: #93c5fd;
}

.tree-card-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.tree-icon {
  width: 44px;
  height: 44px;
  border-radius: 12px;
  background: var(--accent-soft);
  color: var(--accent);
  display: flex;
  align-items: center;
  justify-content: center;
}

.delete-tree-btn {
  color: var(--text-muted);
}

.delete-tree-btn:hover {
  color: var(--danger);
  background: var(--danger-soft);
}

.tree-title {
  margin: 0;
  font-size: 1.15rem;
  font-weight: 700;
  color: var(--text-primary);
}

.tree-title.urdu-text {
  font-size: 1.4rem;
}

.tree-meta {
  display: flex;
  align-items: center;
  gap: 16px;
  color: var(--text-muted);
  font-size: 0.86rem;
}

.meta-item {
  display: inline-flex;
  align-items: center;
  gap: 5px;
}

.tree-card-footer {
  margin-top: auto;
  padding-top: 10px;
  border-top: 1px solid var(--border-light);
}

.open-link {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: var(--accent);
  font-weight: 600;
  font-size: 0.92rem;
}

.create-tree-modal {
  max-width: 460px;
}

@media (max-width: 640px) {
  .dashboard-page {
    padding: 18px 14px 32px;
  }

  .dashboard-header {
    margin-bottom: 18px;
  }

  .dashboard-cta-group {
    width: 100%;
  }

  .dashboard-cta-group .btn {
    flex: 1;
  }

  .trees-grid {
    grid-template-columns: 1fr;
    gap: 14px;
  }

  .tree-card {
    padding: 16px;
  }
}
</style>
