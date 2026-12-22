import { NextResponse } from 'next/server'
import { authorizeBlogAdmin } from '../../../../../lib/blogAdminServer'
import { getCmsServerEndpoints } from '../../../../../lib/cmsEndpoints'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const VOICES_API = new URL('/api/cms-auth/ai-voices', getCmsServerEndpoints().origin).toString()

export async function POST(request) {
  const authorization = await authorizeBlogAdmin(request)
  if (!authorization) return NextResponse.json({ ok: false, reason: 'useradmin_required' }, { status: 403 })
  const body = await request.json().catch(() => null)
  if (!body || body.action !== 'capabilities') {
    return NextResponse.json({ ok: false, reason: 'invalid_action' }, { status: 400 })
  }
  const response = await fetch(VOICES_API, {
    method: 'POST',
    headers: {
      Authorization: authorization,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
    cache: 'no-store',
  }).catch(() => null)
  const payload = await response?.json?.().catch(() => ({}))
  return NextResponse.json(payload || { ok: false, reason: 'voice_service_unavailable' }, {
    status: response?.status || 502,
    headers: { 'Cache-Control': 'no-store' },
  })
}
