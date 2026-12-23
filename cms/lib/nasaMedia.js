import { createHash, randomUUID } from 'node:crypto'
import { IMAGE_MAX_BYTES, VIDEO_MAX_BYTES, validateIncomingMedia } from './mediaValidation.js'

const NASA_SEARCH_API = 'https://images-api.nasa.gov/search'
const NASA_ASSET_API = 'https://images-api.nasa.gov/asset'
const CACHE_TTL_MS = 24 * 60 * 60 * 1000
const DEFAULT_TIMEOUT_MS = 30_000

const THIRD_PARTY_OR_COPYRIGHT_RE = /\b(copyright|all rights reserved|third[\s-]?party|used with permission|courtesy of (?!nasa)|ap photo|reuters|getty|shutterstock|alamy|corbis)\b|©/i
const PERSON_OR_PUBLICITY_RE = /\b(astronaut|crew|portrait|interview|speech|conference|press briefing|engineer|scientist|administrator|people|person|face|group photo|selfie)\b/i
const BRANDING_RE = /\b(logo|insignia|meatball|worm logo|agency seal|emblem|mission patch|patch)\b/i
const CLEAR_SPACE_SIGNAL_RE = /\b(planet|mars|jupiter|saturn|venus|mercury|uranus|neptune|pluto|moon|lunar|sun|solar|nebula|galaxy|galaxies|star|stars|cosmos|cosmic|universe|earth|space|orbit|eclipse|comet|asteroid|hubble|webb|telescope|milky way|constellation)\b/i

export function isNasaMediaEnabled(env = process.env) {
  return String(env.NASA_MEDIA_ENABLED || '').trim().toLowerCase() === 'true'
}

export function isTrustedNasaUrl(rawUrl) {
  try {
    const parsed = new URL(String(rawUrl || ''))
    if (parsed.protocol !== 'https:') return false
    if (parsed.username || parsed.password || parsed.port) return false
    const host = parsed.hostname.toLowerCase()
    if (!host || /^[\d.]+$/.test(host) || host.includes(':')) return false
    return /^([a-z0-9-]+\.)*nasa\.gov$/.test(host)
  } catch {
    return false
  }
}

export function normalizeTrustedNasaManifestUrl(rawUrl) {
  try {
    const parsed = new URL(String(rawUrl || ''))
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return ''
    if (parsed.username || parsed.password || parsed.port) return ''
    const host = parsed.hostname.toLowerCase()
    if (!host || /^[\d.]+$/.test(host) || host.includes(':')) return ''
    if (!/^([a-z0-9-]+\.)*nasa\.gov$/.test(host)) return ''
    parsed.protocol = 'https:'
    const normalized = parsed.toString()
    return isTrustedNasaUrl(normalized) ? normalized : ''
  } catch {
    return ''
  }
}

export function validateNasaAssetRights(itemData = {}) {
  const nasaId = String(itemData.nasa_id || '').trim()
  const title = String(itemData.title || '').trim()
  const description = String(itemData.description || '').trim()
  const center = String(itemData.center || '').trim()
  const secondaryCreator = String(itemData.secondary_creator || '').trim()
  const keywords = Array.isArray(itemData.keywords) ? itemData.keywords.join(' ') : String(itemData.keywords || '')

  if (!nasaId || (!title && !description)) {
    return { ok: false, reason: 'nasa_metadata_incomplete' }
  }

  const combinedText = `${title} ${description} ${keywords} ${secondaryCreator}`
  if (THIRD_PARTY_OR_COPYRIGHT_RE.test(combinedText)) {
    return { ok: false, reason: 'nasa_third_party_copyright_risk' }
  }
  if (PERSON_OR_PUBLICITY_RE.test(combinedText)) {
    return { ok: false, reason: 'nasa_publicity_person_risk' }
  }
  if (BRANDING_RE.test(combinedText)) {
    return { ok: false, reason: 'nasa_branding_restriction' }
  }
  if (!CLEAR_SPACE_SIGNAL_RE.test(combinedText)) {
    return { ok: false, reason: 'nasa_rights_ambiguous' }
  }

  const sourceAuthor = center || secondaryCreator || 'NASA'
  return {
    ok: true,
    nasaId,
    sourceProvider: 'nasa',
    sourceExternalId: `nasa:${nasaId}`,
    sourceUrl: `https://images.nasa.gov/details/${encodeURIComponent(nasaId)}`,
    sourceAuthor,
    sourceLicense: 'NASA Public Domain (No Endorsement)',
    creditText: `Visuals courtesy of ${sourceAuthor}`,
  }
}

function cacheDigest(key) {
  return createHash('sha256').update(key).digest('hex').slice(0, 32)
}

async function readSharedCache(payload, cacheLockKey, now) {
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
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : null
  } catch {
    return null
  }
}

async function writeSharedCache(payload, cacheLockKey, items, now) {
  if (typeof payload?.create !== 'function') return
  const expiresAt = new Date(now + CACHE_TTL_MS).toISOString()
  const payloadJson = JSON.stringify(items)
  const model = payload?.db?.collections?.['media-reconciliation-locks']
  if (typeof model?.findOneAndUpdate === 'function') {
    await model.findOneAndUpdate(
      { lockKey: cacheLockKey },
      { $set: { lockKey: cacheLockKey, ownerId: 'nasa-cache', expiresAt: new Date(expiresAt), payloadJson } },
      { upsert: true, new: true },
    ).catch(() => {})
    return
  }
  try {
    await payload.create({
      collection: 'media-reconciliation-locks',
      overrideAccess: true,
      data: { lockKey: cacheLockKey, ownerId: 'nasa-cache', expiresAt, payloadJson },
    })
  } catch {}
}

async function acquireMissLock(payload, lockKey, now, ttlMs = 30_000) {
  if (typeof payload?.create !== 'function') return async () => {}
  const ownerId = `nasa-search:${randomUUID()}`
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
          return async () => { await model.deleteOne?.({ lockKey, ownerId }).catch(() => {}) }
        }
      }
      return null
    }
    throw err
  }
}

export async function searchNasaMedia({
  query,
  mediaType = 'video,image',
  payload = null,
  env = process.env,
  fetchImpl = fetch,
  now = Date.now(),
  timeoutMs = DEFAULT_TIMEOUT_MS,
  missWaitMs = 150,
  missLockTtlMs = 30_000,
}) {
  if (!isNasaMediaEnabled(env)) {
    throw Object.assign(new Error('NASA media integration is disabled by server configuration.'), {
      code: 'nasa_disabled',
      status: 503,
    })
  }
  const normalizedQuery = String(query || '').trim().toLowerCase().slice(0, 120)
  if (!normalizedQuery) return []
  const digest = cacheDigest(`${mediaType}:${normalizedQuery}`)
  const cacheLockKey = `nasa-query-cache:${digest}`
  const searchLockKey = `nasa-search-lock:${digest}`

  const cached = await readSharedCache(payload, cacheLockKey, now)
  if (cached) return cached

  let releaseMissLock = await acquireMissLock(payload, searchLockKey, now, missLockTtlMs)
  if (!releaseMissLock) {
    const deadline = Date.now() + Math.max(missWaitMs, missLockTtlMs)
    while (Date.now() < deadline) {
      await new Promise((r) => setTimeout(r, Math.min(missWaitMs, Math.max(1, deadline - Date.now()))))
      const populated = await readSharedCache(payload, cacheLockKey, Date.now())
      if (populated) return populated
      releaseMissLock = await acquireMissLock(payload, searchLockKey, Date.now(), missLockTtlMs)
      if (releaseMissLock) break
    }
    if (!releaseMissLock) {
      const finalCheck = await readSharedCache(payload, cacheLockKey, Date.now())
      if (finalCheck) return finalCheck
      releaseMissLock = async () => {}
    }
  }

  try {
    const doubleCheck = await readSharedCache(payload, cacheLockKey, now)
    if (doubleCheck) return doubleCheck

    const url = new URL(NASA_SEARCH_API)
    url.searchParams.set('q', normalizedQuery)
    url.searchParams.set('media_type', mediaType)
    url.searchParams.set('page_size', '10')

    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), timeoutMs)
    let response
    try {
      response = await fetchImpl(url.toString(), { method: 'GET', signal: controller.signal })
    } catch (error) {
      throw Object.assign(new Error('NASA API request failed.'), {
        code: error?.name === 'AbortError' ? 'nasa_timeout' : 'nasa_network_error',
        status: 502,
      })
    } finally {
      clearTimeout(timer)
    }

    if (response.status === 429) {
      throw Object.assign(new Error('NASA API rate limit reached.'), { code: 'nasa_rate_limited', status: 429 })
    }
    if (!response.ok) {
      throw Object.assign(new Error(`NASA API returned HTTP ${response.status}.`), { code: 'nasa_failed', status: 502 })
    }

    const json = await response.json().catch(() => ({}))
    const rawItems = Array.isArray(json?.collection?.items) ? json.collection.items : []
    const verified = []
    for (const item of rawItems) {
      const meta = item?.data?.[0]
      if (!meta) continue
      const rights = validateNasaAssetRights(meta)
      if (!rights.ok) continue
      verified.push({
        ...rights,
        mediaType: String(meta.media_type || 'image').toLowerCase(),
        title: String(meta.title || '').slice(0, 180),
        manifestUrl: `${NASA_ASSET_API}/${encodeURIComponent(rights.nasaId)}`,
      })
    }

    if (verified.length > 0) {
      await writeSharedCache(payload, cacheLockKey, verified, now)
    }
    return verified
  } finally {
    await releaseMissLock()
  }
}

export async function resolveNasaAssetDownload({ nasaId, mediaType = 'video', fetchImpl = fetch, timeoutMs = DEFAULT_TIMEOUT_MS }) {
  const manifestUrl = `${NASA_ASSET_API}/${encodeURIComponent(String(nasaId || '').trim())}`
  if (!isTrustedNasaUrl(manifestUrl)) {
    throw Object.assign(new Error('Invalid NASA asset manifest URL.'), { code: 'untrusted_media_url', status: 400 })
  }
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  let response
  try {
    response = await fetchImpl(manifestUrl, { method: 'GET', signal: controller.signal })
  } finally {
    clearTimeout(timer)
  }
  if (!response?.ok) {
    throw Object.assign(new Error('NASA asset manifest fetch failed.'), { code: 'nasa_asset_failed', status: 502 })
  }
  const json = await response.json().catch(() => ({}))
  const items = Array.isArray(json?.collection?.items) ? json.collection.items : []
  const urls = items
    .map((i) => normalizeTrustedNasaManifestUrl(i?.href))
    .filter((u) => u && isTrustedNasaUrl(u))
  const getPath = (u) => {
    try { return new URL(u).pathname } catch { return '' }
  }
  if (mediaType === 'video') {
    const mp4 = urls.find((u) => /\.mp4$/i.test(getPath(u)) && /medium|small|mobile|preview/i.test(u))
      || urls.find((u) => /\.mp4$/i.test(getPath(u)))
    if (mp4) return { url: mp4, mimeType: 'video/mp4' }
  }
  const jpg = urls.find((u) => /\.(jpg|jpeg)$/i.test(getPath(u)) && /medium|large|orig/i.test(u))
    || urls.find((u) => /\.(jpg|jpeg)$/i.test(getPath(u)))
  if (jpg) return { url: jpg, mimeType: 'image/jpeg' }
  const png = urls.find((u) => /\.png$/i.test(getPath(u)) && /medium|large|orig/i.test(u))
    || urls.find((u) => /\.png$/i.test(getPath(u)))
  if (png) return { url: png, mimeType: 'image/png' }
  throw Object.assign(new Error('No trusted MP4, JPEG, or PNG asset found in NASA manifest.'), { code: 'nasa_asset_unavailable', status: 404 })
}

export async function downloadNasaMediaAsset({
  assetUrl,
  mimeType = 'video/mp4',
  fetchImpl = fetch,
  maxBytes = mimeType === 'video/mp4' ? VIDEO_MAX_BYTES : IMAGE_MAX_BYTES,
  timeoutMs = DEFAULT_TIMEOUT_MS,
}) {
  let currentUrl = String(assetUrl || '')
  let response
  for (let hop = 0; hop <= 2; hop += 1) {
    if (!isTrustedNasaUrl(currentUrl)) {
      throw Object.assign(new Error('Untrusted NASA media URL.'), { code: 'untrusted_media_url', status: 400 })
    }
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), timeoutMs)
    try {
      response = await fetchImpl(currentUrl, { method: 'GET', redirect: 'manual', signal: controller.signal })
    } finally {
      clearTimeout(timer)
    }
    if ([301, 302, 303, 307, 308].includes(response.status)) {
      const loc = response.headers?.get?.('location')
      if (!loc || hop === 2) {
        throw Object.assign(new Error('Unsafe or excessive redirects on NASA media download.'), { code: 'unsafe_media_redirect', status: 400 })
      }
      currentUrl = new URL(loc, currentUrl).toString()
      continue
    }
    break
  }

  if (!response?.ok) {
    throw Object.assign(new Error(`NASA media download failed with HTTP ${response?.status || 502}.`), { code: 'nasa_download_failed', status: 502 })
  }
  const contentLength = Number(response.headers?.get?.('content-length') || 0)
  if (contentLength > maxBytes) {
    throw Object.assign(new Error('NASA media exceeds maximum allowed size.'), { code: 'nasa_file_too_large', status: 400 })
  }
  const buffer = Buffer.from(await response.arrayBuffer())
  if (buffer.length > maxBytes) {
    throw Object.assign(new Error('NASA media exceeds maximum allowed size.'), { code: 'nasa_file_too_large', status: 400 })
  }
  const ext = mimeType === 'video/mp4' ? 'mp4' : mimeType === 'image/png' ? 'png' : 'jpg'
  const filename = `nasa-${Date.now()}.${ext}`
  await validateIncomingMedia({ filename, mimeType, buffer, size: buffer.length })
  return { buffer, mimeType, filename }
}
