import { NextResponse } from 'next/server.js'
import { authenticateAheadTerraJwt, CMS_AUTH_COOKIE, getAheadTerraToken } from '../../../../lib/aheadterraAuth.js'

export const runtime = 'nodejs'

function cors(request) {
  const origin = request.headers.get('origin') || ''
  try {
    const url = new URL(origin)
    if (url.protocol === 'https:' && (url.hostname === 'aheadterra.com' || url.hostname.endsWith('.aheadterra.com'))) {
      return { 'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Credentials': 'true', Vary: 'Origin' }
    }
  } catch {}
  return {}
}

export async function OPTIONS(request) {
  const headers = cors(request)
  return new NextResponse(null, {
    status: Object.keys(headers).length ? 204 : 403,
    headers: {
      ...headers,
      'Access-Control-Allow-Headers': 'Authorization, Content-Type',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
    },
  })
}

export async function POST(request) {
  const headers = cors(request)
  if (!headers['Access-Control-Allow-Origin']) return NextResponse.json({ ok: false, reason: 'forbidden_origin' }, { status: 403 })
  const token = getAheadTerraToken(request.headers)
  const auth = await authenticateAheadTerraJwt({
    token,
    apiUrl: process.env.AHEADTERRA_API_URL || 'https://service-marketplace-backend.onrender.com',
  })
  if (!auth.ok || auth.user?.role !== 'useradmin') {
    return NextResponse.json({ ok: false, reason: 'useradmin_required' }, { status: 403, headers })
  }
  const response = NextResponse.json({ ok: true, user: { id: auth.user.id, email: auth.user.email, role: auth.user.role } }, { headers })
  response.cookies.set(CMS_AUTH_COOKIE, token, {
    httpOnly: true,
    secure: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 7,
  })
  return response
}
