import { NextResponse } from 'next/server.js'
import { randomUUID } from 'node:crypto'
import { getPayload } from 'payload'
import config from '../../../../../payload.config.ts'
import { authenticateAheadTerraJwt, getAheadTerraToken } from '../../../../../lib/aheadterraAuth.js'
import {
  deleteDirectMediaKeys,
  generateAndUploadDirectMediaSizes,
  claimDirectMediaReceipt,
  getDirectMediaObjectKey,
  getDirectMediaPublicUrl,
  getR2Client,
  canConfirmDirectMediaReceipt,
  headDirectMediaObject,
  releaseFailedDirectMediaReceipt,
} from '../../../../../lib/directMediaUpload.js'

export const runtime = 'nodejs'
export const maxDuration = 300

const allowedOrigins = new Set([
  'https://aheadterra.com',
  'https://www.aheadterra.com',
  'https://astro.aheadterra.com',
  'https://travel.aheadterra.com',
  'https://dev.aheadterra.com',
  'http://localhost:3000',
])

function corsHeaders(request) {
  const origin = request.headers.get('origin') || ''
  if (!allowedOrigins.has(origin)) return {}
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Authorization, Content-Type, Accept',
    'Access-Control-Allow-Credentials': 'true',
  }
}

export async function OPTIONS(request) {
  return new NextResponse(null, { status: 204, headers: corsHeaders(request) })
}

function publicMediaResponse(doc, receipt) {
  const objectKey = String(receipt._objectKey || '')
  const filename = String(receipt.filename || '')
  const thumbnailFilename = doc.sizes?.thumbnail?.filename || filename
  return {
    ...doc,
    url: getDirectMediaPublicUrl({ objectKey, filename }),
    thumbnailURL: getDirectMediaPublicUrl({ objectKey, filename: thumbnailFilename }),
  }
}

export async function POST(request) {
  const cors = corsHeaders(request)
  const token = getAheadTerraToken(request.headers)
  const apiUrl = process.env.AHEADTERRA_API_URL || 'https://service-marketplace-backend.onrender.com'
  const auth = await authenticateAheadTerraJwt({ token, apiUrl })
  if (!auth.ok || auth.user.role !== 'useradmin') {
    return NextResponse.json({ ok: false, reason: auth.ok ? 'role_not_admin' : auth.reason }, { status: 403, headers: cors })
  }

  const body = await request.json().catch(() => null)
  const uploadId = String(body?.uploadId || '').trim()
  if (!uploadId) return NextResponse.json({ ok: false, reason: 'upload_id_required' }, { status: 400, headers: cors })

  const r2 = getR2Client()
  if (!r2) return NextResponse.json({ ok: false, reason: 'r2_not_configured' }, { status: 503, headers: cors })

  try {
    const payload = await getPayload({ config })
    const receipts = await payload.find({
      collection: 'media-upload-receipts',
      where: { uploadId: { equals: uploadId } },
      limit: 1,
      depth: 0,
      overrideAccess: true,
    })
    const receipt = receipts.docs[0]
    if (!receipt) return NextResponse.json({ ok: false, reason: 'receipt_not_found' }, { status: 404, headers: cors })

    if (!canConfirmDirectMediaReceipt(receipt, auth.user.id)) {
      return NextResponse.json({ ok: false, reason: 'receipt_owner_mismatch' }, { status: 403, headers: cors })
    }

    if (receipt.status === 'confirmed' && receipt.publicMediaId) {
      const existing = await payload.findByID({ collection: 'public-media', id: receipt.publicMediaId, depth: 1, overrideAccess: true })
      if (existing) return NextResponse.json({ ok: true, idempotent: true, doc: publicMediaResponse(existing, receipt) }, { headers: cors })
    }

    const processingOwnerId = randomUUID()
    const claimed = await claimDirectMediaReceipt({ payload, receipt, ownerId: processingOwnerId })
    if (!claimed) {
      return NextResponse.json({ ok: false, reason: 'confirmation_in_progress' }, { status: 409, headers: cors })
    }

    const objectKey = String(receipt._objectKey || '').trim()
    const filename = String(receipt.filename || '').trim()
    const mimeType = String(receipt.mimeType || '').trim()
    const filesize = Number(receipt.filesize)
    if (!objectKey || !filename || !mimeType || !Number.isInteger(filesize) || filesize <= 0) {
      await releaseFailedDirectMediaReceipt({ payload, receiptId: receipt.id })
      return NextResponse.json({ ok: false, reason: 'invalid_receipt' }, { status: 400, headers: cors })
    }

    const existingMedia = await payload.find({
      collection: 'public-media',
      where: { directUploadId: { equals: uploadId } },
      limit: 1,
      depth: 1,
      overrideAccess: true,
    })
    if (existingMedia.docs[0]) {
      await payload.update({
        collection: 'media-upload-receipts',
        id: receipt.id,
        data: { status: 'confirmed', publicMediaId: String(existingMedia.docs[0].id), confirmedAt: new Date().toISOString(), documentId: String(existingMedia.docs[0].id) },
        overrideAccess: true,
      })
      return NextResponse.json({ ok: true, idempotent: true, doc: publicMediaResponse(existingMedia.docs[0], receipt) }, { headers: cors })
    }

    const expiresAt = receipt.expiresAt ? new Date(receipt.expiresAt).getTime() : 0
    if (expiresAt && expiresAt < Date.now()) {
      await releaseFailedDirectMediaReceipt({ payload, receiptId: receipt.id })
      await deleteDirectMediaKeys({ r2, keys: receipt.storageKeys })
      return NextResponse.json({ ok: false, reason: 'upload_expired' }, { status: 410, headers: cors })
    }

    const originalKey = getDirectMediaObjectKey({ objectKey, filename })
    const head = await headDirectMediaObject({ r2, key: originalKey, expectedLength: filesize, mimeType })
    if (!head.ok) {
      await releaseFailedDirectMediaReceipt({ payload, receiptId: receipt.id })
      await deleteDirectMediaKeys({ r2, keys: receipt.storageKeys })
      return NextResponse.json({ ok: false, reason: head.reason }, { status: 409, headers: cors })
    }

    let processed
    try {
      processed = await generateAndUploadDirectMediaSizes({ r2, originalKey, objectKey, filename, mimeType })
    } catch (_error) {
      await releaseFailedDirectMediaReceipt({ payload, receiptId: receipt.id })
      await deleteDirectMediaKeys({ r2, keys: [originalKey, ...(Array.isArray(_error.uploadedSizeKeys) ? _error.uploadedSizeKeys : []), ...(Array.isArray(receipt.storageKeys) ? receipt.storageKeys : [])] })
      return NextResponse.json({ ok: false, reason: 'image_processing_failed' }, { status: 422, headers: cors })
    }

    const altText = String(receipt.altText || '').trim() || filename.replace(/\.[^.]+$/, '')
    const storageKeys = [
      originalKey,
      ...Object.values(processed.sizes).map((size) => getDirectMediaObjectKey({ objectKey, filename: size.filename })),
    ]

    let doc
    try {
      doc = await payload.create({
        collection: 'public-media',
        context: { skipCloudStorage: true },
        data: {
          altText,
          siteKey: String(receipt.siteKey || 'aheadterra'),
          uploadedById: String(auth.user.id),
          uploadedByEmail: String(auth.user.email),
          prefix: '',
          _objectKey: objectKey,
          filename,
          mimeType,
          filesize,
          directUploadId: uploadId,
          width: processed.width,
          height: processed.height,
          sizes: processed.sizes,
        },
        depth: 1,
        overrideAccess: true,
      })
    } catch (_error) {
      console.error('[public-media-confirm] payload_create_failed', {
        stage: 'payload_create',
        exceptionName: _error?.constructor?.name || typeof _error,
        exceptionMessage: typeof _error?.message === 'string' ? _error.message.slice(0, 500) : 'Unknown payload create error',
        uploadId,
        receiptId: String(receipt.id),
        collection: 'public-media',
      })
      const racedMedia = await payload.find({
        collection: 'public-media',
        where: { directUploadId: { equals: uploadId } },
        limit: 1,
        depth: 1,
        overrideAccess: true,
      })
      if (racedMedia.docs[0]) {
        doc = racedMedia.docs[0]
      } else {
        await releaseFailedDirectMediaReceipt({ payload, receiptId: receipt.id })
        await deleteDirectMediaKeys({ r2, keys: storageKeys })
        return NextResponse.json({ ok: false, reason: 'media_record_failed' }, { status: 500, headers: cors })
      }
    }

    await payload.update({
      collection: 'media-upload-receipts',
      id: receipt.id,
      data: {
        status: 'confirmed',
        publicMediaId: String(doc.id),
        documentId: String(doc.id),
        storageKeys,
        confirmedAt: new Date().toISOString(),
      },
      overrideAccess: true,
    })

    return NextResponse.json({ ok: true, idempotent: false, doc: publicMediaResponse(doc, receipt) }, { headers: cors })
  } catch (_error) {
    console.error('[public-media-confirm] confirmation_failed', {
      stage: 'confirm_handler',
      exceptionName: _error?.constructor?.name || typeof _error,
      exceptionMessage: typeof _error?.message === 'string' ? _error.message.slice(0, 500) : 'Unknown confirmation error',
      uploadId: String(uploadId || ''),
      collection: 'public-media',
    })
    return NextResponse.json({ ok: false, reason: 'confirmation_failed' }, { status: 500, headers: cors })
  }
}
