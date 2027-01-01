import { PINTEREST_API_DEFAULT_BASE } from './pinterestOAuth.js'

const WHATSAPP_DISPLAY_NUMBER = '+91 93362 54564'
const WHATSAPP_LINK = 'https://wa.me/919336254564'
const CALL_LINK = 'tel:+919336254564'
const PINTEREST_DESCRIPTION_LIMIT = 800
const PINTEREST_TITLE_LIMIT = 100
export const PINTEREST_PUBLISH_BUDGET_MS = 210_000
export const PINTEREST_PIN_CREATE_RESERVE_MS = 30_000

function apiBase(env = process.env) {
  const custom = String(env.PINTEREST_API_BASE_URL || '').trim().replace(/\/+$/, '')
  return custom || PINTEREST_API_DEFAULT_BASE
}

function isValidHttpsUrl(rawUrl) {
  try {
    const parsed = new URL(String(rawUrl || '').trim())
    return parsed.protocol === 'https:' && Boolean(parsed.hostname)
  } catch {
    return false
  }
}

function sanitizeErrorMessage(rawMessage, secretToken = '') {
  let msg = String(rawMessage || '').replace(/\s+/g, ' ').trim()
  if (secretToken) {
    msg = msg.split(secretToken).join('[redacted]')
  }
  return msg.slice(0, 300)
}

function defaultSleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, Math.max(0, ms)))
}

export function buildPinterestPinUrl(pinId) {
  const id = String(pinId || '').trim()
  return id ? `https://www.pinterest.com/pin/${encodeURIComponent(id)}/` : ''
}

export function buildPinterestPinDescription(job = {}, linkedPost = null) {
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
  const parts = []
  if (baseText) parts.push(baseText)
  if (blogUrl && !baseText.includes(blogUrl)) {
    parts.push(`Read more: ${blogUrl}`)
  }
  if (job?.showContactBranding !== false) {
    parts.push(`WhatsApp: ${WHATSAPP_DISPLAY_NUMBER} (${WHATSAPP_LINK})\nCall: ${CALL_LINK}`)
  }
  return parts.join('\n\n').slice(0, PINTEREST_DESCRIPTION_LIMIT)
}

async function fetchWithTimeout(fetchImpl, url, init, timeoutMs) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), Math.max(1, timeoutMs))
  try {
    return await fetchImpl(url, { ...init, signal: controller.signal })
  } finally {
    clearTimeout(timer)
  }
}

function remainingBudgetMs(deadlineMs, nowImpl) {
  return deadlineMs - nowImpl()
}

function budgetExceededError({
  stage,
  code = 'pinterest_processing_timeout',
  uncertain = false,
  mediaId = '',
  uploadStatus = 0,
  lastStatus = '',
} = {}) {
  const details = []
  if (uploadStatus) details.push(`upload HTTP ${uploadStatus}`)
  if (lastStatus) details.push(`last status: ${lastStatus}`)
  const suffix = details.length ? ` (${details.join('; ')})` : ''
  return Object.assign(
    new Error(`Pinterest publishing time budget expired ${stage}${suffix}. POST /v5/pins was not called.`),
    {
      code,
      uncertain,
      ...(mediaId ? { mediaId } : {}),
      ...(uploadStatus ? { uploadStatus } : {}),
      ...(lastStatus ? { lastStatus } : {}),
    },
  )
}

function resolveStepTimeoutMs(desiredMs, availableMs, errorDetails) {
  if (availableMs <= 0) {
    throw budgetExceededError(errorDetails)
  }
  return Math.max(1, Math.min(desiredMs, availableMs))
}

function mapPinterestError(response, json, token, contextLabel, uncertainOnServerError = true) {
  if (response.status === 401) {
    return Object.assign(
      new Error('Pinterest access token expired or is invalid. Reconnect your Pinterest account and try again.'),
      { code: 'pinterest_token_expired', uncertain: false, httpStatus: 401 },
    )
  }
  if (uncertainOnServerError && response.status >= 500) {
    return Object.assign(
      new Error(`Pinterest returned a server error during ${contextLabel}; outcome is uncertain. Check your Pinterest board before retrying.`),
      { code: 'pinterest_publish_uncertain', uncertain: true, httpStatus: response.status },
    )
  }
  const safeMsg = sanitizeErrorMessage(json?.message || json?.error?.message, token)
  return Object.assign(
    new Error(safeMsg ? `Pinterest ${contextLabel} failed: ${safeMsg}` : `Pinterest ${contextLabel} failed (HTTP ${response.status}).`),
    { code: 'pinterest_publish_failed', uncertain: false, httpStatus: response.status },
  )
}

export async function publishVideoPinToPinterest({
  accessToken,
  boardId,
  videoBuffer,
  videoFilename = 'video.mp4',
  videoMimeType = 'video/mp4',
  title = '',
  description = '',
  link = '',
  coverImageUrl = '',
  env = process.env,
  fetchImpl = fetch,
  sleepImpl = defaultSleep,
  nowImpl = Date.now,
  deadlineMs = null,
  onMediaRegistered = null,
  maxPollAttempts = 30,
  pollIntervalMs = 6000,
  initialPollDelayMs = 5000,
  timeoutMs = 30_000,
  pinCreateReserveMs = PINTEREST_PIN_CREATE_RESERVE_MS,
} = {}) {
  const token = String(accessToken || '').trim()
  const cleanBoardId = String(boardId || '').trim()
  const cleanLink = String(link || '').trim()
  if (!token) {
    throw Object.assign(new Error('Verified Pinterest access token is required.'), {
      code: 'pinterest_not_connected',
      uncertain: false,
    })
  }
  if (!cleanBoardId) {
    throw Object.assign(new Error('A target Pinterest board ID is required.'), {
      code: 'pinterest_board_required',
      uncertain: false,
    })
  }
  if (!videoBuffer || !videoBuffer.length) {
    throw Object.assign(new Error('Approved video binary data is missing.'), {
      code: 'pinterest_video_missing',
      uncertain: false,
    })
  }
  if (cleanLink && !isValidHttpsUrl(cleanLink)) {
    throw Object.assign(new Error('Pinterest Pin destination link must be a valid HTTPS URL.'), {
      code: 'pinterest_invalid_link',
      uncertain: false,
    })
  }

  const base = apiBase(env)
  const authHeaders = { Authorization: `Bearer ${token}` }
  const effectiveDeadlineMs = Number.isFinite(Number(deadlineMs)) && Number(deadlineMs) > 0
    ? Number(deadlineMs)
    : nowImpl() + PINTEREST_PUBLISH_BUDGET_MS
  const safeReserveMs = Math.max(0, Number(pinCreateReserveMs) || 0)

  // Step 1: Register media upload (POST /v5/media)
  const registerTimeoutMs = resolveStepTimeoutMs(
    timeoutMs,
    remainingBudgetMs(effectiveDeadlineMs, nowImpl),
    { stage: 'before media registration', code: 'pinterest_media_register_failed', uncertain: false },
  )
  let registerRes
  let registerJson = {}
  try {
    registerRes = await fetchWithTimeout(
      fetchImpl,
      `${base}/media`,
      {
        method: 'POST',
        headers: { ...authHeaders, 'Content-Type': 'application/json' },
        body: JSON.stringify({ media_type: 'video' }),
      },
      registerTimeoutMs,
    )
    registerJson = await registerRes.json().catch(() => ({}))
  } catch (error) {
    const isTimeout = error?.name === 'AbortError'
    throw Object.assign(
      new Error(isTimeout ? 'Pinterest media registration timed out.' : 'Network error during Pinterest media registration.'),
      { code: 'pinterest_media_register_failed', uncertain: false },
    )
  }

  if (!registerRes.ok) {
    throw mapPinterestError(registerRes, registerJson, token, 'media registration', false)
  }

  const mediaId = String(registerJson?.media_id || '').trim()
  const uploadUrl = String(registerJson?.upload_url || '').trim()
  const uploadParams = registerJson?.upload_parameters
  if (!mediaId || !isValidHttpsUrl(uploadUrl) || !uploadParams || typeof uploadParams !== 'object') {
    throw Object.assign(new Error('Pinterest returned incomplete or invalid media upload parameters.'), {
      code: 'pinterest_invalid_upload_url',
      uncertain: false,
    })
  }

  if (typeof onMediaRegistered === 'function') {
    await onMediaRegistered(mediaId)
  }

  // Step 2: Upload MP4 binary to presigned upload_url (DO NOT send Pinterest Bearer token)
  const uploadTimeoutMs = resolveStepTimeoutMs(
    Math.max(timeoutMs, 60_000),
    remainingBudgetMs(effectiveDeadlineMs, nowImpl),
    { stage: 'before MP4 upload', code: 'pinterest_upload_failed', uncertain: false, mediaId },
  )
  const formData = new FormData()
  for (const [key, value] of Object.entries(uploadParams)) {
    formData.append(key, String(value ?? ''))
  }
  formData.append('file', new Blob([videoBuffer], { type: videoMimeType }), videoFilename)

  let uploadRes
  try {
    uploadRes = await fetchWithTimeout(
      fetchImpl,
      uploadUrl,
      { method: 'POST', body: formData },
      uploadTimeoutMs,
    )
  } catch (error) {
    const isTimeout = error?.name === 'AbortError'
    throw Object.assign(
      new Error(isTimeout ? 'Pinterest MP4 upload timed out.' : 'Network error during Pinterest MP4 upload.'),
      { code: 'pinterest_upload_failed', uncertain: false, mediaId },
    )
  }

  if (!uploadRes.ok) {
    throw Object.assign(
      new Error(`Pinterest MP4 binary upload failed (HTTP ${uploadRes.status}).`),
      { code: 'pinterest_upload_failed', uncertain: false, mediaId, httpStatus: uploadRes.status, uploadStatus: uploadRes.status },
    )
  }

  const uploadStatus = uploadRes.status
  if (initialPollDelayMs > 0) {
    const availableBeforeDelay = remainingBudgetMs(effectiveDeadlineMs, nowImpl) - safeReserveMs
    if (availableBeforeDelay <= 0) {
      throw budgetExceededError({
        stage: 'before initial media status delay',
        code: 'pinterest_processing_timeout',
        uncertain: false,
        mediaId,
        uploadStatus,
      })
    }
    await sleepImpl(Math.min(initialPollDelayMs, availableBeforeDelay))
  }

  // Step 3: Poll media processing status (GET /v5/media/{media_id}) with bounded retries.
  // Reserve safeReserveMs for Step 4 (POST /v5/pins) + job-status persistence.
  // POST /v5/pins has not been called yet, so timeouts/failures here are not uncertain Pin creations.
  let ready = false
  let lastStatus = ''
  for (let attempt = 0; attempt < Math.max(1, maxPollAttempts); attempt += 1) {
    const availableForPoll = remainingBudgetMs(effectiveDeadlineMs, nowImpl) - safeReserveMs
    const pollTimeoutMs = resolveStepTimeoutMs(
      timeoutMs,
      availableForPoll,
      {
        stage: 'during media processing',
        code: 'pinterest_processing_timeout',
        uncertain: false,
        mediaId,
        uploadStatus,
        lastStatus: lastStatus || 'unknown',
      },
    )
    let statusRes
    let statusJson = {}
    try {
      statusRes = await fetchWithTimeout(
        fetchImpl,
        `${base}/media/${encodeURIComponent(mediaId)}`,
        { method: 'GET', headers: authHeaders },
        pollTimeoutMs,
      )
      statusJson = await statusRes.json().catch(() => ({}))
    } catch (error) {
      const isTimeout = error?.name === 'AbortError'
      const statusDetail = lastStatus ? `; last status: ${lastStatus}` : ''
      throw Object.assign(
        new Error(
          isTimeout
            ? `Pinterest media status check timed out (upload HTTP ${uploadStatus}${statusDetail}). POST /v5/pins was not called.`
            : `Network error while checking Pinterest media status (upload HTTP ${uploadStatus}${statusDetail}). POST /v5/pins was not called.`,
        ),
        { code: 'pinterest_processing_timeout', uncertain: false, mediaId, uploadStatus, lastStatus },
      )
    }
    if (!statusRes.ok) {
      const err = mapPinterestError(statusRes, statusJson, token, 'media status check', false)
      err.mediaId = mediaId
      err.uploadStatus = uploadStatus
      err.lastStatus = lastStatus
      throw err
    }
    const status = String(statusJson?.status || '').toLowerCase()
    if (status) {
      lastStatus = status
    }
    if (status === 'succeeded') {
      ready = true
      break
    }
    if (status === 'failed') {
      throw Object.assign(
        new Error(`Pinterest video processing failed (upload HTTP ${uploadStatus}; last status: failed). POST /v5/pins was not called.`),
        { code: 'pinterest_media_failed', uncertain: false, mediaId, uploadStatus, lastStatus: 'failed' },
      )
    }
    if (attempt + 1 < Math.max(1, maxPollAttempts)) {
      const availableForSleep = remainingBudgetMs(effectiveDeadlineMs, nowImpl) - safeReserveMs
      if (availableForSleep <= 0) {
        break
      }
      await sleepImpl(Math.min(pollIntervalMs, availableForSleep))
    }
  }

  if (!ready) {
    const statusDetail = lastStatus || 'unknown'
    throw Object.assign(
      new Error(`Pinterest video processing timed out before finishing (upload HTTP ${uploadStatus}; last status: ${statusDetail}). POST /v5/pins was not called.`),
      { code: 'pinterest_processing_timeout', uncertain: false, mediaId, uploadStatus, lastStatus: statusDetail },
    )
  }

  // Step 4: Create Video Pin (POST /v5/pins) — only if full reserve time remains
  const remainingForPin = remainingBudgetMs(effectiveDeadlineMs, nowImpl)
  if (remainingForPin < safeReserveMs) {
    throw budgetExceededError({
      stage: 'before Pin creation',
      code: 'pinterest_processing_timeout',
      uncertain: false,
      mediaId,
      uploadStatus,
      lastStatus: 'succeeded',
    })
  }
  const pinTimeoutMs = Math.max(1, Math.min(timeoutMs, remainingForPin))
  const cleanCoverImageUrl = String(coverImageUrl || '').trim()
  let effectiveCoverImageUrl = ''
  let thumbnailStatus = 'skipped'
  let thumbnailWarning = ''
  if (cleanCoverImageUrl) {
    if (isValidHttpsUrl(cleanCoverImageUrl)) {
      effectiveCoverImageUrl = cleanCoverImageUrl
      thumbnailStatus = 'applied'
    } else {
      thumbnailStatus = 'failed'
      thumbnailWarning = 'Pinterest cover_image_url must be a valid HTTPS URL; creating Video Pin without custom cover.'
    }
  }
  const buildPinPayload = (withCover) => ({
    board_id: cleanBoardId,
    title: String(title || '').trim().slice(0, PINTEREST_TITLE_LIMIT),
    description: String(description || '').trim().slice(0, PINTEREST_DESCRIPTION_LIMIT),
    ...(cleanLink ? { link: cleanLink } : {}),
    media_source: {
      source_type: 'video_id',
      media_id: mediaId,
      ...(withCover && effectiveCoverImageUrl ? { cover_image_url: effectiveCoverImageUrl } : {}),
    },
  })

  let pinRes
  let pinJson = {}
  try {
    pinRes = await fetchWithTimeout(
      fetchImpl,
      `${base}/pins`,
      {
        method: 'POST',
        headers: { ...authHeaders, 'Content-Type': 'application/json' },
        body: JSON.stringify(buildPinPayload(Boolean(effectiveCoverImageUrl))),
      },
      pinTimeoutMs,
    )
    pinJson = await pinRes.json().catch(() => ({}))
  } catch (error) {
    const isTimeout = error?.name === 'AbortError'
    throw Object.assign(
      new Error(
        isTimeout
          ? 'Pinterest Pin creation timed out; outcome is uncertain. Check your Pinterest board before retrying.'
          : 'Network error during Pinterest Pin creation; outcome is uncertain. Check your Pinterest board before retrying.',
      ),
      { code: 'pinterest_publish_uncertain', uncertain: true, mediaId },
    )
  }

  if (
    !pinRes.ok
    && effectiveCoverImageUrl
    && pinRes.status === 400
    && /cover_image|cover image|thumbnail/i.test(String(pinJson?.message || ''))
    && remainingBudgetMs(effectiveDeadlineMs, nowImpl) >= safeReserveMs
  ) {
    thumbnailStatus = 'failed'
    thumbnailWarning = 'Pinterest rejected cover_image_url; created Video Pin with default frame.'
    const retryTimeoutMs = Math.max(1, Math.min(timeoutMs, remainingBudgetMs(effectiveDeadlineMs, nowImpl)))
    try {
      pinRes = await fetchWithTimeout(
        fetchImpl,
        `${base}/pins`,
        {
          method: 'POST',
          headers: { ...authHeaders, 'Content-Type': 'application/json' },
          body: JSON.stringify(buildPinPayload(false)),
        },
        retryTimeoutMs,
      )
      pinJson = await pinRes.json().catch(() => ({}))
    } catch (error) {
      const isTimeout = error?.name === 'AbortError'
      throw Object.assign(
        new Error(
          isTimeout
            ? 'Pinterest Pin creation timed out; outcome is uncertain. Check your Pinterest board before retrying.'
            : 'Network error during Pinterest Pin creation; outcome is uncertain. Check your Pinterest board before retrying.',
        ),
        { code: 'pinterest_publish_uncertain', uncertain: true, mediaId },
      )
    }
  }

  if (!pinRes.ok) {
    const err = mapPinterestError(pinRes, pinJson, token, 'Pin creation', true)
    err.mediaId = mediaId
    throw err
  }

  const pinId = String(pinJson?.id || '').trim()
  if (!pinId) {
    throw Object.assign(
      new Error('Pinterest did not return a Pin ID; outcome is uncertain. Check your Pinterest board before retrying.'),
      { code: 'pinterest_publish_uncertain', uncertain: true, mediaId },
    )
  }

  return {
    mediaId,
    pinId,
    pinUrl: buildPinterestPinUrl(pinId),
    uploadStatus,
    thumbnailStatus,
    thumbnailWarning,
  }
}
