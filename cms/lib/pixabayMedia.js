import { createHash, randomUUID } from 'node:crypto'
import { VIDEO_MAX_BYTES, validateIncomingMedia } from './mediaValidation.js'

const PIXABAY_API_BASE = 'https://pixabay.com/api/videos/'
const PIXABAY_CACHE_TTL_MS = 24 * 60 * 60 * 1000
const DEFAULT_TIMEOUT_MS = 30_000

export function isPixabayStockEnabled(env = process.env) {
  return String(env.PIXABAY_STOCK_ENABLED || '').trim().toLowerCase() === 'true'
}

export function isTrustedPixabayCdnUrl(rawUrl) {
  try {
    const parsed = new URL(String(rawUrl || ''))
    if (parsed.protocol !== 'https:') return false
    if (parsed.username || parsed.password) return false
    const host = parsed.hostname.toLowerCase()
    if (!host || /^[\d.]+$/.test(host) || host.includes(':')) return false
    return /^([a-z0-9-]+\.)*(pixabay\.com|vimeocdn\.com)$/.test(host)
  } catch {
    return false
  }
}

export function buildPixabaySearchQuery({ heading = '', narration = '', existingPrompt = '' } = {}) {
  const raw = String(`${heading || ''} ${narration || ''} ${existingPrompt || ''}`.trim() || 'educational documentary subject')
    .replace(/\b(vertical|9:16|16:9|portrait|widescreen|cinematic|no text|no watermark|no human face|illustration)\b/gi, ' ')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  const tokens = raw.split(' ').filter((w) => w.length >= 3).slice(0, 8)
  return (tokens.join(' ') || 'educational documentary subject').slice(0, 100)
}

function selectPixabayVideoVariant(hit, videoFormat) {
  const videos = hit?.videos || {}
  const candidates = [videos.medium, videos.small, videos.tiny, videos.large].filter((v) => v?.url)
  for (const variant of candidates) {
    if (!isTrustedPixabayCdnUrl(variant.url)) continue
    if (variant.size && Number(variant.size) > VIDEO_MAX_BYTES) continue
    const width = Number(variant.width || 0)
    const height = Number(variant.height || 0)
    return {
      id: String(hit.id),
      externalId: `pixabay:video:${hit.id}`,
      url: variant.url,
      width,
      height,
      durationSeconds: Number(hit.duration || 0),
      tags: String(hit.tags || ''),
      pageUrl: String(hit.pageURL || ''),
      author: String(hit.user || 'Pixabay Creator'),
      portraitMatch: videoFormat === 'short' ? height > width : width >= height,
    }
  }
  return null
}

function pixabayCacheDigest(videoFormat, normalizedQuery) {
  return createHash('sha256').update(`${videoFormat}:${normalizedQuery}`).digest('hex').slice(0, 32)
}

async function readSharedPixabayCache(payload, cacheLockKey, now) {
  if (typeof payload?.find !== 'function') return null
  const res = await payload.find({
    collection: 'media-reconciliation-locks',
    limit: 1,
    where: { lockKey: { equals: cacheLockKey } },
    overrideAccess: true,
  }).catch(() => ({ docs: [] }))
  const doc = res?.docs?.[0]
  if (!doc?.payloadJson || !doc?.expiresAt) return null
  if (Date.parse(doc.expiresAt) <= now) return null
  try {
    const parsed = JSON.parse(doc.payloadJson)
    return Array.isArray(parsed) ? parsed : null
  } catch {
    return null
  }
}

async function writeSharedPixabayCache(payload, cacheLockKey, items, now) {
  if (typeof payload?.create !== 'function') return
  const expiresAt = new Date(now + PIXABAY_CACHE_TTL_MS).toISOString()
  const payloadJson = JSON.stringify(items)
  const model = payload?.db?.collections?.['media-reconciliation-locks']
  if (typeof model?.findOneAndUpdate === 'function') {
    await model.findOneAndUpdate(
      { lockKey: cacheLockKey },
      { $set: { lockKey: cacheLockKey, ownerId: 'pixabay-cache', expiresAt: new Date(expiresAt), payloadJson } },
      { upsert: true, new: true },
    ).catch(() => {})
    return
  }
  try {
    await payload.create({
      collection: 'media-reconciliation-locks',
      overrideAccess: true,
      data: { lockKey: cacheLockKey, ownerId: 'pixabay-cache', expiresAt, payloadJson },
    })
  } catch {
    const existing = await payload.find?.({
      collection: 'media-reconciliation-locks',
      limit: 1,
      where: { lockKey: { equals: cacheLockKey } },
      overrideAccess: true,
    }).catch(() => ({ docs: [] }))
    const docId = existing?.docs?.[0]?.id
    if (docId && typeof payload.update === 'function') {
      await payload.update({
        collection: 'media-reconciliation-locks',
        id: docId,
        overrideAccess: true,
        data: { expiresAt, payloadJson },
      }).catch(() => {})
    }
  }
}

async function acquireCacheMissLock(payload, lockKey, now, ttlMs = 30_000) {
  if (typeof payload?.create !== 'function') return async () => {}
  const ownerId = `pixabay-search:${randomUUID()}`
  const expiresAt = new Date(now + ttlMs)
  const model = payload?.db?.collections?.['media-reconciliation-locks']
  try {
    const created = await payload.create({
      collection: 'media-reconciliation-locks',
      overrideAccess: true,
      data: { lockKey, ownerId, expiresAt: expiresAt.toISOString() },
    })
    return async () => {
      if (typeof model?.deleteOne === 'function') {
        await model.deleteOne({ lockKey, ownerId }).catch(() => {})
      } else if (created?.id && typeof payload.delete === 'function') {
        await payload.delete({ collection: 'media-reconciliation-locks', id: created.id, overrideAccess: true }).catch(() => {})
      }
    }
  } catch (err) {
    const msg = String(err?.message || '')
    if (err?.code === 11000 || /duplicate key|E11000|unique/i.test(msg)) {
      if (typeof model?.findOneAndUpdate === 'function') {
        const reclaimed = await model.findOneAndUpdate(
          { lockKey, expiresAt: { $lte: new Date(now) } },
          { $set: { ownerId, expiresAt } },
          { new: true },
        ).catch(() => null)
        if (reclaimed) {
          return async () => {
            await model.deleteOne?.({ lockKey, ownerId }).catch(() => {})
          }
        }
      }
      return null
    }
    throw err
  }
}

export async function searchPixabayVideos({
  query,
  videoFormat = 'short',
  payload = null,
  env = process.env,
  fetchImpl = fetch,
  cacheStore = null,
  now = Date.now(),
  timeoutMs = DEFAULT_TIMEOUT_MS,
  missWaitMs = 150,
  missLockTtlMs = 30_000,
}) {
  if (!isPixabayStockEnabled(env)) {
    throw Object.assign(new Error('Pixabay stock video integration is disabled by server configuration.'), {
      code: 'pixabay_disabled',
      status: 503,
    })
  }
  const apiKey = String(env.PIXABAY_API_KEY || '').trim()
  if (!apiKey) {
    throw Object.assign(new Error('Pixabay API key is not configured.'), {
      code: 'pixabay_not_configured',
      status: 503,
    })
  }
  const normalizedQuery = String(query || '').trim().toLowerCase().slice(0, 100)
  if (!normalizedQuery) return []
  const digest = pixabayCacheDigest(videoFormat, normalizedQuery)
  const cacheLockKey = `pixabay-query-cache:${digest}`
  const searchLockKey = `pixabay-search-lock:${digest}`

  if (cacheStore) {
    const cached = cacheStore.get(cacheLockKey)
    if (cached && cached.expiresAt > now) return cached.items
  }
  const sharedHit = await readSharedPixabayCache(payload, cacheLockKey, now)
  if (sharedHit) return sharedHit

  let releaseMissLock = await acquireCacheMissLock(payload, searchLockKey, now, missLockTtlMs)
  if (!releaseMissLock) {
    const deadline = Date.now() + Math.max(missWaitMs, missLockTtlMs)
    while (Date.now() < deadline) {
      const wait = Math.min(missWaitMs, Math.max(1, deadline - Date.now()))
      await new Promise((r) => setTimeout(r, wait))
      const populated = await readSharedPixabayCache(payload, cacheLockKey, Date.now())
      if (populated) return populated
      releaseMissLock = await acquireCacheMissLock(payload, searchLockKey, Date.now(), missLockTtlMs)
      if (releaseMissLock) break
    }
    if (!releaseMissLock) {
      const finalCheck = await readSharedPixabayCache(payload, cacheLockKey, Date.now())
      if (finalCheck) return finalCheck
      releaseMissLock = async () => {}
    }
  }

  try {
    const doubleCheck = await readSharedPixabayCache(payload, cacheLockKey, now)
    if (doubleCheck) return doubleCheck

    const url = new URL(PIXABAY_API_BASE)
    url.searchParams.set('key', apiKey)
    url.searchParams.set('q', normalizedQuery)
    url.searchParams.set('safesearch', 'true')
    url.searchParams.set('per_page', '10')

    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), timeoutMs)
    let response
    try {
      response = await fetchImpl(url.toString(), { method: 'GET', signal: controller.signal })
    } catch (error) {
      throw Object.assign(new Error('Pixabay API request failed.'), {
        code: error?.name === 'AbortError' ? 'pixabay_timeout' : 'pixabay_network_error',
        status: 502,
      })
    } finally {
      clearTimeout(timer)
    }

    if (response.status === 429) {
      throw Object.assign(new Error('Pixabay API rate limit reached.'), { code: 'pixabay_rate_limited', status: 429 })
    }
    if (!response.ok) {
      throw Object.assign(new Error(`Pixabay API returned HTTP ${response.status}.`), { code: 'pixabay_failed', status: 502 })
    }

    const json = await response.json().catch(() => ({}))
    const hits = Array.isArray(json?.hits) ? json.hits : []
    const items = hits
      .map((hit) => selectPixabayVideoVariant(hit, videoFormat))
      .filter(Boolean)
      .sort((a, b) => Number(b.portraitMatch) - Number(a.portraitMatch))

    if (cacheStore) {
      cacheStore.set(cacheLockKey, { items, expiresAt: now + PIXABAY_CACHE_TTL_MS })
    }
    await writeSharedPixabayCache(payload, cacheLockKey, items, now)
    return items
  } finally {
    await releaseMissLock()
  }
}

export async function downloadPixabayVideo({
  videoUrl,
  fetchImpl = fetch,
  maxBytes = VIDEO_MAX_BYTES,
  timeoutMs = DEFAULT_TIMEOUT_MS,
}) {
  let currentUrl = String(videoUrl || '')
  let response
  for (let hop = 0; hop <= 2; hop += 1) {
    if (!isTrustedPixabayCdnUrl(currentUrl)) {
      throw Object.assign(new Error('Untrusted Pixabay video download URL.'), { code: 'untrusted_media_url', status: 400 })
    }
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), timeoutMs)
    try {
      response = await fetchImpl(currentUrl, { method: 'GET', redirect: 'manual', signal: controller.signal })
    } catch (error) {
      throw Object.assign(new Error('Pixabay video download failed.'), {
        code: error?.name === 'AbortError' ? 'pixabay_download_timeout' : 'pixabay_download_failed',
        status: 502,
      })
    } finally {
      clearTimeout(timer)
    }
    if ([301, 302, 303, 307, 308].includes(response.status)) {
      const location = response.headers?.get?.('location')
      if (!location || hop === 2) {
        throw Object.assign(new Error('Unsafe or excessive redirects while downloading Pixabay video.'), {
          code: 'unsafe_media_redirect',
          status: 400,
        })
      }
      currentUrl = new URL(location, currentUrl).toString()
      continue
    }
    break
  }

  if (!response?.ok) {
    throw Object.assign(new Error(`Pixabay video download returned HTTP ${response?.status || 502}.`), {
      code: 'pixabay_download_failed',
      status: 502,
    })
  }
  const contentLength = Number(response.headers?.get?.('content-length') || 0)
  if (contentLength > maxBytes) {
    throw Object.assign(new Error('Pixabay video exceeds the maximum allowed size.'), {
      code: 'pixabay_file_too_large',
      status: 400,
    })
  }

  const buffer = Buffer.from(await response.arrayBuffer())
  if (buffer.length > maxBytes) {
    throw Object.assign(new Error('Pixabay video exceeds the maximum allowed size.'), {
      code: 'pixabay_file_too_large',
      status: 400,
    })
  }
  const filename = `pixabay-${Date.now()}.mp4`
  await validateIncomingMedia({ filename, mimeType: 'video/mp4', buffer, size: buffer.length })
  return { buffer, mimeType: 'video/mp4', filename }
}

function escapeRegex(value) {
  return String(value || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

const ZODIAC_IDENTITIES = [
  ['aries', 'mesh', 'मेष', 'ram'],
  ['taurus', 'vrish', 'वृषभ', 'bull'],
  ['gemini', 'mithun', 'मिथुन'],
  ['cancer', 'kark', 'कर्क'],
  ['leo', 'singh', 'सिंह', 'lion'],
  ['virgo', 'kanya', 'कन्या'],
  ['libra', 'tula', 'तुला'],
  ['scorpio', 'vrishchik', 'वृश्चिक'],
  ['sagittarius', 'dhanu', 'धनु'],
  ['capricorn', 'makar', 'मकर'],
  ['aquarius', 'kumbh', 'कुंभ'],
  ['pisces', 'meen', 'मीन'],
]

function zodiacIdentity(value) {
  const text = String(value || '').toLowerCase()
  let identity = ''
  let firstMatch = Number.POSITIVE_INFINITY
  for (const aliases of ZODIAC_IDENTITIES) {
    for (const alias of aliases) {
      const re = new RegExp(`(^|[^\\p{L}\\p{N}])${escapeRegex(alias.toLowerCase())}([^\\p{L}\\p{N}]|$)`, 'u')
      const match = re.exec(text)
      if (match && match.index < firstMatch) {
        identity = aliases[0]
        firstMatch = match.index
      }
    }
  }
  return identity
}

export { zodiacIdentity }

export function isCrossZodiacOrPlanetMismatch(requestedText, candidateText) {
  const requestedZodiac = zodiacIdentity(requestedText)
  const mediaZodiac = zodiacIdentity(candidateText)
  if (mediaZodiac && mediaZodiac !== requestedZodiac) return true
  const reqLower = String(requestedText || '').toLowerCase()
  const hayLower = String(candidateText || '').toLowerCase()
  const marsMedia = /(^|[^\p{L}\p{N}])(mars|mangal|मंगल)([^\p{L}\p{N}]|$)/u.test(hayLower)
  const marsRequested = /(^|[^\p{L}\p{N}])(mars|mangal|मंगल)([^\p{L}\p{N}]|$)/u.test(reqLower)
  if (marsMedia && !marsRequested && requestedZodiac && requestedZodiac !== 'aries' && requestedZodiac !== 'scorpio') {
    return true
  }
  return false
}

export async function findReusableCachedVisual({
  payload,
  query,
  videoFormat = 'short',
  minDurationSeconds = 4,
  usedMediaIds = new Set(),
}) {
  if (typeof payload?.find !== 'function') return null
  const result = await payload.find({
    collection: 'public-media',
    limit: 50,
    where: { siteKey: { equals: 'blog-ai-scene' } },
    overrideAccess: true,
  }).catch(() => ({ docs: [] }))
  const rawTokens = String(query || '').toLowerCase().match(/[\p{L}\p{N}]{3,}/gu) || []
  const keywords = [...new Set(rawTokens)]
  const requiredMatches = keywords.length >= 2 ? 2 : keywords.length
  for (const doc of result.docs || []) {
    const id = String(doc.id || doc._id || '')
    if (!id || usedMediaIds.has(id)) continue
    const hay = `${doc.altText || ''} ${doc.caption || ''} ${doc.description || ''}`.toLowerCase()
    if (isCrossZodiacOrPlanetMismatch(query, hay)) continue
    const w = Number(doc.sourceWidth || 0)
    const h = Number(doc.sourceHeight || 0)
    if (w > 0 && h > 0) {
      if (videoFormat === 'short' && h <= w) continue
      if (videoFormat === 'long' && w < h) continue
    }
    const dur = Number(doc.sourceDurationSeconds || 0)
    if (String(doc.mimeType || '') === 'video/mp4' && dur > 0 && dur < minDurationSeconds) continue
    if (requiredMatches > 0) {
      let matchCount = 0
      for (const kw of keywords) {
        const re = new RegExp(`(^|[^\\p{L}\\p{N}])${escapeRegex(kw)}([^\\p{L}\\p{N}]|$)`, 'u')
        if (re.test(hay)) matchCount += 1
      }
      if (matchCount < requiredMatches) continue
    }
    return doc
  }
  return null
}
