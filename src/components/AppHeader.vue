<template>
  <header class="app-header">
    <!-- Brand & Navigation -->
    <div class="header-start">
      <button type="button" class="brand-btn" @click="$emit('navigate', 'dashboard')">
        <span class="brand-logo">
          <GitFork :size="20" />
        </span>
        <span class="brand-text">
          <span class="brand-name">{{ t('appName') }}</span>
        </span>
      </button>

      <nav class="nav-tabs" aria-label="Main navigation">
        <button
          type="button"
          class="nav-tab"
          :class="{ active: currentView === 'dashboard' }"
          @click="$emit('navigate', 'dashboard')"
        >
          <LayoutGrid :size="16" />
          <span>{{ t('dashboard') }}</span>
        </button>
        <button
          v-if="activeTree"
          type="button"
          class="nav-tab"
          :class="{ active: currentView === 'workspace' }"
          @click="$emit('navigate', 'workspace')"
        >
          <Network :size="16" />
          <span class="tree-tab-title" :class="{ 'urdu-text': hasUrduScript(activeTree.title) }">
            {{ activeTree.title }}
          </span>
        </button>
      </nav>
    </div>

    <!-- Search Bar (only in Workspace with people) -->
    <div v-if="currentView === 'workspace' && activePeople.length > 0" class="header-search">
      <div class="search-box">
        <Search :size="16" class="search-icon" />
        <input
          v-model="query"
          type="text"
          dir="auto"
          class="search-input"
          :placeholder="t('searchPlaceholder')"
          @focus="showResults = true"
          @blur="onBlurSearch"
        />
        <button
          v-if="query"
          type="button"
          class="clear-search"
          aria-label="Clear search"
          @mousedown.prevent="query = ''"
        >
          <X :size="14" />
        </button>
      </div>

      <div v-if="showResults && query.trim()" class="search-dropdown">
        <div v-if="filteredPeople.length === 0" class="search-empty">
          {{ t('noSearchResults') }}
        </div>
        <button
          v-for="p in filteredPeople"
          :key="p.id"
          type="button"
          class="search-item"
          @mousedown.prevent="selectResult(p)"
        >
          <span
            class="search-dot"
            :class="p.gender === 'female' ? 'dot-female' : 'dot-male'"
          ></span>
          <span class="search-name" :class="{ 'urdu-text': hasUrduScript(p.full_name) }">
            {{ p.full_name }}
          </span>
        </button>
      </div>
    </div>

    <!-- Right Controls: Role/Auth, DB Status, Language Switch & Settings -->
    <div class="header-end">
      <span
        class="db-status-pill latin-num"
        :class="'db-' + state.dbStatus"
        :title="`MongoDB (${state.dbName}): ${state.dbStatus}`"
      >
        <span class="db-dot"></span>
        <span class="db-label">{{ state.dbName }}</span>
      </span>

      <template v-if="isAdmin">
        <span class="role-pill role-admin">
          <ShieldCheck :size="14" />
          <span>{{ t('adminBadge') }}</span>
        </span>
        <button
          type="button"
          class="btn btn-secondary btn-sm"
          :title="t('adminLogout')"
          @click="logoutAdmin"
        >
          <LogOut :size="15" />
          <span class="hide-xs">{{ t('adminLogout') }}</span>
        </button>
      </template>

      <button
        type="button"
        class="btn btn-secondary btn-sm lang-btn"
        :title="t('language')"
        @click="toggleLanguage"
      >
        <Languages :size="16" />
        <span>{{ t('switchLang') }}</span>
      </button>

      <button
        type="button"
        class="btn btn-ghost btn-icon"
        :title="t('settings')"
        :aria-label="t('settings')"
        @click="$emit('open-settings')"
      >
        <Settings :size="19" />
      </button>
    </div>
  </header>
</template>

<script setup>
import { ref, computed } from 'vue'
import {
  GitFork,
  LayoutGrid,
  Network,
  Search,
  X,
  Languages,
  Settings,
  LogOut,
  ShieldCheck,
} from 'lucide-vue-next'
import { useFamilyStore } from '../composables/useFamilyStore'
import { hasUrduScript } from '../i18n/translations'

defineProps({
  currentView: { type: String, required: true },
})

const emit = defineEmits(['navigate', 'select-search-result', 'open-settings'])

const { state, t, isAdmin, logoutAdmin, activeTree, activePeople, toggleLanguage } = useFamilyStore()

const query = ref('')
const showResults = ref(false)

const filteredPeople = computed(() => {
  const q = query.value.trim().toLowerCase()
  if (!q) return []
  return activePeople.value
    .filter((p) => p.full_name.toLowerCase().includes(q))
    .slice(0, 10)
})

function selectResult(person) {
  emit('select-search-result', person)
  query.value = ''
  showResults.value = false
}

function onBlurSearch() {
  setTimeout(() => {
    showResults.value = false
  }, 150)
}
</script>

<style scoped>
.app-header {
  min-height: 62px;
  background: var(--bg-surface);
  border-bottom: 1px solid var(--border-light);
  padding: 8px 16px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-shrink: 0;
  z-index: 600;
  box-shadow: var(--shadow-sm);
}

.header-start {
  display: flex;
  align-items: center;
  gap: 14px;
  min-width: 0;
}

.brand-btn {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  border: none;
  background: transparent;
  cursor: pointer;
  padding: 4px;
  color: var(--text-primary);
  flex-shrink: 0;
}

.brand-logo {
  width: 36px;
  height: 36px;
  border-radius: 10px;
  background: var(--accent);
  color: #ffffff;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.brand-name {
  font-weight: 700;
  font-size: 1.05rem;
}

[dir='rtl'] .brand-name {
  font-size: 1.35rem;
}

.nav-tabs {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}

.nav-tab {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 12px;
  border-radius: 9px;
  border: 1px solid transparent;
  background: transparent;
  color: var(--text-secondary);
  font-weight: 600;
  font-size: 0.9rem;
  cursor: pointer;
  max-width: 240px;
  transition: all 0.15s ease;
}

[dir='rtl'] .nav-tab {
  font-size: 1.02rem;
  padding: 3px 12px;
}

.nav-tab:hover {
  background: var(--bg-subtle);
  color: var(--text-primary);
}

.nav-tab.active {
  background: var(--accent-soft);
  color: var(--accent);
  border-color: #bfdbfe;
}

.tree-tab-title {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* Search */
.header-search {
  position: relative;
  flex: 1;
  max-width: 340px;
}

.search-box {
  position: relative;
  display: flex;
  align-items: center;
}

.search-icon {
  position: absolute;
  inset-inline-start: 11px;
  color: var(--text-muted);
  pointer-events: none;
}

.search-input {
  width: 100%;
  padding: 7px 34px;
  border-radius: 999px;
  border: 1px solid var(--border-medium);
  background: var(--bg-subtle);
  font-size: 0.88rem;
  color: var(--text-primary);
}

[dir='rtl'] .search-input {
  padding: 4px 34px;
  font-size: 0.98rem;
}

.search-input:focus {
  background: #ffffff;
  border-color: var(--accent);
  outline: none;
  box-shadow: 0 0 0 3px rgba(30, 64, 175, 0.1);
}

.clear-search {
  position: absolute;
  inset-inline-end: 8px;
  border: none;
  background: transparent;
  color: var(--text-muted);
  cursor: pointer;
  padding: 4px;
  display: inline-flex;
}

.search-dropdown {
  position: absolute;
  top: calc(100% + 6px);
  inset-inline: 0;
  background: var(--bg-surface);
  border: 1px solid var(--border-light);
  border-radius: 12px;
  box-shadow: var(--shadow-lg);
  padding: 6px;
  z-index: 700;
  max-height: 280px;
  overflow-y: auto;
}

.search-empty {
  padding: 12px;
  text-align: center;
  color: var(--text-muted);
  font-size: 0.9rem;
}

.search-item {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 10px;
  border: none;
  background: transparent;
  border-radius: 8px;
  cursor: pointer;
  text-align: start;
  color: var(--text-primary);
}

.search-item:hover {
  background: var(--accent-soft);
}

.search-dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  flex-shrink: 0;
}

.dot-male {
  background: var(--male-border);
}

.dot-female {
  background: var(--female-border);
}

.search-name {
  font-weight: 600;
}

.header-end {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}

.db-status-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 10px;
  border-radius: 999px;
  font-size: 0.76rem;
  font-weight: 600;
  border: 1px solid var(--border-light);
  background: var(--bg-subtle);
  color: var(--text-secondary);
}

.db-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #94a3b8;
}

.db-connected .db-dot {
  background: #10b981;
}

.db-saving .db-dot,
.db-connecting .db-dot {
  background: #f59e0b;
}

.db-error .db-dot {
  background: #ef4444;
}

.role-pill {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 4px 10px;
  border-radius: 999px;
  font-size: 0.78rem;
  font-weight: 700;
}

.role-admin {
  background: var(--success-soft);
  color: var(--success);
  border: 1px solid #a7f3d0;
}

.role-viewer {
  background: var(--bg-subtle);
  color: var(--text-secondary);
  border: 1px solid var(--border-light);
}

@media (max-width: 768px) {
  .hide-xs {
    display: none;
  }
}

@media (max-width: 900px) {
  .brand-text {
    display: none;
  }

  .tree-tab-title {
    max-width: 130px;
  }
}

@media (max-width: 640px) {
  .app-header {
    padding: 8px 10px;
    gap: 8px;
    flex-wrap: wrap;
  }

  .header-start {
    gap: 6px;
    flex: 1;
    min-width: 0;
  }

  .brand-logo {
    width: 32px;
    height: 32px;
  }

  .nav-tab {
    padding: 5px 9px;
    font-size: 0.84rem;
    max-width: 120px;
  }

  .tree-tab-title {
    max-width: 82px;
  }

  .header-search {
    order: 3;
    flex: 1 0 100%;
    max-width: 100%;
  }

  .search-input {
    font-size: 16px;
  }

  .header-end {
    gap: 5px;
  }

  .db-label {
    display: none;
  }

  .db-status-pill {
    padding: 5px;
  }

  .hide-xs {
    display: none;
  }
}
</style>
