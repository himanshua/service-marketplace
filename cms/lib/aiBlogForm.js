export function normalizeAiBlogFormSlug(value) {
  const normalized = String(value || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
  if (normalized) return normalized
  const source = String(value || '')
  let hash = 2166136261
  for (const character of source) {
    hash ^= character.charCodeAt(0)
    hash = Math.imul(hash, 16777619)
  }
  return source ? `ai-${(hash >>> 0).toString(36)}` : ''
}

function textNode(text) {
  return { type: 'text', text: String(text || ''), detail: 0, format: 0, mode: 'normal', style: '', version: 1 }
}

export function aiDraftLexicalContent(draft) {
  const children = []
  for (const section of draft?.sections || []) {
    if (section.heading) {
      children.push({ type: 'heading', tag: 'h2', children: [textNode(section.heading)], direction: null, format: '', indent: 0, version: 1 })
    }
    for (const paragraph of section.paragraphs || []) {
      children.push({ type: 'paragraph', children: [textNode(paragraph)], direction: null, format: '', indent: 0, version: 1 })
    }
    if (section.bullets?.length) {
      children.push({
        type: 'list',
        listType: 'bullet',
        tag: 'ul',
        start: 1,
        children: section.bullets.map((item, index) => ({
          type: 'listitem',
          value: index + 1,
          children: [textNode(item)],
          direction: null,
          format: '',
          indent: 0,
          version: 1,
        })),
        direction: null,
        format: '',
        indent: 0,
        version: 1,
      })
    }
    if (section.quote) {
      children.push({ type: 'quote', children: [textNode(section.quote)], direction: null, format: '', indent: 0, version: 1 })
    }
  }
  return { root: { type: 'root', children, direction: null, format: '', indent: 0, version: 1 } }
}

export function mergeAiDraftIntoPostForm(current, generated, {
  generationId = '',
  model = '',
  siteKey = '',
  replaceExisting = false,
  selectedImage = '',
} = {}) {
  const draft = generated?.draft
  if (!draft) throw Object.assign(new Error('Generate a complete article draft first.'), { code: 'invalid_draft' })
  const next = { ...(current || {}) }
  const fill = (field, value) => {
    if (value == null || value === '') return
    if (replaceExisting || !next[field] || (Array.isArray(next[field]) && !next[field].length)) next[field] = value
  }
  const title = String(draft.title || '').trim()
  fill('siteKey', siteKey)
  fill('language', draft.language === 'hi' ? 'hi' : 'en')
  fill('title', title)
  fill('slug', normalizeAiBlogFormSlug(title))
  fill('excerpt', String(draft.excerpt || '').trim())
  fill('content', aiDraftLexicalContent(draft))

  const categories = (draft.categories || []).map((name, index) => ({
    name: String(name || '').trim(),
    slug: normalizeAiBlogFormSlug(name) || `category-${index + 1}`,
  })).filter((item) => item.name && item.slug).slice(0, 8)
  const tags = (draft.tags || []).map((name) => ({ name: String(name || '').trim() })).filter((item) => item.name).slice(0, 20)
  fill('categories', categories)
  fill('tags', tags)

  const existingAuthor = next.author && typeof next.author === 'object' ? next.author : {}
  if (replaceExisting || !existingAuthor.displayName) {
    next.author = {
      ...existingAuthor,
      displayName: String(draft.author?.displayName || existingAuthor.displayName || 'AheadTerra').trim(),
      bio: String(draft.author?.bio || existingAuthor.bio || '').trim(),
    }
  }
  const existingSeo = next.seo && typeof next.seo === 'object' ? next.seo : {}
  next.seo = {
    ...existingSeo,
    ...(replaceExisting || !existingSeo.metaTitle ? { metaTitle: String(draft.seo?.metaTitle || '') } : {}),
    ...(replaceExisting || !existingSeo.metaDescription ? { metaDescription: String(draft.seo?.metaDescription || '') } : {}),
    ...(replaceExisting || !existingSeo.keywords ? { keywords: String(draft.seo?.keywords || '') } : {}),
    ...(selectedImage && !existingSeo.openGraphImage ? { openGraphImage: selectedImage } : {}),
  }
  if (!next.featuredImage && selectedImage) next.featuredImage = selectedImage
  if (!next.status) next.status = 'draft'
  next.aiMetadata = {
    ...(next.aiMetadata || {}),
    generatedByAI: true,
    generationId: String(generationId || ''),
    model: String(model || ''),
    requiresReview: true,
    reviewApproved: false,
    reviewedAt: null,
    reviewedById: null,
    reviewedByEmail: null,
  }
  return next
}
