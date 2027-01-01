import { appendPermanentContactDetails } from './contactFooter.js'

const WHATSAPP_DISPLAY_NUMBER = '+91 93362 54564'
const WHATSAPP_LINK = 'https://wa.me/919336254564'
const CALL_LINK = 'tel:+919336254564'

export const TELEGRAM_URL_UPLOAD_MAX_BYTES = 20 * 1024 * 1024 // 20 MB
export const TELEGRAM_MULTIPART_MAX_BYTES = 50 * 1024 * 1024 // 50 MB
export const TELEGRAM_CAPTION_LIMIT = 1024

function telegramConfig(env = process.env) {
  const botToken = String(env.TELEGRAM_BOT_TOKEN || '').trim()
  const channelId = String(env.TELEGRAM_CHANNEL_ID || '').trim()
  return {
    botToken,
    channelId,
    configured: Boolean(botToken && channelId),
  }
}

function isValidHttpsUrl(rawUrl) {
  try {
    const parsed = new URL(String(rawUrl || '').trim())
    return parsed.protocol === 'https:' && Boolean(parsed.hostname)
  } catch {
    return false
  }
}

export function sanitizeTelegramErrorMessage(rawMessage, botToken = '') {
  let msg = String(rawMessage || '').replace(/\s+/g, ' ').trim()
  if (botToken) {
    msg = msg.split(botToken).join('[redacted]')
  }
  msg = msg.replace(/\/bot[^/\s]+\//gi, '/bot[redacted]/')
  return msg.slice(0, 300)
}

export function buildTelegramPostUrl(chatUsername, messageId) {
  const username = String(chatUsername || '').trim().replace(/^@/, '')
  const msgId = String(messageId || '').trim()
  if (!username || !msgId || !/^[A-Za-z0-9_]+$/.test(username)) return ''
  return `https://t.me/${encodeURIComponent(username)}/${encodeURIComponent(msgId)}`
}

export function buildTelegramVideoCaption(job = {}, linkedPost = null) {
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
  return appendPermanentContactDetails(baseText, { maxChars: TELEGRAM_CAPTION_LIMIT, extraLines })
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

export async function checkTelegramStatus({ env = process.env, fetchImpl = fetch, timeoutMs = 15_000 } = {}) {
  const { botToken, channelId, configured } = telegramConfig(env)
  if (!configured) {
    return {
      configured: false,
      connected: false,
      verified: false,
      canPostMessages: false,
      botUsername: '',
      channelTitle: '',
      channelUsername: '',
      channelId: '',
      lastError: '',
    }
  }
  const base = `https://api.telegram.org/bot${botToken}`
  try {
    const meRes = await fetchWithTimeout(fetchImpl, `${base}/getMe`, { method: 'GET' }, timeoutMs)
    const meJson = await meRes.json().catch(() => ({}))
    if (!meRes.ok || !meJson?.ok || !meJson?.result?.id) {
      return {
        configured: true,
        connected: false,
        verified: false,
        canPostMessages: false,
        botUsername: '',
        channelTitle: '',
        channelUsername: '',
        channelId,
        lastError: sanitizeTelegramErrorMessage(meJson?.description || `getMe HTTP ${meRes.status}`, botToken),
      }
    }
    const botId = meJson.result.id
    const botUsername = String(meJson.result.username || '').trim()

    const chatRes = await fetchWithTimeout(
      fetchImpl,
      `${base}/getChat?chat_id=${encodeURIComponent(channelId)}`,
      { method: 'GET' },
      timeoutMs,
    )
    const chatJson = await chatRes.json().catch(() => ({}))
    if (!chatRes.ok || !chatJson?.ok || !chatJson?.result?.id) {
      return {
        configured: true,
        connected: true,
        verified: false,
        canPostMessages: false,
        botUsername,
        channelTitle: '',
        channelUsername: '',
        channelId,
        lastError: sanitizeTelegramErrorMessage(chatJson?.description || `getChat HTTP ${chatRes.status}`, botToken),
      }
    }
    const resolvedChannelId = String(chatJson.result.id)
    const channelTitle = String(chatJson.result.title || '').trim()
    const channelUsername = String(chatJson.result.username || '').trim()

    const memberRes = await fetchWithTimeout(
      fetchImpl,
      `${base}/getChatMember?chat_id=${encodeURIComponent(channelId)}&user_id=${encodeURIComponent(String(botId))}`,
      { method: 'GET' },
      timeoutMs,
    )
    const memberJson = await memberRes.json().catch(() => ({}))
    const memberStatus = String(memberJson?.result?.status || '').toLowerCase()
    const canPostMessages = Boolean(
      memberRes.ok
      && memberJson?.ok
      && (memberStatus === 'creator' || (memberStatus === 'administrator' && memberJson?.result?.can_post_messages === true)),
    )
    return {
      configured: true,
      connected: true,
      verified: canPostMessages,
      canPostMessages,
      botUsername,
      channelTitle,
      channelUsername,
      channelId: resolvedChannelId,
      lastError: canPostMessages ? '' : 'Bot must be a channel administrator with Post Messages permission.',
    }
  } catch (error) {
    return {
      configured: true,
      connected: false,
      verified: false,
      canPostMessages: false,
      botUsername: '',
      channelTitle: '',
      channelUsername: '',
      channelId,
      lastError: sanitizeTelegramErrorMessage(error?.message || 'Telegram status check failed.', botToken),
    }
  }
}

import sharp from 'sharp'

export const TELEGRAM_THUMBNAIL_MAX_BYTES = 200 * 1024
export const TELEGRAM_THUMBNAIL_MAX_DIM = 320

export async function prepareTelegramThumbnail(inputBuffer) {
  const source = Buffer.isBuffer(inputBuffer) ? inputBuffer : Buffer.from(inputBuffer || [])
  if (!source.length) {
    throw new Error('Telegram thumbnail source buffer is empty.')
  }
  const qualities = [85, 75, 65, 55, 45, 35]
  for (const quality of qualities) {
    const { data, info } = await sharp(source)
      .resize(TELEGRAM_THUMBNAIL_MAX_DIM, TELEGRAM_THUMBNAIL_MAX_DIM, { fit: 'inside', withoutEnlargement: true })
      .jpeg({ quality, mozjpeg: true })
      .toBuffer({ resolveWithObject: true })
    if (data.length <= TELEGRAM_THUMBNAIL_MAX_BYTES) {
      return { buffer: data, width: info.width, height: info.height, mimeType: 'image/jpeg' }
    }
  }
  const { data, info } = await sharp(source)
    .resize(240, 240, { fit: 'inside', withoutEnlargement: true })
    .jpeg({ quality: 40, mozjpeg: true })
    .toBuffer({ resolveWithObject: true })
  if (data.length > TELEGRAM_THUMBNAIL_MAX_BYTES) {
    throw new Error(`Telegram thumbnail exceeds 200 KB (${data.length} bytes).`)
  }
  return { buffer: data, width: info.width, height: info.height, mimeType: 'image/jpeg' }
}

export async function publishVideoToTelegram({
  videoUrl = '',
  videoSizeBytes = 0,
  videoBuffer = null,
  videoFilename = 'video.mp4',
  videoMimeType = 'video/mp4',
  thumbnailBuffer = null,
  thumbnailFilename = 'thumbnail.jpg',
  thumbnailMimeType = 'image/jpeg',
  caption = '',
  durationSeconds = 0,
  env = process.env,
  fetchImpl = fetch,
  timeoutMs = 60_000,
} = {}) {
  const { botToken, channelId, configured } = telegramConfig(env)
  if (!configured) {
    throw Object.assign(new Error('Telegram Bot API is not configured.'), {
      code: 'telegram_not_configured',
      uncertain: false,
    })
  }
  const cleanUrl = String(videoUrl || '').trim()
  const size = Number(videoSizeBytes || videoBuffer?.length || 0)
  if (size > TELEGRAM_MULTIPART_MAX_BYTES) {
    throw Object.assign(
      new Error('Video exceeds the 50 MB Telegram Bot API upload limit.'),
      { code: 'telegram_file_too_large', uncertain: false },
    )
  }

  const rawThumb = thumbnailBuffer && thumbnailBuffer.length > 0
    ? (Buffer.isBuffer(thumbnailBuffer) ? thumbnailBuffer : Buffer.from(thumbnailBuffer))
    : null
  let thumbnailStatus = 'skipped'
  let thumbnailWarning = ''
  const thumbFitsLimit = Boolean(rawThumb && rawThumb.length <= TELEGRAM_THUMBNAIL_MAX_BYTES)
  if (rawThumb && !thumbFitsLimit) {
    thumbnailStatus = 'failed'
    thumbnailWarning = `Telegram thumbnail exceeded 200 KB limit (${rawThumb.length} bytes); video published without custom thumbnail.`
  }

  const canAttachThumb = Boolean(thumbFitsLimit && typeof FormData === 'function' && typeof Blob === 'function')
  const useMultipart = Boolean(videoBuffer && videoBuffer.length > 0 && (size > TELEGRAM_URL_UPLOAD_MAX_BYTES || canAttachThumb))
  if (canAttachThumb && !useMultipart) {
    thumbnailStatus = 'failed'
    thumbnailWarning = 'Telegram thumbnail requires multipart upload; video sent by URL without custom thumbnail.'
  }
  if (!useMultipart) {
    if (!cleanUrl || !isValidHttpsUrl(cleanUrl)) {
      throw Object.assign(new Error('Approved video URL must be a valid HTTPS URL.'), {
        code: 'telegram_invalid_video_url',
        uncertain: false,
      })
    }
    if (!videoBuffer && size > TELEGRAM_URL_UPLOAD_MAX_BYTES) {
      throw Object.assign(
        new Error('Video exceeds the 20 MB URL upload limit and no binary buffer was provided.'),
        { code: 'telegram_file_too_large', uncertain: false },
      )
    }
  }

  const endpoint = `https://api.telegram.org/bot${botToken}/sendVideo`
  const safeCaption = String(caption || '').trim().slice(0, TELEGRAM_CAPTION_LIMIT)
  let init
  if (useMultipart) {
    const fd = new FormData()
    fd.append('chat_id', channelId)
    fd.append('supports_streaming', 'true')
    if (safeCaption) fd.append('caption', safeCaption)
    if (Number.isFinite(Number(durationSeconds)) && Number(durationSeconds) > 0) {
      fd.append('duration', String(Math.round(Number(durationSeconds))))
    }
    fd.append('video', new Blob([videoBuffer], { type: videoMimeType }), videoFilename)
    if (canAttachThumb) {
      fd.append('thumbnail', new Blob([rawThumb], { type: thumbnailMimeType }), thumbnailFilename)
      thumbnailStatus = 'applied'
    }
    init = { method: 'POST', body: fd }
  } else {
    const payload = {
      chat_id: channelId,
      video: cleanUrl,
      supports_streaming: true,
      ...(safeCaption ? { caption: safeCaption } : {}),
      ...(Number.isFinite(Number(durationSeconds)) && Number(durationSeconds) > 0
        ? { duration: Math.round(Number(durationSeconds)) }
        : {}),
    }
    init = {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }
  }

  let response
  let json = {}
  try {
    response = await fetchWithTimeout(fetchImpl, endpoint, init, timeoutMs)
    json = await response.json().catch(() => ({}))
  } catch (error) {
    const isTimeout = error?.name === 'AbortError'
    throw Object.assign(
      new Error(
        isTimeout
          ? 'Telegram sendVideo request timed out; outcome is uncertain. Check your Telegram channel before retrying.'
          : 'Network error during Telegram sendVideo; outcome is uncertain. Check your Telegram channel before retrying.',
      ),
      { code: 'telegram_publish_uncertain', uncertain: true },
    )
  }

  if (!response.ok || !json?.ok) {
    if (response.status >= 500) {
      throw Object.assign(
        new Error('Telegram returned a server error; publish outcome is uncertain. Check your Telegram channel before retrying.'),
        { code: 'telegram_publish_uncertain', uncertain: true, httpStatus: response.status },
      )
    }
    const safeMsg = sanitizeTelegramErrorMessage(json?.description || `HTTP ${response.status}`, botToken)
    const isUnauthorized = response.status === 401
    throw Object.assign(
      new Error(isUnauthorized ? 'Telegram bot token is invalid or revoked.' : `Telegram publish failed: ${safeMsg}`),
      { code: isUnauthorized ? 'telegram_token_invalid' : 'telegram_publish_failed', uncertain: false, httpStatus: response.status },
    )
  }

  const messageId = String(json?.result?.message_id || '').trim()
  if (!messageId) {
    throw Object.assign(
      new Error('Telegram did not return a message ID; publish outcome is uncertain. Check your Telegram channel before retrying.'),
      { code: 'telegram_publish_uncertain', uncertain: true },
    )
  }

  const resolvedChatId = String(json?.result?.chat?.id || channelId)
  const chatUsername = String(json?.result?.chat?.username || (channelId.startsWith('@') ? channelId.slice(1) : ''))
  return {
    messageId,
    chatId: resolvedChatId,
    postUrl: buildTelegramPostUrl(chatUsername, messageId),
    uploadMode: useMultipart ? 'multipart' : 'url',
    thumbnailStatus,
    thumbnailWarning,
  }
}
