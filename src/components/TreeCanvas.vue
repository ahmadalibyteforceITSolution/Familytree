<template>
  <div class="canvas-wrapper">
    <!-- Empty tree state -->
    <div v-if="people.length === 0" class="empty-tree-state">
      <div class="empty-tree-card">
        <div class="empty-icon">
          <UserPlus :size="40" />
        </div>
        <h2>{{ t('emptyTreeTitle') }}</h2>
        <p>{{ t('emptyTreeDesc') }}</p>
        <button v-if="isAdmin" type="button" class="btn btn-primary" @click="$emit('add-root')">
          <Plus :size="18" />
          <span>{{ t('addFirstPerson') }}</span>
        </button>
        <p v-else class="form-hint">{{ t('adminOnlyHint') }}</p>
      </div>
    </div>

    <!-- Interactive Pan & Zoom Canvas -->
    <div
      v-else
      ref="viewportRef"
      class="canvas-viewport"
      :class="{ 'is-panning': isPanning }"
      @pointerdown="onPointerDown"
      @pointermove="onPointerMove"
      @pointerup="onPointerUp"
      @pointercancel="onPointerUp"
      @wheel.prevent="onWheel"
    >
      <div
        class="canvas-stage"
        :class="{ 'smooth-camera': isAnimatingCamera }"
        :style="{
          transform: `translate3d(${panX}px, ${panY}px, 0) scale(${zoom})`,
        }"
      >
        <!-- SVG Relationship Connectors -->
        <svg
          class="edges-svg"
          :width="svgWidth"
          :height="svgHeight"
          :viewBox="`${svgMinX} ${svgMinY} ${svgWidth} ${svgHeight}`"
          :style="{ left: svgMinX + 'px', top: svgMinY + 'px' }"
        >
          <g v-for="edge in layout.edges" :key="edge.id">
            <path
              :d="edge.d"
              fill="none"
              :stroke="edgeColor(edge.type)"
              :stroke-width="edge.type === 'spouse' ? 2.8 : 2.2"
              :stroke-dasharray="edge.type === 'sibling' ? '6 4' : undefined"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
            <!-- Subtle couple midpoint dot -->
            <circle
              v-if="edge.type === 'spouse' && edge.midX !== undefined"
              :cx="edge.midX"
              :cy="edge.midY"
              r="4.5"
              fill="#be185d"
              stroke="#ffffff"
              stroke-width="1.5"
            />
          </g>
        </svg>

        <!-- Person Cards -->
        <PersonNode
          v-for="node in layout.nodes"
          :key="node.id"
          :node="node"
          :is-selected="selectedPersonId === node.id"
          @add-relative="$emit('add-relative', $event)"
          @open-profile="$emit('open-profile', $event)"
          @toggle-collapse="$emit('toggle-collapse', $event)"
        />
      </div>

      <!-- Floating Legend -->
      <div class="canvas-legend" @pointerdown.stop>
        <div class="legend-item">
          <span class="swatch swatch-male"></span>
          <span>{{ t('legendMale') }}</span>
        </div>
        <div class="legend-item">
          <span class="swatch swatch-female"></span>
          <span>{{ t('legendFemale') }}</span>
        </div>
        <div class="legend-item">
          <span class="swatch-line swatch-spouse"></span>
          <span>{{ t('legendSpouse') }}</span>
        </div>
        <div class="legend-item">
          <span class="swatch-line swatch-parent"></span>
          <span>{{ t('legendParentChild') }}</span>
        </div>
      </div>

      <!-- Floating Zoom & Navigation Toolbar -->
      <div class="canvas-controls" @pointerdown.stop>
        <button
          type="button"
          class="ctrl-btn"
          :title="t('zoomIn')"
          :aria-label="t('zoomIn')"
          @click="zoomIn"
        >
          <ZoomIn :size="18" />
        </button>
        <span class="zoom-readout latin-num">{{ Math.round(zoom * 100) }}%</span>
        <button
          type="button"
          class="ctrl-btn"
          :title="t('zoomOut')"
          :aria-label="t('zoomOut')"
          @click="zoomOut"
        >
          <ZoomOut :size="18" />
        </button>
        <div class="ctrl-divider"></div>
        <button
          type="button"
          class="ctrl-btn"
          :title="t('fitScreen')"
          :aria-label="t('fitScreen')"
          @click="fitToScreen"
        >
          <Maximize2 :size="17" />
        </button>
        <button
          type="button"
          class="ctrl-btn"
          :title="t('centerRoot')"
          :aria-label="t('centerRoot')"
          @click="centerOnRoot"
        >
          <Crosshair :size="17" />
        </button>
        <div class="ctrl-divider"></div>
        <button
          type="button"
          class="ctrl-btn"
          :title="t('expandAll')"
          :aria-label="t('expandAll')"
          @click="$emit('expand-all')"
        >
          <ChevronsDown :size="17" />
        </button>
        <button
          type="button"
          class="ctrl-btn"
          :title="t('collapseAll')"
          :aria-label="t('collapseAll')"
          @click="$emit('collapse-all')"
        >
          <ChevronsUp :size="17" />
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, nextTick } from 'vue'
import {
  ZoomIn,
  ZoomOut,
  Maximize2,
  Crosshair,
  ChevronsDown,
  ChevronsUp,
  UserPlus,
  Plus,
} from 'lucide-vue-next'
import PersonNode from './PersonNode.vue'
import { computeFamilyLayout } from '../utils/treeLayout'
import { useFamilyStore } from '../composables/useFamilyStore'

const props = defineProps({
  treeId: { type: String, required: true },
  rootPersonId: { type: String, default: null },
  people: { type: Array, required: true },
  relationships: { type: Array, required: true },
  collapsedIds: { type: Array, default: () => [] },
  selectedPersonId: { type: String, default: null },
})

defineEmits([
  'add-root',
  'add-relative',
  'open-profile',
  'toggle-collapse',
  'expand-all',
  'collapse-all',
])

const { t, isAdmin, setZoomLevel } = useFamilyStore()

const viewportRef = ref(null)
const zoom = ref(1)
const panX = ref(0)
const panY = ref(0)

const isPanning = ref(false)
const isAnimatingCamera = ref(false)
const activePointers = new Map()
let panStartX = 0
let panStartY = 0
let startPanX = 0
let startPanY = 0
let pinchStartDist = 0
let pinchStartZoom = 1
let pinchMidX = 0
let pinchMidY = 0
let pinchStartPanX = 0
let pinchStartPanY = 0
let zoomPersistTimer = null
let cameraAnimTimer = null

function persistZoomDebounced(val) {
  if (zoomPersistTimer) clearTimeout(zoomPersistTimer)
  zoomPersistTimer = setTimeout(() => {
    setZoomLevel(val)
  }, 300)
}

function triggerSmoothCamera() {
  isAnimatingCamera.value = true
  if (cameraAnimTimer) clearTimeout(cameraAnimTimer)
  cameraAnimTimer = setTimeout(() => {
    isAnimatingCamera.value = false
  }, 240)
}

const layout = computed(() =>
  computeFamilyLayout(
    props.people,
    props.relationships,
    props.rootPersonId,
    props.collapsedIds
  )
)

const svgMinX = computed(() => layout.value.bounds.minX - 100)
const svgMinY = computed(() => layout.value.bounds.minY - 100)
const svgWidth = computed(() => Math.max(layout.value.bounds.width + 200, 1200))
const svgHeight = computed(() => Math.max(layout.value.bounds.height + 200, 800))

function edgeColor(type) {
  if (type === 'spouse') return '#be185d'
  if (type === 'sibling') return '#0284c7'
  return '#64748b'
}

function clampZoom(val) {
  return Math.min(2, Math.max(0.3, val))
}

function zoomIn() {
  triggerSmoothCamera()
  const vp = viewportRef.value
  const nextZoom = clampZoom(Number((zoom.value * 1.18).toFixed(3)))
  if (vp) {
    const rect = vp.getBoundingClientRect()
    const cx = rect.width / 2
    const cy = rect.height / 2
    const ratio = nextZoom / zoom.value
    panX.value = cx - (cx - panX.value) * ratio
    panY.value = cy - (cy - panY.value) * ratio
  }
  zoom.value = nextZoom
  persistZoomDebounced(nextZoom)
}

function zoomOut() {
  triggerSmoothCamera()
  const vp = viewportRef.value
  const nextZoom = clampZoom(Number((zoom.value / 1.18).toFixed(3)))
  if (vp) {
    const rect = vp.getBoundingClientRect()
    const cx = rect.width / 2
    const cy = rect.height / 2
    const ratio = nextZoom / zoom.value
    panX.value = cx - (cx - panX.value) * ratio
    panY.value = cy - (cy - panY.value) * ratio
  }
  zoom.value = nextZoom
  persistZoomDebounced(nextZoom)
}

function fitToScreen() {
  const vp = viewportRef.value
  if (!vp || layout.value.nodes.length === 0) return
  triggerSmoothCamera()
  const rect = vp.getBoundingClientRect()
  const { minX, minY, width, height } = layout.value.bounds

  const scaleX = (rect.width - 48) / width
  const scaleY = (rect.height - 96) / height
  const nextZoom = clampZoom(Math.min(scaleX, scaleY, 1.05))

  zoom.value = nextZoom
  panX.value = (rect.width - width * nextZoom) / 2 - minX * nextZoom
  panY.value = (rect.height - height * nextZoom) / 2 - minY * nextZoom
  persistZoomDebounced(nextZoom)
}

function centerOnPerson(personId) {
  const vp = viewportRef.value
  if (!vp) return
  const node = layout.value.nodes.find((n) => n.id === personId)
  if (!node) return
  triggerSmoothCamera()
  const rect = vp.getBoundingClientRect()
  const targetZoom = Math.max(zoom.value, 0.95)
  zoom.value = targetZoom
  const nodeCenterX = node.x + node.width / 2
  const nodeCenterY = node.y + node.height / 2
  panX.value = rect.width / 2 - nodeCenterX * targetZoom
  panY.value = rect.height / 2 - nodeCenterY * targetZoom
  persistZoomDebounced(targetZoom)
}

function centerOnRoot() {
  if (props.rootPersonId) {
    centerOnPerson(props.rootPersonId)
  } else if (layout.value.nodes[0]) {
    centerOnPerson(layout.value.nodes[0].id)
  }
}

function getPointerDistance(p1, p2) {
  return Math.hypot(p2.x - p1.x, p2.y - p1.y)
}

function onPointerDown(e) {
  // Ignore clicks originating inside a person card
  if (e.target.closest('.person-node')) return
  isAnimatingCamera.value = false
  activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY })
  e.currentTarget.setPointerCapture(e.pointerId)

  if (activePointers.size === 1) {
    isPanning.value = true
    panStartX = e.clientX
    panStartY = e.clientY
    startPanX = panX.value
    startPanY = panY.value
  } else if (activePointers.size === 2) {
    const [p1, p2] = Array.from(activePointers.values())
    const rect = viewportRef.value.getBoundingClientRect()
    pinchStartDist = getPointerDistance(p1, p2) || 1
    pinchStartZoom = zoom.value
    pinchMidX = (p1.x + p2.x) / 2 - rect.left
    pinchMidY = (p1.y + p2.y) / 2 - rect.top
    pinchStartPanX = panX.value
    pinchStartPanY = panY.value
  }
}

function onPointerMove(e) {
  if (!activePointers.has(e.pointerId)) return
  activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY })

  if (activePointers.size === 2) {
    const [p1, p2] = Array.from(activePointers.values())
    const dist = getPointerDistance(p1, p2)
    if (pinchStartDist > 0) {
      const nextZoom = clampZoom(Number((pinchStartZoom * (dist / pinchStartDist)).toFixed(3)))
      const ratio = nextZoom / pinchStartZoom
      panX.value = pinchMidX - (pinchMidX - pinchStartPanX) * ratio
      panY.value = pinchMidY - (pinchMidY - pinchStartPanY) * ratio
      zoom.value = nextZoom
      persistZoomDebounced(nextZoom)
    }
    return
  }

  if (isPanning.value && activePointers.size === 1) {
    panX.value = startPanX + (e.clientX - panStartX)
    panY.value = startPanY + (e.clientY - panStartY)
  }
}

function onPointerUp(e) {
  activePointers.delete(e.pointerId)
  if (activePointers.size === 1) {
    const [remaining] = Array.from(activePointers.values())
    panStartX = remaining.x
    panStartY = remaining.y
    startPanX = panX.value
    startPanY = panY.value
    isPanning.value = true
  } else if (activePointers.size === 0) {
    isPanning.value = false
  }
  try {
    e.currentTarget.releasePointerCapture(e.pointerId)
  } catch {
    // ignore
  }
}

function onWheel(e) {
  const vp = viewportRef.value
  if (!vp) return
  isAnimatingCamera.value = false

  const rect = vp.getBoundingClientRect()
  const mouseX = e.clientX - rect.left
  const mouseY = e.clientY - rect.top

  // Smooth proportional exponential zoom (works smoothly for both mouse wheels and trackpads)
  let dy = e.deltaY
  if (e.deltaMode === 1) dy *= 16 // line mode
  else if (e.deltaMode === 2) dy *= 120 // page mode
  const clampedDy = Math.max(-180, Math.min(180, dy))
  const factor = Math.exp(-clampedDy * 0.0016)
  const nextZoom = clampZoom(Number((zoom.value * factor).toFixed(4)))
  if (nextZoom === zoom.value) return

  const ratio = nextZoom / zoom.value
  panX.value = mouseX - (mouseX - panX.value) * ratio
  panY.value = mouseY - (mouseY - panY.value) * ratio
  zoom.value = nextZoom
  persistZoomDebounced(nextZoom)
}

// Fit to screen when opening a different tree or when the first person is added
watch(
  () => props.treeId,
  async () => {
    await nextTick()
    fitToScreen()
  }
)

watch(
  () => props.people.length,
  async (newLen, oldLen) => {
    if (oldLen === 0 && newLen > 0) {
      await nextTick()
      fitToScreen()
    }
  }
)

onMounted(async () => {
  await nextTick()
  fitToScreen()
})

defineExpose({
  fitToScreen,
  centerOnPerson,
  centerOnRoot,
  zoomIn,
  zoomOut,
})
</script>

<style scoped>
.canvas-wrapper {
  position: relative;
  flex: 1;
  width: 100%;
  height: 100%;
  overflow: hidden;
  background-color: var(--bg-canvas);
  background-image: radial-gradient(var(--canvas-dot) 1px, transparent 1px);
  background-size: 24px 24px;
}

.canvas-viewport {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
  cursor: grab;
  touch-action: none;
  direction: ltr; /* Coordinates are always mathematical LTR */
}

.canvas-viewport.is-panning {
  cursor: grabbing;
}

.canvas-stage {
  position: absolute;
  top: 0;
  left: 0;
  transform-origin: 0 0;
  will-change: transform;
}

.canvas-stage.smooth-camera {
  transition: transform 0.22s cubic-bezier(0.22, 1, 0.36, 1);
}

.edges-svg {
  position: absolute;
  pointer-events: none;
  overflow: visible;
}

/* Empty Tree State */
.empty-tree-state {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
}

.empty-tree-card {
  background: var(--bg-surface);
  border: 1px solid var(--border-light);
  border-radius: var(--radius-lg);
  padding: 36px 28px;
  max-width: 440px;
  width: 100%;
  text-align: center;
  box-shadow: var(--shadow-md);
}

.empty-icon {
  width: 72px;
  height: 72px;
  margin: 0 auto 16px;
  border-radius: 50%;
  background: var(--accent-soft);
  color: var(--accent);
  display: flex;
  align-items: center;
  justify-content: center;
}

.empty-tree-card h2 {
  margin: 0 0 8px;
  font-size: 1.35rem;
}

.empty-tree-card p {
  margin: 0 0 22px;
  color: var(--text-secondary);
}

/* Floating Legend */
.canvas-legend {
  position: absolute;
  top: 14px;
  inset-inline-start: 14px;
  background: rgba(255, 255, 255, 0.94);
  backdrop-filter: blur(6px);
  border: 1px solid var(--border-light);
  border-radius: 12px;
  padding: 8px 14px;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 14px;
  box-shadow: var(--shadow-sm);
  font-size: 0.84rem;
  z-index: 20;
}

[dir='rtl'] .canvas-legend {
  direction: rtl;
  font-size: 0.95rem;
}

.legend-item {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: var(--text-secondary);
  font-weight: 500;
}

.swatch {
  width: 14px;
  height: 14px;
  border-radius: 4px;
  border: 1.5px solid;
}

.swatch-male {
  background: var(--male-bg);
  border-color: var(--male-border);
}

.swatch-female {
  background: var(--female-bg);
  border-color: var(--female-border);
}

.swatch-line {
  width: 18px;
  height: 3px;
  border-radius: 2px;
}

.swatch-spouse {
  background: var(--line-spouse);
}

.swatch-parent {
  background: var(--line-parent-child);
}

/* Floating Zoom Controls */
.canvas-controls {
  position: absolute;
  bottom: 18px;
  inset-inline-end: 18px;
  display: flex;
  align-items: center;
  gap: 4px;
  background: rgba(255, 255, 255, 0.96);
  backdrop-filter: blur(6px);
  border: 1px solid var(--border-light);
  border-radius: 12px;
  padding: 5px;
  box-shadow: var(--shadow-md);
  z-index: 20;
}

.ctrl-btn {
  width: 34px;
  height: 34px;
  border: none;
  background: transparent;
  color: var(--text-primary);
  border-radius: 8px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: background-color 0.15s ease, color 0.15s ease;
}

.ctrl-btn:hover {
  background: var(--accent-soft);
  color: var(--accent);
}

.zoom-readout {
  font-size: 0.8rem;
  font-weight: 600;
  color: var(--text-secondary);
  min-width: 42px;
  text-align: center;
}

.ctrl-divider {
  width: 1px;
  height: 20px;
  background: var(--border-light);
  margin: 0 3px;
}

@media (max-width: 640px) {
  .canvas-legend {
    top: 8px;
    inset-inline: 8px;
    padding: 5px 10px;
    gap: 10px;
    font-size: 0.74rem;
    justify-content: center;
  }

  .canvas-controls {
    bottom: 10px;
    inset-inline: 10px;
    justify-content: center;
    padding: 4px;
    gap: 2px;
  }

  .ctrl-btn {
    width: 36px;
    height: 36px;
  }

  .zoom-readout {
    min-width: 36px;
    font-size: 0.74rem;
  }
}
</style>
