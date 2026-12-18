import { NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { getCmsServerEndpoints } from '../../../../lib/cmsEndpoints'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const endpoints = getCmsServerEndpoints()
const CMS_AUTH_ME = endpoints.cmsAuthMe
const CMS_DRAFTS = new URL('/api/cms-auth/website-content-drafts', endpoints.origin).toString()

function isAllowedOrigin(request) {
  const origin = request.headers.get('origin')
  if (!origin) return true
  try {
    const url = new URL(origin)
    return (url.protocol === 'https:' && (url.hostname === 'aheadterra.com' || url.hostname.endsWith('.aheadterra.com')))
      || (url.protocol === 'http:' && (url.hostname === 'localhost' || url.hostname === '127.0.0.1'))
  } catch {
    return false
  }
}

async function authenticatedAuthorization(request) {
  const authorization = request.headers.get('authorization') || ''
  if (!/^Bearer\s+\S+$/i.test(authorization)) return null
  const response = await fetch(CMS_AUTH_ME, {
    headers: { Authorization: authorization },
    cache: 'no-store',
  }).catch(() => null)
  if (!response?.ok) return null
  const payload = await response.json().catch(() => null)
  if (!payload?.ok || !['useradmin', 'userexpert'].includes(payload.user?.role)) return null
  return authorization
}

async function relay(request, method) {
  if (!isAllowedOrigin(request)) return NextResponse.json({ ok: false, reason: 'forbidden_origin' }, { status: 403 })
  const authorization = await authenticatedAuthorization(request)
  if (!authorization) return NextResponse.json({ ok: false, reason: 'authentication_required' }, { status: 401 })

  const incoming = new URL(request.url)
  const upstream = new URL(CMS_DRAFTS)
  if (method === 'GET') {
    upstream.search = incoming.search
  }
  const headers = { Authorization: authorization, Accept: 'application/json' }
  const options = { method, headers, cache: 'no-store' }
  let submittedBody = null
  if (method === 'POST') {
    const text = await request.text()
    try {
      submittedBody = JSON.parse(text)
    } catch {
      return NextResponse.json({ ok: false, reason: 'invalid_json' }, { status: 400 })
    }
    headers['Content-Type'] = 'application/json'
    options.body = text
  }
  const response = await fetch(upstream, options).catch(() => null)
  if (!response) return NextResponse.json({ ok: false, reason: 'cms_unavailable' }, { status: 502 })
  const payload = await response.json().catch(() => ({ ok: false, reason: 'invalid_cms_response' }))

  if (response.ok && method === 'POST' && ['publish', 'rollback'].includes(submittedBody?.action)) {
    const identity = submittedBody?.identity || null
    if (identity?.siteKey === 'print' && identity?.pageKey === 'print-store') {
      revalidatePath('/print', 'page')
      revalidatePath('/print/[slug]', 'page')
    } else if (identity?.pageKey) {
      revalidatePath(identity.pageKey === 'homepage' ? '/' : `/${identity.pageKey}`)
    }
  }
  return NextResponse.json(payload, { status: response.status, headers: { 'Cache-Control': 'no-store' } })
}

export const GET = (request) => relay(request, 'GET')
export const POST = (request) => relay(request, 'POST')
