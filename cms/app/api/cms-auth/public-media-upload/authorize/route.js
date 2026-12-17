import { NextResponse } from 'next/server.js'
import { getPayload } from 'payload'
import config from '../../../../../payload.config.ts'
import { getSignedUrl } from '@aws-sdk/s3-request-presigner'
import { PutObjectCommand } from '@aws-sdk/client-s3'
import { authenticateAheadTerraJwt, getAheadTerraToken } from '../../../../../lib/aheadterraAuth.js'
import { createDirectMediaFilename, createDirectUploadIdentifiers, getDirectMediaObjectKey, getR2Client, validateDirectMediaMetadata } from '../../../../../lib/directMediaUpload.js'

export const runtime = 'nodejs'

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

export async function POST(request) {
  const cors = corsHeaders(request)
  const token = getAheadTerraToken(request.headers)
  const apiUrl = process.env.AHEADTERRA_API_URL || 'https://service-marketplace-backend.onrender.com'
  const auth = await authenticateAheadTerraJwt({ token, apiUrl })
  if (!auth.ok || auth.user.role !== 'useradmin') {
    return NextResponse.json({ ok: false, reason: auth.ok ? 'role_not_admin' : auth.reason }, { status: 403, headers: cors })
  }

  const body = await request.json().catch(() => null)
  const validated = validateDirectMediaMetadata(body || {})
  if (!validated.ok) return NextResponse.json({ ok: false, reason: validated.error }, { status: 400, headers: cors })

  const r2 = getR2Client()
  if (!r2) return NextResponse.json({ ok: false, reason: 'r2_not_configured' }, { status: 503, headers: cors })

  const { uploadId, objectKey } = createDirectUploadIdentifiers()
  const filename = createDirectMediaFilename(validated.filename, uploadId)
  const key = getDirectMediaObjectKey({ objectKey, filename })
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString()

  const payload = await getPayload({ config })
  await payload.create({
    collection: 'media-upload-receipts',
    data: {
      uploadId,
      collectionSlug: 'public-media',
      status: 'pending',
      storageKeys: [key],
      expiresAt,
      _objectKey: objectKey,
      filename,
      mimeType: body.mimeType,
      filesize: body.filesize,
      altText: String(body.altText || '').trim(),
      siteKey: String(body.siteKey || '').trim() || 'aheadterra',
      uploadedById: String(auth.user.id),
      uploadedByEmail: String(auth.user.email),
    },
    depth: 0,
    overrideAccess: true,
  })

  const put = new PutObjectCommand({
    Bucket: r2.bucket,
    Key: key,
    ContentType: body.mimeType,
    ContentLength: body.filesize,
  })
  const uploadUrl = await getSignedUrl(r2.client, put, {
    expiresIn: 600,
    signableHeaders: new Set(['content-type', 'content-length']),
  })

  return NextResponse.json({
    ok: true,
    uploadId,
    objectKey,
    key,
    filename,
    uploadUrl,
    expiresAt,
  }, { headers: cors })
}
