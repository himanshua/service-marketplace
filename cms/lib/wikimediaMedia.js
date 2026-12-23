import { createHash, randomUUID } from 'node:crypto'
import { spawn } from 'node:child_process'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { getFfmpegPath } from './aiVideo.js'
import { IMAGE_MAX_BYTES, VIDEO_MAX_BYTES, validateIncomingMedia } from './mediaValidation.js'

const WIKIMEDIA_API = 'https://commons.wikimedia.org/w/api.php'
const WIKIMEDIA_USER_AGENT = 'AheadTerraCMS/1.0 (https://aheadterra.com; contact@aheadterra.com)'
const CACHE_TTL_MS = 24 * 60 * 60 * 1000
const DEFAULT_TIMEOUT_MS = 30_000

const EXACT_PD_LICENSES = new Set([
  'CC0 1.0',
  'PDM 1.0',
  'PUBLIC DOMAIN MARK 1.0',
  'PD-USGOV',
  'PD-USGOV-NASA',
  'PD-SELF',
])

const EXACT_CC_BY_VERSIONS = new Map([
  ['CC BY 4.0', 'creativecommons.org/licenses/by/4.0'],
  ['CC BY 3.0', 'creativecommons.org/licenses/by/3.0'],
  ['CC BY 2.5', 'creativecommons.org/licenses/by/2.5'],
  ['CC BY 2.0', 'creativecommons.org/licenses/by/2.0'],
  ['CC BY 1.0', 'creativecommons.org/licenses/by/1.0'],
])

export function isWikimediaMediaEnabled(env = process.env) {
  return String(env.WIKIMEDIA_MEDIA_ENABLED || '').trim().toLowerCase() === 'true'
}

export function isTrustedWikimediaUrl(rawUrl) {
  try {
    const parsed = new URL(String(rawUrl || ''))
    if (parsed.protocol !== 'https:') return false
    if (parsed.username || parsed.password || parsed.port) return false
    const host = parsed.hostname.toLowerCase()
    return host === 'commons.wikimedia.org' || host === 'upload.wikimedia.org'
  } catch {
    return false
  }
}

export function stripHtml(input) {
  return String(input || '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/\s+/g, ' ')
    .trim()
}

function isValidCreativeCommonsLicenseUrl(rawUrl, expectedPathPrefix) {
  try {
    const parsed = new URL(String(rawUrl || '').trim())
    if (parsed.protocol !== 'https:') return false
    if (parsed.username || parsed.password || parsed.port) return false
    if (parsed.hostname.toLowerCase() !== 'creativecommons.org') return false
    const pathLower = parsed.pathname.toLowerCase()
    return pathLower === expectedPathPrefix || pathLower.startsWith(`${expectedPathPrefix}/`)
  } catch {
    return false
  }
}

export function validateWikimediaLicense(extmetadata = {}) {
  const shortName = String(extmetadata?.LicenseShortName?.value || '').trim()
  const upperShort = shortName.toUpperCase()
  const licenseUrl = String(extmetadata?.LicenseUrl?.value || '').trim()
  const artist = stripHtml(extmetadata?.Artist?.value || '')
  const restrictions = stripHtml(extmetadata?.Restrictions?.value || '')

  if (!shortName) return { ok: false, reason: 'wikimedia_license_missing' }
  if (restrictions) return { ok: false, reason: 'wikimedia_usage_restrictions_present' }
  if (/BY-SA|BY-NC|BY-ND|\bNC\b|\bND\b|FAIR USE|COPYRIGHTED/i.test(upperShort)) {
    return { ok: false, reason: 'wikimedia_license_not_allowed' }
  }

  if (upperShort === 'CC0') {
    if (!isValidCreativeCommonsLicenseUrl(licenseUrl, '/publicdomain/zero/1.0')) {
      return { ok: false, reason: 'wikimedia_license_url_mismatch' }
    }
    return {
      ok: true,
      licenseName: shortName,
      licenseUrl,
      author: artist || 'Wikimedia Commons Contributor',
      attributionRequired: false,
      attributionText: artist ? `${artist} (${shortName}, Wikimedia Commons)` : `${shortName}, Wikimedia Commons`,
    }
  }

  if (EXACT_PD_LICENSES.has(upperShort)) {
    return {
      ok: true,
      licenseName: shortName,
      licenseUrl: licenseUrl || (upperShort === 'CC0 1.0' ? 'https://creativecommons.org/publicdomain/zero/1.0/' : ''),
      author: artist || 'Wikimedia Commons Contributor',
      attributionRequired: false,
      attributionText: artist ? `${artist} (${shortName}, Wikimedia Commons)` : `${shortName}, Wikimedia Commons`,
    }
  }

  const normalizedCcBy = upperShort.replace(/^CC-BY-(\d+\.\d+)$/, 'CC BY $1')
  const expectedUrlPart = EXACT_CC_BY_VERSIONS.get(normalizedCcBy)
  if (expectedUrlPart) {
    if (!artist) return { ok: false, reason: 'wikimedia_artist_missing_for_cc_by' }
    const expectedPath = `/${expectedUrlPart.replace(/^creativecommons\.org\//, '')}`
    if (!isValidCreativeCommonsLicenseUrl(licenseUrl, expectedPath)) {
      return { ok: false, reason: 'wikimedia_license_url_mismatch' }
    }
    return {
      ok: true,
      licenseName: shortName,
      licenseUrl,
      author: artist,
      attributionRequired: true,
      attributionText: `${artist}, ${shortName} (${licenseUrl}), via Wikimedia Commons`,
    }
  }

  return { ok: false, reason: 'wikimedia_license_ambiguous_or_unsupported' }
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
      { $set: { lockKey: cacheLockKey, ownerId: 'wikimedia-cache', expiresAt: new Date(expiresAt), payloadJson } },
      { upsert: true, new: true },
    ).catch(() => {})
    return
  }
  try {
    await payload.create({
      collection: 'media-reconciliation-locks',
      overrideAccess: true,
      data: { lockKey: cacheLockKey, ownerId: 'wikimedia-cache', expiresAt, payloadJson },
    })
  } catch {}
}

async function acquireMissLock(payload, lockKey, now, ttlMs = 30_000) {
  if (typeof payload?.create !== 'function') return async () => {}
  const ownerId = `wikimedia-search:${randomUUID()}`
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

export async function searchWikimediaMedia({
  query,
  videoFormat = 'short',
  payload = null,
  env = process.env,
  fetchImpl = fetch,
  now = Date.now(),
  timeoutMs = DEFAULT_TIMEOUT_MS,
  missWaitMs = 150,
  missLockTtlMs = 30_000,
}) {
  if (!isWikimediaMediaEnabled(env)) {
    throw Object.assign(new Error('Wikimedia Commons media integration is disabled by server configuration.'), {
      code: 'wikimedia_disabled',
      status: 503,
    })
  }
  const normalizedQuery = String(query || '').trim().toLowerCase().slice(0, 120)
  if (!normalizedQuery) return []
  const digest = cacheDigest(`${videoFormat}:${normalizedQuery}`)
  const cacheLockKey = `wikimedia-query-cache:${digest}`
  const searchLockKey = `wikimedia-search-lock:${digest}`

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

    const url = new URL(WIKIMEDIA_API)
    url.searchParams.set('action', 'query')
    url.searchParams.set('generator', 'search')
    url.searchParams.set('gsrnamespace', '6')
    url.searchParams.set('gsrsearch', normalizedQuery)
    url.searchParams.set('gsrlimit', '25')
    url.searchParams.set('prop', 'imageinfo')
    url.searchParams.set('iiprop', 'url|size|mime|mediatype|extmetadata')
    url.searchParams.set('iiextmetadatafilter', 'LicenseShortName|UsageTerms|Artist|LicenseUrl|AttributionRequired|Copyrighted|Restrictions')
    url.searchParams.set('format', 'json')

    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), timeoutMs)
    let response
    try {
      response = await fetchImpl(url.toString(), {
        method: 'GET',
        headers: { 'User-Agent': WIKIMEDIA_USER_AGENT },
        signal: controller.signal,
      })
    } catch (error) {
      throw Object.assign(new Error('Wikimedia API request failed.'), {
        code: error?.name === 'AbortError' ? 'wikimedia_timeout' : 'wikimedia_network_error',
        status: 502,
      })
    } finally {
      clearTimeout(timer)
    }

    if (response.status === 429) {
      throw Object.assign(new Error('Wikimedia API rate limit reached.'), { code: 'wikimedia_rate_limited', status: 429 })
    }
    if (!response.ok) {
      throw Object.assign(new Error(`Wikimedia API returned HTTP ${response.status}.`), { code: 'wikimedia_failed', status: 502 })
    }

    const json = await response.json().catch(() => ({}))
    const pages = Object.values(json?.query?.pages || {})
    const results = []
    const rejectionStats = { mimeRejected: 0, sizeRejected: 0, licenseRejected: 0 }
    for (const page of pages) {
      const info = page?.imageinfo?.[0]
      if (!info?.url || !isTrustedWikimediaUrl(info.url)) continue
      const mime = String(info.mime || '').toLowerCase()
      const isAllowedImage = ['image/jpeg', 'image/png', 'image/webp'].includes(mime)
      const isAllowedVideo = ['video/webm', 'video/ogg'].includes(mime)
      if (!isAllowedImage && !isAllowedVideo) {
        rejectionStats.mimeRejected += 1
        continue
      }
      const size = Number(info.size || 0)
      if (size > VIDEO_MAX_BYTES) {
        rejectionStats.sizeRejected += 1
        continue
      }
      const lic = validateWikimediaLicense(info.extmetadata)
      if (!lic.ok) {
        rejectionStats.licenseRejected += 1
        continue
      }
      const width = Number(info.width || 0)
      const height = Number(info.height || 0)
      results.push({
        pageId: String(page.pageid),
        title: String(page.title || '').slice(0, 180),
        url: info.url,
        filePageUrl: String(info.descriptionurl || `https://commons.wikimedia.org/wiki/?curid=${page.pageid}`),
        mimeType: mime,
        isVideo: isAllowedVideo,
        width,
        height,
        durationSeconds: Number(info.duration || 0),
        sourceProvider: 'wikimedia',
        sourceExternalId: `wikimedia:page:${page.pageid}`,
        sourceAuthor: lic.author,
        sourceLicense: lic.licenseName,
        licenseUrl: lic.licenseUrl,
        attributionText: lic.attributionText,
        portraitMatch: videoFormat === 'short' ? height > width : width >= height,
      })
    }

    results.sort((a, b) => Number(b.portraitMatch) - Number(a.portraitMatch))
    Object.defineProperty(results, 'rejectionStats', { value: rejectionStats, enumerable: false })
    if (results.length > 0) {
      await writeSharedCache(payload, cacheLockKey, results, now)
    }
    return results
  } finally {
    await releaseMissLock()
  }
}

async function defaultTranscodeToMp4(inputBuffer, inputExt) {
  const dir = await mkdtemp(path.join(tmpdir(), 'aheadterra-wiki-'))
  try {
    const inPath = path.join(dir, `in.${inputExt}`)
    const outPath = path.join(dir, 'out.mp4')
    await writeFile(inPath, inputBuffer)
    await new Promise((resolve, reject) => {
      const child = spawn(getFfmpegPath(), [
        '-y', '-i', inPath, '-an', '-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', outPath,
      ], { stdio: ['ignore', 'ignore', 'pipe'] })
      let stderr = ''
      child.stderr.on('data', (c) => { stderr = (stderr + c.toString()).slice(-4000) })
      child.on('error', reject)
      child.on('close', (code) => (code === 0 ? resolve() : reject(new Error(stderr || `ffmpeg exited ${code}`))))
    })
    return await readFile(outPath)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
}

export async function downloadWikimediaMedia({
  item,
  fetchImpl = fetch,
  transcodeToMp4Fn = defaultTranscodeToMp4,
  maxBytes = item?.isVideo ? VIDEO_MAX_BYTES : IMAGE_MAX_BYTES,
  timeoutMs = DEFAULT_TIMEOUT_MS,
}) {
  let currentUrl = String(item?.url || '')
  let response
  for (let hop = 0; hop <= 2; hop += 1) {
    if (!isTrustedWikimediaUrl(currentUrl)) {
      throw Object.assign(new Error('Untrusted Wikimedia download URL.'), { code: 'untrusted_media_url', status: 400 })
    }
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), timeoutMs)
    try {
      response = await fetchImpl(currentUrl, {
        method: 'GET',
        headers: { 'User-Agent': WIKIMEDIA_USER_AGENT },
        redirect: 'manual',
        signal: controller.signal,
      })
    } finally {
      clearTimeout(timer)
    }
    if ([301, 302, 303, 307, 308].includes(response.status)) {
      const loc = response.headers?.get?.('location')
      if (!loc || hop === 2) {
        throw Object.assign(new Error('Unsafe or excessive redirects on Wikimedia download.'), { code: 'unsafe_media_redirect', status: 400 })
      }
      currentUrl = new URL(loc, currentUrl).toString()
      continue
    }
    break
  }

  if (!response?.ok) {
    throw Object.assign(new Error(`Wikimedia download failed with HTTP ${response?.status || 502}.`), { code: 'wikimedia_download_failed', status: 502 })
  }
  const contentLength = Number(response.headers?.get?.('content-length') || 0)
  if (contentLength > maxBytes) {
    throw Object.assign(new Error('Wikimedia media exceeds maximum allowed size.'), { code: 'wikimedia_file_too_large', status: 400 })
  }
  const rawBuffer = Buffer.from(await response.arrayBuffer())
  if (rawBuffer.length > maxBytes) {
    throw Object.assign(new Error('Wikimedia media exceeds maximum allowed size.'), { code: 'wikimedia_file_too_large', status: 400 })
  }

  let finalBuffer = rawBuffer
  let finalMime = String(item?.mimeType || 'image/jpeg').toLowerCase()
  if (item?.isVideo || finalMime === 'video/webm' || finalMime === 'video/ogg') {
    const inExt = finalMime === 'video/ogg' ? 'ogv' : 'webm'
    finalBuffer = await transcodeToMp4Fn(rawBuffer, inExt)
    finalMime = 'video/mp4'
  }
  const ext = finalMime === 'video/mp4' ? 'mp4' : finalMime === 'image/png' ? 'png' : finalMime === 'image/webp' ? 'webp' : 'jpg'
  const filename = `wikimedia-${item?.pageId || Date.now()}.${ext}`
  await validateIncomingMedia({ filename, mimeType: finalMime, buffer: finalBuffer, size: finalBuffer.length })

  return {
    buffer: finalBuffer,
    mimeType: finalMime,
    filename,
    metadata: {
      sourceProvider: 'wikimedia',
      sourceExternalId: item.sourceExternalId,
      sourceUrl: item.filePageUrl,
      sourceAuthor: item.sourceAuthor,
      sourceLicense: item.sourceLicense,
      licenseUrl: item.licenseUrl,
      attributionText: item.attributionText,
      sourceWidth: item.width,
      sourceHeight: item.height,
      sourceDurationSeconds: item.durationSeconds,
    },
  }
}
