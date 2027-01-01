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
  const rawPayload = await response?.json?.().catch(() => null)
  const payload = rawPayload && typeof rawPayload === 'object'
    ? rawPayload
    : (response
        ? {
            ok: false,
            reason: response.status === 524 || response.status === 504 ? 'video_service_timeout' : 'video_service_error',
            message: response.status === 524 || response.status === 504
              ? `Video service timed out (HTTP ${response.status}). Refresh the job status before retrying.`
              : `Video service returned HTTP ${response.status}.`,
          }
        : {
            ok: false,
            reason: 'video_service_unavailable',
            message: 'Video service is currently unavailable.',
          })
  return NextResponse.json(payload, {
    status: response?.status || 502,
    headers: { 'Cache-Control': 'no-store' },
  })
}
