import sharp from 'sharp'
import { readFile } from 'node:fs/promises'

export const IMAGE_MAX_BYTES = Number(process.env.MEDIA_MAX_IMAGE_SIZE_MB || 25) * 1024 * 1024
export const PDF_MAX_BYTES = Number(process.env.MEDIA_MAX_PDF_SIZE_MB || 25) * 1024 * 1024
export const VIDEO_MAX_BYTES = Number(process.env.MEDIA_MAX_VIDEO_SIZE_MB || 50) * 1024 * 1024
export const AUDIO_MAX_BYTES = Number(process.env.MEDIA_MAX_AUDIO_SIZE_MB || 20) * 1024 * 1024

const ALLOWED_IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/avif',
])

const ALLOWED_PDF_MIME_TYPES = new Set(['application/pdf'])
const ALLOWED_VIDEO_MIME_TYPES = new Set(['video/mp4'])
const ALLOWED_AUDIO_MIME_TYPES = new Set(['audio/mpeg', 'audio/mp4', 'audio/wav'])

export function validateFilename(filename) {
  if (!filename || typeof filename !== 'string') return 'A valid filename is required.'
  const base = filename.trim()
  if (!base) return 'A valid filename is required.'
  if (/[<>:"|?*]/.test(base)) return 'Unsafe filename characters are not allowed.'
  const lower = base.toLowerCase()
  if (lower.includes('..') || lower.includes('/') || lower.includes('\\') || /\.(exe|dll|bat|cmd|com|app|dmg|deb|rpm|msi|jar|php|phtml|js|jse|html|htm|xhtml|svg|xml|py|rb|pl|ps1|vbs|wsf|scr|reg|hta)$/i.test(lower)) {
    return 'Unsupported or unsafe filename.'
  }
  const dotCount = (base.match(/\./g) || []).length
  if (dotCount > 1) return 'Double extensions are not allowed.'
  return null
}

export function validateMimeAndExtension({ filename, mimeType }) {
  const lowerName = String(filename || '').toLowerCase()
  const lowerMime = String(mimeType || '').toLowerCase()

  if (ALLOWED_IMAGE_MIME_TYPES.has(lowerMime)) {
    const extension = lowerName.split('.').pop()
    const allowedExtension = {
      'image/jpeg': 'jpg/jpeg',
      'image/png': 'png',
      'image/webp': 'webp',
      'image/avif': 'avif',
    }[lowerMime]
    if (!allowedExtension?.split('/').includes(extension)) return 'MIME type and file extension do not match.'
  } else if (ALLOWED_PDF_MIME_TYPES.has(lowerMime)) {
    if (!lowerName.endsWith('.pdf')) return 'MIME type and file extension do not match.'
  } else if (ALLOWED_VIDEO_MIME_TYPES.has(lowerMime)) {
    if (!lowerName.endsWith('.mp4')) return 'MIME type and file extension do not match.'
  } else if (ALLOWED_AUDIO_MIME_TYPES.has(lowerMime)) {
    const ext = lowerName.split('.').pop()
    const allowed = {
      'audio/mpeg': ['mp3'],
      'audio/mp4': ['m4a', 'mp4'],
      'audio/wav': ['wav'],
    }[lowerMime]
    if (!allowed?.includes(ext)) return 'MIME type and file extension do not match.'
  } else {
    return 'Unsupported file type.'
  }

  return null
}

export async function validateIncomingMedia({ filename, mimeType, buffer, size }) {
  const filenameError = validateFilename(filename)
  if (filenameError) throw new Error(filenameError)

  const mimeError = validateMimeAndExtension({ filename, mimeType })
  if (mimeError) throw new Error(mimeError)

  if (typeof size === 'number') {
    const lowerMime = String(mimeType || '').toLowerCase()
    const max = ALLOWED_IMAGE_MIME_TYPES.has(lowerMime)
      ? IMAGE_MAX_BYTES
      : ALLOWED_VIDEO_MIME_TYPES.has(lowerMime)
        ? VIDEO_MAX_BYTES
        : ALLOWED_AUDIO_MIME_TYPES.has(lowerMime)
          ? AUDIO_MAX_BYTES
          : PDF_MAX_BYTES
    const label = ALLOWED_IMAGE_MIME_TYPES.has(lowerMime)
      ? 'image'
      : ALLOWED_VIDEO_MIME_TYPES.has(lowerMime)
        ? 'video'
        : ALLOWED_AUDIO_MIME_TYPES.has(lowerMime)
          ? 'audio'
          : 'PDF'
    if (size > max) throw new Error(`File exceeds the ${label} size limit.`)
  }

  if (!Buffer.isBuffer(buffer) || buffer.length === 0) throw new Error('Empty or unreadable file.')

  if (String(mimeType).startsWith('image/')) {
    try {
      const metadata = await sharp(buffer, { failOn: 'error' }).metadata()
      if (!metadata.width || !metadata.height) throw new Error('Corrupted or invalid image.')
      const metadataMime = metadata.format === 'jpeg'
        ? 'image/jpeg'
        : `image/${metadata.format}`
      if (!ALLOWED_IMAGE_MIME_TYPES.has(metadataMime)) {
        throw new Error('Unsupported decoded image format.')
      }
      if (metadataMime !== String(mimeType).toLowerCase()) {
        throw new Error('Declared MIME type does not match the decoded image contents.')
      }
    } catch (error) {
      if (error instanceof Error && /Declared MIME|Unsupported decoded/.test(error.message)) {
        throw error
      }
      throw new Error('The uploaded image is corrupted or could not be decoded.')
    }
  }

  if (mimeType === 'application/pdf') {
    const header = buffer.subarray(0, 1024).toString('ascii')
    if (!header.includes('%PDF-')) throw new Error('Corrupted or mismatched PDF file.')
  }

  if (String(mimeType).toLowerCase() === 'video/mp4') {
    if (buffer.length < 12 || buffer.subarray(4, 8).toString('ascii') !== 'ftyp') {
      throw new Error('Corrupted or mismatched MP4 video file.')
    }
  }

  return true
}

export async function validatePayloadUploadFile(file) {
  if (!file) throw new Error('A file is required.')

  let buffer = Buffer.isBuffer(file.data) ? file.data : null
  if ((!buffer || buffer.length === 0) && file.tempFilePath) {
    buffer = await readFile(file.tempFilePath)
  }

  const size = Buffer.isBuffer(buffer) ? buffer.length : 0

  await validateIncomingMedia({
    filename: file.name,
    mimeType: file.mimetype,
    buffer,
    size,
  })

  return true
}
