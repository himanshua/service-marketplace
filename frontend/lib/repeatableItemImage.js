export function resolveRepeatableItemImageId(imageValue) {
  if (imageValue == null || imageValue === '') return ''

  if (typeof imageValue === 'string') {
    const trimmed = imageValue.trim()
    if (!trimmed) return ''

    if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
      try {
        return resolveRepeatableItemImageId(JSON.parse(trimmed))
      } catch (_error) {
        return trimmed
      }
    }

    return trimmed
  }

  if (typeof imageValue === 'number') return String(imageValue)

  if (Array.isArray(imageValue)) {
    return resolveRepeatableItemImageId(imageValue[0])
  }

  if (typeof imageValue === 'object') {
    for (const key of ['id', '_id', 'value', 'filename', 'url', 'relationTo', 'doc', 'document']) {
      if (key === 'relationTo') continue
      const resolved = resolveRepeatableItemImageId(imageValue[key])
      if (resolved) return resolved
    }
  }

  return ''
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
      if (!relativePath || relativePath.includes('//')) return ''
      const publicPath = relativePath.split('/').map((segment) => encodeURIComponent(decodeURIComponent(segment))).join('/')
      return `https://media.aheadterra.com/aheadterra/media/public/${publicPath}`
    }

    if (url.origin === 'https://media.aheadterra.com') {
      if (url.hash || [...url.searchParams.keys()].some((key) => key !== '_cms')) return ''
      const publicPrefix = 'aheadterra/media/public/'
      let publicPath = decodeURIComponent(url.pathname).replace(/^\/+/, '').replace(/^(?:aheadterra\/media\/public\/)+/i, '')
      if (!publicPath || publicPath.includes('//') || /%(?:2f|5c|252f|255c)/i.test(publicPath)) return ''
      publicPath = publicPath.split('/').map((segment) => encodeURIComponent(decodeURIComponent(segment))).join('/')
      return `https://media.aheadterra.com/${publicPrefix}${publicPath}`
    }
    if (url.origin === 'http://localhost:3100') return url.toString()
    if (url.origin === 'https://cms.aheadterra.com' && url.pathname.startsWith('/api/public-media/file/')) {
      const filename = decodeURIComponent(url.pathname.slice('/api/public-media/file/'.length))
      if (!filename || filename.includes('/') || filename.includes('\\')) return ''
      return `https://media.aheadterra.com/aheadterra/media/public/${encodeURIComponent(filename)}`
    }
  } catch (_error) {
    return ''
  }

  return ''
}

export function addMediaCacheBust(url, cacheKey = '') {
  if (typeof url !== 'string' || !url.trim()) return ''
  const trimKey = String(cacheKey || '').trim()
  if (!trimKey) return url
  try {
    const parsed = new URL(url, 'https://aheadterra.com')
    parsed.searchParams.set('_cms', trimKey)
    if (url.startsWith('/')) return `${parsed.pathname}${parsed.search}${parsed.hash}`
    return parsed.toString()
  } catch (_error) {
    return url
  }
}

export function mergeSavedRepeatableItems(savedItems, submittedItems) {
  const submitted = Array.isArray(submittedItems) ? submittedItems : []
  const saved = Array.isArray(savedItems) ? savedItems : []
  return submitted.map((item, index) => {
    const linkHref = typeof item?.linkHref === 'string' ? item.linkHref : ''
    const label = typeof item?.label === 'string' ? item.label.trim().toLowerCase() : ''
    const matched = saved.find((savedItem) => {
      if (!savedItem || typeof savedItem !== 'object') return false
      if (linkHref && savedItem.linkHref === linkHref) return true
      return Boolean(label && typeof savedItem.label === 'string' && savedItem.label.trim().toLowerCase() === label)
    }) || saved[index]
    return matched && typeof matched === 'object'
      ? { ...item, ...matched, image: item.image }
      : item
  })
}

export function getLegacyRepeatableItemImage(item) {
  if (!item || typeof item !== 'object') return null
  for (const key of ['imageUrl', 'imageURL', 'imageSrc', 'thumbnailUrl', 'thumbnailURL', 'mediaUrl', 'mediaURL', 'filename', 'src']) {
    const value = item[key]
    if (typeof value === 'string' && value.trim()) return value.trim()
  }
  return null
}

export function serializeRepeatableItemImages(items) {
  if (!Array.isArray(items)) return items
  return items.map((item) => {
    if (!item || typeof item !== 'object') return item
    if (item.image == null || item.image === '') {
      const legacyImage = getLegacyRepeatableItemImage(item)
      if (legacyImage) return item
      return { ...item, image: null }
    }
    if (typeof item.image === 'object') {
      const objectImage = item.image
      const imageId = objectImage?.id || objectImage?._id || objectImage?.value
      return imageId ? { ...item, image: String(imageId) } : item
    }
    const imageId = resolveRepeatableItemImageId(item.image)
    return imageId ? { ...item, image: imageId } : item
  })
}

export function resolveRepeatableItemImageUrl(item, mediaItems = [], legacyImageUrl = '') {
  if (!item || typeof item !== 'object') return ''

  const matched = findRepeatableItemMedia(item.image, mediaItems)
    || (item.image && typeof item.image === 'object' && typeof item.image.url === 'string' ? item.image : null)
  if (matched) {
    const matchedUrl = matched.url || matched.sizes?.tablet?.url || matched.sizes?.card?.url || matched.thumbnailURL || matched.sizes?.thumbnail?.url || ''
    return normalizePublicMediaUrl(matchedUrl) || matchedUrl
  }

  if (resolveRepeatableItemImageId(item.image)) return ''

  const legacy = getLegacyRepeatableItemImage(item) || String(legacyImageUrl || '').trim()
  if (!legacy) return ''

  const byFilenameOrUrl = findRepeatableItemMedia(legacy, mediaItems)
  if (byFilenameOrUrl) {
    const matchedUrl = byFilenameOrUrl.url || byFilenameOrUrl.sizes?.tablet?.url || byFilenameOrUrl.sizes?.card?.url || byFilenameOrUrl.thumbnailURL || byFilenameOrUrl.sizes?.thumbnail?.url || ''
    return normalizePublicMediaUrl(matchedUrl) || matchedUrl
  }

  if (/^https:\/\/cms\.aheadterra\.com\/api\/public-media\/file\//i.test(legacy)) return normalizePublicMediaUrl(legacy) || ''
  if (/^\/api\/public-media\/file\//i.test(legacy)) return `https://cms.aheadterra.com${legacy}`
  if (/^\/images\//i.test(legacy)) return legacy
  return ''
}

export function findRepeatableItemMedia(imageValue, mediaItems = []) {
  if (imageValue == null || imageValue === '') return null
  const imageId = resolveRepeatableItemImageId(imageValue)
  if (!imageId) return null

  return mediaItems.find((item) => {
    const itemId = resolveRepeatableItemImageId(item?.id ?? item?._id)
    if (itemId && itemId === imageId) return true

    if (typeof imageValue === 'object') {
      const filename = resolveRepeatableItemImageId(imageValue?.filename)
      const mediaUrl = resolveRepeatableItemImageId(imageValue?.url)
      if (filename && (item?.filename === filename || item?.url === filename)) return true
      if (mediaUrl && (item?.url === mediaUrl || item?.thumbnailURL === mediaUrl)) return true
    }

    if (typeof imageValue === 'string') {
      if (item?.filename === imageValue || item?.url === imageValue || item?.thumbnailURL === imageValue) return true
      const normalizedUrl = imageValue.startsWith('/api/public-media/')
        ? `https://cms.aheadterra.com${imageValue}`
        : imageValue
      return item?.url === normalizedUrl || item?.thumbnailURL === normalizedUrl
    }

    return false
  }) || null
}
