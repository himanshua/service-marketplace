import { getCmsServerEndpoints } from './cmsEndpoints.js'
import { getWebsiteContentImage } from './websiteContent.js'

const CMS_ORIGIN = getCmsServerEndpoints().origin
const POSTS_API = `${CMS_ORIGIN}/api/posts`
const BLOG_PREVIEW_API = `${CMS_ORIGIN}/api/blog-preview`

export function blogPublished(post, now = Date.now()) {
  return post?.siteKey === 'aheadterra'
    && post?.status === 'published'
    && post?.publishedAt
    && new Date(post.publishedAt).getTime() <= now
}
function normalizePost(post) {
  if (!post || typeof post !== 'object') return null
  return {
    ...post,
    slug: String(post.slug || '').trim(),
    featuredImageUrl: getWebsiteContentImage({ image: post.featuredImage }, ''),
    author: {
      ...post.author,
      identityId: undefined,
      identityEmail: undefined,
      avatarUrl: getWebsiteContentImage({ image: post.author?.avatar }, ''),
    },
  }
}

function postQuery({ limit = 9, page = 1, search = '', category = '', sort = '-publishedAt' } = {}) {
  const params = new URLSearchParams()
  params.set('depth', '2')
  params.set('limit', String(Math.max(1, Math.min(100, Number(limit) || 9))))
  params.set('page', String(Math.max(1, Number(page) || 1)))
  params.set('pagination', 'true')
  params.set('sort', sort)
  params.set('where[siteKey][equals]', 'aheadterra')
  params.set('where[status][equals]', 'published')
  params.set('where[publishedAt][less_than_equal]', new Date().toISOString())
  if (category) params.set('where[categories.slug][equals]', category)
  if (search) {
    params.set('where[or][0][title][contains]', search)
    params.set('where[or][1][excerpt][contains]', search)
    params.set('where[or][2][tags.name][contains]', search)
  }
  return params
}

export async function fetchBlogPosts(options = {}, fetchImpl = globalThis.fetch) {
  const response = await fetchImpl(`${POSTS_API}?${postQuery(options).toString()}`, {
    headers: { Accept: 'application/json' },
    cache: 'no-store',
  }).catch(() => null)
  if (!response?.ok) return { docs: [], page: 1, totalPages: 0, totalDocs: 0, hasNextPage: false, hasPrevPage: false }
  const result = await response.json().catch(() => null)
  if (!result || !Array.isArray(result.docs)) return { docs: [], page: 1, totalPages: 0, totalDocs: 0, hasNextPage: false, hasPrevPage: false }
  return {
    ...result,
    docs: result.docs.filter((post) => blogPublished(post)).map(normalizePost).filter(Boolean),
  }
}

export async function fetchBlogPost(slug, fetchImpl = globalThis.fetch) {
  const params = new URLSearchParams()
  params.set('depth', '2')
  params.set('limit', '1')
  params.set('where[siteKey][equals]', 'aheadterra')
  params.set('where[slug][equals]', String(slug || ''))
  params.set('where[status][equals]', 'published')
  params.set('where[publishedAt][less_than_equal]', new Date().toISOString())
  const response = await fetchImpl(`${POSTS_API}?${params.toString()}`, {
    headers: { Accept: 'application/json' },
    cache: 'no-store',
  }).catch(() => null)
  if (!response?.ok) return null
  const result = await response.json().catch(() => null)
  return blogPublished(result?.docs?.[0]) ? normalizePost(result.docs[0]) : null
}

export async function fetchBlogPreview(slug, token, fetchImpl = globalThis.fetch) {
  if (!slug || !token) return null
  const params = new URLSearchParams({ slug, token })
  const response = await fetchImpl(`${BLOG_PREVIEW_API}?${params.toString()}`, {
    headers: { Accept: 'application/json' },
    cache: 'no-store',
  }).catch(() => null)
  if (!response?.ok) return null
  const result = await response.json().catch(() => null)
  return result?.ok && result?.post?.slug === slug ? normalizePost(result.post) : null
}

export async function fetchBlogCategories(fetchImpl = globalThis.fetch) {
  const result = await fetchBlogPosts({ limit: 100, page: 1 }, fetchImpl)
  const categories = new Map()
  for (const post of result.docs) {
    for (const category of post?.categories || []) {
      if (category?.slug && category?.name) categories.set(category.slug, category)
    }
  }
  return Array.from(categories.values()).sort((a, b) => a.name.localeCompare(b.name))
}

export async function fetchRelatedBlogPosts(post, limit = 3, fetchImpl = globalThis.fetch) {
  if (!post) return []
  const category = post.categories?.[0]?.slug || ''
  const candidates = await fetchBlogPosts({ limit: 12, page: 1, category }, fetchImpl)
  const sameTag = new Set((post.tags || []).map((tag) => tag?.name).filter(Boolean))
  return candidates.docs
    .filter((candidate) => candidate.id !== post.id)
    .sort((a, b) => {
      const aTags = (a.tags || []).filter((tag) => sameTag.has(tag?.name)).length
      const bTags = (b.tags || []).filter((tag) => sameTag.has(tag?.name)).length
      return bTags - aTags
    })
    .slice(0, limit)
}

export function blogCanonicalUrl(postOrPath) {
  if (typeof postOrPath === 'object' && postOrPath?.canonicalUrl) {
    try {
      const candidate = new URL(postOrPath.canonicalUrl)
      if (candidate.protocol === 'https:' && candidate.hostname === 'aheadterra.com') return candidate.toString()
    } catch {
      return `https://aheadterra.com/blog/${encodeURIComponent(postOrPath.slug || '')}`
    }
  }
  const path = typeof postOrPath === 'string'
    ? postOrPath
    : `/blog/${encodeURIComponent(postOrPath?.slug || '')}`
  return new URL(path, 'https://aheadterra.com').toString()
}
