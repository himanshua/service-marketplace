import { NextResponse } from 'next/server'
import { getCmsServerEndpoints } from '../../../../lib/cmsEndpoints'
import { normalizeAdminPost, postAdminFacetFilters, postAdminFilters } from '../../../../lib/blogAdmin'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const endpoints = getCmsServerEndpoints()
const POSTS_API = new URL('/api/posts', endpoints.origin).toString()

async function adminAuthorization(request) {
  const authorization = request.headers.get('authorization') || ''
  if (!/^Bearer\s+\S+$/i.test(authorization)) return null
  const response = await fetch(endpoints.cmsAuthMe, {
    headers: { Authorization: authorization },
    cache: 'no-store',
  }).catch(() => null)
  const payload = await response?.json?.().catch(() => null)
  if (!response?.ok || !payload?.ok || payload.user?.role !== 'useradmin') return null
  return authorization
}

async function cmsRequest(authorization, path = '', init = {}) {
  const response = await fetch(`${POSTS_API}${path}`, {
    ...init,
    headers: {
      Authorization: authorization,
      Accept: 'application/json',
      ...(init.body ? { 'Content-Type': 'application/json' } : {}),
      ...(init.headers || {}),
    },
    cache: 'no-store',
  }).catch(() => null)
  if (!response) return { response: null, payload: null }
  return { response, payload: await response.json().catch(() => null) }
}

async function countWhere(authorization, where) {
  const params = new URLSearchParams({ depth: '0', limit: '1', pagination: 'true', ...where })
  const { response, payload } = await cmsRequest(authorization, `?${params.toString()}`)
  if (!response?.ok) throw new Error(payload?.errors?.[0]?.message || 'Unable to load blog summary.')
  return Number(payload?.totalDocs || 0)
}

export async function GET(request) {
  const authorization = await adminAuthorization(request)
  if (!authorization) return NextResponse.json({ ok: false, reason: 'useradmin_required' }, { status: 403 })
  const params = postAdminFilters(new URL(request.url).searchParams)
  try {
    const [{ response, payload }, facetsResult, total, published, draft, scheduled] = await Promise.all([
      cmsRequest(authorization, `?${params.toString()}`),
      cmsRequest(authorization, `?${postAdminFacetFilters().toString()}`),
      countWhere(authorization, {}),
      countWhere(authorization, { 'where[status][equals]': 'published' }),
      countWhere(authorization, { 'where[status][equals]': 'draft' }),
      countWhere(authorization, {
        'where[status][equals]': 'draft',
        'where[scheduledAt][greater_than]': new Date().toISOString(),
      }),
    ])
    if (!response?.ok) return NextResponse.json({ ok: false, reason: 'cms_request_failed', message: payload?.errors?.[0]?.message }, { status: response?.status || 502 })
    if (!facetsResult.response?.ok) return NextResponse.json({ ok: false, reason: 'cms_facets_failed', message: facetsResult.payload?.errors?.[0]?.message }, { status: facetsResult.response?.status || 502 })
    const docs = (payload?.docs || []).map(normalizeAdminPost).filter(Boolean)
    const facetDocs = (facetsResult.payload?.docs || []).map(normalizeAdminPost).filter(Boolean)
    const categories = Array.from(new Map(facetDocs.flatMap((post) => post.categories).map((item) => [item.slug, item])).values())
      .sort((left, right) => left.name.localeCompare(right.name))
    const authors = Array.from(new Set(facetDocs.map((post) => post.author))).sort()
    return NextResponse.json({
      ok: true,
      docs,
      page: payload.page || 1,
      totalPages: payload.totalPages || 0,
      totalDocs: payload.totalDocs || docs.length,
      stats: { total, published, draft, scheduled },
      categories,
      authors,
    }, { headers: { 'Cache-Control': 'no-store' } })
  } catch (error) {
    return NextResponse.json({ ok: false, reason: 'blog_admin_failed', message: error.message }, { status: 502 })
  }
}

export async function POST(request) {
  const authorization = await adminAuthorization(request)
  if (!authorization) return NextResponse.json({ ok: false, reason: 'useradmin_required' }, { status: 403 })
  const body = await request.json().catch(() => null)
  const id = String(body?.id || '').trim()
  if (!body || !/^[a-f0-9]{24}$/i.test(id)) return NextResponse.json({ ok: false, reason: 'invalid_post' }, { status: 400 })
  if (body.action === 'delete' && body.confirmation !== 'DELETE') {
    return NextResponse.json({ ok: false, reason: 'delete_confirmation_required' }, { status: 400 })
  }
  let result
  if (body.action === 'publish' || body.action === 'unpublish') {
    result = await cmsRequest(authorization, `/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: body.action === 'publish' ? 'published' : 'draft' }),
    })
  } else if (body.action === 'delete') {
    result = await cmsRequest(authorization, `/${id}`, { method: 'DELETE' })
  } else {
    return NextResponse.json({ ok: false, reason: 'invalid_action' }, { status: 400 })
  }
  if (!result.response?.ok) {
    return NextResponse.json({
      ok: false,
      reason: body.action === 'delete' ? 'delete_failed' : 'status_update_failed',
      message: result.payload?.errors?.[0]?.message || 'Unable to update this post.',
    }, { status: result.response?.status || 502 })
  }
  return NextResponse.json({ ok: true, action: body.action, id })
}
