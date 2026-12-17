import { randomUUID } from 'node:crypto'
import sharp from 'sharp'
import { DeleteObjectCommand, GetObjectCommand, HeadObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3'

export const DIRECT_MEDIA_MAX_BYTES = 25 * 1024 * 1024
export const DIRECT_MEDIA_MAX_PIXELS = 40_000_000
export const DIRECT_MEDIA_MAX_DIMENSION = 12_000
export const DIRECT_MEDIA_CONFIRM_LEASE_MS = 5 * 60 * 1000

export function canConfirmDirectMediaReceipt(receipt, userId) {
  return Boolean(receipt && String(receipt.uploadedById || '') && String(receipt.uploadedById) === String(userId || ''))
}

export function isExactDirectMediaMimeType(headContentType, authorizedMimeType) {
  return typeof headContentType === 'string' && headContentType === authorizedMimeType
}
export const DIRECT_MEDIA_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/avif'])

export function sanitizeDirectMediaFilename(filename) {
  const baseName = String(filename || 'upload').split(/[\\/]/).pop() || 'upload'
  return baseName.replace(/[^a-zA-Z0-9._-]/g, '_').replace(/^\.+/, '').replace(/\.{2,}/g, '.').slice(0, 180) || 'upload'
}

export function createDirectMediaFilename(filename, uploadId) {
  const safeFilename = sanitizeDirectMediaFilename(filename)
  const dot = safeFilename.lastIndexOf('.')
  const extension = dot > 0 && safeFilename.length - dot <= 20 ? safeFilename.slice(dot) : ''
  const stem = extension ? safeFilename.slice(0, dot) : safeFilename
  const maxStemLength = 180 - uploadId.length - 1 - extension.length - 16
  return `${uploadId}-${stem.slice(0, maxStemLength)}${extension}`
}

export function validateDirectMediaMetadata({ filename, mimeType, filesize }) {
  const safeFilename = sanitizeDirectMediaFilename(filename)
  if (!DIRECT_MEDIA_MIME_TYPES.has(mimeType)) return { ok: false, error: 'Unsupported image type.' }
  if (!Number.isInteger(filesize) || filesize <= 0) return { ok: false, error: 'A valid image size is required.' }
  if (filesize > DIRECT_MEDIA_MAX_BYTES) return { ok: false, error: 'Image exceeds the 25 MB upload limit.' }
  return { ok: true, filename: safeFilename }
}

export function getDirectMediaObjectKey({ objectKey, filename }) {
  return `aheadterra/media/public/${objectKey}/${sanitizeDirectMediaFilename(filename)}`
}

export function getDirectMediaSizeFilename(filename, width, height) {
  const dot = filename.lastIndexOf('.')
  const stem = dot > 0 ? filename.slice(0, dot) : filename
  const extension = dot > 0 ? filename.slice(dot) : '.jpg'
  return `${stem}-${width}x${height}${extension}`
}

export function getR2Client() {
  const bucket = process.env.R2_BUCKET
  const endpoint = process.env.R2_ENDPOINT
  const accessKeyId = process.env.R2_ACCESS_KEY_ID
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY
  if (!bucket || !endpoint || !accessKeyId || !secretAccessKey) return null
  return {
    bucket,
    client: new S3Client({
      region: process.env.R2_REGION || 'auto',
      endpoint,
      forcePathStyle: true,
      credentials: { accessKeyId, secretAccessKey },
    }),
  }
}

export async function claimDirectMediaReceipt({ payload, receipt, ownerId, now = new Date() }) {
  const model = payload?.db?.collections?.['media-upload-receipts']
  if (!model || !receipt?.id || !ownerId) return null
  const cutoff = new Date(now.getTime() - DIRECT_MEDIA_CONFIRM_LEASE_MS)
  return model.findOneAndUpdate(
    {
      _id: receipt.id,
      $or: [
        { status: 'pending' },
        { status: 'processing', processingStartedAt: { $lte: cutoff } },
      ],
    },
    { $set: { status: 'processing', processingOwnerId: ownerId, processingStartedAt: now } },
    { new: true },
  )
}

export async function releaseFailedDirectMediaReceipt({ payload, receiptId }) {
  const model = payload?.db?.collections?.['media-upload-receipts']
  if (!model || !receiptId) return false
  const result = await model.findOneAndUpdate(
    { _id: receiptId },
    { $set: { status: 'failed', processingOwnerId: null, processingStartedAt: null } },
    { new: true },
  )
  return Boolean(result)
}

export async function headDirectMediaObject({ r2, key, expectedLength, mimeType }) {
  const head = await r2.client.send(new HeadObjectCommand({ Bucket: r2.bucket, Key: key })).catch(() => null)
  if (!head) return { ok: false, reason: 'missing_object' }
  if (expectedLength && typeof head.ContentLength === 'number' && head.ContentLength !== expectedLength) {
    return { ok: false, reason: 'size_mismatch' }
  }
  if (!isExactDirectMediaMimeType(head.ContentType, mimeType)) {
    return { ok: false, reason: head.ContentType ? 'mime_mismatch' : 'missing_mime_type' }
  }
  return { ok: true, head }
}

export async function generateAndUploadDirectMediaSizes({ r2, originalKey, objectKey, filename, mimeType }) {
  const response = await r2.client.send(new GetObjectCommand({ Bucket: r2.bucket, Key: originalKey }))
  const originalBuffer = await response.Body.transformToByteArray().then((bytes) => Buffer.from(bytes))
  const metadata = await sharp(originalBuffer, { limitInputPixels: DIRECT_MEDIA_MAX_PIXELS, sequentialRead: true }).rotate().metadata()
  if (!metadata.width || !metadata.height) throw new Error('Uploaded object is not a valid image.')
  if (metadata.width > DIRECT_MEDIA_MAX_DIMENSION || metadata.height > DIRECT_MEDIA_MAX_DIMENSION) {
    throw new Error('Image dimensions exceed the processing limit.')
  }
  if (metadata.width * metadata.height > DIRECT_MEDIA_MAX_PIXELS) {
    throw new Error('Image pixel count exceeds the processing limit.')
  }

  const format = metadata.format
  const sharpFormat = format === 'jpeg' ? 'jpeg' : format === 'png' ? 'png' : format === 'webp' ? 'webp' : format === 'avif' ? 'avif' : null
  if (!sharpFormat) throw new Error('Uploaded image format is not supported.')

  const sizeSpecs = [
    { name: 'thumbnail', width: 400, height: 300 },
    { name: 'card', width: 768, height: 1024 },
    { name: 'tablet', width: 1024, height: undefined },
  ]
  const sizes = {}
  const uploadedSizeKeys = []

  try {
  for (const spec of sizeSpecs) {
    let pipeline = sharp(originalBuffer, { limitInputPixels: DIRECT_MEDIA_MAX_PIXELS, sequentialRead: true }).rotate()
    if (spec.height) {
      pipeline = pipeline.resize({ width: spec.width, height: spec.height, fit: 'cover', position: 'centre', withoutEnlargement: false })
    } else {
      pipeline = pipeline.resize({ width: spec.width, fit: 'inside', withoutEnlargement: true })
    }

    if (sharpFormat === 'jpeg') pipeline = pipeline.jpeg({ quality: 88, mozjpeg: true })
    if (sharpFormat === 'png') pipeline = pipeline.png({ compressionLevel: 8 })
    if (sharpFormat === 'webp') pipeline = pipeline.webp({ quality: 88 })
    if (sharpFormat === 'avif') pipeline = pipeline.avif({ quality: 68 })

    const output = await pipeline.toBuffer({ resolveWithObject: true })
    const actual = await sharp(output.data).metadata()
    const sizeFilename = getDirectMediaSizeFilename(filename, output.info.width || spec.width, output.info.height || spec.height || actual.height || spec.width)
    const sizeKey = getDirectMediaObjectKey({ objectKey, filename: sizeFilename })
    await r2.client.send(new PutObjectCommand({
      Bucket: r2.bucket,
      Key: sizeKey,
      Body: output.data,
      ContentType: mimeType,
      IfNoneMatch: '*',
    })).then(() => { uploadedSizeKeys.push(sizeKey) }).catch((error) => {
      error.uploadedSizeKeys = [...uploadedSizeKeys]
      throw error
    })
    sizes[spec.name] = {
      filename: sizeFilename,
      width: output.info.width,
      height: output.info.height,
      mimeType,
      filesize: output.data.length,
    }
  }
  } catch (error) {
    error.uploadedSizeKeys = [...uploadedSizeKeys]
    throw error
  }

  return {
    width: metadata.width,
    height: metadata.height,
    sizes,
  }
}

export async function deleteDirectMediaKeys({ r2, keys }) {
  for (const key of new Set(Array.isArray(keys) ? keys : [])) {
    if (typeof key !== 'string') continue
    if (!key.startsWith('aheadterra/media/public/') && !key.startsWith('aheadterra/media/private/')) continue
    await r2.client.send(new DeleteObjectCommand({ Bucket: r2.bucket, Key: key })).catch(() => null)
  }
}

export function getDirectMediaPublicUrl({ filename, objectKey = '' }) {
  const publicPrefix = 'aheadterra/media/public'
  const safeObjectKey = String(objectKey || '').trim().replace(/^\/+|\/+$/g, '')
  const keyWithoutPrefix = safeObjectKey.replace(/^(?:aheadterra\/media\/public\/)+/i, '')
  const safeFilename = sanitizeDirectMediaFilename(filename)
  const relativePath = keyWithoutPrefix
    ? `${encodeURIComponent(keyWithoutPrefix)}/${encodeURIComponent(safeFilename)}`
    : encodeURIComponent(safeFilename)
  return `https://media.aheadterra.com/${publicPrefix}/${relativePath}`
}

export function createDirectUploadIdentifiers() {
  return { uploadId: randomUUID(), objectKey: randomUUID() }
}
