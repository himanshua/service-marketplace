import { NextResponse } from 'next/server'
import { getCmsServerEndpoints } from '../../../../lib/cmsEndpoints'

const cmsEndpoints = getCmsServerEndpoints()
const CMS_AUTH_ME = cmsEndpoints.cmsAuthMe
const CMS_REVISIONS = `${cmsEndpoints.origin}/api/website-content-revisions`
const CMS_AUDIT = `${cmsEndpoints.origin}/api/website-content-audit`

async function authenticate(request) {
  const authorization = request.headers.get('authorization') || ''
  if (!/^Bearer\s+.+/i.test(authorization)) return null
  const response = await fetch(CMS_AUTH_ME, { headers: { Authorization: authorization }, cache: 'no-store' }).catch(() => null)
  if (!response?.ok) return null
  const payload = await response.json().catch(() => null)
  if (!payload?.ok || payload?.user?.role !== 'useradmin') return null
  return { authorization, user: payload.user }
}

export async function GET(request) {
  const auth = await authenticate(request)
  if (!auth) return NextResponse.json({ error: 'Administrator authentication required' }, { status: 403 })
  const id = new URL(request.url).searchParams.get('documentId')
  if (!id) return NextResponse.json({ error: 'documentId is required' }, { status: 400 })

  const upstream = new URL(CMS_REVISIONS)
  upstream.searchParams.set('where[documentId][equals]', id)
  upstream.searchParams.set('sort', '-createdAt')
  upstream.searchParams.set('limit', '50')
  const response = await fetch(upstream, { headers: { Authorization: auth.authorization, Accept: 'application/json' }, cache: 'no-store' }).catch(() => null)
  if (!response?.ok) return NextResponse.json({ docs: [] })
  return NextResponse.json(await response.json().catch(() => ({ docs: [] })))
}

export async function POST(request) {
  const auth = await authenticate(request)
  if (!auth) return NextResponse.json({ error: 'Administrator authentication required' }, { status: 403 })
  const body = await request.json().catch(() => null)
  if (!body?.documentId || !body?.snapshot) return NextResponse.json({ error: 'documentId and snapshot are required' }, { status: 400 })

  const revisionResponse = await fetch(CMS_REVISIONS, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: auth.authorization },
    body: JSON.stringify({
      documentId: body.documentId,
      version: Number(body.version || 1),
      status: body.status === 'published' ? 'published' : 'draft',
      snapshot: body.snapshot,
      createdById: auth.user.id,
      createdByEmail: auth.user.email,
    }),
  }).catch(() => null)

  if (!revisionResponse?.ok) return NextResponse.json({ error: 'Unable to create revision' }, { status: revisionResponse?.status || 502 })

  await fetch(CMS_AUDIT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: auth.authorization },
    body: JSON.stringify({
      action: body.action || (body.status === 'published' ? 'publish' : 'update'),
      documentId: body.documentId,
      siteKey: body.snapshot?.siteKey,
      pageKey: body.snapshot?.pageKey,
      sectionKey: body.snapshot?.sectionKey,
      actorId: auth.user.id,
      actorEmail: auth.user.email,
      details: body.details || {},
    }),
  }).catch(() => null)

  return NextResponse.json(await revisionResponse.json())
}
