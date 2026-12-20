import { NextResponse } from 'next/server'
import { normalizeAdminPost, postAdminFacetFilters, postAdminFilters } from '../../../../lib/blogAdmin'
import { authorizeBlogAdmin, cmsAdminRequest } from '../../../../lib/blogAdminServer'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

async function cmsRequest(authorization, path = '', init = {}) {
  return cmsAdminRequest(authorization, 'posts', path, init)
}

async function countWhere(authorization, where) {
  const params = new URLSearchParams({ depth: '0', limit: '1', pagination: 'true', ...where })
  const { response, payload } = await cmsRequest(authorization, `?${params.toString()}`)
  if (!response?.ok) throw new Error(payload?.errors?.[0]?.message || 'Unable to load blog summary.')
  return Number(payload?.totalDocs || 0)
}

export async function GET(request) {
  const authorization = await authorizeBlogAdmin(request)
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
  const authorization = await authorizeBlogAdmin(request)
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
  } else if (body.action === 'comments-on' || body.action === 'comments-off') {
    const current = await cmsRequest(authorization, `/${id}`)
    if (!current.response?.ok) {
      return NextResponse.json({ ok: false, reason: 'post_load_failed' }, { status: current.response?.status || 502 })
    }
    result = await cmsRequest(authorization, `/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({
        readerFeatures: {
          ...(current.payload?.readerFeatures || {}),
          commentsEnabled: body.action === 'comments-on',
        },
      }),
    })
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
