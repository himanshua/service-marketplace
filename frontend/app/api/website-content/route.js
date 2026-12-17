import { NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { getCmsServerEndpoints } from '../../../lib/cmsEndpoints'

const cmsEndpoints = getCmsServerEndpoints()
const CMS_API = cmsEndpoints.websiteContent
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

async function authenticate(request) {
  const authorization = request.headers.get('authorization') || ''
  if (!/^Bearer\s+.+/i.test(authorization)) return null

  const response = await fetch(CMS_AUTH_ME, {
    headers: { Authorization: authorization },
    cache: 'no-store',
  }).catch(() => null)
  if (!response?.ok) return null

  const payload = await response.json().catch(() => null)
  if (!payload?.ok || payload?.user?.role !== 'useradmin') return null
  return authorization
}

export async function GET(request) {
  const authorization = request.headers.get('authorization') || ''
  let adminAuthorization = null

  if (/^Bearer\s+.+/i.test(authorization)) {
    adminAuthorization = await authenticate(request)
  }

  const incoming = new URL(request.url)
  const upstream = new URL(CMS_API)
  upstream.searchParams.set('depth', '2')
  upstream.searchParams.set('limit', '100')
  upstream.searchParams.set('sort', 'sortOrder')

  for (const [key, value] of incoming.searchParams.entries()) {
    upstream.searchParams.set(key, value)
  }

  if (!adminAuthorization) {
    upstream.searchParams.set('where[status][equals]', 'published')
  }

  const response = await fetch(upstream, {
    headers: { Accept: 'application/json', ...(adminAuthorization ? { Authorization: adminAuthorization } : {}) },
    cache: 'no-store',
  }).catch(() => null)

  if (!response?.ok) {
    return NextResponse.json({ docs: [], totalDocs: 0 }, { status: 200 })
  }

  const payload = await response.json().catch(() => ({ docs: [] }))
  return NextResponse.json(payload)
}

export async function POST(request) {
  if (!isAllowedOrigin(request)) return NextResponse.json({ error: 'Forbidden origin' }, { status: 403 })

  const authorization = await authenticate(request)
  if (!authorization) return NextResponse.json({ error: 'Administrator authentication required' }, { status: 403 })

  const body = await request.json().catch(() => null)
  if (!body || !body.siteKey || !body.pageKey || !body.sectionKey) {
    return NextResponse.json({ error: 'siteKey, pageKey and sectionKey are required' }, { status: 400 })
  }

  body.status = body.status === 'draft' ? 'draft' : 'published'
  body.visible = body.visible !== false

  const response = await fetch(CMS_API, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: authorization },
    body: JSON.stringify(body),
  }).catch(() => null)

  if (!response?.ok) {
    const data = await response?.json().catch(() => null)
    return NextResponse.json({ error: data?.errors?.[0]?.message || data?.message || 'Unable to save WebsiteContent' }, { status: response?.status || 502 })
  }

  const saved = await response.json().catch(() => null)
  if (body.status === 'published') {
    if (body.pageKey === 'print-store') revalidatePath('/print')
  }
  return NextResponse.json(saved)
}

export async function PATCH(request) {
  if (!isAllowedOrigin(request)) return NextResponse.json({ error: 'Forbidden origin' }, { status: 403 })

  const authorization = await authenticate(request)
  if (!authorization) return NextResponse.json({ error: 'Administrator authentication required' }, { status: 403 })

  const incoming = new URL(request.url)
  const id = incoming.searchParams.get('id')
  if (!id) return NextResponse.json({ error: 'Record id is required' }, { status: 400 })

  const body = await request.json().catch(() => null)
  if (!body) return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 })
  body.status = body.status === 'draft' ? 'draft' : 'published'
  body.visible = body.visible !== false

  const baseUpdatedAt = body._baseUpdatedAt
  delete body._baseUpdatedAt

  if (baseUpdatedAt) {
    const existingResponse = await fetch(`${CMS_API}/${encodeURIComponent(id)}?depth=0`, {
      headers: { Accept: 'application/json', Authorization: authorization },
      cache: 'no-store',
    }).catch(() => null)

    if (!existingResponse?.ok) return NextResponse.json({ error: 'Unable to verify the current record version' }, { status: 409 })
    const existingPayload = await existingResponse.json().catch(() => null)
    const currentUpdatedAt = existingPayload?.doc?.updatedAt || existingPayload?.updatedAt
    if (currentUpdatedAt && String(currentUpdatedAt) !== String(baseUpdatedAt)) {
      return NextResponse.json({ error: 'This page changed elsewhere. Reload the editor before saving.' }, { status: 409 })
    }
  }

  const response = await fetch(`${CMS_API}/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Authorization: authorization },
    body: JSON.stringify(body),
  }).catch(() => null)

  if (!response?.ok) {
    const data = await response?.json().catch(() => null)
    return NextResponse.json({ error: data?.errors?.[0]?.message || data?.message || 'Unable to update WebsiteContent' }, { status: response?.status || 502 })
  }

  revalidatePath('/admin/cms/website-content')
  if (body.status === 'published' && body.pageKey === 'print-store') {
    revalidatePath('/print')
  }
  return NextResponse.json(await response.json())
}

export async function DELETE(request) {
  if (!isAllowedOrigin(request)) return NextResponse.json({ error: 'Forbidden origin' }, { status: 403 })

  const authorization = await authenticate(request)
  if (!authorization) return NextResponse.json({ error: 'Administrator authentication required' }, { status: 403 })

  const id = new URL(request.url).searchParams.get('id')
  if (!id) return NextResponse.json({ error: 'Record id is required' }, { status: 400 })

  const response = await fetch(`${CMS_API}/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: { Authorization: authorization },
  }).catch(() => null)

  if (!response?.ok) return NextResponse.json({ error: 'Unable to delete WebsiteContent' }, { status: response?.status || 502 })
  return NextResponse.json({ ok: true })
}
