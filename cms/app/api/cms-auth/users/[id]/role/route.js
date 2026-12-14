import { NextResponse } from 'next/server.js'
import { authenticateAheadTerraJwt, getAheadTerraToken } from '../../../../../../lib/aheadterraAuth.js'

export const runtime = 'nodejs'

export async function PATCH(request, { params }) {
  const apiUrl = process.env.AHEADTERRA_API_URL || 'https://service-marketplace-backend.onrender.com'
  const token = getAheadTerraToken(request.headers)
  const result = await authenticateAheadTerraJwt({ token, apiUrl })

  if (!result.ok) return NextResponse.json({ ok: false, reason: result.reason }, { status: 401 })
  if (result.user.role !== 'useradmin') return NextResponse.json({ ok: false, reason: 'admin_required' }, { status: 403 })

  const { id } = await params
  if (String(result.user.id) === String(id)) {
    return NextResponse.json({ ok: false, reason: 'You cannot change your own role.' }, { status: 400 })
  }

  const body = await request.json().catch(() => ({}))
  const role = String(body?.role || '')
  if (!['useradmin', 'userexpert', 'usernormal'].includes(role)) {
    return NextResponse.json({ ok: false, reason: 'Invalid role.' }, { status: 400 })
  }

  try {
    const response = await fetch(`${apiUrl.replace(/\/$/, '')}/api/auth/admin/users/${encodeURIComponent(id)}/role`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ role }),
    })
    const data = await response.json().catch(() => ({}))
    if (!response.ok) return NextResponse.json({ ok: false, reason: data?.message || 'Unable to change role.' }, { status: response.status })
    return NextResponse.json({ ok: true, user: data?.user || null })
  } catch (_error) {
    return NextResponse.json({ ok: false, reason: 'users_unavailable' }, { status: 502 })
  }
}
