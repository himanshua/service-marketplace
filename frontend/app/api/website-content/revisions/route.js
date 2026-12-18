import { NextResponse } from 'next/server'
import { getCmsServerEndpoints } from '../../../../lib/cmsEndpoints'

const cmsEndpoints = getCmsServerEndpoints()
const CMS_AUTH_ME = cmsEndpoints.cmsAuthMe
const CMS_REVISIONS = `${cmsEndpoints.origin}/api/website-content-revisions`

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
  return NextResponse.json(
    { error: 'Revision records are immutable. Publish or roll back through the WebsiteContent draft workflow.' },
    { status: 405 },
  )
}
