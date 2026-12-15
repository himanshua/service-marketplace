import { NextResponse } from 'next/server'

const CMS_PUBLIC_MEDIA = 'https://cms.aheadterra.com/api/public-media'
const CMS_AUTH_ME = 'https://cms.aheadterra.com/api/cms-auth/me'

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

async function adminAuthorization(request) {
  const authorization = request.headers.get('authorization') || ''
  if (!/^Bearer\s+.+/i.test(authorization)) return null
  const authResponse = await fetch(CMS_AUTH_ME, { headers: { Authorization: authorization }, cache: 'no-store' }).catch(() => null)
  if (!authResponse?.ok) return null
  const payload = await authResponse.json().catch(() => null)
  return payload?.ok && payload?.user?.role === 'useradmin' ? authorization : null
}

export async function GET(request) {
  if (!isAllowedOrigin(request)) return NextResponse.json({ error: 'Forbidden origin' }, { status: 403 })
  const authorization = await adminAuthorization(request)
  if (!authorization) return NextResponse.json({ error: 'Administrator authentication required' }, { status: 403 })

  const upstream = new URL(CMS_PUBLIC_MEDIA)
  upstream.searchParams.set('depth', '0')
  upstream.searchParams.set('limit', '100')
  upstream.searchParams.set('sort', '-updatedAt')
  upstream.searchParams.set('where[siteKey][in]', 'print,aheadterra')

  const response = await fetch(upstream, { headers: { Authorization: authorization, Accept: 'application/json' }, cache: 'no-store' }).catch(() => null)
  if (!response?.ok) return NextResponse.json({ docs: [] })
  return NextResponse.json(await response.json().catch(() => ({ docs: [] })))
}

export async function POST(request) {
  if (!isAllowedOrigin(request)) return NextResponse.json({ error: 'Forbidden origin' }, { status: 403 })
  const authorization = await adminAuthorization(request)
  if (!authorization) return NextResponse.json({ error: 'Administrator authentication required' }, { status: 403 })

  const incoming = await request.arrayBuffer()
  const contentType = request.headers.get('content-type') || ''
  const response = await fetch(CMS_PUBLIC_MEDIA, {
    method: 'POST',
    headers: { Authorization: authorization, 'Content-Type': contentType },
    body: incoming,
  }).catch(() => null)

  if (!response?.ok) {
    const payload = await response?.json().catch(() => null)
    return NextResponse.json({ error: payload?.errors?.[0]?.message || payload?.message || 'Upload failed' }, { status: response?.status || 502 })
  }
  return NextResponse.json(await response.json())
}
