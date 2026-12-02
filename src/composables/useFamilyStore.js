import { reactive, computed, watch } from 'vue'
import { translations } from '../i18n/translations'
import { createSampleTreeData } from '../data/sampleTree'

const STORAGE_KEY = 'family_tree_builder_v1'
const ADMIN_TOKEN_KEY = 'family_tree_admin_token'

function generateId(prefix) {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`
}

function loadInitialState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      if (parsed && Array.isArray(parsed.trees)) {
        return {
          language: parsed.language === 'en' ? 'en' : 'ur',
          trees: parsed.trees,
          people: Array.isArray(parsed.people) ? parsed.people : [],
          relationships: Array.isArray(parsed.relationships) ? parsed.relationships : [],
          viewStates: parsed.viewStates && typeof parsed.viewStates === 'object' ? parsed.viewStates : {},
          activeTreeId: parsed.activeTreeId || null,
        }
      }
    }
  } catch (err) {
    console.warn('Failed to load family tree state from localStorage:', err)
  }

  // First visit: initialize with a helpful sample tree so the user can explore immediately
  const sample = createSampleTreeData()
  return {
    language: 'ur',
    trees: [sample.tree],
    people: sample.people,
    relationships: sample.relationships,
    viewStates: {
      [sample.tree.id]: {
        tree_id: sample.tree.id,
        collapsed_branch_ids: [],
        zoom_level: 1,
        selected_person_id: null,
      },
    },
    activeTreeId: sample.tree.id,
  }
}

const initial = loadInitialState()

const state = reactive({
  language: initial.language,
  trees: initial.trees,
  people: initial.people,
  relationships: initial.relationships,
  viewStates: initial.viewStates,
  activeTreeId: initial.activeTreeId,
  toastMessage: '',
  dbStatus: 'connecting', // 'connecting' | 'connected' | 'saving' | 'error'
  dbName: 'family',
  isAdmin: false,
  adminUsername: '',
  adminToken: localStorage.getItem(ADMIN_TOKEN_KEY) || '',
})

let isHydratingFromDb = false
let dbSyncTimer = null

let toastTimer = null
function showToast(msg) {
  state.toastMessage = msg
  if (toastTimer) clearTimeout(toastTimer)
  toastTimer = setTimeout(() => {
    state.toastMessage = ''
  }, 3000)
}

function persistLocalCache() {
  try {
    const payload = {
      language: state.language,
      trees: state.trees,
      people: state.people,
      relationships: state.relationships,
      viewStates: state.viewStates,
      activeTreeId: state.activeTreeId,
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload))
  } catch (err) {
    console.error('Failed to persist local cache:', err)
  }
}

async function syncToDatabase() {
  if (!state.isAdmin || !state.adminToken) return
  try {
    state.dbStatus = 'saving'
    const res = await fetch('/api/state', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${state.adminToken}`,
      },
      body: JSON.stringify({
        trees: state.trees,
        people: state.people,
        relationships: state.relationships,
        viewStates: state.viewStates,
      }),
    })
    if (res.status === 401) {
      state.isAdmin = false
      state.adminToken = ''
      state.adminUsername = ''
      localStorage.removeItem(ADMIN_TOKEN_KEY)
      state.dbStatus = 'connected'
      return
    }
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const data = await res.json()
    if (data.database) state.dbName = data.database
    state.dbStatus = 'connected'
  } catch (err) {
    console.warn('MongoDB sync failed (local cache still saved):', err)
    state.dbStatus = 'error'
  }
}

function scheduleDatabaseSync() {
  if (isHydratingFromDb || !state.isAdmin) return
  if (dbSyncTimer) clearTimeout(dbSyncTimer)
  dbSyncTimer = setTimeout(() => {
    syncToDatabase()
  }, 350)
}

async function verifyAdminSession() {
  if (!state.adminToken) {
    state.isAdmin = false
    return
  }
  try {
    const res = await fetch('/api/auth', {
      headers: { Authorization: `Bearer ${state.adminToken}` },
    })
    const data = await res.json()
    if (data?.authenticated) {
      state.isAdmin = true
      state.adminUsername = data.username || 'admin'
    } else {
      state.isAdmin = false
      state.adminToken = ''
      state.adminUsername = ''
      localStorage.removeItem(ADMIN_TOKEN_KEY)
    }
  } catch {
    state.isAdmin = false
  }
}

async function hydrateFromDatabase() {
  await verifyAdminSession()
  try {
    state.dbStatus = 'connecting'
    const res = await fetch('/api/state')
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const data = await res.json()
    if (data.database) state.dbName = data.database

    if (Array.isArray(data.trees) && data.trees.length > 0) {
      isHydratingFromDb = true
      state.trees = data.trees
      state.people = Array.isArray(data.people) ? data.people : []
      state.relationships = Array.isArray(data.relationships) ? data.relationships : []
      state.viewStates =
        data.viewStates && typeof data.viewStates === 'object' ? data.viewStates : {}
      if (!state.trees.some((tr) => tr.id === state.activeTreeId)) {
        state.activeTreeId = state.trees[0]?.id || null
      }
      persistLocalCache()
      isHydratingFromDb = false
      state.dbStatus = 'connected'
    } else if (state.isAdmin) {
      // Only admin can seed an empty database
      await syncToDatabase()
    } else {
      isHydratingFromDb = true
      state.trees = []
      state.people = []
      state.relationships = []
      state.activeTreeId = null
      isHydratingFromDb = false
      state.dbStatus = 'connected'
    }
  } catch (err) {
    console.warn('Could not load from MongoDB API, using local cache:', err)
    state.dbStatus = 'error'
  }
}

hydrateFromDatabase()

watch(
  () => [
    state.language,
    state.trees,
    state.people,
    state.relationships,
    state.viewStates,
    state.activeTreeId,
  ],
  () => {
    persistLocalCache()
  },
  { deep: true }
)

watch(
  () => [state.trees, state.people, state.relationships, state.viewStates],
  () => {
    scheduleDatabaseSync()
  },
  { deep: true }
)

// Apply document dir & lang whenever language changes
watch(
  () => state.language,
  (lang) => {
    document.documentElement.lang = lang
    document.documentElement.dir = lang === 'ur' ? 'rtl' : 'ltr'
  },
  { immediate: true }
)

export function useFamilyStore() {
  const t = (key) => {
    const dict = translations[state.language] || translations.ur
    return dict[key] ?? key
  }

  const isRtl = computed(() => state.language === 'ur')
  const isAdmin = computed(() => state.isAdmin)

  async function loginAdmin(username, password) {
    try {
      const res = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      })
      const data = await res.json()
      if (!res.ok || !data?.ok || !data?.token) {
        return { ok: false, error: t('loginError') }
      }
      state.adminToken = data.token
      state.adminUsername = data.username || username
      state.isAdmin = true
      localStorage.setItem(ADMIN_TOKEN_KEY, data.token)
      showToast(t('toastAdminLoggedIn'))
      return { ok: true }
    } catch {
      return { ok: false, error: t('loginError') }
    }
  }

  function logoutAdmin() {
    state.isAdmin = false
    state.adminToken = ''
    state.adminUsername = ''
    localStorage.removeItem(ADMIN_TOKEN_KEY)
    showToast(t('toastAdminLoggedOut'))
  }

  const activeTree = computed(
    () => state.trees.find((tr) => tr.id === state.activeTreeId) || null
  )

  const activePeople = computed(() =>
    state.people.filter((p) => p.tree_id === state.activeTreeId)
  )

  const activeRelationships = computed(() =>
    state.relationships.filter((r) => r.tree_id === state.activeTreeId)
  )

  const activeViewState = computed(() => {
    if (!state.activeTreeId) {
      return { collapsed_branch_ids: [], zoom_level: 1, selected_person_id: null }
    }
    if (!state.viewStates[state.activeTreeId]) {
      state.viewStates[state.activeTreeId] = {
        tree_id: state.activeTreeId,
        collapsed_branch_ids: [],
        zoom_level: 1,
        selected_person_id: null,
      }
    }
    return state.viewStates[state.activeTreeId]
  })

  function setLanguage(lang) {
    state.language = lang === 'en' ? 'en' : 'ur'
  }

  function toggleLanguage() {
    setLanguage(state.language === 'ur' ? 'en' : 'ur')
  }

  function touchTree(treeId) {
    const tr = state.trees.find((item) => item.id === treeId)
    if (tr) tr.updated_at = new Date().toISOString()
  }

  function createTree(title) {
    const now = new Date().toISOString()
    const tree = {
      id: generateId('tree'),
      title: title.trim(),
      owner_id: 'local_owner',
      created_at: now,
      updated_at: now,
      root_person_id: null,
    }
    state.trees.unshift(tree)
    state.viewStates[tree.id] = {
      tree_id: tree.id,
      collapsed_branch_ids: [],
      zoom_level: 1,
      selected_person_id: null,
    }
    state.activeTreeId = tree.id
    showToast(t('toastTreeCreated'))
    return tree
  }

  function loadSampleTree() {
    const sample = createSampleTreeData()
    state.trees.unshift(sample.tree)
    state.people.push(...sample.people)
    state.relationships.push(...sample.relationships)
    state.viewStates[sample.tree.id] = {
      tree_id: sample.tree.id,
      collapsed_branch_ids: [],
      zoom_level: 1,
      selected_person_id: null,
    }
    state.activeTreeId = sample.tree.id
    showToast(t('toastSampleLoaded'))
    return sample.tree
  }

  function openTree(treeId) {
    state.activeTreeId = treeId
  }

  function deleteTree(treeId) {
    state.trees = state.trees.filter((tr) => tr.id !== treeId)
    state.people = state.people.filter((p) => p.tree_id !== treeId)
    state.relationships = state.relationships.filter((r) => r.tree_id !== treeId)
    delete state.viewStates[treeId]
    if (state.activeTreeId === treeId) {
      state.activeTreeId = state.trees[0]?.id || null
    }
  }

  function getTreeMemberCount(treeId) {
    return state.people.filter((p) => p.tree_id === treeId).length
  }

  // Relationship query helpers
  function getRelativesForPerson(personId, treeId = state.activeTreeId) {
    const rels = state.relationships.filter((r) => r.tree_id === treeId)
    const peopleMap = new Map(
      state.people.filter((p) => p.tree_id === treeId).map((p) => [p.id, p])
    )

    const spouseIds = new Set()
    const parentIds = new Set()
    const childIds = new Set()
    const explicitSiblingIds = new Set()

    for (const r of rels) {
      if (r.relationship_type === 'spouse') {
        if (r.person_id === personId) spouseIds.add(r.related_person_id)
        else if (r.related_person_id === personId) spouseIds.add(r.person_id)
      } else if (r.relationship_type === 'parent_child') {
        if (r.person_id === personId) childIds.add(r.related_person_id)
        else if (r.related_person_id === personId) parentIds.add(r.person_id)
      } else if (r.relationship_type === 'sibling') {
        if (r.person_id === personId) explicitSiblingIds.add(r.related_person_id)
        else if (r.related_person_id === personId) explicitSiblingIds.add(r.person_id)
      }
    }

    // Derived siblings: people who share at least one parent
    const siblingIds = new Set(explicitSiblingIds)
    if (parentIds.size > 0) {
      for (const r of rels) {
        if (
          r.relationship_type === 'parent_child' &&
          parentIds.has(r.person_id) &&
          r.related_person_id !== personId
        ) {
          siblingIds.add(r.related_person_id)
        }
      }
    }

    const toPeople = (idSet) =>
      Array.from(idSet)
        .map((id) => peopleMap.get(id))
        .filter(Boolean)

    return {
      spouses: toPeople(spouseIds),
      parents: toPeople(parentIds),
      children: toPeople(childIds),
      siblings: toPeople(siblingIds),
    }
  }

  /**
   * Add a structured relationship while preventing duplicates or self-links.
   */
  function addRelationshipLink(treeId, personId, relatedPersonId, type) {
    if (!personId || !relatedPersonId || personId === relatedPersonId) return false

    const exists = state.relationships.some((r) => {
      if (r.tree_id !== treeId || r.relationship_type !== type) return false
      if (type === 'parent_child') {
        return r.person_id === personId && r.related_person_id === relatedPersonId
      }
      // Symmetric types: spouse, sibling
      return (
        (r.person_id === personId && r.related_person_id === relatedPersonId) ||
        (r.person_id === relatedPersonId && r.related_person_id === personId)
      )
    })

    if (exists) return false

    state.relationships.push({
      id: generateId('rel'),
      tree_id: treeId,
      person_id: personId,
      related_person_id: relatedPersonId,
      relationship_type: type,
      created_at: new Date().toISOString(),
    })
    return true
  }

  /**
   * Add a new person (either as root or connected via relationship to an anchor person).
   * relationChoice: null (root) | 'wife' | 'husband' | 'son' | 'daughter' | 'father' | 'mother' | 'brother' | 'sister'
   * otherParentId: optional co-parent ID when adding son/daughter
   */
  function addPerson(formData, anchorPersonId = null, relationChoice = null, otherParentId = null) {
    const treeId = state.activeTreeId
    if (!treeId) return null

    const now = new Date().toISOString()
    const person = {
      id: generateId('person'),
      tree_id: treeId,
      full_name: formData.full_name.trim(),
      gender: formData.gender,
      date_of_birth: formData.date_of_birth || '',
      date_of_birth_approx: formData.date_of_birth_approx?.trim() || '',
      is_deceased: Boolean(formData.is_deceased),
      date_of_death: formData.is_deceased ? formData.date_of_death || '' : '',
      date_of_death_approx: formData.is_deceased
        ? formData.date_of_death_approx?.trim() || ''
        : '',
      photo_url: formData.photo_url || '',
      description: formData.description?.trim() || '',
      created_at: now,
      updated_at: now,
    }

    state.people.push(person)

    const tree = state.trees.find((tr) => tr.id === treeId)
    if (tree && !tree.root_person_id) {
      tree.root_person_id = person.id
    }

    if (anchorPersonId && relationChoice) {
      const anchorRelatives = getRelativesForPerson(anchorPersonId, treeId)

      if (relationChoice === 'wife' || relationChoice === 'husband') {
        addRelationshipLink(treeId, anchorPersonId, person.id, 'spouse')
      } else if (relationChoice === 'son' || relationChoice === 'daughter') {
        addRelationshipLink(treeId, anchorPersonId, person.id, 'parent_child')
        if (otherParentId) {
          addRelationshipLink(treeId, otherParentId, person.id, 'parent_child')
        }
      } else if (relationChoice === 'father' || relationChoice === 'mother') {
        addRelationshipLink(treeId, person.id, anchorPersonId, 'parent_child')
        // If anchor already has another parent, link the two parents as spouses
        for (const existingParent of anchorRelatives.parents) {
          if (existingParent.id !== person.id) {
            addRelationshipLink(treeId, existingParent.id, person.id, 'spouse')
          }
        }
        // Also attach anchor's explicit siblings (if they don't already have this parent)
        for (const sib of anchorRelatives.siblings) {
          addRelationshipLink(treeId, person.id, sib.id, 'parent_child')
        }
      } else if (relationChoice === 'brother' || relationChoice === 'sister') {
        if (anchorRelatives.parents.length > 0) {
          // Attach new sibling as child of the same parent(s)
          for (const parent of anchorRelatives.parents) {
            addRelationshipLink(treeId, parent.id, person.id, 'parent_child')
          }
        } else {
          // No parents recorded yet: store explicit sibling link
          addRelationshipLink(treeId, anchorPersonId, person.id, 'sibling')
          for (const existingSib of anchorRelatives.siblings) {
            addRelationshipLink(treeId, existingSib.id, person.id, 'sibling')
          }
        }
      }
    }

    touchTree(treeId)
    showToast(t('toastPersonAdded'))
    return person
  }

  function updatePerson(personId, formData) {
    const person = state.people.find((p) => p.id === personId)
    if (!person) return null

    person.full_name = formData.full_name.trim()
    person.gender = formData.gender
    person.date_of_birth = formData.date_of_birth || ''
    person.date_of_birth_approx = formData.date_of_birth_approx?.trim() || ''
    person.is_deceased = Boolean(formData.is_deceased)
    person.date_of_death = person.is_deceased ? formData.date_of_death || '' : ''
    person.date_of_death_approx = person.is_deceased
      ? formData.date_of_death_approx?.trim() || ''
      : ''
    person.photo_url = formData.photo_url || ''
    person.description = formData.description?.trim() || ''
    person.updated_at = new Date().toISOString()

    touchTree(person.tree_id)
    showToast(t('toastSaved'))
    return person
  }

  function getDeleteImpact(personId) {
    const tree = activeTree.value
    const relatives = getRelativesForPerson(personId)
    return {
      isRoot: tree?.root_person_id === personId,
      spousesCount: relatives.spouses.length,
      parentsCount: relatives.parents.length,
      childrenCount: relatives.children.length,
      siblingsCount: relatives.siblings.length,
    }
  }

  function deletePerson(personId) {
    const person = state.people.find((p) => p.id === personId)
    if (!person) return

    const treeId = person.tree_id
    state.people = state.people.filter((p) => p.id !== personId)
    state.relationships = state.relationships.filter(
      (r) => r.person_id !== personId && r.related_person_id !== personId
    )

    // Remove from collapsed list if present
    const vs = state.viewStates[treeId]
    if (vs) {
      vs.collapsed_branch_ids = vs.collapsed_branch_ids.filter((id) => id !== personId)
      if (vs.selected_person_id === personId) {
        vs.selected_person_id = null
      }
    }

    // Reassign root_person_id if needed
    const tree = state.trees.find((tr) => tr.id === treeId)
    if (tree && tree.root_person_id === personId) {
      const remaining = state.people.filter((p) => p.tree_id === treeId)
      tree.root_person_id = remaining[0]?.id || null
    }

    touchTree(treeId)
    showToast(t('toastPersonDeleted'))
  }

  // Collapse / Expand branches (display-only, never deletes data)
  function toggleCollapseBranch(personId) {
    const vs = activeViewState.value
    const idx = vs.collapsed_branch_ids.indexOf(personId)
    if (idx === -1) {
      vs.collapsed_branch_ids.push(personId)
    } else {
      vs.collapsed_branch_ids.splice(idx, 1)
    }
  }

  function expandAllBranches() {
    activeViewState.value.collapsed_branch_ids = []
  }

  function collapseAllWithChildren() {
    const treeId = state.activeTreeId
    if (!treeId) return
    const parentsWithChildren = new Set(
      state.relationships
        .filter((r) => r.tree_id === treeId && r.relationship_type === 'parent_child')
        .map((r) => r.person_id)
    )
    // Keep root's immediate children visible if desired, or collapse parents below root
    const tree = activeTree.value
    const toCollapse = Array.from(parentsWithChildren).filter(
      (id) => id !== tree?.root_person_id
    )
    activeViewState.value.collapsed_branch_ids =
      toCollapse.length > 0 ? toCollapse : Array.from(parentsWithChildren)
  }

  function setSelectedPerson(personId) {
    activeViewState.value.selected_person_id = personId
  }

  function setZoomLevel(zoom) {
    activeViewState.value.zoom_level = zoom
  }

  // Export & Import JSON Backups
  function exportBackup(onlyCurrentTree = false) {
    const treesToExport = onlyCurrentTree && activeTree.value ? [activeTree.value] : state.trees
    const treeIds = new Set(treesToExport.map((tr) => tr.id))
    const payload = {
      format: 'family-tree-builder-backup',
      version: 1,
      exported_at: new Date().toISOString(),
      trees: treesToExport,
      people: state.people.filter((p) => treeIds.has(p.tree_id)),
      relationships: state.relationships.filter((r) => treeIds.has(r.tree_id)),
    }
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    const slug = onlyCurrentTree && activeTree.value ? 'family-tree-single' : 'family-trees-all'
    a.href = url
    a.download = `${slug}-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(url)
    showToast(t('exportSuccess'))
  }

  function importBackup(jsonText) {
    try {
      const parsed = JSON.parse(jsonText)
      if (
        !parsed ||
        !Array.isArray(parsed.trees) ||
        !Array.isArray(parsed.people) ||
        !Array.isArray(parsed.relationships)
      ) {
        return false
      }

      const existingTreeIds = new Set(state.trees.map((tr) => tr.id))
      for (const tr of parsed.trees) {
        if (!tr.id || !tr.title) continue
        if (existingTreeIds.has(tr.id)) {
          // Replace existing tree with same ID
          state.trees = state.trees.filter((x) => x.id !== tr.id)
          state.people = state.people.filter((x) => x.tree_id !== tr.id)
          state.relationships = state.relationships.filter((x) => x.tree_id !== tr.id)
        }
        state.trees.unshift(tr)
        state.people.push(...parsed.people.filter((p) => p.tree_id === tr.id))
        state.relationships.push(...parsed.relationships.filter((r) => r.tree_id === tr.id))
        state.viewStates[tr.id] = {
          tree_id: tr.id,
          collapsed_branch_ids: [],
          zoom_level: 1,
          selected_person_id: null,
        }
      }

      if (parsed.trees[0]?.id) {
        state.activeTreeId = parsed.trees[0].id
      }
      showToast(t('importSuccess'))
      return true
    } catch (err) {
      console.error('Import failed:', err)
      return false
    }
  }

  /**
   * Process and validate an uploaded photo file, resizing to a crisp 240x240 JPEG/WebP data URL.
   */
  function processPhotoFile(file) {
    return new Promise((resolve, reject) => {
      if (!file || !file.type.startsWith('image/')) {
        reject(new Error(t('photoInvalidType')))
        return
      }
      if (file.size > 2 * 1024 * 1024) {
        reject(new Error(t('photoTooLarge')))
        return
      }
      const reader = new FileReader()
      reader.onload = (e) => {
        const img = new Image()
        img.onload = () => {
          const maxDim = 240
          let w = img.width
          let h = img.height
          if (w > maxDim || h > maxDim) {
            if (w > h) {
              h = Math.round((h * maxDim) / w)
              w = maxDim
            } else {
              w = Math.round((w * maxDim) / h)
              h = maxDim
            }
          }
          const canvas = document.createElement('canvas')
          canvas.width = w
          canvas.height = h
          const ctx = canvas.getContext('2d')
          ctx.drawImage(img, 0, 0, w, h)
          resolve(canvas.toDataURL('image/jpeg', 0.82))
        }
        img.onerror = () => reject(new Error(t('photoInvalidType')))
        img.src = e.target.result
      }
      reader.onerror = () => reject(new Error(t('photoInvalidType')))
      reader.readAsDataURL(file)
    })
  }

  return {
    state,
    t,
    isRtl,
    isAdmin,
    loginAdmin,
    logoutAdmin,
    activeTree,
    activePeople,
    activeRelationships,
    activeViewState,
    setLanguage,
    toggleLanguage,
    createTree,
    loadSampleTree,
    openTree,
    deleteTree,
    getTreeMemberCount,
    getRelativesForPerson,
    addPerson,
    updatePerson,
    getDeleteImpact,
    deletePerson,
    toggleCollapseBranch,
    expandAllBranches,
    collapseAllWithChildren,
    setSelectedPerson,
    setZoomLevel,
    exportBackup,
    importBackup,
    processPhotoFile,
    showToast,
  }
}
