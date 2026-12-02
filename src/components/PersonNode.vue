<template>
  <div
    class="person-node"
    :class="[
      person.gender === 'female' ? 'node-female' : 'node-male',
      { 'node-selected': isSelected, 'node-root': node.isRoot }
    ]"
    :style="{
      left: node.x + 'px',
      top: node.y + 'px',
      width: node.width + 'px',
      height: node.height + 'px',
    }"
    role="button"
    tabindex="0"
    :aria-label="person.full_name"
    @click.stop="$emit('open-profile', person)"
    @keydown.enter.stop="$emit('open-profile', person)"
  >
    <!-- Top badges row -->
    <div class="node-badges">
      <span class="gender-pill">
        {{ person.gender === 'female' ? t('female') : t('male') }}
      </span>
      <span v-if="node.isRoot" class="root-pill">{{ t('rootBadge') }}</span>
      <span v-else-if="person.is_deceased" class="deceased-pill">{{ t('deceasedBadge') }}</span>
    </div>

    <!-- Main body: Avatar + Name + Years -->
    <div class="node-main">
      <div class="node-avatar">
        <img v-if="person.photo_url" :src="person.photo_url" :alt="person.full_name" />
        <span v-else class="avatar-initials">{{ initials }}</span>
      </div>
      <div class="node-info">
        <div
          class="node-name"
          :class="{ 'urdu-text': isUrduName }"
          :title="person.full_name"
        >
          {{ person.full_name }}
        </div>
        <div v-if="yearsLabel" class="node-years latin-num">
          {{ yearsLabel }}
        </div>
      </div>
    </div>

    <!-- Always-visible tap-friendly action controls -->
    <div class="node-actions" @click.stop>
      <button
        v-if="isAdmin"
        type="button"
        class="node-action-btn add-btn"
        :title="t('addRelative')"
        :aria-label="t('addRelative')"
        @click="$emit('add-relative', person)"
      >
        <Plus :size="15" />
        <span>{{ t('addRelative') }}</span>
      </button>
      <button
        type="button"
        class="node-action-btn profile-btn"
        :class="{ 'full-width-btn': !isAdmin }"
        :title="t('viewProfile')"
        :aria-label="t('viewProfile')"
        @click="$emit('open-profile', person)"
      >
        <User :size="14" />
        <span v-if="!isAdmin">{{ t('viewProfile') }}</span>
      </button>
    </div>

    <!-- Collapse / Expand branch control (only shown if person has children) -->
    <button
      v-if="node.hasChildren"
      type="button"
      class="collapse-toggle"
      :class="{ 'is-collapsed': node.isCollapsed }"
      :title="node.isCollapsed ? t('expandBranch') : t('collapseBranch')"
      :aria-label="node.isCollapsed ? t('expandBranch') : t('collapseBranch')"
      @click.stop="$emit('toggle-collapse', person.id)"
    >
      <ChevronDown v-if="node.isCollapsed" :size="14" />
      <ChevronUp v-else :size="14" />
      <span v-if="node.isCollapsed && node.hiddenDescendantCount > 0" class="latin-num">
        +{{ node.hiddenDescendantCount }}
      </span>
    </button>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { Plus, User, ChevronDown, ChevronUp } from 'lucide-vue-next'
import { useFamilyStore } from '../composables/useFamilyStore'
import { hasUrduScript } from '../i18n/translations'

const props = defineProps({
  node: { type: Object, required: true },
  isSelected: { type: Boolean, default: false },
})

defineEmits(['add-relative', 'open-profile', 'toggle-collapse'])

const { t, isAdmin } = useFamilyStore()

const person = computed(() => props.node.person)
const isUrduName = computed(() => hasUrduScript(person.value.full_name))

const initials = computed(() => {
  const name = (person.value.full_name || '').trim()
  if (!name) return '?'
  const parts = name.split(/\s+/)
  if (hasUrduScript(name)) {
    return parts[0].slice(0, 1)
  }
  return parts
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('')
})

function extractYear(dateStr, approxStr) {
  if (dateStr) {
    const m = dateStr.match(/\d{4}/)
    if (m) return m[0]
  }
  if (approxStr) return approxStr
  return ''
}

const yearsLabel = computed(() => {
  const b = extractYear(person.value.date_of_birth, person.value.date_of_birth_approx)
  const d = person.value.is_deceased
    ? extractYear(person.value.date_of_death, person.value.date_of_death_approx)
    : ''
  if (b && d) return `${b} – ${d}`
  if (b && person.value.is_deceased) return `${b} – ?`
  if (b) return `${b}`
  if (d) return `? – ${d}`
  return ''
})
</script>

<style scoped>
.person-node {
  position: absolute;
  border-radius: 14px;
  padding: 10px 12px 14px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 8px;
  cursor: pointer;
  user-select: none;
  box-shadow: 0 3px 10px rgba(15, 23, 42, 0.08);
  transition: box-shadow 0.18s ease, transform 0.18s ease, border-color 0.18s ease;
  border: 2px solid transparent;
}

.person-node:hover {
  box-shadow: 0 8px 20px rgba(15, 23, 42, 0.14);
  transform: translateY(-1px);
}

.node-male {
  background-color: var(--male-bg);
  border-color: var(--male-border);
  color: var(--male-text);
}

.node-female {
  background-color: var(--female-bg);
  border-color: var(--female-border);
  color: var(--female-text);
}

.node-selected {
  box-shadow: 0 0 0 3px rgba(30, 64, 175, 0.35), 0 8px 22px rgba(15, 23, 42, 0.16);
  border-color: var(--accent);
}

.node-badges {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 4px;
  font-size: 0.72rem;
  line-height: 1.4;
}

.gender-pill {
  padding: 1px 7px;
  border-radius: 999px;
  font-weight: 600;
}

.node-male .gender-pill {
  background: var(--male-badge-bg);
  color: var(--male-text);
}

.node-female .gender-pill {
  background: var(--female-badge-bg);
  color: var(--female-text);
}

.root-pill {
  padding: 1px 7px;
  border-radius: 999px;
  background: #1e40af;
  color: #ffffff;
  font-weight: 600;
}

.deceased-pill {
  padding: 1px 7px;
  border-radius: 999px;
  background: rgba(15, 23, 42, 0.12);
  color: inherit;
  font-weight: 600;
}

.node-main {
  display: flex;
  align-items: center;
  gap: 10px;
}

.node-avatar {
  width: 44px;
  height: 44px;
  border-radius: 50%;
  overflow: hidden;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(255, 255, 255, 0.75);
  border: 2px solid rgba(255, 255, 255, 0.9);
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
}

.node-avatar img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.avatar-initials {
  font-weight: 700;
  font-size: 1rem;
  color: inherit;
}

.node-info {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 2px;
}

.node-name {
  font-weight: 700;
  font-size: 0.96rem;
  line-height: 1.35;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.node-name.urdu-text {
  font-size: 1.12rem;
  line-height: 1.75;
  padding-block: 2px;
}

.node-years {
  font-size: 0.76rem;
  line-height: 1.2;
  opacity: 0.82;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.node-actions {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: auto;
  flex-shrink: 0;
}

.node-action-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  height: 28px;
  border: 1px solid rgba(15, 23, 42, 0.14);
  background: rgba(255, 255, 255, 0.88);
  color: inherit;
  border-radius: 8px;
  padding: 0 8px;
  font-size: 0.76rem;
  font-weight: 600;
  cursor: pointer;
  transition: background-color 0.15s ease, border-color 0.15s ease;
}

[dir='rtl'] .node-action-btn {
  font-size: 0.84rem;
  padding: 0 8px;
  line-height: 1.4;
}

.node-action-btn:hover {
  background: #ffffff;
  border-color: var(--accent);
  color: var(--accent);
}

.add-btn {
  flex: 1;
}

.profile-btn {
  padding: 4px 7px;
}

.full-width-btn {
  flex: 1;
}

.collapse-toggle {
  position: absolute;
  bottom: -14px;
  left: 50%;
  transform: translateX(-50%);
  display: inline-flex;
  align-items: center;
  gap: 3px;
  height: 24px;
  padding: 0 9px;
  border-radius: 999px;
  border: 1.5px solid var(--border-medium);
  background: #ffffff;
  color: var(--text-primary);
  font-size: 0.74rem;
  font-weight: 700;
  cursor: pointer;
  box-shadow: 0 2px 6px rgba(15, 23, 42, 0.12);
  z-index: 4;
}

.collapse-toggle:hover {
  border-color: var(--accent);
  color: var(--accent);
}

.collapse-toggle.is-collapsed {
  background: var(--accent);
  color: #ffffff;
  border-color: var(--accent);
}
</style>
