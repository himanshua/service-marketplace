import { NextResponse } from 'next/server'
import { buildMediaAltText, getMediaUploadError, normalizeMediaSiteKey, validatePublicMediaImageSize } from '../../../../lib/mediaUpload'
import { getCmsServerEndpoints } from '../../../../lib/cmsEndpoints'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
export const maxDuration = 60

const cmsEndpoints = getCmsServerEndpoints()
const CMS_PUBLIC_MEDIA = cmsEndpoints.publicMedia
const CMS_AUTH_ME = cmsEndpoints.cmsAuthMe

function isAllowedOrigin(request) {
  const origin = request.headers.get('origin')
  if (!origin) return true
  try {
    const url = new URL(origin)
    return (url.protocol === 'https:' && (url.hostname === 'aheadterra.com' || url.hostname.endsWith('.aheadterra.com'))) || (url.protocol === 'http:' && (url.hostname === 'localhost' || url.hostname === '127.0.0.1'))
  } catch (_error) {
    return false
  }
}

async function adminAuthorization(request, roles = ['useradmin']) {
  const authorization = request.headers.get('authorization') || ''
  if (!/^Bearer\s+.+/i.test(authorization)) return null
  const authResponse = await fetch(CMS_AUTH_ME, { headers: { Authorization: authorization }, cache: 'no-store' }).catch(() => null)
  if (!authResponse?.ok) return null
  const payload = await authResponse.json().catch(() => null)
  return payload?.ok && roles.includes(payload?.user?.role) ? authorization : null
}

export async function GET(request) {
  if (!isAllowedOrigin(request)) return NextResponse.json({ error: 'Forbidden origin' }, { status: 403 })
  const authorization = await adminAuthorization(request, ['useradmin', 'userexpert'])
  if (!authorization) return NextResponse.json({ error: 'CMS editor authentication required' }, { status: 403 })

  const upstream = new URL(CMS_PUBLIC_MEDIA)
  upstream.searchParams.set('depth', '0')
  upstream.searchParams.set('limit', '100')
  upstream.searchParams.set('sort', '-updatedAt')
  // The authenticated editor library must include legacy uploads without siteKey
  // as well as current Print/AheadTerra media.

  const response = await fetch(upstream, { headers: { Authorization: authorization, Accept: 'application/json' }, cache: 'no-store' }).catch(() => null)
  if (!response?.ok) return NextResponse.json({ docs: [] })
  return NextResponse.json(await response.json().catch(() => ({ docs: [] })))
}

export async function POST(request) {
  if (!isAllowedOrigin(request)) return NextResponse.json({ error: 'Forbidden origin' }, { status: 403 })
  const authorization = await adminAuthorization(request)
  if (!authorization) return NextResponse.json({ error: 'Administrator authentication required' }, { status: 403 })

  const incoming = await request.formData().catch(() => null)
  if (!incoming) return NextResponse.json({ error: 'Invalid multipart upload.' }, { status: 400 })

  const file = incoming.get('file')
  if (!(file instanceof Blob) || typeof file.name !== 'string') {
    return NextResponse.json({ error: 'A file is required.' }, { status: 400 })
  }
  const sizeError = validatePublicMediaImageSize(file)
  if (sizeError) return NextResponse.json({ error: sizeError }, { status: 413 })
  const requestedAltText = String(incoming.get('altText') || '').trim()
  const altText = buildMediaAltText({ itemLabel: requestedAltText, filename: file.name })
  const siteKey = normalizeMediaSiteKey(incoming.get('siteKey'))

  const upstreamForm = new FormData()
  upstreamForm.append('file', file, file.name)
  upstreamForm.append('_payload', JSON.stringify({ altText, ...(siteKey ? { siteKey } : {}) }))

  const response = await fetch(CMS_PUBLIC_MEDIA, {
    method: 'POST',
    headers: { Authorization: authorization, Accept: 'application/json' },
    body: upstreamForm,
  }).catch(() => null)

  if (!response?.ok) {
    const payload = await response?.json().catch(() => null)
    const error = getMediaUploadError(payload)
    return NextResponse.json({ error, payload }, { status: response?.status || 502 })
  }

  const payload = await response.json().catch(() => null)
  const doc = payload?.doc || payload
  return NextResponse.json({ doc })
}
