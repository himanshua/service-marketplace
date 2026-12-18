import { NextResponse } from 'next/server'
import { getCmsServerEndpoints } from '../../../../lib/cmsEndpoints'

const CMS_AUTH_ME = getCmsServerEndpoints().cmsAuthMe

export async function GET(request) {
  const authorization = request.headers.get('authorization') || ''
  if (!/^Bearer\s+.+/i.test(authorization)) {
    return NextResponse.json({ authenticated: false, ok: false, role: null, reason: 'missing_bearer' }, { status: 401 })
  }

  const response = await fetch(CMS_AUTH_ME, {
    headers: { Authorization: authorization },
    cache: 'no-store',
  }).catch(() => null)

  if (!response?.ok) {
    const cmsPayload = await response?.json().catch(() => null)
    return NextResponse.json({
      authenticated: false,
      ok: false,
      role: null,
      reason: 'cms_auth_failed',
      cmsStatus: response?.status || 0,
      cmsReason: typeof cmsPayload?.reason === 'string' ? cmsPayload.reason : null,
    }, { status: 401 })
  }

  const payload = await response.json().catch(() => null)
  const role = payload?.user?.role || null
  if (!payload?.ok || !['useradmin', 'userexpert'].includes(role)) {
    return NextResponse.json({ authenticated: false, ok: false, role, reason: 'role_not_allowed' }, { status: 403 })
  }

  return NextResponse.json({ authenticated: true, ok: true, role, user: { id: payload.user.id, email: payload.user.email } })
}
