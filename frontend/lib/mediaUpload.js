import { getBrowserAheadTerraJwt } from './cmsEndpoints.js'

export const PUBLIC_MEDIA_MAX_IMAGE_BYTES = 25 * 1024 * 1024
export const DIRECT_UPLOAD_THRESHOLD_BYTES = 4 * 1024 * 1024
export const CMS_PUBLIC_MEDIA_URL = 'https://cms.aheadterra.com/api/public-media'
export const LOCAL_CMS_PUBLIC_MEDIA_URL = 'http://localhost:3100/api/public-media'

export function getCmsPublicMediaUrl(browserOrigin) {
  const origin = String(browserOrigin || (typeof window !== 'undefined' ? window.location.origin : '')).trim()
  if (origin === 'http://localhost:3000' || origin === 'http://localhost:3001') {
    return LOCAL_CMS_PUBLIC_MEDIA_URL
  }
  return CMS_PUBLIC_MEDIA_URL
}

export function shouldUseDirectPublicMediaUpload(file) {
  return Boolean(file && typeof file.size === 'number' && file.size > DIRECT_UPLOAD_THRESHOLD_BYTES)
}

export function buildDirectPublicMediaFormData({ file, altText, siteKey }) {
  const form = new FormData()
  form.append('file', file, file.name)
  form.append('_payload', JSON.stringify({
    altText: buildMediaAltText({ itemLabel: altText, filename: file.name }),
    ...(normalizeMediaSiteKey(siteKey) ? { siteKey: normalizeMediaSiteKey(siteKey) } : {}),
  }))
  return form
}

export async function uploadPublicMedia({ file, altText, siteKey, token }) {
  return uploadPublicMediaDirect({ file, altText, siteKey, token })
}

export async function uploadPublicMediaDirect({ file, altText, siteKey, token }) {
  const sizeError = validatePublicMediaImageSize(file)
  if (sizeError) return { ok: false, error: sizeError, status: 413 }
  const resolvedToken = String(token || getBrowserAheadTerraJwt() || '').trim()
  if (!resolvedToken) return { ok: false, error: 'Administrator authentication required.', status: 401 }

  try {
    const { getCmsEndpoints } = await import('./cmsEndpoints.js')
    const endpoints = getCmsEndpoints()
    const authorizeResponse = await fetch(endpoints.publicMediaUploadAuthorize, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${resolvedToken}`,
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      credentials: 'omit',
      body: JSON.stringify({
        filename: file.name,
        mimeType: file.type,
        filesize: file.size,
        altText: buildMediaAltText({ itemLabel: altText, filename: file.name }),
        siteKey: normalizeMediaSiteKey(siteKey),
      }),
    })
    const authorization = await authorizeResponse.json().catch(() => null)
    if (!authorizeResponse.ok || !authorization?.uploadUrl || !authorization?.uploadId) {
      return { ok: false, error: getMediaUploadError(authorization), status: authorizeResponse.status, payload: authorization }
    }

    const uploadResponse = await fetch(authorization.uploadUrl, {
      method: 'PUT',
      headers: { 'Content-Type': file.type },
      body: file,
    })
    if (!uploadResponse.ok) {
      return { ok: false, error: 'The image upload to R2 failed.', status: uploadResponse.status, payload: null }
    }

    const confirmResponse = await fetch(endpoints.publicMediaUploadConfirm, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${resolvedToken}`,
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      credentials: 'omit',
      body: JSON.stringify({ uploadId: authorization.uploadId }),
    })
    const payload = await confirmResponse.json().catch(() => null)
    if (!confirmResponse.ok || !payload?.ok || !payload?.doc?.id) {
      return { ok: false, error: getMediaUploadError(payload), status: confirmResponse.status, payload }
    }

    const doc = payload.doc
    return { ok: true, doc, status: confirmResponse.status, payload }
  } catch (error) {
    const origin = typeof window !== 'undefined' ? window.location.origin : 'unknown origin'
    return {
      ok: false,
      error: `Direct CMS upload failed from ${origin} to ${getCmsPublicMediaUrl()}. Check CMS CORS/CSRF for this origin and verify the existing Authorization session. ${normalizeEditorError(error, 'Network request failed.')}`,
      status: 0,
    }
  }
}

export function validatePublicMediaImageSize(file) {
  if (!file || typeof file.size !== 'number') return 'A valid image file is required.'
  if (file.size > PUBLIC_MEDIA_MAX_IMAGE_BYTES) return 'Image exceeds the 25 MB upload limit.'
  return null
}

export function normalizeMediaSiteKey(siteKey) {
  const allowed = new Set(['print', 'aheadterra', 'travel', 'astro', 'dev', 'realty', 'tax', 'security', 'vlog'])
  const normalized = String(siteKey || '').trim().toLowerCase()
  return allowed.has(normalized) ? normalized : ''
}

export function buildMediaAltText({ itemLabel, filename, fallback = 'AheadTerra shared media image' }) {
  const label = String(itemLabel || '').trim()
  if (label) return label

  const stem = String(filename || '').replace(/\.[^.]+$/, '').trim()
  return stem || fallback
}

export function normalizeEditorError(value, fallback = 'Upload failed.') {
  if (value == null) return fallback
  if (typeof value === 'string') return value.trim() || fallback
  if (value instanceof Error) return value.message || fallback

  if (Array.isArray(value)) {
    const messages = value.map((entry) => normalizeEditorError(entry, '')).filter(Boolean)
    if (messages.length) return messages.join('; ')
  }

  if (typeof value === 'object') {
    if (typeof value.message === 'string' && value.message.trim()) return value.message.trim()
    if (typeof value.error === 'string' && value.error.trim()) return value.error.trim()
    if (value.error && typeof value.error === 'object') {
      const nested = normalizeEditorError(value.error, '')
      if (nested) return nested
    }

    if (typeof value.code === 'string' && value.code.trim()) {
      const code = value.code.trim().replace(/[_-]+/g, ' ').toLowerCase()
      return code.charAt(0).toUpperCase() + code.slice(1)
    }

    if (Array.isArray(value.errors)) {
      const messages = value.errors.map((entry) => normalizeEditorError(entry, '')).filter(Boolean)
      if (messages.length) return messages.join('; ')
    }

    try {
      const serialized = JSON.stringify(value)
      if (serialized && serialized !== '{}') return serialized
    } catch (_error) {}
  }

  return fallback
}

export function getMediaUploadError(payload) {
  if (!payload) return 'Upload failed.'

  if (Array.isArray(payload.errors) && payload.errors.length) {
    return normalizeEditorError(payload.errors, 'Upload failed.')
  }

  return normalizeEditorError(payload, 'Upload failed.')
}
