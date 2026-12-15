import { NextResponse } from 'next/server'

const CMS_AUTH_ME = 'https://cms.aheadterra.com/api/cms-auth/me'

export async function GET(request) {
  const authorization = request.headers.get('authorization') || ''
  if (!/^Bearer\s+.+/i.test(authorization)) {
    return NextResponse.json({ ok: false, role: null }, { status: 401 })
  }

  const response = await fetch(CMS_AUTH_ME, {
    headers: { Authorization: authorization },
    cache: 'no-store',
  }).catch(() => null)

  if (!response?.ok) {
    return NextResponse.json({ ok: false, role: null }, { status: 401 })
  }

  const payload = await response.json().catch(() => null)
  const role = payload?.user?.role || null
  if (!payload?.ok || role !== 'useradmin') {
    return NextResponse.json({ ok: false, role }, { status: 403 })
  }

  return NextResponse.json({ ok: true, role, user: { id: payload.user.id, email: payload.user.email } })
}
