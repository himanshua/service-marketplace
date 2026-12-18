import { NextResponse } from 'next/server'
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
  if (!payload?.ok || !['useradmin', 'userexpert'].includes(payload?.user?.role)) return null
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

  upstream.searchParams.set('where[status][equals]', 'published')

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
  return NextResponse.json(
    { error: 'Direct WebsiteContent writes are disabled. Use /api/website-content/drafts.' },
    { status: 409 },
  )
}

export async function PATCH(request) {
  if (!isAllowedOrigin(request)) return NextResponse.json({ error: 'Forbidden origin' }, { status: 403 })
  return NextResponse.json(
    { error: 'Direct WebsiteContent writes are disabled. Use /api/website-content/drafts.' },
    { status: 409 },
  )
}

export async function DELETE(request) {
  if (!isAllowedOrigin(request)) return NextResponse.json({ error: 'Forbidden origin' }, { status: 403 })
  return NextResponse.json(
    { error: 'WebsiteContent records cannot be deleted through the public API.' },
    { status: 405 },
  )
}
