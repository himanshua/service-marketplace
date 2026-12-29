import { FACEBOOK_GRAPH_DEFAULT_VERSION } from './facebookOAuth.js'

const WHATSAPP_DISPLAY_NUMBER = '+91 93362 54564'
const WHATSAPP_LINK = 'https://wa.me/919336254564'
const CALL_LINK = 'tel:+919336254564'

export function buildFacebookPostUrl(videoId) {
  const id = String(videoId || '').trim()
  return id ? `https://www.facebook.com/watch/?v=${encodeURIComponent(id)}` : ''
}

export function buildFacebookVideoDescription(job = {}, linkedPost = null) {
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
    parts.push(
      `WhatsApp: ${WHATSAPP_DISPLAY_NUMBER} (${WHATSAPP_LINK})\nCall: ${CALL_LINK}`,
    )
  }
  return parts.join('\n\n').slice(0, 5000)
}

function sanitizeGraphErrorMessage(rawMessage, secretToken = '') {
  let msg = String(rawMessage || '').replace(/\s+/g, ' ').trim()
  if (secretToken) {
    msg = msg.split(secretToken).join('[redacted]')
  }
  return msg.slice(0, 300)
}

export async function publishVideoToFacebookPage({
  pageId,
  pageAccessToken,
  videoUrl,
  title,
  description,
  thumbnailBuffer = null,
  thumbnailMimeType = 'image/jpeg',
  env = process.env,
  fetchImpl = fetch,
  timeoutMs = 60_000,
} = {}) {
  const cleanPageId = String(pageId || '').trim()
  const token = String(pageAccessToken || '').trim()
  const cleanVideoUrl = String(videoUrl || '').trim()
  if (!cleanPageId || !token) {
    throw Object.assign(new Error('Verified Facebook Page credentials are required.'), {
      code: 'facebook_not_connected',
      uncertain: false,
    })
  }
  if (!cleanVideoUrl) {
    throw Object.assign(new Error('Approved video URL is missing.'), {
      code: 'facebook_video_url_missing',
      uncertain: false,
    })
  }

  const version = String(env.META_GRAPH_API_VERSION || FACEBOOK_GRAPH_DEFAULT_VERSION).trim()
  const endpoint = `https://graph-video.facebook.com/${encodeURIComponent(version)}/${encodeURIComponent(cleanPageId)}/videos`
  const form = new URLSearchParams()
  form.set('file_url', cleanVideoUrl)
  if (title) form.set('title', String(title).trim().slice(0, 255))
  if (description) form.set('description', String(description).trim().slice(0, 5000))

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), Math.max(1, timeoutMs))
  let response
  let json = {}
  try {
    response = await fetchImpl(endpoint, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: form.toString(),
      signal: controller.signal,
    })
    json = await response.json().catch(() => ({}))
  } catch (error) {
    const isTimeout = error?.name === 'AbortError'
    throw Object.assign(
      new Error(
        isTimeout
          ? 'Facebook publish request timed out; outcome is uncertain. Check your Facebook Page before retrying.'
          : 'Network error during Facebook publish; outcome is uncertain. Check your Facebook Page before retrying.',
      ),
      { code: 'facebook_publish_uncertain', uncertain: true },
    )
  } finally {
    clearTimeout(timer)
  }

  if (!response.ok) {
    const fbCode = Number(json?.error?.code || 0)
    if (fbCode === 190) {
      throw Object.assign(
        new Error('Facebook Page token expired or was revoked. Reconnect your Facebook Page and try again.'),
        { code: 'facebook_token_expired', uncertain: false, httpStatus: response.status },
      )
    }
    if (response.status >= 500) {
      throw Object.assign(
        new Error('Facebook returned a server error; publish outcome is uncertain. Check your Facebook Page before retrying.'),
        { code: 'facebook_publish_uncertain', uncertain: true, httpStatus: response.status },
      )
    }
    const safeMsg = sanitizeGraphErrorMessage(json?.error?.message, token)
    throw Object.assign(
      new Error(safeMsg ? `Facebook publish failed: ${safeMsg}` : `Facebook publish failed (HTTP ${response.status}).`),
      { code: 'facebook_publish_failed', uncertain: false, httpStatus: response.status },
    )
  }

  const videoId = String(json?.id || '').trim()
  if (!videoId) {
    throw Object.assign(
      new Error('Facebook did not return a video ID; publish outcome is uncertain. Check your Facebook Page before retrying.'),
      { code: 'facebook_publish_uncertain', uncertain: true },
    )
  }

  let thumbnailStatus = 'skipped'
  let thumbnailWarning = ''
  if (thumbnailBuffer && thumbnailBuffer.length > 0 && typeof FormData === 'function' && typeof Blob === 'function') {
    const thumbController = new AbortController()
    const thumbTimer = setTimeout(() => thumbController.abort(), Math.max(1, Math.min(timeoutMs, 30_000)))
    try {
      const thumbUrl = `https://graph.facebook.com/${encodeURIComponent(version)}/${encodeURIComponent(videoId)}/thumbnails`
      const fd = new FormData()
      fd.append('source', new Blob([thumbnailBuffer], { type: thumbnailMimeType }), 'thumbnail.jpg')
      fd.append('is_preferred', 'true')
      const thumbRes = await fetchImpl(thumbUrl, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: fd,
        signal: thumbController.signal,
      })
      if (thumbRes.ok) {
        thumbnailStatus = 'applied'
      } else {
        thumbnailStatus = 'failed'
        thumbnailWarning = `Thumbnail upload returned HTTP ${thumbRes.status}.`
      }
    } catch {
      thumbnailStatus = 'failed'
      thumbnailWarning = 'Thumbnail upload did not complete.'
    } finally {
      clearTimeout(thumbTimer)
    }
  }

  return {
    videoId,
    postUrl: buildFacebookPostUrl(videoId),
    thumbnailStatus,
    thumbnailWarning,
  }
}
