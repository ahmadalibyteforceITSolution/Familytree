<template>
  <div class="app-shell" :dir="isRtl ? 'rtl' : 'ltr'">
    <!-- Dedicated Admin Login Route (/admin or /admin/login) -->
    <AdminLoginPage
      v-if="isAdminRoute && !isAdmin"
      @logged-in="goHome"
      @back-home="goHome"
    />

    <template v-else>
      <AppHeader
        :current-view="currentView"
        @navigate="onNavigate"
        @select-search-result="onSearchSelect"
        @open-settings="showSettingsModal = true"
      />

      <!-- Dashboard Screen -->
      <DashboardView
        v-if="currentView === 'dashboard' || !activeTree"
        @open-workspace="currentView = 'workspace'"
      />

      <!-- Family Tree Workspace Screen -->
      <div v-else class="workspace-shell">
        <TreeCanvas
          ref="canvasRef"
          :tree-id="activeTree.id"
          :root-person-id="activeTree.root_person_id"
          :people="activePeople"
          :relationships="activeRelationships"
          :collapsed-ids="activeViewState.collapsed_branch_ids"
          :selected-person-id="selectedPerson?.id || null"
          @add-root="openAddRootModal"
          @add-relative="openRelationshipPicker"
          @open-profile="openProfile"
          @toggle-collapse="toggleCollapseBranch"
          @expand-all="expandAllBranches"
          @collapse-all="collapseAllWithChildren"
        />

        <!-- Person Profile Side Drawer -->
        <PersonProfileDrawer
          v-if="selectedPerson"
          :person="selectedPerson"
          :is-root="activeTree.root_person_id === selectedPerson.id"
          :is-collapsed="activeViewState.collapsed_branch_ids.includes(selectedPerson.id)"
          @close="setSelectedPerson(null)"
          @edit="openEditModal"
          @add-relative="openRelationshipPicker"
          @delete="openDeleteModal"
          @focus-person="onFocusRelative"
          @toggle-collapse="toggleCollapseBranch"
        />
      </div>

      <!-- Relationship Picker Modal -->
      <RelationshipPickerModal
        v-if="pickerAnchorPerson"
        :anchor-person="pickerAnchorPerson"
        @close="pickerAnchorPerson = null"
        @select="onRelationshipChosen"
      />

      <!-- Reusable Add / Edit Person Modal -->
      <PersonFormModal
        v-if="showPersonForm"
        :person="editingPerson"
        :anchor-person="formAnchorPerson"
        :relation-option="formRelationOption"
        @close="closePersonForm"
        @saved="onPersonSaved"
      />

      <!-- Delete Confirmation Modal -->
      <DeleteConfirmModal
        v-if="deletingPerson"
        :person="deletingPerson"
        @close="deletingPerson = null"
        @confirm="confirmDeletePerson"
      />

      <!-- Settings & Backup Modal -->
      <SettingsModal v-if="showSettingsModal" @close="showSettingsModal = false" />
    </template>

    <!-- Toast Notification -->
    <div v-if="state.toastMessage" class="toast" role="status" aria-live="polite">
      {{ state.toastMessage }}
    </div>
  </div>
</template>

<script setup>
import { ref, computed, nextTick, onMounted, onUnmounted, watch } from 'vue'
import AppHeader from './components/AppHeader.vue'
import DashboardView from './components/DashboardView.vue'
import TreeCanvas from './components/TreeCanvas.vue'
import PersonProfileDrawer from './components/PersonProfileDrawer.vue'
import RelationshipPickerModal from './components/RelationshipPickerModal.vue'
import PersonFormModal from './components/PersonFormModal.vue'
import DeleteConfirmModal from './components/DeleteConfirmModal.vue'
import SettingsModal from './components/SettingsModal.vue'
import AdminLoginPage from './components/AdminLoginPage.vue'
import { useFamilyStore } from './composables/useFamilyStore'

const {
  state,
  isRtl,
  isAdmin,
  activeTree,
  activePeople,
  activeRelationships,
  activeViewState,
  toggleCollapseBranch,
  expandAllBranches,
  collapseAllWithChildren,
  setSelectedPerson,
  deletePerson,
} = useFamilyStore()

const currentPath = ref(window.location.pathname)
const isAdminRoute = computed(() => {
  const p = currentPath.value.replace(/\/+$/, '').toLowerCase()
  return p === '/admin' || p === '/admin/login'
})

function syncPath() {
  currentPath.value = window.location.pathname
}

function goHome() {
  if (window.location.pathname !== '/') {
    window.history.pushState({}, '', '/')
    currentPath.value = '/'
  }
}

watch(isAdmin, (loggedIn) => {
  if (loggedIn && isAdminRoute.value) {
    goHome()
  }
})

onMounted(() => {
  window.addEventListener('popstate', syncPath)
})

onUnmounted(() => {
  window.removeEventListener('popstate', syncPath)
})

const currentView = ref(activeTree.value ? 'workspace' : 'dashboard')
const canvasRef = ref(null)

const showSettingsModal = ref(false)
const pickerAnchorPerson = ref(null)

const showPersonForm = ref(false)
const editingPerson = ref(null)
const formAnchorPerson = ref(null)
const formRelationOption = ref(null)

const deletingPerson = ref(null)

const selectedPerson = computed(() => {
  const id = activeViewState.value.selected_person_id
  if (!id) return null
  return activePeople.value.find((p) => p.id === id) || null
})

function onNavigate(view) {
  currentView.value = view
}

function openProfile(person) {
  setSelectedPerson(person.id)
}

async function onSearchSelect(person) {
  // If person is inside a collapsed branch, expand all so they become visible
  if (activeViewState.value.collapsed_branch_ids.length > 0) {
    expandAllBranches()
    await nextTick()
  }
  setSelectedPerson(person.id)
  await nextTick()
  canvasRef.value?.centerOnPerson(person.id)
}

async function onFocusRelative(person) {
  setSelectedPerson(person.id)
  await nextTick()
  canvasRef.value?.centerOnPerson(person.id)
}

function openAddRootModal() {
  if (!isAdmin.value) return
  editingPerson.value = null
  formAnchorPerson.value = null
  formRelationOption.value = null
  showPersonForm.value = true
}

function openRelationshipPicker(person) {
  if (!isAdmin.value) return
  pickerAnchorPerson.value = person
}

function onRelationshipChosen(option) {
  if (!isAdmin.value) return
  formAnchorPerson.value = pickerAnchorPerson.value
  formRelationOption.value = option
  editingPerson.value = null
  pickerAnchorPerson.value = null
  showPersonForm.value = true
}

function openEditModal(person) {
  if (!isAdmin.value) return
  editingPerson.value = person
  formAnchorPerson.value = null
  formRelationOption.value = null
  showPersonForm.value = true
}

function closePersonForm() {
  showPersonForm.value = false
  editingPerson.value = null
  formAnchorPerson.value = null
  formRelationOption.value = null
}

async function onPersonSaved(savedPerson) {
  closePersonForm()
  if (savedPerson) {
    setSelectedPerson(savedPerson.id)
    await nextTick()
    canvasRef.value?.centerOnPerson(savedPerson.id)
  }
}

function openDeleteModal(person) {
  if (!isAdmin.value) return
  deletingPerson.value = person
}

function confirmDeletePerson() {
  if (!deletingPerson.value) return
  deletePerson(deletingPerson.value.id)
  deletingPerson.value = null
}
</script>

<style scoped>
.app-shell {
  height: 100%;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.workspace-shell {
  position: relative;
  flex: 1;
  display: flex;
  overflow: hidden;
}
</style>
