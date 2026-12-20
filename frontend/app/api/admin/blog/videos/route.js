import { NextResponse } from 'next/server'
import { authorizeBlogAdmin } from '../../../../../lib/blogAdminServer'
import { getCmsServerEndpoints } from '../../../../../lib/cmsEndpoints'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
export const maxDuration = 300

const VIDEO_API = new URL('/api/cms-auth/ai-blog-video', getCmsServerEndpoints().origin).toString()

export async function POST(request) {
  const authorization = await authorizeBlogAdmin(request)
  if (!authorization) return NextResponse.json({ ok: false, reason: 'useradmin_required' }, { status: 403 })
  const body = await request.json().catch(() => null)
  const response = await fetch(VIDEO_API, {
    method: 'POST',
    headers: {
      Authorization: authorization,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body || {}),
    cache: 'no-store',
  }).catch(() => null)
  const payload = await response?.json?.().catch(() => ({}))
  return NextResponse.json(payload || { ok: false, reason: 'video_service_unavailable' }, {
    status: response?.status || 502,
    headers: { 'Cache-Control': 'no-store' },
  })
}
