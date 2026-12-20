export const CMS_ADMIN_ORIGIN = 'https://cms.aheadterra.com'

export function cmsPostEditorUrl(id = '') {
  return `${CMS_ADMIN_ORIGIN}/admin/collections/posts${id ? `/${encodeURIComponent(id)}` : '/create'}`
}

export function normalizeAdminPost(post) {
  if (!post || typeof post !== 'object') return null
  return {
    id: String(post.id || ''),
    title: String(post.title || 'Untitled post'),
    slug: String(post.slug || ''),
    status: post.status === 'published' ? 'published' : 'draft',
    language: post.language === 'hi' ? 'hi' : 'en',
    author: String(post.author?.displayName || 'AheadTerra'),
    categories: (post.categories || []).map((item) => ({
      name: String(item?.name || ''),
      slug: String(item?.slug || ''),
    })),
    tags: (post.tags || []).map((item) => String(item?.name || '')).filter(Boolean),
    excerpt: String(post.excerpt || ''),
    publishedAt: post.publishedAt || null,
    scheduledAt: post.scheduledAt || null,
    updatedAt: post.updatedAt || null,
    featuredImage: post.featuredImage && typeof post.featuredImage === 'object'
      ? {
          id: String(post.featuredImage.id || ''),
          altText: String(post.featuredImage.altText || ''),
          url: String(post.featuredImage.url || post.featuredImage.sizes?.thumbnail?.url || ''),
        }
      : null,
    commentsEnabled: post?.readerFeatures?.commentsEnabled === true,
    whatsappContactEnabled: post?.readerFeatures?.whatsappContactEnabled === true,
  }
}

export function postAdminFilters(searchParams) {
  const params = new URLSearchParams()
  params.set('depth', '2')
  params.set('limit', '50')
  params.set('page', String(Math.max(1, Number.parseInt(String(searchParams.get('page') || '1'), 10) || 1)))
  params.set('sort', '-updatedAt')
  const search = String(searchParams.get('search') || '').trim().slice(0, 100)
  const status = String(searchParams.get('status') || '')
  const category = String(searchParams.get('category') || '').trim().slice(0, 80)
  const author = String(searchParams.get('author') || '').trim().slice(0, 120)
  const language = String(searchParams.get('language') || '')
  if (status === 'published' || status === 'draft' || status === 'scheduled') {
    if (status === 'scheduled') {
      params.set('where[status][equals]', 'draft')
      params.set('where[scheduledAt][greater_than]', new Date().toISOString())
    } else {
      params.set('where[status][equals]', status)
    }
  }
  if (language === 'en' || language === 'hi') params.set('where[language][equals]', language)
  if (category) params.set('where[categories.slug][equals]', category)
  if (author) params.set('where[author.displayName][equals]', author)
  if (search) {
    params.set('where[or][0][title][contains]', search)
    params.set('where[or][1][excerpt][contains]', search)
  }
  return params
}

export function postAdminFacetFilters() {
  return new URLSearchParams({
    depth: '0',
    limit: '100',
    page: '1',
    sort: 'title',
    pagination: 'false',
  })
}
