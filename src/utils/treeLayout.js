/**
 * Multi-generation genealogy layout engine.
 *
 * Represents couples (including multiple spouses), parents, children, and siblings
 * without overlapping cards, and supports collapsing/expanding branches cleanly.
 */

export const CARD_WIDTH = 232
export const CARD_HEIGHT = 148
export const SPOUSE_GAP = 40
export const SIBLING_GAP = 44
export const LEVEL_GAP = 96
export const PADDING = 80

/**
 * Compute positions of all visible people and SVG connectors.
 */
export function computeFamilyLayout(people, relationships, rootPersonId, collapsedIds = []) {
  if (!people || people.length === 0) {
    return {
      nodes: [],
      edges: [],
      bounds: { minX: 0, minY: 0, width: 800, height: 600 },
    }
  }

  const collapsedSet = new Set(collapsedIds)
  const personMap = new Map(people.map((p) => [p.id, p]))

  // Build adjacency maps
  const spousesOf = new Map()
  const parentsOf = new Map()
  const childrenOf = new Map()
  const explicitSiblingsOf = new Map()

  for (const p of people) {
    spousesOf.set(p.id, new Set())
    parentsOf.set(p.id, new Set())
    childrenOf.set(p.id, new Set())
    explicitSiblingsOf.set(p.id, new Set())
  }

  for (const r of relationships) {
    if (!personMap.has(r.person_id) || !personMap.has(r.related_person_id)) continue
    if (r.relationship_type === 'spouse') {
      spousesOf.get(r.person_id).add(r.related_person_id)
      spousesOf.get(r.related_person_id).add(r.person_id)
    } else if (r.relationship_type === 'parent_child') {
      childrenOf.get(r.person_id).add(r.related_person_id)
      parentsOf.get(r.related_person_id).add(r.person_id)
    } else if (r.relationship_type === 'sibling') {
      explicitSiblingsOf.get(r.person_id).add(r.related_person_id)
      explicitSiblingsOf.get(r.related_person_id).add(r.person_id)
    }
  }

  // Helper: collect all descendants of a person (plus spouses of descendants)
  function getDescendantSubtreeIds(startId) {
    const visited = new Set()
    const queue = [...childrenOf.get(startId)]
    while (queue.length > 0) {
      const curr = queue.shift()
      if (visited.has(curr)) continue
      visited.add(curr)
      // Include spouses of this descendant if they have no parents outside this subtree
      for (const sp of spousesOf.get(curr)) {
        if (!visited.has(sp)) {
          visited.add(sp)
        }
      }
      for (const ch of childrenOf.get(curr)) {
        if (!visited.has(ch)) queue.push(ch)
      }
    }
    return visited
  }

  // Determine hidden person IDs based on collapsed branches
  const hiddenIds = new Set()
  const hiddenCountByPerson = new Map()

  for (const collapsedId of collapsedSet) {
    if (!personMap.has(collapsedId)) continue
    const desc = getDescendantSubtreeIds(collapsedId)
    hiddenCountByPerson.set(collapsedId, desc.size)
    for (const dId of desc) {
      hiddenIds.add(dId)
    }
  }

  // Also ensure a collapsed person's spouse doesn't accidentally keep the same children visible
  // (already handled because desc includes all children of collapsedId).

  const visiblePeople = people.filter((p) => !hiddenIds.has(p.id))
  const visibleSet = new Set(visiblePeople.map((p) => p.id))

  // Step 1: Assign generation numbers via BFS from root (or first visible person)
  const anchorId = visibleSet.has(rootPersonId) ? rootPersonId : visiblePeople[0]?.id
  const genMap = new Map()

  function assignGenerations(startId) {
    const queue = [[startId, 0]]
    genMap.set(startId, 0)
    while (queue.length > 0) {
      const [id, gen] = queue.shift()
      for (const sp of spousesOf.get(id)) {
        if (visibleSet.has(sp) && !genMap.has(sp)) {
          genMap.set(sp, gen)
          queue.push([sp, gen])
        }
      }
      for (const sib of explicitSiblingsOf.get(id)) {
        if (visibleSet.has(sib) && !genMap.has(sib)) {
          genMap.set(sib, gen)
          queue.push([sib, gen])
        }
      }
      for (const ch of childrenOf.get(id)) {
        if (visibleSet.has(ch) && !genMap.has(ch)) {
          genMap.set(ch, gen + 1)
          queue.push([ch, gen + 1])
        }
      }
      for (const par of parentsOf.get(id)) {
        if (visibleSet.has(par) && !genMap.has(par)) {
          genMap.set(par, gen - 1)
          queue.push([par, gen - 1])
        }
      }
    }
  }

  if (anchorId) assignGenerations(anchorId)
  // Any disconnected visible components start at gen 0
  for (const p of visiblePeople) {
    if (!genMap.has(p.id)) {
      assignGenerations(p.id)
    }
  }

  // Normalize generations so minimum generation is 0
  let minGen = Infinity
  for (const g of genMap.values()) {
    if (g < minGen) minGen = g
  }
  if (!Number.isFinite(minGen)) minGen = 0
  for (const [id, g] of genMap.entries()) {
    genMap.set(id, g - minGen)
  }

  // Step 2: Build family units (person + their spouses) for top-down tree layout
  // A person who has visible parents is a "child" in the hierarchy.
  // Top-level people are those with NO visible parents (and whose spouse either has no parents or we pick one primary).
  const unitOf = new Map() // personId -> unitId
  const units = new Map() // unitId -> { id, primaryId, spouseIds: [], gen, childUnitIds: [] }

  // Sort visible people by generation, then prefer those WITH parents as primary in their marriage,
  // or rootPersonId, or male/creation order for deterministic layout.
  const sortedVisible = [...visiblePeople].sort((a, b) => {
    const ga = genMap.get(a.id) ?? 0
    const gb = genMap.get(b.id) ?? 0
    if (ga !== gb) return ga - gb
    const aHasParents = [...parentsOf.get(a.id)].some((pid) => visibleSet.has(pid)) ? 0 : 1
    const bHasParents = [...parentsOf.get(b.id)].some((pid) => visibleSet.has(pid)) ? 0 : 1
    if (aHasParents !== bHasParents) return aHasParents - bHasParents
    if (a.id === rootPersonId) return -1
    if (b.id === rootPersonId) return 1
    return (a.created_at || '').localeCompare(b.created_at || '')
  })

  for (const p of sortedVisible) {
    if (unitOf.has(p.id)) continue
    const unitId = `unit_${p.id}`
    const spList = [...spousesOf.get(p.id)].filter(
      (spId) => visibleSet.has(spId) && !unitOf.has(spId) && genMap.get(spId) === genMap.get(p.id)
    )
    const unit = {
      id: unitId,
      primaryId: p.id,
      memberIds: [p.id, ...spList],
      gen: genMap.get(p.id) ?? 0,
      childUnitIds: [],
      parentUnitId: null,
      ownWidth: (1 + spList.length) * CARD_WIDTH + spList.length * SPOUSE_GAP,
      subtreeWidth: 0,
      x: 0,
      y: 0,
    }
    units.set(unitId, unit)
    for (const mId of unit.memberIds) {
      unitOf.set(mId, unitId)
    }
  }

  // Link child units to their parent unit
  for (const unit of units.values()) {
    // Check if any member of this unit has visible parents
    let chosenParentUnitId = null
    for (const mId of unit.memberIds) {
      const visParents = [...parentsOf.get(mId)].filter((pid) => visibleSet.has(pid))
      if (visParents.length > 0) {
        const candidateUnitId = unitOf.get(visParents[0])
        if (candidateUnitId && candidateUnitId !== unit.id) {
          chosenParentUnitId = candidateUnitId
          break
        }
      }
    }
    if (chosenParentUnitId) {
      const parentUnit = units.get(chosenParentUnitId)
      if (parentUnit && parentUnit.gen < unit.gen) {
        unit.parentUnitId = chosenParentUnitId
        if (!parentUnit.childUnitIds.includes(unit.id)) {
          parentUnit.childUnitIds.push(unit.id)
        }
      }
    }
  }

  // Group top-level units (units with no parentUnitId)
  // Keep explicit siblings adjacent at top level!
  const rootUnits = [...units.values()].filter((u) => !u.parentUnitId)

  // Step 3: Measure subtree widths bottom-up (cycle-safe)
  const measured = new Set()
  function measureUnit(unitId) {
    const unit = units.get(unitId)
    if (!unit) return 0
    if (measured.has(unitId)) return unit.subtreeWidth
    measured.add(unitId)

    if (unit.childUnitIds.length === 0) {
      unit.subtreeWidth = unit.ownWidth
      return unit.subtreeWidth
    }

    let childrenTotal = 0
    for (let i = 0; i < unit.childUnitIds.length; i++) {
      childrenTotal += measureUnit(unit.childUnitIds[i])
      if (i < unit.childUnitIds.length - 1) childrenTotal += SIBLING_GAP
    }

    unit.subtreeWidth = Math.max(unit.ownWidth, childrenTotal)
    return unit.subtreeWidth
  }

  for (const ru of rootUnits) {
    measureUnit(ru.id)
  }

  // Step 4: Assign (x, y) coordinates top-down
  const placed = new Set()
  const personPos = new Map() // personId -> { x, y }

  function placeUnit(unitId, leftX) {
    const unit = units.get(unitId)
    if (!unit || placed.has(unitId)) return
    placed.add(unitId)

    // Center this unit's cards within its subtreeWidth
    const unitStartX = leftX + (unit.subtreeWidth - unit.ownWidth) / 2
    const unitY = PADDING + unit.gen * (CARD_HEIGHT + LEVEL_GAP)
    unit.x = unitStartX
    unit.y = unitY

    for (let i = 0; i < unit.memberIds.length; i++) {
      const mId = unit.memberIds[i]
      personPos.set(mId, {
        x: unitStartX + i * (CARD_WIDTH + SPOUSE_GAP),
        y: unitY,
      })
    }

    // Place children centered under this unit
    if (unit.childUnitIds.length > 0) {
      let childrenTotal = 0
      for (let i = 0; i < unit.childUnitIds.length; i++) {
        childrenTotal += units.get(unit.childUnitIds[i]).subtreeWidth
        if (i < unit.childUnitIds.length - 1) childrenTotal += SIBLING_GAP
      }
      let cursorX = leftX + (unit.subtreeWidth - childrenTotal) / 2
      for (const childUnitId of unit.childUnitIds) {
        placeUnit(childUnitId, cursorX)
        cursorX += units.get(childUnitId).subtreeWidth + SIBLING_GAP
      }
    }
  }

  let topCursorX = PADDING
  for (const ru of rootUnits) {
    placeUnit(ru.id, topCursorX)
    topCursorX += ru.subtreeWidth + SIBLING_GAP * 1.5
  }

  // Fallback for any unit not reached (e.g. complex cycle)
  for (const unit of units.values()) {
    if (!placed.has(unit.id)) {
      placeUnit(unit.id, topCursorX)
      topCursorX += unit.subtreeWidth + SIBLING_GAP
    }
  }

  // Step 5: Build node view objects
  const nodes = visiblePeople
    .filter((p) => personPos.has(p.id))
    .map((p) => {
      const pos = personPos.get(p.id)
      const hasChildren = childrenOf.get(p.id).size > 0
      const isCollapsed = collapsedSet.has(p.id)
      return {
        id: p.id,
        person: p,
        x: pos.x,
        y: pos.y,
        width: CARD_WIDTH,
        height: CARD_HEIGHT,
        isRoot: p.id === rootPersonId,
        hasChildren,
        isCollapsed,
        hiddenDescendantCount: isCollapsed ? hiddenCountByPerson.get(p.id) || 0 : 0,
      }
    })

  // Step 6: Build clean SVG connector edges
  const edges = []
  const seenSpousePairs = new Set()

  // 6a. Spouse horizontal connectors
  for (const r of relationships) {
    if (r.relationship_type !== 'spouse') continue
    if (!personPos.has(r.person_id) || !personPos.has(r.related_person_id)) continue

    const pairKey = [r.person_id, r.related_person_id].sort().join('__')
    if (seenSpousePairs.has(pairKey)) continue
    seenSpousePairs.add(pairKey)

    const p1 = personPos.get(r.person_id)
    const p2 = personPos.get(r.related_person_id)
    const left = p1.x <= p2.x ? p1 : p2
    const right = p1.x <= p2.x ? p2 : p1

    const y1 = left.y + CARD_HEIGHT / 2
    const y2 = right.y + CARD_HEIGHT / 2
    const x1 = left.x + CARD_WIDTH
    const x2 = right.x

    // If spouses are directly adjacent on the same row, draw straight horizontal line;
    // otherwise draw a subtle curved arc slightly above the cards.
    if (Math.abs(y1 - y2) < 5 && x2 - x1 <= SPOUSE_GAP + 10 && x2 >= x1) {
      edges.push({
        id: `spouse_${pairKey}`,
        type: 'spouse',
        d: `M ${x1} ${y1} L ${x2} ${y2}`,
        midX: (x1 + x2) / 2,
        midY: y1,
      })
    } else {
      const cx1 = left.x + CARD_WIDTH / 2
      const cx2 = right.x + CARD_WIDTH / 2
      const arcY = Math.min(left.y, right.y) - 22
      edges.push({
        id: `spouse_${pairKey}`,
        type: 'spouse',
        d: `M ${cx1} ${left.y} Q ${(cx1 + cx2) / 2} ${arcY} ${cx2} ${right.y}`,
        midX: (cx1 + cx2) / 2,
        midY: arcY + 10,
      })
    }
  }

  // 6b. Parent(s) -> Children orthogonal elbow connectors
  // Group children by their exact set of visible parents so siblings share a clean horizontal bus line
  const childrenByParentKey = new Map()
  for (const p of visiblePeople) {
    if (!personPos.has(p.id)) continue
    const visParents = [...parentsOf.get(p.id)].filter((pid) => personPos.has(pid))
    if (visParents.length === 0) continue
    const key = visParents.sort().join('__')
    if (!childrenByParentKey.has(key)) {
      childrenByParentKey.set(key, { parentIds: visParents, childIds: [] })
    }
    childrenByParentKey.get(key).childIds.push(p.id)
  }

  for (const [key, group] of childrenByParentKey.entries()) {
    const pPositions = group.parentIds.map((pid) => personPos.get(pid))
    let anchorX
    let anchorY

    if (pPositions.length >= 2) {
      // Drop from the midpoint of the couple connector between the two parents
      const sortedP = [...pPositions].sort((a, b) => a.x - b.x)
      const leftP = sortedP[0]
      const rightP = sortedP[sortedP.length - 1]
      anchorX = (leftP.x + CARD_WIDTH + rightP.x) / 2
      anchorY = leftP.y + CARD_HEIGHT / 2
    } else {
      // Single parent: drop from bottom center of the parent card
      anchorX = pPositions[0].x + CARD_WIDTH / 2
      anchorY = pPositions[0].y + CARD_HEIGHT
    }

    const childCenters = group.childIds.map((cid) => {
      const cp = personPos.get(cid)
      return {
        id: cid,
        x: cp.x + CARD_WIDTH / 2,
        y: cp.y,
      }
    })

    const minChildY = Math.min(...childCenters.map((c) => c.y))
    const busY = Math.max(
      Math.max(...pPositions.map((pp) => pp.y + CARD_HEIGHT)) + LEVEL_GAP * 0.46,
      minChildY - LEVEL_GAP * 0.44
    )

    // Vertical stem from parent/couple down to busY
    edges.push({
      id: `stem_${key}`,
      type: 'parent_child',
      d: `M ${anchorX} ${anchorY} L ${anchorX} ${busY}`,
    })

    // Horizontal bus spanning anchorX and all child X positions
    const allXs = [anchorX, ...childCenters.map((c) => c.x)]
    const minBusX = Math.min(...allXs)
    const maxBusX = Math.max(...allXs)
    if (maxBusX > minBusX) {
      edges.push({
        id: `bus_${key}`,
        type: 'parent_child',
        d: `M ${minBusX} ${busY} L ${maxBusX} ${busY}`,
      })
    }

    // Vertical drops from busY to top center of each child
    for (const c of childCenters) {
      edges.push({
        id: `drop_${key}_${c.id}`,
        type: 'parent_child',
        d: `M ${c.x} ${busY} L ${c.x} ${c.y}`,
      })
    }
  }

  // 6c. Explicit sibling connectors (only when siblings have no shared visible parent)
  const seenSiblingPairs = new Set()
  for (const r of relationships) {
    if (r.relationship_type !== 'sibling') continue
    if (!personPos.has(r.person_id) || !personPos.has(r.related_person_id)) continue
    const p1Parents = [...parentsOf.get(r.person_id)].filter((pid) => personPos.has(pid))
    const p2Parents = [...parentsOf.get(r.related_person_id)].filter((pid) => personPos.has(pid))
    if (p1Parents.some((pid) => p2Parents.includes(pid))) continue

    const pairKey = [r.person_id, r.related_person_id].sort().join('__')
    if (seenSiblingPairs.has(pairKey)) continue
    seenSiblingPairs.add(pairKey)

    const pos1 = personPos.get(r.person_id)
    const pos2 = personPos.get(r.related_person_id)
    const x1 = pos1.x + CARD_WIDTH / 2
    const x2 = pos2.x + CARD_WIDTH / 2
    const topY = Math.min(pos1.y, pos2.y) - 24
    edges.push({
      id: `sib_${pairKey}`,
      type: 'sibling',
      d: `M ${x1} ${pos1.y} L ${x1} ${topY} L ${x2} ${topY} L ${x2} ${pos2.y}`,
    })
  }

  // Compute bounding box
  let minX = Infinity
  let minY = Infinity
  let maxX = -Infinity
  let maxY = -Infinity

  for (const n of nodes) {
    if (n.x < minX) minX = n.x
    if (n.y < minY) minY = n.y
    if (n.x + n.width > maxX) maxX = n.x + n.width
    if (n.y + n.height > maxY) maxY = n.y + n.height
  }

  if (!Number.isFinite(minX)) {
    return {
      nodes: [],
      edges: [],
      bounds: { minX: 0, minY: 0, width: 800, height: 600 },
    }
  }

  return {
    nodes,
    edges,
    bounds: {
      minX: minX - PADDING,
      minY: minY - PADDING,
      width: maxX - minX + PADDING * 2,
      height: maxY - minY + PADDING * 2,
    },
  }
}
