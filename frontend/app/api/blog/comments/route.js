import { NextResponse } from 'next/server'
import { getCmsServerEndpoints } from '../../../../lib/cmsEndpoints'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const COMMENTS_API = new URL('/api/public/blog-comments', getCmsServerEndpoints().origin).toString()

export async function GET(request) {
  const postId = new URL(request.url).searchParams.get('postId') || ''
  const response = await fetch(`${COMMENTS_API}?postId=${encodeURIComponent(postId)}`, {
    headers: { Accept: 'application/json' },
    cache: 'no-store',
  }).catch(() => null)
  const payload = await response?.json?.().catch(() => ({}))
  return NextResponse.json(payload || { ok: false, reason: 'comments_unavailable' }, {
    status: response?.status || 502,
    headers: { 'Cache-Control': 'no-store' },
  })
}

export async function POST(request) {
  const origin = request.headers.get('origin') || ''
  try {
    const host = new URL(origin).hostname
    if (!(host === 'aheadterra.com' || host.endsWith('.aheadterra.com'))) {
      return NextResponse.json({ ok: false, reason: 'forbidden_origin' }, { status: 403 })
    }
  } catch {
    return NextResponse.json({ ok: false, reason: 'forbidden_origin' }, { status: 403 })
  }
  const body = await request.json().catch(() => null)
  const response = await fetch(COMMENTS_API, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Origin: origin,
      ...(request.headers.get('x-forwarded-for') ? { 'X-Forwarded-For': request.headers.get('x-forwarded-for') } : {}),
    },
    body: JSON.stringify(body || {}),
    cache: 'no-store',
  }).catch(() => null)
  const payload = await response?.json?.().catch(() => ({}))
  return NextResponse.json(payload || { ok: false, reason: 'comments_unavailable' }, {
    status: response?.status || 502,
    headers: { 'Cache-Control': 'no-store' },
  })
}
