import { revalidatePath } from 'next/cache'
import { getCmsServerEndpoints } from '../../../lib/cmsEndpoints'

export const dynamic = 'force-dynamic'

function allowedOrigin(request) {
  const origin = request.headers.get('origin')
  if (!origin) return true
  try {
    const url = new URL(origin)
    return (url.protocol === 'https:' && (url.hostname === 'aheadterra.com' || url.hostname.endsWith('.aheadterra.com')))
      || (url.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(url.hostname))
  } catch {
    return false
  }
}

async function forward(request) {
  if (!allowedOrigin(request)) return Response.json({ ok: false, reason: 'invalid_origin' }, { status: 403 })
  const authorization = request.headers.get('authorization') || ''
  if (!/^Bearer\s+\S+$/i.test(authorization)) return Response.json({ ok: false, reason: 'missing_bearer' }, { status: 401 })
  const upstream = new URL(`${getCmsServerEndpoints().origin}/api/cms-auth/print-product-drafts`)
  let body
  if (request.method === 'GET') upstream.searchParams.set('slug', new URL(request.url).searchParams.get('slug') || '')
  else {
    try { body = await request.json() } catch { return Response.json({ ok: false, reason: 'invalid_json' }, { status: 400 }) }
  }
  let response
  try {
    response = await fetch(upstream, {
      method: request.method,
      headers: { Authorization: authorization, ...(body ? { 'Content-Type': 'application/json' } : {}) },
      ...(body ? { body: JSON.stringify(body) } : {}),
      cache: 'no-store',
    })
  } catch (error) {
    console.error('[Print drafts] CMS unavailable', error)
    return Response.json({ ok: false, reason: 'cms_unavailable', message: 'Unable to reach the CMS.' }, { status: 502 })
  }
  const result = await response.text()
  if (response.ok && (body?.action === 'publish' || body?.action === 'rollback')) {
    revalidatePath('/print')
    revalidatePath(`/print/${body.slug}`)
  }
  return new Response(result, { status: response.status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } })
}

export const GET = forward
export const POST = forward
