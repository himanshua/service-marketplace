import { THREADS_GRAPH_API_VERSION, THREADS_GRAPH_DEFAULT_BASE } from './threadsOAuth.js'

export const THREADS_TEXT_LIMIT = 500
export const THREADS_PUBLISH_BUDGET_MS = 210_000
export const THREADS_FINAL_PUBLISH_RESERVE_MS = 30_000

const WHATSAPP_DISPLAY_NUMBER = '+91 93362 54564'
const WHATSAPP_LINK = 'https://wa.me/919336254564'

function apiBase(env = process.env) {
  const custom = String(env.THREADS_GRAPH_API_BASE_URL || '').trim().replace(/\/+$/, '')
  return custom || THREADS_GRAPH_DEFAULT_BASE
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

export function buildThreadsPostText(job = {}, linkedPost = null) {
  const slug = String(linkedPost?.slug || '').trim()
  const blogUrl = slug ? `https://aheadterra.com/blog/${slug}` : ''
  const title = String(job?.title || linkedPost?.title || '').trim()
  const desc = String(
    linkedPost?.seo?.youtubeDescription
    || linkedPost?.youtubeDescription
    || job?.youtubeDescription
    || job?.description
    || '',
  ).trim()
  const footerParts = []
  if (blogUrl) footerParts.push(blogUrl)
  if (job?.showContactBranding !== false) {
    footerParts.push(`WhatsApp: ${WHATSAPP_DISPLAY_NUMBER} (${WHATSAPP_LINK})`)
  }
  const footer = footerParts.join('\n')
  const head = title || desc
  if (!footer) return head.slice(0, THREADS_TEXT_LIMIT)
  if (footer.length >= THREADS_TEXT_LIMIT) return footer.slice(0, THREADS_TEXT_LIMIT)
  const sep = '\n\n'
  const allowedHead = THREADS_TEXT_LIMIT - footer.length - sep.length
  if (allowedHead <= 0 || !head) return footer.slice(0, THREADS_TEXT_LIMIT)
  const trimmedHead = head.length > allowedHead ? `${head.slice(0, Math.max(0, allowedHead - 1)).trimEnd()}…` : head
  return `${trimmedHead}${sep}${footer}`.slice(0, THREADS_TEXT_LIMIT)
}

async function fetchJsonWithTimeout(fetchImpl, url, init, timeoutMs) {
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

function mapThreadsError(response, json, token, contextLabel, uncertainOnServerError = true) {
  const metaCode = Number(json?.error?.code || 0)
  if (response.status === 401 || metaCode === 190) {
    return Object.assign(
      new Error('Threads access token expired or was revoked. Reconnect your Threads account and try again.'),
      { code: 'threads_token_expired', uncertain: false, httpStatus: response.status },
    )
  }
  if (uncertainOnServerError && response.status >= 500) {
    return Object.assign(
      new Error(`Threads returned a server error during ${contextLabel}; outcome is uncertain. Check your Threads profile before retrying.`),
      { code: 'threads_publish_uncertain', uncertain: true, httpStatus: response.status },
    )
  }
  const safeMsg = sanitizeErrorMessage(json?.error?.message, token)
  return Object.assign(
    new Error(safeMsg ? `Threads ${contextLabel} failed: ${safeMsg}` : `Threads ${contextLabel} failed (HTTP ${response.status}).`),
    { code: 'threads_publish_failed', uncertain: false, httpStatus: response.status },
  )
}

export async function publishToThreads({
  threadsUserId,
  accessToken,
  mediaType = 'VIDEO',
  text = '',
  imageUrl = '',
  videoUrl = '',
  env = process.env,
  fetchImpl = fetch,
  sleepImpl = defaultSleep,
  nowImpl = Date.now,
  deadlineMs = null,
  onContainerCreated = null,
  maxPollAttempts = 25,
  pollIntervalMs = 5000,
  initialPollDelayMs = 4000,
  timeoutMs = 30_000,
  finalPublishReserveMs = THREADS_FINAL_PUBLISH_RESERVE_MS,
} = {}) {
  const userId = String(threadsUserId || '').trim()
  const token = String(accessToken || '').trim()
  const normalizedType = String(mediaType || '').trim().toUpperCase()
  const cleanText = String(text || '').trim()
  const cleanImageUrl = String(imageUrl || '').trim()
  const cleanVideoUrl = String(videoUrl || '').trim()

  if (!userId || !token) {
    throw Object.assign(new Error('Verified Threads account credentials are required.'), {
      code: 'threads_not_connected',
      uncertain: false,
    })
  }
  if (!['TEXT', 'IMAGE', 'VIDEO'].includes(normalizedType)) {
    throw Object.assign(new Error('Threads mediaType must be TEXT, IMAGE, or VIDEO.'), {
      code: 'threads_invalid_media_type',
      uncertain: false,
    })
  }
  if (cleanText.length > THREADS_TEXT_LIMIT) {
    throw Object.assign(new Error(`Threads text exceeds the ${THREADS_TEXT_LIMIT}-character limit.`), {
      code: 'threads_text_too_long',
      uncertain: false,
    })
  }
  if (normalizedType === 'TEXT' && !cleanText) {
    throw Object.assign(new Error('Text content is required for a Threads TEXT post.'), {
      code: 'threads_text_required',
      uncertain: false,
    })
  }
  if (normalizedType === 'IMAGE' && !isValidHttpsUrl(cleanImageUrl)) {
    throw Object.assign(new Error('A valid HTTPS image URL is required for a Threads IMAGE post.'), {
      code: 'threads_invalid_image_url',
      uncertain: false,
    })
  }
  if (normalizedType === 'VIDEO' && !isValidHttpsUrl(cleanVideoUrl)) {
    throw Object.assign(new Error('A valid HTTPS video URL is required for a Threads VIDEO post.'), {
      code: 'threads_invalid_video_url',
      uncertain: false,
    })
  }

  const effectiveDeadlineMs = Number.isFinite(Number(deadlineMs)) && Number(deadlineMs) > 0
    ? Number(deadlineMs)
    : nowImpl() + THREADS_PUBLISH_BUDGET_MS
  const safeReserveMs = Math.max(0, Number(finalPublishReserveMs) || 0)
  const base = `${apiBase(env)}/${THREADS_GRAPH_API_VERSION}`
  const authHeaders = { Authorization: `Bearer ${token}` }

  // Step 1: Create media container (POST /{threads-user-id}/threads)
  const remainingForCreate = effectiveDeadlineMs - nowImpl()
  if (remainingForCreate <= 0) {
    throw Object.assign(new Error('Threads publishing time budget expired before container creation.'), {
      code: 'threads_processing_timeout',
      uncertain: false,
    })
  }
  const createForm = new URLSearchParams()
  createForm.set('media_type', normalizedType)
  if (cleanText) createForm.set('text', cleanText)
  if (normalizedType === 'IMAGE') createForm.set('image_url', cleanImageUrl)
  if (normalizedType === 'VIDEO') createForm.set('video_url', cleanVideoUrl)

  let createResult
  try {
    createResult = await fetchJsonWithTimeout(
      fetchImpl,
      `${base}/${encodeURIComponent(userId)}/threads`,
      {
        method: 'POST',
        headers: { ...authHeaders, 'Content-Type': 'application/x-www-form-urlencoded' },
        body: createForm.toString(),
      },
      Math.max(1, Math.min(timeoutMs, remainingForCreate)),
    )
  } catch (error) {
    const isTimeout = error?.name === 'AbortError'
    throw Object.assign(
      new Error(isTimeout ? 'Threads container creation timed out.' : 'Network error during Threads container creation.'),
      { code: 'threads_container_failed', uncertain: false },
    )
  }
  if (!createResult.response.ok) {
    throw mapThreadsError(createResult.response, createResult.json, token, 'container creation', false)
  }
  const containerId = String(createResult.json?.id || '').trim()
  if (!containerId) {
    throw Object.assign(new Error('Threads did not return a container ID.'), {
      code: 'threads_container_failed',
      uncertain: false,
    })
  }
  if (typeof onContainerCreated === 'function') {
    await onContainerCreated(containerId)
  }

  // Step 2: Bounded status polling for IMAGE / VIDEO containers before final publish
  let lastStatus = ''
  if (normalizedType !== 'TEXT') {
    if (initialPollDelayMs > 0) {
      const availDelay = effectiveDeadlineMs - nowImpl() - safeReserveMs
      if (availDelay <= 0) {
        throw Object.assign(
          new Error('Threads publishing time budget expired before status polling. Final publish was not called.'),
          { code: 'threads_processing_timeout', uncertain: false, containerId, lastStatus },
        )
      }
      await sleepImpl(Math.min(initialPollDelayMs, availDelay))
    }

    let ready = false
    for (let attempt = 0; attempt < Math.max(1, maxPollAttempts); attempt += 1) {
      const availPoll = effectiveDeadlineMs - nowImpl() - safeReserveMs
      if (availPoll <= 0) {
        break
      }
      let statusResult
      try {
        const statusUrl = new URL(`${base}/${encodeURIComponent(containerId)}`)
        statusUrl.searchParams.set('fields', 'status,error_message')
        statusResult = await fetchJsonWithTimeout(
          fetchImpl,
          statusUrl.toString(),
          { method: 'GET', headers: authHeaders },
          Math.max(1, Math.min(timeoutMs, availPoll)),
        )
      } catch (error) {
        const isTimeout = error?.name === 'AbortError'
        throw Object.assign(
          new Error(
            isTimeout
              ? 'Threads container status check timed out. Final publish was not called.'
              : 'Network error during Threads container status check. Final publish was not called.',
          ),
          { code: 'threads_processing_timeout', uncertain: false, containerId, lastStatus },
        )
      }
      if (!statusResult.response.ok) {
        const err = mapThreadsError(statusResult.response, statusResult.json, token, 'container status check', false)
        err.containerId = containerId
        err.lastStatus = lastStatus
        throw err
      }
      const status = String(statusResult.json?.status || '').toUpperCase()
      if (status) lastStatus = status
      if (status === 'FINISHED' || status === 'PUBLISHED') {
        ready = true
        break
      }
      if (status === 'ERROR' || status === 'EXPIRED') {
        const safeErr = sanitizeErrorMessage(statusResult.json?.error_message, token)
        throw Object.assign(
          new Error(safeErr ? `Threads media processing failed: ${safeErr}` : `Threads media processing failed (${status}).`),
          { code: 'threads_container_failed', uncertain: false, containerId, lastStatus: status },
        )
      }
      if (attempt + 1 < Math.max(1, maxPollAttempts)) {
        const availSleep = effectiveDeadlineMs - nowImpl() - safeReserveMs
        if (availSleep <= 0) break
        await sleepImpl(Math.min(pollIntervalMs, availSleep))
      }
    }

    if (!ready) {
      const detail = lastStatus || 'unknown'
      throw Object.assign(
        new Error(`Threads container processing timed out before finishing (last status: ${detail}). Final publish was not called.`),
        { code: 'threads_processing_timeout', uncertain: false, containerId, lastStatus: detail },
      )
    }
  }

  // Step 3: Final publish (POST /{threads-user-id}/threads_publish) — requires full reserve
  const remainingForPublish = effectiveDeadlineMs - nowImpl()
  if (remainingForPublish < safeReserveMs) {
    throw Object.assign(
      new Error('Threads publishing time budget expired before final publish. Final publish was not called.'),
      { code: 'threads_processing_timeout', uncertain: false, containerId, lastStatus: lastStatus || 'READY' },
    )
  }

  const publishForm = new URLSearchParams()
  publishForm.set('creation_id', containerId)
  let publishResult
  try {
    publishResult = await fetchJsonWithTimeout(
      fetchImpl,
      `${base}/${encodeURIComponent(userId)}/threads_publish`,
      {
        method: 'POST',
        headers: { ...authHeaders, 'Content-Type': 'application/x-www-form-urlencoded' },
        body: publishForm.toString(),
      },
      Math.max(1, Math.min(timeoutMs, remainingForPublish)),
    )
  } catch (error) {
    const isTimeout = error?.name === 'AbortError'
    throw Object.assign(
      new Error(
        isTimeout
          ? 'Threads publish timed out; outcome is uncertain. Check your Threads profile before retrying.'
          : 'Network error during Threads publish; outcome is uncertain. Check your Threads profile before retrying.',
      ),
      { code: 'threads_publish_uncertain', uncertain: true, containerId },
    )
  }
  if (!publishResult.response.ok) {
    const err = mapThreadsError(publishResult.response, publishResult.json, token, 'publish', true)
    err.containerId = containerId
    throw err
  }
  const postId = String(publishResult.json?.id || '').trim()
  if (!postId) {
    throw Object.assign(
      new Error('Threads did not return a post ID; outcome is uncertain. Check your Threads profile before retrying.'),
      { code: 'threads_publish_uncertain', uncertain: true, containerId },
    )
  }

  // Best-effort permalink lookup (never fails/marks uncertain an already-succeeded publish)
  let permalink = ''
  try {
    const remainingForLink = effectiveDeadlineMs - nowImpl()
    if (remainingForLink > 2000) {
      const linkUrl = new URL(`${base}/${encodeURIComponent(postId)}`)
      linkUrl.searchParams.set('fields', 'permalink')
      const linkRes = await fetchJsonWithTimeout(
        fetchImpl,
        linkUrl.toString(),
        { method: 'GET', headers: authHeaders },
        Math.min(10_000, remainingForLink),
      )
      if (linkRes.response.ok) {
        permalink = String(linkRes.json?.permalink || '').trim()
      }
    }
  } catch {
    permalink = ''
  }

  return {
    containerId,
    postId,
    postUrl: permalink,
  }
}
