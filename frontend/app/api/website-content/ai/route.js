import { NextResponse } from 'next/server'
import { getCmsServerEndpoints } from '../../../../lib/cmsEndpoints'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const endpoints = getCmsServerEndpoints()
const CMS_AI = new URL('/api/cms-auth/ai-blog', endpoints.origin).toString()

function allowedOrigin(request) {
  const origin = request.headers.get('origin')
  if (!origin) return true
  try {
    const url = new URL(origin)
    return (url.protocol === 'https:' && (url.hostname === 'aheadterra.com' || url.hostname.endsWith('.aheadterra.com')))
      || (url.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(url.hostname))
  } catch {
    return false
  }
}

export async function POST(request) {
  if (!allowedOrigin(request)) return NextResponse.json({ ok: false, reason: 'forbidden_origin' }, { status: 403 })
  const authorization = request.headers.get('authorization') || ''
  if (!/^Bearer\s+\S+$/i.test(authorization)) {
    return NextResponse.json({ ok: false, reason: 'authentication_required' }, { status: 401 })
  }
  const session = await fetch(endpoints.cmsAuthMe, {
    headers: { Authorization: authorization },
    cache: 'no-store',
  }).catch(() => null)
  const sessionPayload = await session?.json?.().catch(() => null)
  if (!session?.ok || sessionPayload?.user?.role !== 'useradmin') {
    return NextResponse.json({ ok: false, reason: 'admin_required' }, { status: 403 })
  }
  const body = await request.json().catch(() => null)
  if (!body) return NextResponse.json({ ok: false, reason: 'invalid_json' }, { status: 400 })
  const response = await fetch(CMS_AI, {
    method: 'POST',
    headers: {
      Authorization: authorization,
      'Content-Type': 'application/json',
      Accept: 'application/json',
      ...(request.headers.get('origin') ? { Origin: request.headers.get('origin') } : {}),
    },
    body: JSON.stringify({ ...body, kind: 'page' }),
    cache: 'no-store',
  }).catch(() => null)
  if (!response) return NextResponse.json({ ok: false, reason: 'cms_unavailable' }, { status: 502 })
  const payload = await response.json().catch(() => ({ ok: false, reason: 'invalid_cms_response' }))
  return NextResponse.json(payload, { status: response.status, headers: { 'Cache-Control': 'no-store' } })
}
