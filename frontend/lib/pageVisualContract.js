export const VISUAL_CONTRACT_VERSION = 1

export function visualHash(value) {
  let hash = 2166136261
  for (const character of String(value)) {
    hash ^= character.charCodeAt(0)
    hash = Math.imul(hash, 16777619)
  }
  return (hash >>> 0).toString(36)
}

function valuesFor(node) {
  return {
    text: String(node.text || ''),
    linkHref: String(node.linkHref || ''),
    imageSrc: String(node.imageSrc || node.linkHref || ''),
  }
}

function normalizedContract(record) {
  if (Number(record?.visualContractVersion) !== VISUAL_CONTRACT_VERSION
    || !Array.isArray(record?.visualContract?.nodes)) return null
  return record.visualContract
}

function itemKind(item) {
  if (/^page-visual:image:/.test(String(item?.label || ''))) return 'image'
  if (/^page-visual:link:/.test(String(item?.label || ''))) return 'link'
  return 'text'
}

function legacyNodes(record) {
  return (record?.items || []).map((item) => ({
    bindingKey: String(item.label),
    explicitKey: '',
    kind: itemKind(item),
    shapeFingerprint: '',
    values: valuesFor({ text: item.text, linkHref: item.linkHref, imageSrc: item.linkHref }),
    legacy: true,
  }))
}

function currentKey(node, occurrence) {
  if (node.explicitKey) return node.explicitKey
  const stableBase = `${node.kind}:${node.shapeFingerprint}:${valuesFor(node).text}:${valuesFor(node).linkHref}:${valuesFor(node).imageSrc}`
  return `page-visual:${node.kind}:${visualHash(stableBase)}:${occurrence}`
}

function itemFor(node, bindingKey, previous, oldNode) {
  const code = valuesFor(node)
  const oldDefaults = oldNode?.values || {}
  const oldItem = previous || {}
  const legacy = Boolean(oldNode?.legacy)
  const preserve = legacy
    || (oldItem.text !== undefined && String(oldItem.text || '') !== String(oldDefaults.text || ''))
    || (node.kind === 'link' && oldItem.linkHref !== undefined && String(oldItem.linkHref || '') !== String(oldDefaults.linkHref || ''))
  return {
    label: bindingKey,
    text: preserve ? String(oldItem.text ?? code.text) : code.text,
    ...(node.kind === 'link'
      ? { linkHref: preserve ? String(oldItem.linkHref ?? code.linkHref) : code.linkHref }
      : {}),
    ...(node.kind === 'image'
      ? {
          linkHref: code.imageSrc,
          ...(oldItem.image ? { image: oldItem.image } : {}),
        }
      : {}),
    sortOrder: node.sortOrder,
  }
}

function uniqueMatches(left, predicate) {
  const matches = left.filter(predicate)
  return matches.length === 1 ? matches[0] : null
}

export function reconcileVisualContract(current, savedRecord) {
  const nodes = (current || []).map((node) => ({ ...node, values: valuesFor(node) }))
  const savedItems = Array.isArray(savedRecord?.items) ? savedRecord.items : []
  const contract = normalizedContract(savedRecord)
  const oldNodes = contract ? contract.nodes.map((node) => ({
    ...node,
    values: valuesFor(node.values || node),
  })) : legacyNodes(savedRecord)
  const oldItems = new Map(savedItems.map((item) => [String(item.label), item]))
  const used = new Set()
  const conflicts = []
  const reconciledItems = []
  const reconciledNodes = []
  const bindings = []
  const occurrences = new Map()
  const proposedKeys = new Map()
  const currentGroups = new Map()

  for (const node of nodes) {
    const currentValues = valuesFor(node)
    const groupKey = `${node.kind}:${node.shapeFingerprint}:${currentValues.text}:${currentValues.linkHref}:${currentValues.imageSrc}`
    const occurrence = occurrences.get(groupKey) || 0
    occurrences.set(groupKey, occurrence + 1)
    proposedKeys.set(node, node.explicitKey || currentKey(node, occurrence))
    const group = currentGroups.get(groupKey) || []
    group.push(node)
    currentGroups.set(groupKey, group)
  }

  const ambiguousNodes = new Set()
  for (const [groupKey, currentGroup] of currentGroups) {
    const oldGroup = oldNodes.filter((old) => `${old.kind}:${old.shapeFingerprint}:${old.values.text}:${old.values.linkHref}:${old.values.imageSrc}` === groupKey)
    if (currentGroup.length <= 1 && oldGroup.length <= 1) continue
    if (currentGroup.length === oldGroup.length
      && currentGroup.every((node) => oldGroup.some((old) => old.bindingKey === proposedKeys.get(node)))) continue
    for (const node of currentGroup) ambiguousNodes.add(node)
    const oldKey = oldGroup[0]?.bindingKey || currentGroup[0]?.explicitKey || proposedKeys.get(currentGroup[0])
    conflicts.push({
      code: 'ambiguous_identity',
      bindingKey: oldKey,
      message: 'Repeated code elements cannot be associated safely after their count or order changed. Add unique data-cms-key values to those elements.',
    })
  }

  occurrences.clear()

  for (const node of nodes) {
    if (ambiguousNodes.has(node)) continue
    const currentValues = valuesFor(node)
    let match = null
    let bindingKey = ''
    let collision = false
    const explicit = String(node.explicitKey || '')
    if (explicit) {
      const explicitCandidates = nodes.filter((entry) => String(entry.explicitKey || '') === explicit)
      if (explicitCandidates.length > 1) collision = true
      match = uniqueMatches(oldNodes, (old) => !used.has(old.bindingKey) && old.bindingKey === explicit)
        || uniqueMatches(oldNodes, (old) => !used.has(old.bindingKey) && old.explicitKey === explicit)
      bindingKey = explicit
    }

    const proposedKey = proposedKeys.get(node)
    if (!match && !collision) {
      match = oldNodes.find((old) => !used.has(old.bindingKey) && old.bindingKey === proposedKey) || null
    }
    if (!match && !collision) {
      match = uniqueMatches(oldNodes, (old) => !used.has(old.bindingKey)
        && old.kind === node.kind
        && old.values.text === currentValues.text
        && old.values.linkHref === currentValues.linkHref
        && old.values.imageSrc === currentValues.imageSrc)
    }
    if (!match && !collision) {
      const sameShape = oldNodes.filter((old) => !used.has(old.bindingKey) && old.kind === node.kind && old.shapeFingerprint === node.shapeFingerprint)
      if (sameShape.length === 1) match = sameShape[0]
    }
    if (!match && !collision) {
      const changedKind = oldNodes.filter((old) => !used.has(old.bindingKey) && old.kind !== node.kind && old.shapeFingerprint.replace(/^(text|link|image):/, '') === node.shapeFingerprint.replace(/^(text|link|image):/, ''))
      if (changedKind.length === 1) match = changedKind[0]
    }
    if (match?.kind !== undefined && match.kind !== node.kind) {
      conflicts.push({
        code: 'kind_changed',
        bindingKey: match.bindingKey,
        message: `Content changed from ${match.kind} to ${node.kind}. Review it before publishing.`,
      })
      match = null
    }

    const occurrenceKey = `${node.kind}:${node.shapeFingerprint}:${currentValues.text}:${currentValues.linkHref}:${currentValues.imageSrc}`
    const occurrence = occurrences.get(occurrenceKey) || 0
    occurrences.set(occurrenceKey, occurrence + 1)
    bindingKey = match?.bindingKey || bindingKey || proposedKey
    if (collision) {
      conflicts.push({
        code: 'duplicate_binding',
        bindingKey,
        message: `Duplicate visual binding "${bindingKey}". Add a unique data-cms-key or resolve the duplicate markup.`,
      })
      continue
    }
    if (match) used.add(match.bindingKey)
    const previous = oldItems.get(String(match?.bindingKey || ''))
    reconciledItems.push(itemFor(node, bindingKey, previous, match))
    const contractNode = {
      bindingKey,
      explicitKey: explicit,
      kind: node.kind,
      tag: node.tagName || '',
      css: node.css || {},
      shapeFingerprint: node.shapeFingerprint,
      editableHref: node.kind === 'link' ? node.editableHref : undefined,
      lockedHref: node.kind === 'link' ? node.lockedHref : undefined,
      values: currentValues,
    }
    reconciledNodes.push(contractNode)
    bindings.push({ node, bindingKey, blocked: false })
  }

  for (const old of oldNodes) {
    if (used.has(old.bindingKey)) continue
    const orphan = oldItems.get(old.bindingKey)
    if (orphan) {
      conflicts.push({
        code: 'removed_node',
        bindingKey: old.bindingKey,
        message: 'The code element is no longer rendered. Existing CMS content was retained and is not applied.',
      })
      reconciledItems.push({ ...orphan, sortOrder: Number(orphan.sortOrder ?? reconciledItems.length) })
    }
  }

  return {
    values: {
      visualContractVersion: VISUAL_CONTRACT_VERSION,
      visualContract: { version: VISUAL_CONTRACT_VERSION, nodes: reconciledNodes },
      items: reconciledItems,
    },
    bindings,
    conflicts,
  }
}

export function visualContractRecord(record, currentValues) {
  const result = reconcileVisualContract(currentValues?.visualNodes, record)
  return {
    record: {
      ...record,
      ...result.values,
    },
    conflicts: result.conflicts,
  }
}

export function applyVisualContract(nodes, record) {
  const reconciled = reconcileVisualContract(nodes, record)
  const byKey = new Map(reconciled.values.items.map((item) => [item.label, item]))
  const blocked = new Set(reconciled.conflicts.map((conflict) => conflict.bindingKey))
  let applied = 0
  for (const binding of reconciled.bindings) {
    const node = binding.node
    const currentKeyValue = binding.bindingKey
    if (!node) continue
    if (!currentKeyValue || blocked.has(currentKeyValue)) continue
    const item = byKey.get(currentKeyValue)
    if (!item) continue
    if (node.kind === 'image') {
      if (item.image) node.applyImage?.(item.image)
      if (item.text?.trim()) node.target?.setAttribute?.('alt', item.text.trim())
      applied += 1
      continue
    }
    if (item.text?.trim()) node.applyText?.(item.text)
    if (node.kind === 'link' && item.linkHref?.trim()) node.applyHref?.(item.linkHref.trim())
    applied += 1
  }
  return { applied, conflicts: reconciled.conflicts }
}
