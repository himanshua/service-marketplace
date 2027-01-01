import { appendPermanentContactDetails } from './contactFooter.js'
import { sanitizeLinkedInErrorMessage } from './linkedinOAuth.js'

const WHATSAPP_DISPLAY_NUMBER = '+91 93362 54564'
const WHATSAPP_LINK = 'https://wa.me/919336254564'
const CALL_LINK = 'tel:+919336254564'

export const LINKEDIN_API_BASE = 'https://api.linkedin.com/rest'
export const LINKEDIN_DEFAULT_API_VERSION = '202611'
export const LINKEDIN_MAX_COMMENTARY_LENGTH = 3000
export const LINKEDIN_MAX_VIDEO_BYTES = 200 * 1024 * 1024 // 200 MB safety ceiling for serverless memory/runtime
export const LINKEDIN_MAX_POLL_ATTEMPTS = 12
export const LINKEDIN_DEFAULT_POLL_INTERVAL_MS = 2_500

export function linkedinApiVersion(env = process.env) {
  const configured = String(env.LINKEDIN_API_VERSION || '').trim()
  return /^\d{6}$/.test(configured) ? configured : LINKEDIN_DEFAULT_API_VERSION
}

function linkedinHeaders(accessToken, env = process.env, extra = {}) {
  return {
    Authorization: `Bearer ${accessToken}`,
    'X-Restli-Protocol-Version': '2.0.0',
    'Linkedin-Version': linkedinApiVersion(env),
    ...extra,
  }
}

export function buildLinkedInPostUrl(postUrn) {
  const urn = String(postUrn || '').trim()
  if (!urn) return ''
  return `https://www.linkedin.com/feed/update/${encodeURIComponent(urn)}`
}

export function buildLinkedInPostCommentary(job = {}, linkedPost = null) {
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
  const extraLines = blogUrl && !baseText.includes(blogUrl) ? [`Read more: ${blogUrl}`] : []
  return appendPermanentContactDetails(baseText, { maxChars: LINKEDIN_MAX_COMMENTARY_LENGTH, extraLines })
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

function headerValue(headers, name) {
  if (!headers) return ''
  if (typeof headers.get === 'function') {
    return String(headers.get(name) || headers.get(name.toLowerCase()) || '').trim()
  }
  const key = Object.keys(headers).find((item) => item.toLowerCase() === name.toLowerCase())
  return key ? String(headers[key] || '').trim() : ''
}

export async function initializeLinkedInVideoUpload({
  accessToken,
  authorUrn,
  fileSizeBytes,
  uploadThumbnail = false,
  env = process.env,
  fetchImpl = fetch,
  timeoutMs = 20_000,
}) {
  const owner = String(authorUrn || '').trim()
  const size = Number(fileSizeBytes || 0)
  if (!owner.startsWith('urn:li:person:')) {
    throw Object.assign(new Error('LinkedIn personal member author URN is required.'), {
      code: 'linkedin_invalid_author',
      uncertain: false,
    })
  }
  if (!Number.isFinite(size) || size <= 0) {
    throw Object.assign(new Error('Valid video file size is required for LinkedIn upload.'), {
      code: 'linkedin_invalid_file_size',
      uncertain: false,
    })
  }
  if (size > LINKEDIN_MAX_VIDEO_BYTES) {
    throw Object.assign(new Error('Video exceeds the 200 MB LinkedIn upload safety limit.'), {
      code: 'linkedin_file_too_large',
      uncertain: false,
    })
  }

  const sendInit = async (includeThumbnail) => {
    const res = await fetchWithTimeout(
      fetchImpl,
      `${LINKEDIN_API_BASE}/videos?action=initializeUpload`,
      {
        method: 'POST',
        headers: linkedinHeaders(accessToken, env, { 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          initializeUploadRequest: {
            owner,
            fileSizeBytes: Math.floor(size),
            uploadCaptions: false,
            uploadThumbnail: Boolean(includeThumbnail),
          },
        }),
      },
      timeoutMs,
    )
    const data = await res.json().catch(() => ({}))
    return { res, data }
  }

  let response
  let json = {}
  let thumbnailUploadFallback = false
  let thumbnailWarning = ''
  try {
    const first = await sendInit(Boolean(uploadThumbnail))
    response = first.res
    json = first.data
    if (!response.ok && uploadThumbnail && response.status === 400) {
      thumbnailUploadFallback = true
      thumbnailWarning = 'LinkedIn rejected uploadThumbnail=true; initialized video upload without custom thumbnail.'
      const retry = await sendInit(false)
      response = retry.res
      json = retry.data
    }
  } catch (error) {
    throw Object.assign(
      new Error(sanitizeLinkedInErrorMessage(error?.message || 'LinkedIn upload initialization failed.', [accessToken])),
      { code: 'linkedin_init_failed', uncertain: false },
    )
  }

  if (!response.ok) {
    const isUnauthorized = response.status === 401
    throw Object.assign(
      new Error(
        isUnauthorized
          ? 'LinkedIn access token is invalid or expired. Reconnect your LinkedIn profile.'
          : `LinkedIn upload initialization failed: ${sanitizeLinkedInErrorMessage(json?.message || `HTTP ${response.status}`, [accessToken])}`,
      ),
      {
        code: isUnauthorized ? 'linkedin_token_expired' : 'linkedin_init_failed',
        uncertain: false,
        httpStatus: response.status,
      },
    )
  }

  const value = json?.value || {}
  const videoUrn = String(value.video || '').trim()
  const uploadInstructions = Array.isArray(value.uploadInstructions) ? value.uploadInstructions : []
  if (!videoUrn || !uploadInstructions.length) {
    throw Object.assign(new Error('LinkedIn did not return video upload instructions.'), {
      code: 'linkedin_init_incomplete',
      uncertain: false,
    })
  }
  return {
    videoUrn,
    uploadToken: String(value.uploadToken || ''),
    uploadInstructions,
    thumbnailUploadUrl: String(value.thumbnailUploadUrl || '').trim(),
    thumbnailUploadFallback,
    thumbnailWarning,
  }
}

export async function uploadLinkedInThumbnail({
  thumbnailUploadUrl,
  thumbnailBuffer,
  thumbnailMimeType = 'image/jpeg',
  fetchImpl = fetch,
  timeoutMs = 20_000,
}) {
  const url = String(thumbnailUploadUrl || '').trim()
  let parsedUrl
  try {
    parsedUrl = new URL(url)
  } catch {
    parsedUrl = null
  }
  if (!parsedUrl || parsedUrl.protocol !== 'https:' || !parsedUrl.hostname) {
    return {
      thumbnailStatus: 'failed',
      thumbnailWarning: 'LinkedIn did not return a valid HTTPS thumbnailUploadUrl; video published without custom thumbnail.',
    }
  }
  const buf = Buffer.isBuffer(thumbnailBuffer) ? thumbnailBuffer : Buffer.from(thumbnailBuffer || [])
  if (!buf.length) {
    return { thumbnailStatus: 'skipped', thumbnailWarning: '' }
  }
  try {
    const response = await fetchWithTimeout(
      fetchImpl,
      parsedUrl.toString(),
      {
        method: 'PUT',
        headers: { 'Content-Type': String(thumbnailMimeType || 'image/jpeg') },
        body: buf,
      },
      timeoutMs,
    )
    if (response.ok) {
      return { thumbnailStatus: 'applied', thumbnailWarning: '' }
    }
    return {
      thumbnailStatus: 'failed',
      thumbnailWarning: `LinkedIn thumbnail upload returned HTTP ${response.status}; video published without custom thumbnail.`,
    }
  } catch {
    return {
      thumbnailStatus: 'failed',
      thumbnailWarning: 'LinkedIn thumbnail upload did not complete; video published without custom thumbnail.',
    }
  }
}

export async function uploadLinkedInVideoParts({
  videoBuffer,
  uploadInstructions,
  videoUrn = '',
  fetchImpl = fetch,
  timeoutMs = 60_000,
}) {
  const buf = Buffer.isBuffer(videoBuffer) ? videoBuffer : Buffer.from(videoBuffer || [])
  if (!buf.length) {
    throw Object.assign(new Error('Video buffer is empty.'), {
      code: 'linkedin_empty_video',
      uncertain: false,
      ...(videoUrn ? { videoUrn: String(videoUrn) } : {}),
    })
  }
  const partIds = []
  for (let i = 0; i < uploadInstructions.length; i += 1) {
    const instruction = uploadInstructions[i] || {}
    const uploadUrl = String(instruction.uploadUrl || '').trim()
    let parsedUploadUrl
    try {
      parsedUploadUrl = new URL(uploadUrl)
    } catch {
      parsedUploadUrl = null
    }
    if (!parsedUploadUrl || parsedUploadUrl.protocol !== 'https:' || !parsedUploadUrl.hostname) {
      throw Object.assign(new Error('LinkedIn upload instruction contains an invalid uploadUrl; HTTPS is required.'), {
        code: 'linkedin_upload_url_invalid',
        uncertain: false,
        ...(videoUrn ? { videoUrn: String(videoUrn) } : {}),
      })
    }
    const firstByte = instruction.firstByte
    const lastByte = instruction.lastByte
    if (
      !Number.isInteger(firstByte)
      || !Number.isInteger(lastByte)
      || firstByte < 0
      || lastByte < firstByte
      || lastByte >= buf.length
    ) {
      throw Object.assign(new Error('LinkedIn upload instruction contains invalid byte range bounds.'), {
        code: 'linkedin_upload_range_invalid',
        uncertain: false,
        ...(videoUrn ? { videoUrn: String(videoUrn) } : {}),
      })
    }
    const chunk = buf.subarray(firstByte, lastByte + 1)
    let response
    try {
      response = await fetchWithTimeout(
        fetchImpl,
        parsedUploadUrl.toString(),
        {
          method: 'PUT',
          headers: { 'Content-Type': 'application/octet-stream' },
          body: chunk,
        },
        timeoutMs,
      )
    } catch {
      throw Object.assign(new Error('Network error while uploading video chunk to LinkedIn.'), {
        code: 'linkedin_upload_chunk_failed',
        uncertain: false,
        ...(videoUrn ? { videoUrn: String(videoUrn) } : {}),
      })
    }
    if (!response.ok) {
      throw Object.assign(new Error(`LinkedIn video chunk upload failed (HTTP ${response.status}).`), {
        code: 'linkedin_upload_chunk_failed',
        uncertain: false,
        httpStatus: response.status,
        ...(videoUrn ? { videoUrn: String(videoUrn) } : {}),
      })
    }
    const etag = headerValue(response.headers, 'etag')
    if (!etag) {
      throw Object.assign(new Error('LinkedIn video chunk upload did not return an ETag header.'), {
        code: 'linkedin_etag_missing',
        uncertain: false,
        ...(videoUrn ? { videoUrn: String(videoUrn) } : {}),
      })
    }
    partIds.push(etag)
  }
  return partIds
}

export async function finalizeLinkedInVideoUpload({
  accessToken,
  videoUrn,
  uploadToken = '',
  uploadedPartIds = [],
  env = process.env,
  fetchImpl = fetch,
  timeoutMs = 20_000,
}) {
  let response
  let json = {}
  try {
    response = await fetchWithTimeout(
      fetchImpl,
      `${LINKEDIN_API_BASE}/videos?action=finalizeUpload`,
      {
        method: 'POST',
        headers: linkedinHeaders(accessToken, env, { 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          finalizeUploadRequest: {
            video: String(videoUrn),
            uploadToken: String(uploadToken || ''),
            uploadedPartIds,
          },
        }),
      },
      timeoutMs,
    )
    json = await response.json().catch(() => ({}))
  } catch (error) {
    throw Object.assign(
      new Error(sanitizeLinkedInErrorMessage(error?.message || 'LinkedIn video finalize request failed.', [accessToken])),
      { code: 'linkedin_finalize_failed', uncertain: false, ...(videoUrn ? { videoUrn: String(videoUrn) } : {}) },
    )
  }
  if (!response.ok) {
    const isUnauthorized = response.status === 401
    throw Object.assign(
      new Error(
        isUnauthorized
          ? 'LinkedIn access token is invalid or expired. Reconnect your LinkedIn profile.'
          : `LinkedIn video finalize failed: ${sanitizeLinkedInErrorMessage(json?.message || `HTTP ${response.status}`, [accessToken])}`,
      ),
      {
        code: isUnauthorized ? 'linkedin_token_expired' : 'linkedin_finalize_failed',
        uncertain: false,
        httpStatus: response.status,
        ...(videoUrn ? { videoUrn: String(videoUrn) } : {}),
      },
    )
  }
}

export async function pollLinkedInVideoStatus({
  accessToken,
  videoUrn,
  env = process.env,
  fetchImpl = fetch,
  sleepImpl = defaultSleep,
  maxAttempts = LINKEDIN_MAX_POLL_ATTEMPTS,
  pollIntervalMs = LINKEDIN_DEFAULT_POLL_INTERVAL_MS,
  timeoutMs = 15_000,
}) {
  const encodedUrn = encodeURIComponent(String(videoUrn))
  for (let attempt = 0; attempt < Math.max(1, maxAttempts); attempt += 1) {
    let response
    let json = {}
    try {
      response = await fetchWithTimeout(
        fetchImpl,
        `${LINKEDIN_API_BASE}/videos/${encodedUrn}`,
        {
          method: 'GET',
          headers: linkedinHeaders(accessToken, env),
        },
        timeoutMs,
      )
      json = await response.json().catch(() => ({}))
    } catch {
      if (attempt === maxAttempts - 1) {
        throw Object.assign(new Error('Timed out checking LinkedIn video processing status.'), {
          code: 'linkedin_video_poll_timeout',
          uncertain: false,
          videoUrn,
        })
      }
      await sleepImpl(pollIntervalMs)
      continue
    }
    if (!response.ok) {
      if (response.status === 401) {
        throw Object.assign(new Error('LinkedIn access token is invalid or expired. Reconnect your LinkedIn profile.'), {
          code: 'linkedin_token_expired',
          uncertain: false,
          videoUrn,
        })
      }
      throw Object.assign(
        new Error(`LinkedIn video status check failed (HTTP ${response.status}).`),
        { code: 'linkedin_video_status_failed', uncertain: false, videoUrn },
      )
    }
    const status = String(json?.status || '').toUpperCase()
    if (status === 'AVAILABLE') return status
    if (status === 'PROCESSING_FAILED') {
      throw Object.assign(new Error('LinkedIn video processing failed.'), {
        code: 'linkedin_video_processing_failed',
        uncertain: false,
        videoUrn,
      })
    }
    if (attempt < maxAttempts - 1) {
      await sleepImpl(pollIntervalMs)
    }
  }
  throw Object.assign(new Error('LinkedIn video is still processing. Please try again shortly.'), {
    code: 'linkedin_video_poll_timeout',
    uncertain: false,
    videoUrn,
  })
}

export async function createLinkedInVideoPost({
  accessToken,
  authorUrn,
  videoUrn,
  commentary = '',
  altText = '',
  env = process.env,
  fetchImpl = fetch,
  timeoutMs = 30_000,
}) {
  const safeCommentary = String(commentary || '').trim().slice(0, LINKEDIN_MAX_COMMENTARY_LENGTH)
  const payload = {
    author: String(authorUrn),
    commentary: safeCommentary,
    visibility: 'PUBLIC',
    distribution: {
      feedDistribution: 'MAIN_FEED',
      targetEntities: [],
      thirdPartyDistributionChannels: [],
    },
    content: {
      media: {
        id: String(videoUrn),
        ...(altText ? { altText: String(altText).trim().slice(0, 400) } : {}),
      },
    },
    lifecycleState: 'PUBLISHED',
    isReshareDisabledByAuthor: false,
  }

  let response
  let json = {}
  try {
    response = await fetchWithTimeout(
      fetchImpl,
      `${LINKEDIN_API_BASE}/posts`,
      {
        method: 'POST',
        headers: linkedinHeaders(accessToken, env, { 'Content-Type': 'application/json' }),
        body: JSON.stringify(payload),
      },
      timeoutMs,
    )
    json = await response.json().catch(() => ({}))
  } catch (error) {
    const isTimeout = error?.name === 'AbortError'
    throw Object.assign(
      new Error(
        isTimeout
          ? 'LinkedIn post request timed out; outcome is uncertain. Check your LinkedIn profile before retrying.'
          : 'Network error during LinkedIn post creation; outcome is uncertain. Check your LinkedIn profile before retrying.',
      ),
      { code: 'linkedin_publish_uncertain', uncertain: true, videoUrn },
    )
  }

  if (!response.ok) {
    if (response.status >= 500) {
      throw Object.assign(
        new Error('LinkedIn returned a server error; publish outcome is uncertain. Check your LinkedIn profile before retrying.'),
        { code: 'linkedin_publish_uncertain', uncertain: true, httpStatus: response.status, videoUrn },
      )
    }
    const isUnauthorized = response.status === 401
    const safeMsg = sanitizeLinkedInErrorMessage(json?.message || `HTTP ${response.status}`, [accessToken])
    throw Object.assign(
      new Error(
        isUnauthorized
          ? 'LinkedIn access token is invalid or expired. Reconnect your LinkedIn profile.'
          : `LinkedIn publish failed: ${safeMsg}`,
      ),
      {
        code: isUnauthorized ? 'linkedin_token_expired' : 'linkedin_publish_failed',
        uncertain: false,
        httpStatus: response.status,
        videoUrn,
      },
    )
  }

  const postUrn = headerValue(response.headers, 'x-restli-id') || String(json?.id || '').trim()
  if (!postUrn) {
    throw Object.assign(
      new Error('LinkedIn did not return a post URN; publish outcome is uncertain. Check your LinkedIn profile before retrying.'),
      { code: 'linkedin_publish_uncertain', uncertain: true, videoUrn },
    )
  }
  return {
    videoUrn: String(videoUrn),
    postUrn,
    postUrl: buildLinkedInPostUrl(postUrn),
  }
}

export async function publishVideoToLinkedIn({
  accessToken,
  authorUrn,
  videoBuffer,
  thumbnailBuffer = null,
  thumbnailMimeType = 'image/jpeg',
  commentary = '',
  altText = '',
  env = process.env,
  fetchImpl = fetch,
  sleepImpl = defaultSleep,
  maxPollAttempts = LINKEDIN_MAX_POLL_ATTEMPTS,
  pollIntervalMs = LINKEDIN_DEFAULT_POLL_INTERVAL_MS,
}) {
  const hasThumbnail = Boolean(thumbnailBuffer && thumbnailBuffer.length > 0)
  const init = await initializeLinkedInVideoUpload({
    accessToken,
    authorUrn,
    fileSizeBytes: videoBuffer?.length || 0,
    uploadThumbnail: hasThumbnail,
    env,
    fetchImpl,
  })
  let thumbnailStatus = hasThumbnail ? 'failed' : 'skipped'
  let thumbnailWarning = init.thumbnailWarning || ''
  if (hasThumbnail && !init.thumbnailUploadFallback) {
    const thumbResult = await uploadLinkedInThumbnail({
      thumbnailUploadUrl: init.thumbnailUploadUrl,
      thumbnailBuffer,
      thumbnailMimeType,
      fetchImpl,
    })
    thumbnailStatus = thumbResult.thumbnailStatus
    thumbnailWarning = thumbResult.thumbnailWarning
  }
  const uploadedPartIds = await uploadLinkedInVideoParts({
    videoBuffer,
    uploadInstructions: init.uploadInstructions,
    videoUrn: init.videoUrn,
    fetchImpl,
  })
  await finalizeLinkedInVideoUpload({
    accessToken,
    videoUrn: init.videoUrn,
    uploadToken: init.uploadToken,
    uploadedPartIds,
    env,
    fetchImpl,
  })
  await pollLinkedInVideoStatus({
    accessToken,
    videoUrn: init.videoUrn,
    env,
    fetchImpl,
    sleepImpl,
    maxAttempts: maxPollAttempts,
    pollIntervalMs,
  })
  const post = await createLinkedInVideoPost({
    accessToken,
    authorUrn,
    videoUrn: init.videoUrn,
    commentary,
    altText,
    env,
    fetchImpl,
  })
  return {
    ...post,
    thumbnailStatus,
    thumbnailWarning,
  }
}
