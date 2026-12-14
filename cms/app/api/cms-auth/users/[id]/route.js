import { NextResponse } from 'next/server.js'
import { authenticateAheadTerraJwt, getAheadTerraToken } from '../../../../../lib/aheadterraAuth.js'
import { normalizeMongoDate } from '../../../../../lib/sortAheadTerraUsers.js'

export const runtime = 'nodejs'

async function requireAdmin(request) {
  const apiUrl = process.env.AHEADTERRA_API_URL || 'https://service-marketplace-backend.onrender.com'
  const token = getAheadTerraToken(request.headers)
  const result = await authenticateAheadTerraJwt({ token, apiUrl })
  if (!result.ok) return { apiUrl, token, response: NextResponse.json({ ok: false, reason: result.reason }, { status: 401 }) }
  if (result.user.role !== 'useradmin') return { apiUrl, token, response: NextResponse.json({ ok: false, reason: 'admin_required' }, { status: 403 }) }
  return { apiUrl, token, user: result.user }
}

export async function GET(request, { params }) {
  const auth = await requireAdmin(request)
  if (auth.response) return auth.response
  const { id } = await params

  try {
    const response = await fetch(`${auth.apiUrl.replace(/\/$/, '')}/api/auth/admin/users/${encodeURIComponent(id)}`, {
      headers: { Authorization: `Bearer ${auth.token}` },
      cache: 'no-store',
    })
    const data = await response.json().catch(() => ({}))
    if (!response.ok) return NextResponse.json({ ok: false, reason: data?.message || 'Unable to load user.' }, { status: response.status })
    const sourceUser = data?.user
    const user = sourceUser ? {
      id: String(sourceUser._id || sourceUser.id || id),
      name: String(sourceUser.name || ''),
      email: String(sourceUser.email || ''),
      role: String(sourceUser.role || ''),
      createdAt: normalizeMongoDate(sourceUser.createdAt),
      updatedAt: normalizeMongoDate(sourceUser.updatedAt),
    } : null
    return NextResponse.json({ ok: true, user })
  } catch (_error) {
    return NextResponse.json({ ok: false, reason: 'users_unavailable' }, { status: 502 })
  }
}

export async function PATCH(request, { params }) {
  const auth = await requireAdmin(request)
  if (auth.response) return auth.response
  const { id } = await params
  const body = await request.json().catch(() => ({}))
  const allowed = {}
  if (typeof body.name === 'string') allowed.name = body.name.trim()
  if (typeof body.email === 'string') allowed.email = body.email.trim().toLowerCase()
  if (!allowed.name && !allowed.email) return NextResponse.json({ ok: false, reason: 'No permitted profile fields supplied.' }, { status: 400 })

  try {
    const response = await fetch(`${auth.apiUrl.replace(/\/$/, '')}/api/auth/admin/users/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${auth.token}` },
      body: JSON.stringify(allowed),
    })
    const data = await response.json().catch(() => ({}))
    if (!response.ok) return NextResponse.json({ ok: false, reason: data?.message || 'Unable to update user.' }, { status: response.status })
    return NextResponse.json({ ok: true, user: data?.user || null })
  } catch (_error) {
    return NextResponse.json({ ok: false, reason: 'users_unavailable' }, { status: 502 })
  }
}

export async function DELETE(request, { params }) {
  const auth = await requireAdmin(request)
  if (auth.response) return auth.response
  const { id } = await params

  if (String(auth.user.id) === String(id)) {
    return NextResponse.json({ ok: false, reason: 'You cannot delete your own account.' }, { status: 400 })
  }

  try {
    const response = await fetch(`${auth.apiUrl.replace(/\/$/, '')}/api/auth/admin/users/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${auth.token}` },
    })
    const data = await response.json().catch(() => ({}))
    if (!response.ok) return NextResponse.json({ ok: false, reason: data?.message || 'Unable to delete user.' }, { status: response.status })
    return NextResponse.json({ ok: true, message: data?.message || 'User deleted.' })
  } catch (_error) {
    return NextResponse.json({ ok: false, reason: 'users_unavailable' }, { status: 502 })
  }
}
