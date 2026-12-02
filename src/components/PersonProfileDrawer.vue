<template>
  <aside class="profile-drawer" role="region" :aria-label="person.full_name">
    <!-- Top color banner matching gender -->
    <div
      class="drawer-hero"
      :class="person.gender === 'female' ? 'hero-female' : 'hero-male'"
    >
      <button
        type="button"
        class="btn btn-ghost btn-icon drawer-close"
        :aria-label="t('close')"
        @click="$emit('close')"
      >
        <X :size="20" />
      </button>

      <div class="hero-avatar">
        <img v-if="person.photo_url" :src="person.photo_url" :alt="person.full_name" />
        <User v-else :size="36" />
      </div>

      <h2 class="hero-name" :class="{ 'urdu-text': hasUrduScript(person.full_name) }">
        {{ person.full_name }}
      </h2>

      <div class="hero-pills">
        <span class="pill">{{ person.gender === 'female' ? t('female') : t('male') }}</span>
        <span v-if="isRoot" class="pill pill-root">{{ t('rootBadge') }}</span>
        <span v-if="person.is_deceased" class="pill pill-deceased">{{ t('deceasedBadge') }}</span>
      </div>
    </div>

    <!-- Quick Action Buttons -->
    <div v-if="isAdmin || relatives.children.length > 0" class="drawer-actions">
      <button
        v-if="isAdmin"
        type="button"
        class="btn btn-primary btn-sm"
        @click="$emit('add-relative', person)"
      >
        <Plus :size="16" />
        <span>{{ t('addRelative') }}</span>
      </button>
      <button
        v-if="isAdmin"
        type="button"
        class="btn btn-secondary btn-sm"
        @click="$emit('edit', person)"
      >
        <Pencil :size="15" />
        <span>{{ t('editProfile') }}</span>
      </button>
      <button
        v-if="relatives.children.length > 0"
        type="button"
        class="btn btn-secondary btn-sm"
        @click="$emit('toggle-collapse', person.id)"
      >
        <component :is="isCollapsed ? ChevronDown : ChevronUp" :size="15" />
        <span>{{ isCollapsed ? t('expandBranch') : t('collapseBranch') }}</span>
      </button>
    </div>

    <!-- Scrollable Details -->
    <div class="drawer-body">
      <!-- Dates -->
      <div class="detail-section">
        <div class="detail-grid">
          <div class="detail-item">
            <span class="detail-label">{{ t('born') }}</span>
            <span class="detail-value bidi-auto">{{ dobDisplay }}</span>
          </div>
          <div v-if="person.is_deceased" class="detail-item">
            <span class="detail-label">{{ t('died') }}</span>
            <span class="detail-value bidi-auto">{{ dodDisplay }}</span>
          </div>
        </div>
      </div>

      <!-- Biography / Notes -->
      <div class="detail-section">
        <h3 class="section-heading">{{ t('biography') }}</h3>
        <p
          v-if="person.description"
          class="bio-text"
          :class="{ 'urdu-text': hasUrduScript(person.description) }"
        >
          {{ person.description }}
        </p>
        <p v-else class="empty-note">{{ t('noBiography') }}</p>
      </div>

      <!-- Connected Relatives -->
      <div class="detail-section">
        <h3 class="section-heading">{{ t('relationshipsHeading') }}</h3>

        <div v-if="!hasAnyRelatives" class="empty-note">
          {{ t('noRelativesYet') }}
        </div>

        <template v-else>
          <div v-if="relatives.spouses.length" class="rel-list-block">
            <div class="rel-sublabel">{{ t('spouses') }}</div>
            <div class="rel-chips">
              <button
                v-for="rel in relatives.spouses"
                :key="rel.id"
                type="button"
                class="rel-chip"
                :class="rel.gender === 'female' ? 'chip-female' : 'chip-male'"
                @click="$emit('focus-person', rel)"
              >
                <span :class="{ 'urdu-text': hasUrduScript(rel.full_name) }">{{ rel.full_name }}</span>
              </button>
            </div>
          </div>

          <div v-if="relatives.parents.length" class="rel-list-block">
            <div class="rel-sublabel">{{ t('parents') }}</div>
            <div class="rel-chips">
              <button
                v-for="rel in relatives.parents"
                :key="rel.id"
                type="button"
                class="rel-chip"
                :class="rel.gender === 'female' ? 'chip-female' : 'chip-male'"
                @click="$emit('focus-person', rel)"
              >
                <span :class="{ 'urdu-text': hasUrduScript(rel.full_name) }">{{ rel.full_name }}</span>
              </button>
            </div>
          </div>

          <div v-if="relatives.siblings.length" class="rel-list-block">
            <div class="rel-sublabel">{{ t('siblings') }}</div>
            <div class="rel-chips">
              <button
                v-for="rel in relatives.siblings"
                :key="rel.id"
                type="button"
                class="rel-chip"
                :class="rel.gender === 'female' ? 'chip-female' : 'chip-male'"
                @click="$emit('focus-person', rel)"
              >
                <span :class="{ 'urdu-text': hasUrduScript(rel.full_name) }">{{ rel.full_name }}</span>
              </button>
            </div>
          </div>

          <div v-if="relatives.children.length" class="rel-list-block">
            <div class="rel-sublabel">{{ t('children') }}</div>
            <div class="rel-chips">
              <button
                v-for="rel in relatives.children"
                :key="rel.id"
                type="button"
                class="rel-chip"
                :class="rel.gender === 'female' ? 'chip-female' : 'chip-male'"
                @click="$emit('focus-person', rel)"
              >
                <span :class="{ 'urdu-text': hasUrduScript(rel.full_name) }">{{ rel.full_name }}</span>
              </button>
            </div>
          </div>
        </template>
      </div>
    </div>

    <!-- Footer Danger Action (Admin Only) -->
    <div v-if="isAdmin" class="drawer-footer">
      <button type="button" class="btn btn-ghost delete-trigger" @click="$emit('delete', person)">
        <Trash2 :size="16" />
        <span>{{ t('deletePerson') }}</span>
      </button>
    </div>
  </aside>
</template>

<script setup>
import { computed } from 'vue'
import { X, Plus, Pencil, Trash2, User, ChevronDown, ChevronUp } from 'lucide-vue-next'
import { useFamilyStore } from '../composables/useFamilyStore'
import { hasUrduScript } from '../i18n/translations'

const props = defineProps({
  person: { type: Object, required: true },
  isRoot: { type: Boolean, default: false },
  isCollapsed: { type: Boolean, default: false },
})

defineEmits(['close', 'edit', 'add-relative', 'delete', 'focus-person', 'toggle-collapse'])

const { t, isAdmin, getRelativesForPerson } = useFamilyStore()

const relatives = computed(() => getRelativesForPerson(props.person.id))

const hasAnyRelatives = computed(
  () =>
    relatives.value.spouses.length > 0 ||
    relatives.value.parents.length > 0 ||
    relatives.value.siblings.length > 0 ||
    relatives.value.children.length > 0
)

const dobDisplay = computed(() => {
  if (props.person.date_of_birth) return props.person.date_of_birth
  if (props.person.date_of_birth_approx) return props.person.date_of_birth_approx
  return t('unknown')
})

const dodDisplay = computed(() => {
  if (props.person.date_of_death) return props.person.date_of_death
  if (props.person.date_of_death_approx) return props.person.date_of_death_approx
  return t('unknown')
})
</script>

<style scoped>
.profile-drawer {
  position: relative;
  width: 360px;
  max-width: 42vw;
  height: 100%;
  flex-shrink: 0;
  background: var(--bg-surface);
  border-inline-start: 1px solid var(--border-light);
  box-shadow: -4px 0 18px rgba(15, 23, 42, 0.08);
  display: flex;
  flex-direction: column;
  z-index: 40;
}

@media (max-width: 768px) {
  .profile-drawer {
    position: fixed;
    top: 0;
    bottom: 0;
    inset-inline: 0;
    width: 100%;
    max-width: 100%;
    border-inline-start: none;
    z-index: 950;
  }

  .drawer-hero {
    padding: 18px 16px 14px;
  }

  .drawer-body {
    padding: 14px 16px;
  }
}

@media (max-width: 380px) {
  .detail-grid {
    grid-template-columns: 1fr;
  }
}

.drawer-hero {
  position: relative;
  padding: 24px 20px 18px;
  text-align: center;
  border-bottom: 1px solid var(--border-light);
}

.hero-male {
  background: var(--male-bg);
  color: var(--male-text);
}

.hero-female {
  background: var(--female-bg);
  color: var(--female-text);
}

.drawer-close {
  position: absolute;
  top: 10px;
  inset-inline-end: 10px;
  color: inherit;
}

.hero-avatar {
  width: 78px;
  height: 78px;
  border-radius: 50%;
  margin: 0 auto 10px;
  background: rgba(255, 255, 255, 0.85);
  border: 3px solid #ffffff;
  box-shadow: var(--shadow-sm);
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
}

.hero-avatar img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.hero-name {
  margin: 0 0 8px;
  font-size: 1.28rem;
  font-weight: 700;
}

.hero-name.urdu-text {
  font-size: 1.6rem;
}

.hero-pills {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  flex-wrap: wrap;
}

.pill {
  font-size: 0.78rem;
  font-weight: 600;
  padding: 2px 10px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.72);
}

.pill-root {
  background: #1e40af;
  color: #ffffff;
}

.pill-deceased {
  background: rgba(15, 23, 42, 0.14);
}

.drawer-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  padding: 12px 16px;
  border-bottom: 1px solid var(--border-light);
  background: var(--bg-subtle);
}

.drawer-body {
  flex: 1;
  overflow-y: auto;
  padding: 16px 20px;
}

.detail-section {
  margin-bottom: 20px;
}

.detail-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 12px;
}

.detail-item {
  background: var(--bg-subtle);
  border: 1px solid var(--border-light);
  border-radius: 10px;
  padding: 8px 12px;
  display: flex;
  flex-direction: column;
}

.detail-label {
  font-size: 0.78rem;
  color: var(--text-muted);
  font-weight: 600;
}

.detail-value {
  font-weight: 600;
  font-size: 0.94rem;
  color: var(--text-primary);
}

.section-heading {
  margin: 0 0 8px;
  font-size: 0.92rem;
  font-weight: 700;
  color: var(--text-secondary);
}

[dir='rtl'] .section-heading {
  font-size: 1.1rem;
}

.bio-text {
  margin: 0;
  white-space: pre-wrap;
  color: var(--text-primary);
  background: var(--bg-subtle);
  padding: 12px;
  border-radius: 10px;
  border: 1px solid var(--border-light);
}

.empty-note {
  margin: 0;
  color: var(--text-muted);
  font-size: 0.9rem;
}

.rel-list-block {
  margin-bottom: 12px;
}

.rel-sublabel {
  font-size: 0.8rem;
  font-weight: 600;
  color: var(--text-muted);
  margin-bottom: 6px;
}

.rel-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.rel-chip {
  padding: 4px 12px;
  border-radius: 999px;
  border: 1.5px solid transparent;
  font-size: 0.88rem;
  font-weight: 600;
  cursor: pointer;
  transition: transform 0.12s ease;
}

.rel-chip:hover {
  transform: translateY(-1px);
}

.chip-male {
  background: var(--male-bg);
  border-color: var(--male-border);
  color: var(--male-text);
}

.chip-female {
  background: var(--female-bg);
  border-color: var(--female-border);
  color: var(--female-text);
}

.drawer-footer {
  padding: 12px 16px;
  border-top: 1px solid var(--border-light);
  display: flex;
  justify-content: flex-end;
}

.delete-trigger {
  color: var(--danger);
}

.delete-trigger:hover {
  background: var(--danger-soft);
  color: var(--danger-hover);
}
</style>
