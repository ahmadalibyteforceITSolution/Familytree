<template>
  <div class="modal-backdrop" @click.self="$emit('close')">
    <div class="modal-card picker-modal" role="dialog" aria-modal="true">
      <div class="modal-header">
        <div>
          <h2>{{ t('chooseRelationship') }}</h2>
          <p class="picker-subtitle">
            <span :class="{ 'urdu-text': hasUrduScript(anchorPerson.full_name) }">
              {{ anchorPerson.full_name }}
            </span>
            <span> — {{ t('addRelativeFor') }}</span>
          </p>
        </div>
        <button type="button" class="btn btn-ghost btn-icon" :aria-label="t('close')" @click="$emit('close')">
          <X :size="20" />
        </button>
      </div>

      <div class="modal-body">
        <div v-for="group in relationshipGroups" :key="group.key" class="rel-group">
          <div class="rel-group-title">{{ t(group.labelKey) }}</div>
          <div class="rel-options">
            <button
              v-for="opt in group.options"
              :key="opt.value"
              type="button"
              class="rel-option-btn"
              :class="opt.gender === 'female' ? 'opt-female' : 'opt-male'"
              @click="$emit('select', opt)"
            >
              <span class="opt-dot"></span>
              <span class="opt-label">{{ t(opt.labelKey) }}</span>
            </button>
          </div>
        </div>
      </div>

      <div class="modal-footer">
        <button type="button" class="btn btn-secondary" @click="$emit('close')">
          {{ t('cancel') }}
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { X } from 'lucide-vue-next'
import { useFamilyStore } from '../composables/useFamilyStore'
import { hasUrduScript } from '../i18n/translations'

const props = defineProps({
  anchorPerson: { type: Object, required: true },
})

defineEmits(['close', 'select'])

const { t } = useFamilyStore()

const relationshipGroups = computed(() => {
  const spouseOptions =
    props.anchorPerson.gender === 'male'
      ? [{ value: 'wife', labelKey: 'rel_wife', gender: 'female' }]
      : [{ value: 'husband', labelKey: 'rel_husband', gender: 'male' }]

  return [
    {
      key: 'spouse',
      labelKey: 'groupSpouse',
      options: spouseOptions,
    },
    {
      key: 'children',
      labelKey: 'groupChildren',
      options: [
        { value: 'son', labelKey: 'rel_son', gender: 'male' },
        { value: 'daughter', labelKey: 'rel_daughter', gender: 'female' },
      ],
    },
    {
      key: 'parents',
      labelKey: 'groupParents',
      options: [
        { value: 'father', labelKey: 'rel_father', gender: 'male' },
        { value: 'mother', labelKey: 'rel_mother', gender: 'female' },
      ],
    },
    {
      key: 'siblings',
      labelKey: 'groupSiblings',
      options: [
        { value: 'brother', labelKey: 'rel_brother', gender: 'male' },
        { value: 'sister', labelKey: 'rel_sister', gender: 'female' },
      ],
    },
  ]
})
</script>

<style scoped>
.picker-modal {
  max-width: 480px;
}

.picker-subtitle {
  margin: 2px 0 0;
  color: var(--text-secondary);
  font-size: 0.9rem;
}

.rel-group {
  margin-bottom: 16px;
}

.rel-group:last-child {
  margin-bottom: 0;
}

.rel-group-title {
  font-size: 0.85rem;
  font-weight: 700;
  color: var(--text-muted);
  margin-bottom: 8px;
}

[dir='rtl'] .rel-group-title {
  font-size: 1rem;
}

.rel-options {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 10px;
}

.rel-option-btn {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 14px;
  border-radius: 12px;
  border: 1.5px solid transparent;
  font-size: 0.98rem;
  font-weight: 700;
  cursor: pointer;
  transition: transform 0.12s ease, box-shadow 0.15s ease;
}

[dir='rtl'] .rel-option-btn {
  font-size: 1.15rem;
  padding: 8px 14px;
}

.rel-option-btn:hover {
  transform: translateY(-1px);
  box-shadow: var(--shadow-sm);
}

.opt-male {
  background: var(--male-bg);
  border-color: var(--male-border);
  color: var(--male-text);
}

.opt-female {
  background: var(--female-bg);
  border-color: var(--female-border);
  color: var(--female-text);
}

.opt-dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  flex-shrink: 0;
}

.opt-male .opt-dot {
  background: var(--male-border);
}

.opt-female .opt-dot {
  background: var(--female-border);
}
</style>
