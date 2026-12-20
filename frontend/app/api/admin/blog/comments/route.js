import { NextResponse } from 'next/server'
import { authorizeBlogAdmin, cmsAdminRequest } from '../../../../../lib/blogAdminServer'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(request) {
  const authorization = await authorizeBlogAdmin(request)
  if (!authorization) return NextResponse.json({ ok: false, reason: 'useradmin_required' }, { status: 403 })
  const requestedStatus = String(new URL(request.url).searchParams.get('status') || '')
  const params = new URLSearchParams({
    depth: '1',
    limit: '50',
    sort: '-createdAt',
  })
  if (['pending', 'approved', 'rejected', 'spam'].includes(requestedStatus)) {
    params.set('where[status][equals]', requestedStatus)
  }
  const result = await cmsAdminRequest(authorization, 'blog-comments', `?${params.toString()}`)
  if (!result.response?.ok) {
    return NextResponse.json({ ok: false, reason: 'comments_load_failed', message: result.payload?.errors?.[0]?.message }, {
      status: result.response?.status || 502,
    })
  }
  const docs = (result.payload?.docs || []).map((comment) => ({
    id: String(comment.id),
    postId: String(comment.post?.id || comment.post || ''),
    postTitle: String(comment.post?.title || 'Unknown post'),
    authorName: String(comment.authorName || ''),
    email: String(comment.email || ''),
    content: String(comment.content || ''),
    website: String(comment.website || ''),
    status: String(comment.status || 'pending'),
    createdAt: comment.createdAt || null,
    parent: comment.parent || null,
  }))
  return NextResponse.json({
    ok: true,
    docs,
    totalDocs: result.payload?.totalDocs || docs.length,
  }, { headers: { 'Cache-Control': 'no-store' } })
}

export async function POST(request) {
  const authorization = await authorizeBlogAdmin(request)
  if (!authorization) return NextResponse.json({ ok: false, reason: 'useradmin_required' }, { status: 403 })
  const body = await request.json().catch(() => null)
  const id = String(body?.id || '')
  if (!/^[a-f0-9]{24}$/i.test(id)) return NextResponse.json({ ok: false, reason: 'invalid_comment' }, { status: 400 })
  if (body.action === 'delete') {
    const result = await cmsAdminRequest(authorization, 'blog-comments', `/${id}`, { method: 'DELETE' })
    if (!result.response?.ok) return NextResponse.json({ ok: false, reason: 'delete_failed' }, { status: result.response?.status || 502 })
    return NextResponse.json({ ok: true, action: 'delete', id })
  }
  const statusActions = { approve: 'approved', reject: 'rejected', spam: 'spam' }
  const nextStatus = statusActions[body.action]
  const content = String(body?.content || '').trim().slice(0, 3000)
  if (body.action === 'edit' && content.length < 2) {
    return NextResponse.json({ ok: false, reason: 'invalid_content' }, { status: 400 })
  }
  if (!nextStatus && body.action !== 'edit') return NextResponse.json({ ok: false, reason: 'invalid_action' }, { status: 400 })
  const result = await cmsAdminRequest(authorization, 'blog-comments', `/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(nextStatus ? { status: nextStatus } : { content }),
  })
  if (!result.response?.ok) {
    return NextResponse.json({ ok: false, reason: 'comment_update_failed', message: result.payload?.errors?.[0]?.message }, {
      status: result.response?.status || 502,
    })
  }
  return NextResponse.json({ ok: true, action: body.action, id })
}
