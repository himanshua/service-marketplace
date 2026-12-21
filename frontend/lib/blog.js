import { getCmsServerEndpoints } from './cmsEndpoints.js'
import { getWebsiteContentImage } from './websiteContent.js'
import { lexicalContentToPlainText } from './lexicalContent.js'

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
  const embeddedVideos = (post.videoEmbeds || [])
    .map((embed) => {
      const asset = embed?.video && typeof embed.video === 'object' ? embed.video : null
      if (!asset) return null
      return {
        id: String(asset.id || ''),
        videoId: String(asset.id || ''),
        jobId: String(asset.sourceJob?.id || asset.sourceJob || ''),
        title: String(embed.title || asset.title || 'AheadTerra video'),
        url: String(asset.url || ''),
        thumbnailUrl: String(asset.thumbnailUrl || ''),
        durationSeconds: Number(asset.durationSeconds) || undefined,
        publishedAt: asset.publishedAt || post.publishedAt,
        placement: embed.placement || 'after-introduction',
      }
    })
    .filter((video) => video && /^https:\/\/media\.aheadterra\.com\//.test(video.url))
  const legacyVideos = Array.isArray(post.videos)
    ? post.videos
      .filter((video) => typeof video?.url === 'string' && /^https:\/\/media\.aheadterra\.com\//.test(video.url))
      .map((video) => ({
        ...video,
        id: String(video.videoId || video.id || ''),
        placement: 'after-introduction',
      }))
    : []
  return {
    ...post,
    videos: Array.from(new Map([...legacyVideos, ...embeddedVideos].map((video) => [
      video.assetId || video.videoId || video.id || video.url,
      video,
    ])).values()),
    slug: String(post.slug || '').trim(),
    readerFeatures: {
      commentsEnabled: post?.readerFeatures?.commentsEnabled === true,
      whatsappContactEnabled: post?.readerFeatures?.whatsappContactEnabled === true,
      whatsappContactNumber: post?.readerFeatures?.whatsappContactEnabled === true
        ? String(post?.readerFeatures?.whatsappContactNumber || '').replace(/\D/g, '')
        : '',
    },
    featuredImageUrl: getWebsiteContentImage({ image: post.featuredImage }, ''),
    author: {
      ...post.author,
      identityId: undefined,
      identityEmail: undefined,
      avatarUrl: getWebsiteContentImage({ image: post.author?.avatar }, ''),
    },
  }
}

function postQuery({ limit = 9, page = 1, search = '', category = '', tag = '', author = '', sort = '-publishedAt', from = '', to = '' } = {}) {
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
  if (tag) params.set('where[tags.name][equals]', tag)
  if (author) params.set('where[author.displayName][equals]', author)
  if (from) params.set('where[publishedAt][greater_than_equal]', from)
  if (to) params.set('where[publishedAt][less_than]', to)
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

export async function fetchAdjacentBlogPosts(post, fetchImpl = globalThis.fetch) {
  if (!post?.publishedAt) return { previous: null, next: null }
  const candidates = await fetchBlogPosts({ limit: 100, page: 1, sort: '-publishedAt' }, fetchImpl)
  const index = candidates.docs.findIndex((candidate) => candidate.id === post.id || candidate.slug === post.slug)
  if (index < 0) return { previous: null, next: null }
  return {
    previous: candidates.docs[index + 1] || null,
    next: candidates.docs[index - 1] || null,
  }
}

export async function fetchBlogArchive(options = {}, fetchImpl = globalThis.fetch) {
  const requestedPage = Math.max(1, Number(options.page) || 1)
  const requestedLimit = Math.max(1, Math.min(50, Number(options.limit) || 12))
  const normalizedSearch = String(options.search || '').trim().toLocaleLowerCase()
  const allDocs = []
  const pageSize = 100
  let page = 1
  let totalPages = 1
  do {
    const result = await fetchBlogPosts({
      ...options,
      search: '',
      limit: pageSize,
      page,
      sort: '-publishedAt',
    }, fetchImpl)
    allDocs.push(...result.docs)
    totalPages = Number(result.totalPages || 1)
    page += 1
  } while (page <= totalPages && page <= 20)

  const filtered = normalizedSearch
    ? allDocs.filter((post) => [
        post.title,
        post.excerpt,
        ...(post.tags || []).map((item) => item.name),
        lexicalContentToPlainText(post.content),
      ].join(' ').toLocaleLowerCase().includes(normalizedSearch))
    : allDocs
  const unique = Array.from(new Map(filtered.map((post) => [post.id || post.slug, post])).values())
  const archiveTotalPages = Math.max(1, Math.ceil(unique.length / requestedLimit))
  const currentPage = Math.min(requestedPage, archiveTotalPages)
  const categories = Array.from(new Map(unique.flatMap((post) => post.categories || []).map((item) => [item.slug, item])).values())
    .sort((a, b) => a.name.localeCompare(b.name))
  const tags = Array.from(new Set(unique.flatMap((post) => (post.tags || []).map((item) => item.name)))).sort()
  const authors = Array.from(new Set(unique.map((post) => post.author?.displayName).filter(Boolean))).sort()
  const months = Array.from(new Set(unique.map((post) => String(post.publishedAt || '').slice(0, 7)).filter(Boolean))).sort().reverse()
  return {
    docs: unique.slice((currentPage - 1) * requestedLimit, currentPage * requestedLimit),
    page: currentPage,
    totalPages: archiveTotalPages,
    totalDocs: unique.length,
    hasPrevPage: currentPage > 1,
    hasNextPage: currentPage < archiveTotalPages,
    categories,
    tags,
    authors,
    months,
  }
}

export function archiveDateRange(year = '', month = '') {
  if (!/^\d{4}$/.test(String(year))) return {}
  const normalizedMonth = /^\d{1,2}$/.test(String(month)) ? Number(month) : 0
  if (normalizedMonth) {
    const start = new Date(Date.UTC(Number(year), normalizedMonth - 1, 1))
    const end = new Date(Date.UTC(Number(year), normalizedMonth, 1))
    return { from: start.toISOString(), to: end.toISOString() }
  }
  const start = new Date(Date.UTC(Number(year), 0, 1))
  const end = new Date(Date.UTC(Number(year) + 1, 0, 1))
  return { from: start.toISOString(), to: end.toISOString() }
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
