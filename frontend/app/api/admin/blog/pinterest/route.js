import { NextResponse } from 'next/server'
import { authorizeBlogAdmin } from '../../../../../lib/blogAdminServer'
import { getCmsServerEndpoints } from '../../../../../lib/cmsEndpoints'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const CMS_ORIGIN = getCmsServerEndpoints().origin
const PINTEREST_STATUS_API = new URL('/api/cms-auth/pinterest/status', CMS_ORIGIN).toString()
const PINTEREST_BOARDS_API = new URL('/api/cms-auth/pinterest/boards', CMS_ORIGIN).toString()
const PINTEREST_DISCONNECT_API = new URL('/api/cms-auth/pinterest/disconnect', CMS_ORIGIN).toString()
const TRUSTED_FRONTEND_ORIGINS = new Set([
  'https://aheadterra.com',
  'https://www.aheadterra.com',
])

function isTrustedOrigin(request) {
  const origin = String(request?.headers?.get?.('origin') || '').trim()
  return TRUSTED_FRONTEND_ORIGINS.has(origin) ? origin : ''
}

function noStoreJson(payload, status = 200) {
  return NextResponse.json(payload, {
    status,
    headers: { 'Cache-Control': 'no-store' },
  })
}

export async function GET(request) {
  const authorization = await authorizeBlogAdmin(request)
  if (!authorization) return noStoreJson({ ok: false, reason: 'useradmin_required' }, 403)
  const url = new URL(request.url)
  const targetUrl = url.searchParams.get('view') === 'boards'
    ? PINTEREST_BOARDS_API
    : PINTEREST_STATUS_API
  const response = await fetch(targetUrl, {
    method: 'GET',
    headers: { Authorization: authorization },
    cache: 'no-store',
  }).catch(() => null)
  const payload = await response?.json?.().catch(() => ({}))
  return noStoreJson(
    payload || { ok: false, reason: 'pinterest_service_unavailable' },
    response?.status || 502,
  )
}

export async function POST(request) {
  const origin = isTrustedOrigin(request)
  if (!origin) return noStoreJson({ ok: false, reason: 'invalid_origin' }, 403)
  const authorization = await authorizeBlogAdmin(request)
  if (!authorization) return noStoreJson({ ok: false, reason: 'useradmin_required' }, 403)
  const body = await request.json().catch(() => null)
  if (body?.action !== 'disconnect') {
    return noStoreJson({ ok: false, reason: 'invalid_action' }, 400)
  }
  const response = await fetch(PINTEREST_DISCONNECT_API, {
    method: 'POST',
    headers: {
      Authorization: authorization,
      Origin: origin,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({}),
    cache: 'no-store',
  }).catch(() => null)
  const payload = await response?.json?.().catch(() => ({}))
  return noStoreJson(
    payload || { ok: false, reason: 'pinterest_service_unavailable' },
    response?.status || 502,
  )
}
