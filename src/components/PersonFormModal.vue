<template>
  <div class="modal-backdrop" @click.self="$emit('close')">
    <div class="modal-card" role="dialog" aria-modal="true">
      <div class="modal-header">
        <div>
          <h2>{{ isEdit ? t('editPersonTitle') : t('addPersonTitle') }}</h2>
          <div v-if="relationContextLabel" class="context-badge">
            {{ relationContextLabel }}
          </div>
        </div>
        <button type="button" class="btn btn-ghost btn-icon" :aria-label="t('close')" @click="$emit('close')">
          <X :size="20" />
        </button>
      </div>

      <form class="modal-body" @submit.prevent="handleSubmit">
        <!-- Full Name -->
        <div class="form-group">
          <label class="form-label" for="person-fullname">{{ t('fullName') }} *</label>
          <input
            id="person-fullname"
            v-model="form.full_name"
            type="text"
            dir="auto"
            class="form-input"
            :class="{ 'urdu-text': hasUrduScript(form.full_name) }"
            :placeholder="t('fullNamePlaceholder')"
            autofocus
          />
          <div v-if="errors.full_name" class="form-error">{{ errors.full_name }}</div>
        </div>

        <!-- Gender -->
        <div class="form-group">
          <label class="form-label">{{ t('gender') }} *</label>
          <div class="gender-selector">
            <label class="gender-card male" :class="{ active: form.gender === 'male' }">
              <input v-model="form.gender" type="radio" value="male" />
              <span class="swatch-dot male-dot"></span>
              <span>{{ t('male') }}</span>
            </label>
            <label class="gender-card female" :class="{ active: form.gender === 'female' }">
              <input v-model="form.gender" type="radio" value="female" />
              <span class="swatch-dot female-dot"></span>
              <span>{{ t('female') }}</span>
            </label>
          </div>
        </div>

        <!-- Co-Parent selector when adding a child to someone with spouse(s) -->
        <div v-if="showCoParentSelect" class="form-group">
          <label class="form-label" for="other-parent">{{ t('otherParentLabel') }}</label>
          <select id="other-parent" v-model="selectedOtherParentId" class="form-select">
            <option value="">{{ t('otherParentNone') }}</option>
            <option v-for="sp in anchorSpouses" :key="sp.id" :value="sp.id">
              {{ sp.full_name }}
            </option>
          </select>
        </div>

        <!-- Date of Birth -->
        <div class="form-group">
          <div class="label-row">
            <label class="form-label" for="person-dob">{{ t('dob') }}</label>
            <label class="inline-check">
              <input v-model="useApproxDob" type="checkbox" />
              <span>{{ t('dobApproxToggle') }}</span>
            </label>
          </div>
          <input
            v-if="!useApproxDob"
            id="person-dob"
            v-model="form.date_of_birth"
            type="date"
            class="form-input latin-num"
          />
          <input
            v-else
            id="person-dob"
            v-model="form.date_of_birth_approx"
            type="text"
            dir="auto"
            class="form-input"
            :placeholder="t('dobApproxPlaceholder')"
          />
        </div>

        <!-- Deceased & Date of Death -->
        <div class="form-group">
          <label class="inline-check deceased-check">
            <input v-model="form.is_deceased" type="checkbox" />
            <span>{{ t('isDeceased') }}</span>
          </label>

          <div v-if="form.is_deceased" class="dod-box">
            <div class="label-row">
              <label class="form-label" for="person-dod">{{ t('dod') }}</label>
              <label class="inline-check">
                <input v-model="useApproxDod" type="checkbox" />
                <span>{{ t('dobApproxToggle') }}</span>
              </label>
            </div>
            <input
              v-if="!useApproxDod"
              id="person-dod"
              v-model="form.date_of_death"
              type="date"
              class="form-input latin-num"
            />
            <input
              v-else
              id="person-dod"
              v-model="form.date_of_death_approx"
              type="text"
              dir="auto"
              class="form-input"
              :placeholder="t('dodApproxPlaceholder')"
            />
          </div>
        </div>

        <!-- Profile Photo Upload -->
        <div class="form-group">
          <label class="form-label">{{ t('photo') }}</label>
          <div class="photo-uploader">
            <div class="photo-preview">
              <img v-if="form.photo_url" :src="form.photo_url" :alt="form.full_name || 'preview'" />
              <Camera v-else :size="24" class="photo-placeholder-icon" />
            </div>
            <div class="photo-controls">
              <div class="photo-buttons">
                <label class="btn btn-secondary btn-sm upload-btn">
                  <Upload :size="15" />
                  <span>{{ form.photo_url ? t('replacePhoto') : t('uploadPhoto') }}</span>
                  <input
                    ref="fileInputRef"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    hidden
                    @change="onPhotoChange"
                  />
                </label>
                <button
                  v-if="form.photo_url"
                  type="button"
                  class="btn btn-ghost btn-sm"
                  @click="removePhoto"
                >
                  <Trash2 :size="15" />
                  <span>{{ t('removePhoto') }}</span>
                </button>
              </div>
              <div class="form-hint">{{ t('photoHint') }}</div>
              <div v-if="errors.photo" class="form-error">{{ errors.photo }}</div>
            </div>
          </div>
        </div>

        <!-- Description / Notes -->
        <div class="form-group">
          <label class="form-label" for="person-notes">{{ t('notesLabel') }}</label>
          <textarea
            id="person-notes"
            v-model="form.description"
            rows="3"
            dir="auto"
            class="form-textarea"
            :class="{ 'urdu-text': hasUrduScript(form.description) }"
            :placeholder="t('notesPlaceholder')"
          ></textarea>
        </div>
      </form>

      <div class="modal-footer">
        <button type="button" class="btn btn-secondary" @click="$emit('close')">
          {{ t('cancel') }}
        </button>
        <button type="button" class="btn btn-primary" @click="handleSubmit">
          <Check :size="17" />
          <span>{{ t('save') }}</span>
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { reactive, ref, computed } from 'vue'
import { X, Upload, Trash2, Camera, Check } from 'lucide-vue-next'
import { useFamilyStore } from '../composables/useFamilyStore'
import { hasUrduScript } from '../i18n/translations'

const props = defineProps({
  person: { type: Object, default: null }, // present in edit mode
  anchorPerson: { type: Object, default: null },
  relationOption: { type: Object, default: null }, // { value, labelKey, gender }
})

const emit = defineEmits(['close', 'saved'])

const { t, getRelativesForPerson, addPerson, updatePerson, processPhotoFile } = useFamilyStore()

const isEdit = computed(() => Boolean(props.person))

const form = reactive({
  full_name: props.person?.full_name || '',
  gender: props.person?.gender || props.relationOption?.gender || 'male',
  date_of_birth: props.person?.date_of_birth || '',
  date_of_birth_approx: props.person?.date_of_birth_approx || '',
  is_deceased: Boolean(props.person?.is_deceased),
  date_of_death: props.person?.date_of_death || '',
  date_of_death_approx: props.person?.date_of_death_approx || '',
  photo_url: props.person?.photo_url || '',
  description: props.person?.description || '',
})

const useApproxDob = ref(Boolean(props.person?.date_of_birth_approx && !props.person?.date_of_birth))
const useApproxDod = ref(Boolean(props.person?.date_of_death_approx && !props.person?.date_of_death))
const fileInputRef = ref(null)

const errors = reactive({
  full_name: '',
  photo: '',
})

const anchorSpouses = computed(() => {
  if (!props.anchorPerson) return []
  return getRelativesForPerson(props.anchorPerson.id).spouses
})

const showCoParentSelect = computed(() => {
  if (isEdit.value || !props.relationOption) return false
  return (
    (props.relationOption.value === 'son' || props.relationOption.value === 'daughter') &&
    anchorSpouses.value.length > 0
  )
})

// Default to the first spouse when adding a child so couples stay connected cleanly
const selectedOtherParentId = ref(anchorSpouses.value[0]?.id || '')

const relationContextLabel = computed(() => {
  if (!props.anchorPerson || !props.relationOption) return ''
  return `${t(props.relationOption.labelKey)} — ${props.anchorPerson.full_name}`
})

async function onPhotoChange(e) {
  errors.photo = ''
  const file = e.target.files?.[0]
  if (!file) return
  try {
    const dataUrl = await processPhotoFile(file)
    form.photo_url = dataUrl
  } catch (err) {
    errors.photo = err.message
  } finally {
    if (fileInputRef.value) fileInputRef.value.value = ''
  }
}

function removePhoto() {
  form.photo_url = ''
  errors.photo = ''
}

function handleSubmit() {
  errors.full_name = ''
  if (!form.full_name.trim()) {
    errors.full_name = t('fullNameRequired')
    return
  }

  const payload = {
    full_name: form.full_name,
    gender: form.gender,
    date_of_birth: useApproxDob.value ? '' : form.date_of_birth,
    date_of_birth_approx: useApproxDob.value ? form.date_of_birth_approx : '',
    is_deceased: form.is_deceased,
    date_of_death: form.is_deceased && !useApproxDod.value ? form.date_of_death : '',
    date_of_death_approx: form.is_deceased && useApproxDod.value ? form.date_of_death_approx : '',
    photo_url: form.photo_url,
    description: form.description,
  }

  let savedPerson
  if (isEdit.value) {
    savedPerson = updatePerson(props.person.id, payload)
  } else {
    savedPerson = addPerson(
      payload,
      props.anchorPerson?.id || null,
      props.relationOption?.value || null,
      showCoParentSelect.value ? selectedOtherParentId.value || null : null
    )
  }

  emit('saved', savedPerson)
}
</script>

<style scoped>
.context-badge {
  display: inline-block;
  margin-top: 4px;
  padding: 2px 10px;
  border-radius: 999px;
  background: var(--accent-soft);
  color: var(--accent);
  font-size: 0.85rem;
  font-weight: 600;
}

.gender-selector {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 10px;
}

.gender-card {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 14px;
  border-radius: 10px;
  border: 2px solid var(--border-light);
  cursor: pointer;
  font-weight: 600;
  transition: all 0.15s ease;
}

.gender-card input {
  accent-color: var(--accent);
}

.gender-card.male.active {
  background: var(--male-bg);
  border-color: var(--male-border);
  color: var(--male-text);
}

.gender-card.female.active {
  background: var(--female-bg);
  border-color: var(--female-border);
  color: var(--female-text);
}

.swatch-dot {
  width: 12px;
  height: 12px;
  border-radius: 50%;
}

.male-dot {
  background: var(--male-border);
}

.female-dot {
  background: var(--female-border);
}

.label-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
}

.inline-check {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 0.85rem;
  color: var(--text-secondary);
  cursor: pointer;
}

.deceased-check {
  font-weight: 600;
  color: var(--text-primary);
}

.dod-box {
  margin-top: 10px;
  padding: 12px;
  background: var(--bg-subtle);
  border-radius: 10px;
  border: 1px solid var(--border-light);
}

.photo-uploader {
  display: flex;
  align-items: center;
  gap: 14px;
}

.photo-preview {
  width: 68px;
  height: 68px;
  border-radius: 50%;
  border: 2px solid var(--border-medium);
  background: var(--bg-subtle);
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.photo-preview img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.photo-placeholder-icon {
  color: var(--text-muted);
}

.photo-controls {
  flex: 1;
}

.photo-buttons {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.upload-btn {
  cursor: pointer;
}

@media (max-width: 440px) {
  .photo-uploader {
    flex-direction: column;
    align-items: flex-start;
  }
}
</style>
