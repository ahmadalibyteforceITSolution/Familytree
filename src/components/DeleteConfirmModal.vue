<template>
  <div class="modal-backdrop" @click.self="$emit('close')">
    <div class="modal-card delete-modal" role="dialog" aria-modal="true">
      <div class="modal-header">
        <div class="danger-title">
          <AlertTriangle :size="22" class="warn-icon" />
          <h2>{{ t('deletePersonTitle') }}</h2>
        </div>
        <button type="button" class="btn btn-ghost btn-icon" :aria-label="t('close')" @click="$emit('close')">
          <X :size="20" />
        </button>
      </div>

      <div class="modal-body">
        <p class="lead-text">{{ t('deleteWarningLead') }}</p>
        <div
          class="target-person-pill"
          :class="person.gender === 'female' ? 'pill-female' : 'pill-male'"
        >
          <span :class="{ 'urdu-text': hasUrduScript(person.full_name) }">
            {{ person.full_name }}
          </span>
        </div>

        <ul v-if="impactItems.length" class="impact-list">
          <li v-for="(item, idx) in impactItems" :key="idx">{{ item }}</li>
        </ul>

        <div class="safe-note">
          {{ t('deleteSafeNote') }}
        </div>
      </div>

      <div class="modal-footer">
        <button type="button" class="btn btn-secondary" @click="$emit('close')">
          {{ t('cancel') }}
        </button>
        <button type="button" class="btn btn-danger" @click="$emit('confirm')">
          <Trash2 :size="16" />
          <span>{{ t('confirmDelete') }}</span>
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { AlertTriangle, Trash2, X } from 'lucide-vue-next'
import { useFamilyStore } from '../composables/useFamilyStore'
import { hasUrduScript } from '../i18n/translations'

const props = defineProps({
  person: { type: Object, required: true },
})

defineEmits(['close', 'confirm'])

const { t, getDeleteImpact } = useFamilyStore()

const impact = computed(() => getDeleteImpact(props.person.id))

const impactItems = computed(() => {
  const list = []
  if (impact.value.spousesCount > 0) {
    list.push(`${impact.value.spousesCount} — ${t('deleteImpactSpouses')}`)
  }
  if (impact.value.parentsCount > 0) {
    list.push(`${impact.value.parentsCount} — ${t('deleteImpactParents')}`)
  }
  if (impact.value.childrenCount > 0) {
    list.push(`${impact.value.childrenCount} — ${t('deleteImpactChildren')}`)
  }
  if (impact.value.siblingsCount > 0) {
    list.push(`${impact.value.siblingsCount} — ${t('deleteImpactSiblings')}`)
  }
  if (impact.value.isRoot) {
    list.push(t('deleteImpactRoot'))
  }
  return list
})
</script>

<style scoped>
.delete-modal {
  max-width: 480px;
}

.danger-title {
  display: flex;
  align-items: center;
  gap: 10px;
  color: var(--danger);
}

.warn-icon {
  flex-shrink: 0;
}

.lead-text {
  margin: 0 0 10px;
  color: var(--text-secondary);
}

.target-person-pill {
  display: inline-block;
  padding: 6px 16px;
  border-radius: 10px;
  font-weight: 700;
  font-size: 1.05rem;
  margin-bottom: 14px;
  border: 1.5px solid;
}

.pill-male {
  background: var(--male-bg);
  border-color: var(--male-border);
  color: var(--male-text);
}

.pill-female {
  background: var(--female-bg);
  border-color: var(--female-border);
  color: var(--female-text);
}

.impact-list {
  margin: 0 0 14px;
  padding-inline-start: 20px;
  color: var(--text-primary);
}

.impact-list li {
  margin-bottom: 6px;
}

.safe-note {
  padding: 10px 12px;
  border-radius: 10px;
  background: var(--bg-subtle);
  border: 1px solid var(--border-light);
  font-size: 0.88rem;
  color: var(--text-secondary);
}
</style>
