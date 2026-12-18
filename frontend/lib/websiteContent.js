import { getCmsServerEndpoints } from './cmsEndpoints.js'
import { addMediaCacheBust, normalizePublicMediaUrl as normalizeEditorMediaUrl } from './repeatableItemImage.js'

export const WEBSITE_CONTENT_API = getCmsServerEndpoints().websiteContent

export function buildWebsiteContentQuery({ siteKey, pageKey, sectionKey, limit = 100, page = 1 }) {
  const params = new URLSearchParams()
  params.set('depth', '2')
  params.set('limit', String(limit > 0 && limit <= 100 ? limit : 100))
  params.set('page', String(page > 0 ? page : 1))
  params.set('pagination', 'true')
  params.set('sort', 'sortOrder')
  params.set('where[visible][equals]', 'true')
  params.set('where[status][equals]', 'published')

  if (siteKey) params.set('where[siteKey][in]', String(siteKey))
  if (pageKey) params.set('where[pageKey][equals]', String(pageKey))
  if (sectionKey) params.set('where[sectionKey][equals]', String(sectionKey))

  return `${WEBSITE_CONTENT_API}?${params.toString()}`
}

export async function fetchWebsiteContent({ siteKey, pageKey, sectionKey, fetchImpl, revalidate = 300 }) {
  if (!siteKey || !pageKey) return []

  if (typeof window !== 'undefined' && !fetchImpl) {
    throw new Error('WebsiteContent must be fetched on the server.')
  }

  const fetchFunction = fetchImpl || globalThis.fetch
  if (typeof fetchFunction !== 'function') return []

  const response = await fetchFunction(buildWebsiteContentQuery({ siteKey, pageKey, sectionKey }), {
    method: 'GET',
    headers: { Accept: 'application/json' },
    next: { revalidate },
  }).catch(() => null)

  if (!response?.ok) return []

  const payload = await response.json().catch(() => null)
  if (!Array.isArray(payload?.docs)) return []

  return payload.docs.filter((entry) =>
    entry?.visible !== false
    && entry?.status !== 'draft'
    && (!entry?.scheduledAt || new Date(entry.scheduledAt).getTime() <= Date.now())
    && entry?.siteKey === siteKey
    && entry?.pageKey === pageKey
    && (!sectionKey || entry?.sectionKey === sectionKey)
  )
}

export async function fetchWebsiteSection({ siteKey, pageKey, sectionKey, fetchImpl, revalidate = 300 }) {
  const entries = await fetchWebsiteContent({ siteKey, pageKey, sectionKey, fetchImpl, revalidate })
  return entries.sort((a, b) => Number(a?.sortOrder || 0) - Number(b?.sortOrder || 0))[0] || null
}

export function normalizePublicMediaUrl(value) {
  if (typeof value !== 'string') return ''
  const trimmed = value.trim()
  if (!trimmed || trimmed !== value) return ''

  try {
    const url = trimmed.startsWith('/') ? new URL(trimmed, 'https://cms.aheadterra.com') : new URL(trimmed)

    if (/^https:\/\/[^/]+\.r2\.cloudflarestorage\.com\/aheadterra-media\/aheadterra\/media\/public(?:\/|$)/i.test(trimmed)) {
      const marker = '/aheadterra/media/public/'
      const markerIndex = url.pathname.indexOf(marker)
      if (markerIndex < 0) return ''
      const relativePath = url.pathname.slice(markerIndex + marker.length)
      if (!relativePath || relativePath.includes('//') || /%(?:2f|5c|252f|255c)/i.test(relativePath)) return ''
      const publicPath = relativePath.split('/').map((segment) => encodeURIComponent(decodeURIComponent(segment))).join('/')
      return `https://media.aheadterra.com/aheadterra/media/public/${publicPath}`
    }

    if (url.origin === 'https://media.aheadterra.com') {
      if (url.search || url.hash) return ''
      const publicPrefix = 'aheadterra/media/public/'
      let publicPath = decodeURIComponent(url.pathname).replace(/^\/+/, '').replace(/^(?:aheadterra\/media\/public\/)+/i, '')
      if (!publicPath || publicPath.includes('//') || /%(?:2f|5c|252f|255c)/i.test(publicPath)) return ''
      publicPath = publicPath.split('/').map((segment) => encodeURIComponent(decodeURIComponent(segment))).join('/')
      return `https://media.aheadterra.com/${publicPrefix}${publicPath}`
    }

    if (url.origin === 'https://cms.aheadterra.com' || url.origin === 'http://localhost:3100') {
      if (url.search || url.hash) return ''
      if (!url.pathname.startsWith('/api/public-media/file/')) return ''
      const filename = decodeURIComponent(url.pathname.slice('/api/public-media/file/'.length))
      if (!filename || filename.includes('/') || filename.includes('\\') || /^(?:\.\.?)/.test(filename)) return ''
      return url.origin === 'http://localhost:3100'
        ? url.toString()
        : `https://media.aheadterra.com/aheadterra/media/public/${encodeURIComponent(filename)}`
    }
  } catch (_error) {
    return ''
  }

  return ''
}

export function getWebsiteContentImage(entry, fallbackSrc = '') {
  const image = entry?.image
  const candidate = typeof image === 'object' && image?.url ? image : null

  if (!candidate?.url || !candidate?.mimeType) return fallbackSrc
  if (!/^image\/(jpeg|png|webp|avif)$/.test(String(candidate.mimeType).toLowerCase())) return fallbackSrc

  try {
    const url = candidate.url.startsWith('/')
      ? new URL(candidate.url, 'https://cms.aheadterra.com')
      : new URL(candidate.url)
    if (url.origin === 'https://cms.aheadterra.com' || url.origin === 'http://localhost:3100') {
      if (url.search || url.hash) return fallbackSrc
      if (!url.pathname.startsWith('/api/public-media/file/')) return fallbackSrc
      if (url.pathname.includes('//') || /%(?:2f|5c)/i.test(url.pathname)) return fallbackSrc
      return url.toString()
    }
    if (/^https:\/\/[^/]+\.r2\.cloudflarestorage\.com\/aheadterra-media\/aheadterra\/media\/public\//i.test(candidate.url)) {
      return normalizePublicMediaUrl(candidate.url) || fallbackSrc
    }
    if (url.origin === 'https://media.aheadterra.com') {
      return normalizeEditorMediaUrl(candidate.url) || fallbackSrc
    }
    if (url.search || url.hash) return fallbackSrc
    if (!url.pathname.startsWith('/api/public-media/file/')) return fallbackSrc
    if (url.pathname.includes('//') || /%(?:2f|5c)/i.test(url.pathname)) return fallbackSrc
    return url.toString()
  } catch (_error) {
    return fallbackSrc
  }
}

export function resolveCmsPrintCatalog(products, catalogEntry) {
  if (!Array.isArray(products)) return []
  const items = Array.isArray(catalogEntry?.items) ? catalogEntry.items : []

  const byLink = new Map()
  const byLabel = new Map()
  for (const item of items) {
    if (typeof item?.linkHref === 'string' && item.linkHref.trim()) byLink.set(item.linkHref.trim(), item)
    if (typeof item?.label === 'string' && item.label.trim()) byLabel.set(item.label.trim().toLowerCase(), item)
  }

  return products.map((product) => {
    const expectedLink = `/print/${product.slug}`
    const cmsItem = byLink.get(expectedLink) || byLabel.get(String(product.name || '').trim().toLowerCase())
    const imageUrl = getWebsiteContentImage({ image: cmsItem?.image }, '')
    const canonicalImageUrl = normalizeEditorMediaUrl(imageUrl) || imageUrl
    return {
      ...product,
      cmsName: typeof cmsItem?.label === 'string' && cmsItem.label.trim() ? cmsItem.label : product.name,
      cmsDescription: typeof cmsItem?.text === 'string' && cmsItem.text.trim() ? cmsItem.text : product.description,
      cmsPreviewHref: typeof cmsItem?.linkHref === 'string' && cmsItem.linkHref.trim() ? cmsItem.linkHref : expectedLink,
      cmsImageUrl: imageUrl || product.image,
      cmsMediaImageUrl: canonicalImageUrl
        ? addMediaCacheBust(canonicalImageUrl, cmsItem?.image?.updatedAt || cmsItem?.image?.id)
        : '',
    }
  })
}

export function resolvePrintDetailImage({ customImageUrl, catalogImageUrl, gallery, hero, fallbackImage, preserveLegacyHero = false }) {
  return customImageUrl
    || (preserveLegacyHero ? getWebsiteContentImage(hero, '') : '')
    || catalogImageUrl
    || getWebsiteContentImage(hero, '')
    || getWebsiteContentImage(gallery, '')
    || fallbackImage
}

export function serializeCmsJsonLd(value) {
  return JSON.stringify(value).replace(/</g, '\\u003c')
}
