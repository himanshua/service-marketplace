import { appendPermanentContactDetails } from './contactFooter.js'
import { FACEBOOK_GRAPH_DEFAULT_VERSION } from './facebookOAuth.js'

const WHATSAPP_DISPLAY_NUMBER = '+91 93362 54564'
const WHATSAPP_LINK = 'https://wa.me/919336254564'
const CALL_LINK = 'tel:+919336254564'
const INSTAGRAM_CAPTION_LIMIT = 2200

function sanitizeGraphErrorMessage(rawMessage, secretToken = '') {
  let msg = String(rawMessage || '').replace(/\s+/g, ' ').trim()
  if (secretToken) {
    msg = msg.split(secretToken).join('[redacted]')
  }
  return msg.slice(0, 300)
}

function defaultSleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, Math.max(0, ms)))
}

export function buildInstagramReelCaption(job = {}, linkedPost = null) {
  const baseText = String(
    linkedPost?.seo?.youtubeDescription
    || linkedPost?.youtubeDescription
    || job?.youtubeDescription
    || job?.description
    || job?.title
    || '',
  ).trim()
  const slug = String(linkedPost?.slug || '').trim()
  const blogUrl = slug ? `https://aheadterra.com/blog/${slug}` : ''
  const extraLines = []
  if (blogUrl && !baseText.includes(blogUrl)) {
    extraLines.push(`Read more: ${blogUrl}`)
  }
  extraLines.push('🔗 Clickable WhatsApp & Order links: check our Bio / Story link.')
  return appendPermanentContactDetails(baseText, { maxChars: INSTAGRAM_CAPTION_LIMIT, extraLines })
}

async function fetchJson(fetchImpl, url, init, timeoutMs) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), Math.max(1, timeoutMs))
  try {
    const response = await fetchImpl(url, { ...init, signal: controller.signal })
    const json = await response.json().catch(() => ({}))
    return { response, json }
  } finally {
    clearTimeout(timer)
  }
}

function mapGraphFailure(response, json, token, contextLabel, uncertainOnServerError = true) {
  const fbCode = Number(json?.error?.code || 0)
  if (fbCode === 190) {
    return Object.assign(
      new Error('Instagram/Facebook access token expired or was revoked. Reconnect your Facebook Page and try again.'),
      { code: 'instagram_token_expired', uncertain: false, httpStatus: response.status },
    )
  }
  if (uncertainOnServerError && response.status >= 500) {
    return Object.assign(
      new Error(`Instagram returned a server error during ${contextLabel}; outcome is uncertain. Check your Instagram account before retrying.`),
      { code: 'instagram_publish_uncertain', uncertain: true, httpStatus: response.status },
    )
  }
  const safeMsg = sanitizeGraphErrorMessage(json?.error?.message, token)
  return Object.assign(
    new Error(safeMsg ? `Instagram ${contextLabel} failed: ${safeMsg}` : `Instagram ${contextLabel} failed (HTTP ${response.status}).`),
    { code: 'instagram_publish_failed', uncertain: false, httpStatus: response.status },
  )
}

function isValidHttpsUrl(rawUrl) {
  try {
    const parsed = new URL(String(rawUrl || '').trim())
    return parsed.protocol === 'https:' && Boolean(parsed.hostname)
  } catch {
    return false
  }
}

function isInstagramCoverRejection(json) {
  const err = json?.error || {}
  const subcode = Number(err.error_subcode || 0)
  const msg = String(err.message || '').toLowerCase()
  return subcode === 2207052 || msg.includes('cover_url') || msg.includes('cover image') || msg.includes('thumbnail')
}

export async function publishReelToInstagram({
  igUserId,
  pageAccessToken,
  videoUrl,
  coverUrl = '',
  caption = '',
  shareToFeed = true,
  env = process.env,
  fetchImpl = fetch,
  sleepImpl = defaultSleep,
  onContainerCreated = null,
  maxPollAttempts = 15,
  pollIntervalMs = 4000,
  timeoutMs = 30_000,
} = {}) {
  const cleanIgUserId = String(igUserId || '').trim()
  const token = String(pageAccessToken || '').trim()
  const cleanVideoUrl = String(videoUrl || '').trim()
  const cleanCoverUrl = String(coverUrl || '').trim()
  if (!cleanIgUserId || !token) {
    throw Object.assign(new Error('Linked Instagram Professional account credentials are required.'), {
      code: 'instagram_not_connected',
      uncertain: false,
    })
  }
  if (!cleanVideoUrl) {
    throw Object.assign(new Error('Approved Short video URL is missing.'), {
      code: 'instagram_video_url_missing',
      uncertain: false,
    })
  }
  if (!isValidHttpsUrl(cleanVideoUrl)) {
    throw Object.assign(new Error('Approved Short video URL must be a valid HTTPS URL.'), {
      code: 'instagram_invalid_video_url',
      uncertain: false,
    })
  }
  if (cleanCoverUrl && !isValidHttpsUrl(cleanCoverUrl)) {
    throw Object.assign(new Error('Instagram cover thumbnail URL must be a valid HTTPS URL.'), {
      code: 'instagram_invalid_cover_url',
      uncertain: false,
    })
  }

  const version = String(env.META_GRAPH_API_VERSION || FACEBOOK_GRAPH_DEFAULT_VERSION).trim()
  const authHeaders = { Authorization: `Bearer ${token}` }

  // Step 1: Create Reels media container (safely fall back without cover_url if Meta rejects it with HTTP 400)
  let thumbnailStatus = cleanCoverUrl ? 'applied' : 'skipped'
  let thumbnailWarning = ''
  const buildCreateForm = (includeCover) => {
    const form = new URLSearchParams()
    form.set('media_type', 'REELS')
    form.set('video_url', cleanVideoUrl)
    if (caption) form.set('caption', String(caption).trim().slice(0, INSTAGRAM_CAPTION_LIMIT))
    if (includeCover && cleanCoverUrl) form.set('cover_url', cleanCoverUrl)
    form.set('share_to_feed', shareToFeed ? 'true' : 'false')
    return form
  }

  let createRes
  try {
    createRes = await fetchJson(
      fetchImpl,
      `https://graph.facebook.com/${encodeURIComponent(version)}/${encodeURIComponent(cleanIgUserId)}/media`,
      {
        method: 'POST',
        headers: { ...authHeaders, 'Content-Type': 'application/x-www-form-urlencoded' },
        body: buildCreateForm(Boolean(cleanCoverUrl)).toString(),
      },
      timeoutMs,
    )
  } catch (error) {
    const isTimeout = error?.name === 'AbortError'
    throw Object.assign(
      new Error(
        isTimeout
          ? 'Instagram container creation timed out; outcome is uncertain. Check your Instagram account before retrying.'
          : 'Network error during Instagram container creation; outcome is uncertain. Check your Instagram account before retrying.',
      ),
      { code: 'instagram_publish_uncertain', uncertain: true },
    )
  }

  if (!createRes.response.ok && cleanCoverUrl && createRes.response.status === 400 && isInstagramCoverRejection(createRes.json)) {
    thumbnailStatus = 'failed'
    thumbnailWarning = 'Instagram rejected custom cover_url; published Reel with default frame.'
    try {
      createRes = await fetchJson(
        fetchImpl,
        `https://graph.facebook.com/${encodeURIComponent(version)}/${encodeURIComponent(cleanIgUserId)}/media`,
        {
          method: 'POST',
          headers: { ...authHeaders, 'Content-Type': 'application/x-www-form-urlencoded' },
          body: buildCreateForm(false).toString(),
        },
        timeoutMs,
      )
    } catch (error) {
      const isTimeout = error?.name === 'AbortError'
      throw Object.assign(
        new Error(
          isTimeout
            ? 'Instagram container creation timed out; outcome is uncertain. Check your Instagram account before retrying.'
            : 'Network error during Instagram container creation; outcome is uncertain. Check your Instagram account before retrying.',
        ),
        { code: 'instagram_publish_uncertain', uncertain: true },
      )
    }
  }

  if (!createRes.response.ok) {
    throw mapGraphFailure(createRes.response, createRes.json, token, 'container creation', true)
  }
  const containerId = String(createRes.json?.id || '').trim()
  if (!containerId) {
    throw Object.assign(
      new Error('Instagram did not return a container ID; outcome is uncertain. Check your Instagram account before retrying.'),
      { code: 'instagram_publish_uncertain', uncertain: true },
    )
  }

  if (typeof onContainerCreated === 'function') {
    await onContainerCreated(containerId)
  }

  // Step 2: Bounded container processing poll
  let ready = false
  for (let attempt = 0; attempt < Math.max(1, maxPollAttempts); attempt += 1) {
    let statusRes
    try {
      statusRes = await fetchJson(
        fetchImpl,
        `https://graph.facebook.com/${encodeURIComponent(version)}/${encodeURIComponent(containerId)}?fields=status_code,status`,
        { method: 'GET', headers: authHeaders },
        timeoutMs,
      )
    } catch (error) {
      const isTimeout = error?.name === 'AbortError'
      throw Object.assign(
        new Error(
          isTimeout
            ? 'Instagram container status check timed out; outcome is uncertain. Check your Instagram account before retrying.'
            : 'Network error while checking Instagram container status; outcome is uncertain. Check your Instagram account before retrying.',
        ),
        { code: 'instagram_processing_timeout', uncertain: true, containerId },
      )
    }
    if (!statusRes.response.ok) {
      const err = mapGraphFailure(statusRes.response, statusRes.json, token, 'container status check', true)
      err.containerId = containerId
      throw err
    }
    const statusCode = String(statusRes.json?.status_code || '').toUpperCase()
    if (statusCode === 'FINISHED') {
      ready = true
      break
    }
    if (statusCode === 'ERROR' || statusCode === 'EXPIRED') {
      const detail = sanitizeGraphErrorMessage(statusRes.json?.status, token)
      throw Object.assign(
        new Error(detail ? `Instagram video processing failed (${statusCode}): ${detail}` : `Instagram video processing failed (${statusCode}).`),
        { code: 'instagram_container_failed', uncertain: false, containerId },
      )
    }
    if (attempt + 1 < Math.max(1, maxPollAttempts)) {
      await sleepImpl(pollIntervalMs)
    }
  }

  if (!ready) {
    throw Object.assign(
      new Error('Instagram video processing timed out before finishing; check your Instagram account before retrying.'),
      { code: 'instagram_processing_timeout', uncertain: true, containerId },
    )
  }

  // Step 3: Publish Reels container
  const publishForm = new URLSearchParams()
  publishForm.set('creation_id', containerId)
  let publishRes
  try {
    publishRes = await fetchJson(
      fetchImpl,
      `https://graph.facebook.com/${encodeURIComponent(version)}/${encodeURIComponent(cleanIgUserId)}/media_publish`,
      {
        method: 'POST',
        headers: { ...authHeaders, 'Content-Type': 'application/x-www-form-urlencoded' },
        body: publishForm.toString(),
      },
      timeoutMs,
    )
  } catch (error) {
    const isTimeout = error?.name === 'AbortError'
    throw Object.assign(
      new Error(
        isTimeout
          ? 'Instagram publish request timed out; outcome is uncertain. Check your Instagram account before retrying.'
          : 'Network error during Instagram publish; outcome is uncertain. Check your Instagram account before retrying.',
      ),
      { code: 'instagram_publish_uncertain', uncertain: true, containerId },
    )
  }

  if (!publishRes.response.ok) {
    const err = mapGraphFailure(publishRes.response, publishRes.json, token, 'publish', true)
    err.containerId = containerId
    throw err
  }

  const mediaId = String(publishRes.json?.id || '').trim()
  if (!mediaId) {
    throw Object.assign(
      new Error('Instagram did not return a media ID; outcome is uncertain. Check your Instagram account before retrying.'),
      { code: 'instagram_publish_uncertain', uncertain: true, containerId },
    )
  }

  // Step 4: Best-effort permalink lookup (non-fatal)
  let permalink = ''
  try {
    const permRes = await fetchJson(
      fetchImpl,
      `https://graph.facebook.com/${encodeURIComponent(version)}/${encodeURIComponent(mediaId)}?fields=permalink`,
      { method: 'GET', headers: authHeaders },
      Math.min(timeoutMs, 15_000),
    )
    if (permRes.response.ok && permRes.json?.permalink) {
      permalink = String(permRes.json.permalink).trim()
    }
  } catch {
    permalink = ''
  }

  return {
    mediaId,
    containerId,
    permalink,
    thumbnailStatus,
    thumbnailWarning,
  }
}
