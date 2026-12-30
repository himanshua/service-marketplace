import { sanitizeXErrorMessage } from './xOAuth.js'

export const X_API_BASE = 'https://api.x.com/2'
export const X_MAX_POST_LENGTH = 280
export const X_MAX_VIDEO_DURATION_SECONDS = 1200 // 20 min for regular tweet_video Posts
export const X_MAX_VIDEO_BYTES = 512 * 1024 * 1024 // 512 MB standard X video ceiling
export const X_UPLOAD_CHUNK_BYTES = 4 * 1024 * 1024 // 4 MB chunks (safely under 5 MB per segment limit)
export const X_MAX_POLL_ATTEMPTS = 12
export const X_DEFAULT_POLL_INTERVAL_MS = 2_500

export function buildXPostUrl(username, postId) {
  const cleanId = String(postId || '').trim()
  if (!cleanId) return ''
  const cleanUser = String(username || '').trim().replace(/^@/, '')
  return cleanUser
    ? `https://x.com/${encodeURIComponent(cleanUser)}/status/${encodeURIComponent(cleanId)}`
    : `https://x.com/i/web/status/${encodeURIComponent(cleanId)}`
}

export function buildXPostText(job = {}, linkedPost = null) {
  const title = String(linkedPost?.title || job?.title || '').trim()
  const slug = String(linkedPost?.slug || '').trim()
  const blogUrl = slug ? `https://aheadterra.com/blog/${slug}` : ''
  if (!blogUrl) return title.slice(0, X_MAX_POST_LENGTH)
  if (!title) return blogUrl.slice(0, X_MAX_POST_LENGTH)
  if (title.includes(blogUrl)) return title.slice(0, X_MAX_POST_LENGTH)
  const suffix = `\n\n${blogUrl}`
  const availableForTitle = X_MAX_POST_LENGTH - suffix.length
  if (availableForTitle <= 0) return blogUrl.slice(0, X_MAX_POST_LENGTH)
  const trimmedTitle = title.length > availableForTitle
    ? `${title.slice(0, Math.max(0, availableForTitle - 1)).trimEnd()}…`
    : title
  return `${trimmedTitle}${suffix}`.slice(0, X_MAX_POST_LENGTH)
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

function defaultSleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

export async function initializeXMediaUpload({
  accessToken,
  totalBytes,
  mediaType = 'video/mp4',
  mediaCategory = 'tweet_video',
  env = process.env,
  fetchImpl = fetch,
  timeoutMs = 20_000,
}) {
  const size = Number(totalBytes || 0)
  if (!Number.isInteger(size) || size <= 0) {
    throw Object.assign(new Error('Valid video file size is required for X media upload.'), {
      code: 'x_invalid_file_size',
      uncertain: false,
    })
  }
  if (size > X_MAX_VIDEO_BYTES) {
    throw Object.assign(new Error('Video exceeds the 512 MB X upload limit.'), {
      code: 'x_file_too_large',
      uncertain: false,
    })
  }
  let response
  let json = {}
  try {
    response = await fetchWithTimeout(
      fetchImpl,
      `${X_API_BASE}/media/upload/initialize`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          total_bytes: size,
          media_type: mediaType,
          media_category: mediaCategory,
        }),
      },
      timeoutMs,
    )
    json = await response.json().catch(() => ({}))
  } catch (error) {
    throw Object.assign(
      new Error(sanitizeXErrorMessage(error?.message || 'X media upload initialization failed.', [accessToken, env.X_CLIENT_SECRET])),
      { code: 'x_media_init_failed', uncertain: false },
    )
  }
  if (!response.ok) {
    const isUnauthorized = response.status === 401
    throw Object.assign(
      new Error(
        isUnauthorized
          ? 'X access token is invalid or expired. Reconnect your X account.'
          : `X media initialization failed: ${sanitizeXErrorMessage(json?.detail || json?.title || `HTTP ${response.status}`, [accessToken, env.X_CLIENT_SECRET])}`,
      ),
      {
        code: isUnauthorized ? 'x_token_expired' : 'x_media_init_failed',
        uncertain: false,
        httpStatus: response.status,
      },
    )
  }
  const mediaId = String(json?.data?.id || json?.media_id_string || json?.media_id || '').trim()
  if (!mediaId) {
    throw Object.assign(new Error('X did not return a media_id from initialize.'), {
      code: 'x_media_init_incomplete',
      uncertain: false,
    })
  }
  return mediaId
}

export async function appendXMediaChunks({
  accessToken,
  mediaId,
  videoBuffer,
  chunkBytes = X_UPLOAD_CHUNK_BYTES,
  mediaType = 'video/mp4',
  env = process.env,
  fetchImpl = fetch,
  timeoutMs = 60_000,
}) {
  const buf = Buffer.isBuffer(videoBuffer) ? videoBuffer : Buffer.from(videoBuffer || [])
  if (!buf.length) {
    throw Object.assign(new Error('Video buffer is empty.'), {
      code: 'x_empty_video',
      uncertain: false,
      mediaId: String(mediaId || ''),
    })
  }
  const step = Math.min(Math.max(1024, Math.floor(Number(chunkBytes) || X_UPLOAD_CHUNK_BYTES)), 5 * 1024 * 1024)
  let segmentIndex = 0
  for (let offset = 0; offset < buf.length; offset += step) {
    const end = Math.min(offset + step, buf.length)
    const chunk = buf.subarray(offset, end)
    const fd = new FormData()
    fd.append('segment_index', String(segmentIndex))
    fd.append('media', new Blob([chunk], { type: mediaType }), `chunk-${segmentIndex}.mp4`)
    let response
    let json = {}
    try {
      response = await fetchWithTimeout(
        fetchImpl,
        `${X_API_BASE}/media/upload/${encodeURIComponent(String(mediaId))}/append`,
        {
          method: 'POST',
          headers: { Authorization: `Bearer ${accessToken}` },
          body: fd,
        },
        timeoutMs,
      )
      json = await response.json().catch(() => ({}))
    } catch {
      throw Object.assign(new Error('Network error while uploading video chunk to X.'), {
        code: 'x_media_append_failed',
        uncertain: false,
        mediaId: String(mediaId),
      })
    }
    if (!response.ok) {
      const isUnauthorized = response.status === 401
      throw Object.assign(
        new Error(
          isUnauthorized
            ? 'X access token is invalid or expired. Reconnect your X account.'
            : `X video chunk upload failed: ${sanitizeXErrorMessage(json?.detail || json?.title || `HTTP ${response.status}`, [accessToken, env.X_CLIENT_SECRET])}`,
        ),
        {
          code: isUnauthorized ? 'x_token_expired' : 'x_media_append_failed',
          uncertain: false,
          httpStatus: response.status,
          mediaId: String(mediaId),
        },
      )
    }
    segmentIndex += 1
  }
  return segmentIndex
}

export async function finalizeXMediaUpload({
  accessToken,
  mediaId,
  env = process.env,
  fetchImpl = fetch,
  timeoutMs = 20_000,
}) {
  let response
  let json = {}
  try {
    response = await fetchWithTimeout(
      fetchImpl,
      `${X_API_BASE}/media/upload/${encodeURIComponent(String(mediaId))}/finalize`,
      {
        method: 'POST',
        headers: { Authorization: `Bearer ${accessToken}` },
      },
      timeoutMs,
    )
    json = await response.json().catch(() => ({}))
  } catch (error) {
    throw Object.assign(
      new Error(sanitizeXErrorMessage(error?.message || 'X media finalize request failed.', [accessToken, env.X_CLIENT_SECRET])),
      { code: 'x_media_finalize_failed', uncertain: false, mediaId: String(mediaId) },
    )
  }
  if (!response.ok) {
    const isUnauthorized = response.status === 401
    throw Object.assign(
      new Error(
        isUnauthorized
          ? 'X access token is invalid or expired. Reconnect your X account.'
          : `X media finalize failed: ${sanitizeXErrorMessage(json?.detail || json?.title || `HTTP ${response.status}`, [accessToken, env.X_CLIENT_SECRET])}`,
      ),
      {
        code: isUnauthorized ? 'x_token_expired' : 'x_media_finalize_failed',
        uncertain: false,
        httpStatus: response.status,
        mediaId: String(mediaId),
      },
    )
  }
  return json?.data?.processing_info || json?.processing_info || null
}

export async function pollXMediaStatus({
  accessToken,
  mediaId,
  initialProcessingInfo = null,
  fetchImpl = fetch,
  sleepImpl = defaultSleep,
  maxAttempts = X_MAX_POLL_ATTEMPTS,
  defaultIntervalMs = X_DEFAULT_POLL_INTERVAL_MS,
  timeoutMs = 15_000,
}) {
  let info = initialProcessingInfo
  if (info?.state === 'succeeded') return 'succeeded'
  if (info?.state === 'failed') {
    throw Object.assign(new Error('X video processing failed.'), {
      code: 'x_media_processing_failed',
      uncertain: false,
      mediaId: String(mediaId),
    })
  }
  if (!info) return 'succeeded'

  for (let attempt = 0; attempt < Math.max(1, maxAttempts); attempt += 1) {
    const waitMs = Math.max(500, Number(info?.check_after_secs || 0) * 1000 || defaultIntervalMs)
    await sleepImpl(waitMs)
    let response
    let json = {}
    try {
      response = await fetchWithTimeout(
        fetchImpl,
        `${X_API_BASE}/media/upload?command=STATUS&media_id=${encodeURIComponent(String(mediaId))}`,
        {
          method: 'GET',
          headers: { Authorization: `Bearer ${accessToken}` },
        },
        timeoutMs,
      )
      json = await response.json().catch(() => ({}))
    } catch {
      if (attempt === maxAttempts - 1) {
        throw Object.assign(new Error('Timed out checking X video processing status.'), {
          code: 'x_media_poll_timeout',
          uncertain: false,
          mediaId: String(mediaId),
        })
      }
      continue
    }
    if (!response.ok) {
      if (response.status === 401) {
        throw Object.assign(new Error('X access token is invalid or expired. Reconnect your X account.'), {
          code: 'x_token_expired',
          uncertain: false,
          mediaId: String(mediaId),
        })
      }
      throw Object.assign(new Error(`X video status check failed (HTTP ${response.status}).`), {
        code: 'x_media_status_failed',
        uncertain: false,
        mediaId: String(mediaId),
      })
    }
    info = json?.data?.processing_info || json?.processing_info || null
    const state = String(info?.state || '').toLowerCase()
    if (!state || state === 'succeeded') return 'succeeded'
    if (state === 'failed') {
      throw Object.assign(new Error('X video processing failed.'), {
        code: 'x_media_processing_failed',
        uncertain: false,
        mediaId: String(mediaId),
      })
    }
  }
  throw Object.assign(new Error('X video is still processing. Please try again shortly.'), {
    code: 'x_media_poll_timeout',
    uncertain: false,
    mediaId: String(mediaId),
  })
}

export async function createXVideoPost({
  accessToken,
  mediaId,
  text,
  username = '',
  env = process.env,
  fetchImpl = fetch,
  timeoutMs = 30_000,
}) {
  const safeText = String(text || '').trim().slice(0, X_MAX_POST_LENGTH)
  let response
  let json = {}
  try {
    response = await fetchWithTimeout(
      fetchImpl,
      `${X_API_BASE}/tweets`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          text: safeText,
          media: { media_ids: [String(mediaId)] },
        }),
      },
      timeoutMs,
    )
    json = await response.json().catch(() => ({}))
  } catch (error) {
    const isTimeout = error?.name === 'AbortError'
    throw Object.assign(
      new Error(
        isTimeout
          ? 'X post request timed out; outcome is uncertain. Check your X profile before retrying.'
          : 'Network error during X post creation; outcome is uncertain. Check your X profile before retrying.',
      ),
      { code: 'x_publish_uncertain', uncertain: true, mediaId: String(mediaId) },
    )
  }

  if (!response.ok) {
    if (response.status >= 500) {
      throw Object.assign(
        new Error('X returned a server error; publish outcome is uncertain. Check your X profile before retrying.'),
        { code: 'x_publish_uncertain', uncertain: true, httpStatus: response.status, mediaId: String(mediaId) },
      )
    }
    const isUnauthorized = response.status === 401
    const safeMsg = sanitizeXErrorMessage(json?.detail || json?.title || `HTTP ${response.status}`, [accessToken, env.X_CLIENT_SECRET])
    throw Object.assign(
      new Error(
        isUnauthorized
          ? 'X access token is invalid or expired. Reconnect your X account.'
          : `X publish failed: ${safeMsg}`,
      ),
      {
        code: isUnauthorized ? 'x_token_expired' : 'x_publish_failed',
        uncertain: false,
        httpStatus: response.status,
        mediaId: String(mediaId),
      },
    )
  }

  const postId = String(json?.data?.id || '').trim()
  if (!postId) {
    throw Object.assign(
      new Error('X did not return a post ID; publish outcome is uncertain. Check your X profile before retrying.'),
      { code: 'x_publish_uncertain', uncertain: true, mediaId: String(mediaId) },
    )
  }
  return {
    mediaId: String(mediaId),
    postId,
    postUrl: buildXPostUrl(username, postId),
  }
}

export function resolveStoredXDurationSeconds(job = {}) {
  const candidates = [job?.outputDurationSec, job?.combinedAudioDurationSec, job?.durationSeconds]
  for (const raw of candidates) {
    const num = Number(raw || 0)
    if (Number.isFinite(num) && num > 0) return num
  }
  return 0
}

export async function resolveEffectiveXDurationSeconds({
  job = {},
  videoPath = '',
  probeDurationImpl = null,
} = {}) {
  const storedOutput = Number(job?.outputDurationSec || 0)
  if (Number.isFinite(storedOutput) && storedOutput > 0) {
    return storedOutput
  }
  const fallback = resolveStoredXDurationSeconds(job)
  if (videoPath && typeof probeDurationImpl === 'function') {
    const probed = await probeDurationImpl(videoPath).catch(() => NaN)
    const probedNum = Number(probed)
    if (Number.isFinite(probedNum) && probedNum > 0) {
      return probedNum
    }
  }
  if (fallback > 0) return fallback
  throw Object.assign(
    new Error('Could not verify video duration before publishing to X. Automatic trimming is disabled.'),
    { code: 'x_duration_unknown', uncertain: false },
  )
}

export async function publishVideoToX({
  accessToken,
  videoBuffer,
  text,
  username = '',
  durationSeconds = 0,
  env = process.env,
  fetchImpl = fetch,
  sleepImpl = defaultSleep,
  maxPollAttempts = X_MAX_POLL_ATTEMPTS,
  defaultIntervalMs = X_DEFAULT_POLL_INTERVAL_MS,
}) {
  const dur = Number(durationSeconds || 0)
  if (Number.isFinite(dur) && dur > X_MAX_VIDEO_DURATION_SECONDS) {
    throw Object.assign(
      new Error(`Video duration (${Math.round(dur)}s) exceeds the ${X_MAX_VIDEO_DURATION_SECONDS}s X limit.`),
      { code: 'x_video_too_long', uncertain: false },
    )
  }
  const mediaId = await initializeXMediaUpload({
    accessToken,
    totalBytes: videoBuffer?.length || 0,
    env,
    fetchImpl,
  })
  await appendXMediaChunks({
    accessToken,
    mediaId,
    videoBuffer,
    env,
    fetchImpl,
  })
  const processingInfo = await finalizeXMediaUpload({
    accessToken,
    mediaId,
    env,
    fetchImpl,
  })
  await pollXMediaStatus({
    accessToken,
    mediaId,
    initialProcessingInfo: processingInfo,
    fetchImpl,
    sleepImpl,
    maxAttempts: maxPollAttempts,
    defaultIntervalMs,
  })
  return createXVideoPost({
    accessToken,
    mediaId,
    text,
    username,
    env,
    fetchImpl,
  })
}
