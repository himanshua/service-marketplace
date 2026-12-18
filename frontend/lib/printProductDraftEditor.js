function relationId(value) {
  if (typeof value === "string") return value
  if (value && typeof value === "object") return String(value.id || value._id || "") || null
  return null
}

export function printDraftValues(base, draftSnapshot = null) {
  const value = JSON.parse(JSON.stringify(draftSnapshot || base))
  if (Object.hasOwn(value, "image")) value.image = relationId(value.image)
  value._detailSections = Object.fromEntries(Object.entries(value._detailSections || {}).map(([key, section]) => {
    if (!section) return [key, null]
    const next = { ...section }
    if (Object.hasOwn(next, "image")) next.image = relationId(next.image)
    if (Array.isArray(next.items)) next.items = next.items.map((item) => Object.hasOwn(item, "image") ? { ...item, image: relationId(item.image) } : item)
    return [key, next]
  }))
  return value
}

export function printDraftChanges(_base, values) {
  return JSON.parse(JSON.stringify(values))
}

export function printDraftSectionValue(section, field, value, identity, sectionKey) {
  const next = section ? { ...section } : {
    siteKey: identity.siteKey,
    pageKey: identity.pageKey,
    sectionKey,
  }
  if (value === undefined) delete next[field]
  else next[field] = value
  return next
}
