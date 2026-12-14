import { NextResponse } from 'next/server.js'
import { authenticateAheadTerraJwt, getAheadTerraToken } from '../../../../lib/aheadterraAuth.js'
import { normalizeMongoDate } from '../../../../lib/sortAheadTerraUsers.js'

export const runtime = 'nodejs'

export async function GET(request) {
  const apiUrl = process.env.AHEADTERRA_API_URL || 'https://service-marketplace-backend.onrender.com'
  const token = getAheadTerraToken(request.headers)
  const result = await authenticateAheadTerraJwt({ token, apiUrl })

  if (!result.ok) {
    return NextResponse.json({ ok: false, reason: result.reason }, { status: 401 })
  }

  if (result.user.role !== 'useradmin') {
    return NextResponse.json({ ok: false, reason: 'admin_required' }, { status: 403 })
  }

  try {
    const response = await fetch(`${apiUrl.replace(/\/$/, '')}/api/auth/admin/users`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` },
      cache: 'no-store',
    })

    const data = await response.json().catch(() => ({}))
    if (!response.ok) {
      return NextResponse.json({ ok: false, reason: 'users_unavailable' }, { status: response.status || 502 })
    }

    const users = (Array.isArray(data?.users) ? data.users : []).map((user) => ({
      id: String(user._id || user.id || ''),
      name: String(user.name || ''),
      email: String(user.email || ''),
      role: String(user.role || ''),
      createdAt: normalizeMongoDate(user.createdAt),
      updatedAt: normalizeMongoDate(user.updatedAt),
    }))

    return NextResponse.json({ ok: true, users })
  } catch (_error) {
    return NextResponse.json({ ok: false, reason: 'users_unavailable' }, { status: 502 })
  }
}

export async function POST(request) {
  const apiUrl = process.env.AHEADTERRA_API_URL || 'https://service-marketplace-backend.onrender.com'
  const token = getAheadTerraToken(request.headers)
  const result = await authenticateAheadTerraJwt({ token, apiUrl })

  if (!result.ok) return NextResponse.json({ ok: false, reason: result.reason }, { status: 401 })
  if (result.user.role !== 'useradmin') return NextResponse.json({ ok: false, reason: 'admin_required' }, { status: 403 })

  const body = await request.json().catch(() => ({}))
  const name = String(body?.name || '').trim()
  const email = String(body?.email || '').trim().toLowerCase()
  const password = String(body?.password || '')
  const role = String(body?.role || 'usernormal')

  if (!name || !email || !password) {
    return NextResponse.json({ ok: false, reason: 'Name, email and password are required.' }, { status: 400 })
  }
  if (!['useradmin', 'userexpert', 'usernormal'].includes(role)) {
    return NextResponse.json({ ok: false, reason: 'Invalid role.' }, { status: 400 })
  }

  try {
    const response = await fetch(`${apiUrl.replace(/\/$/, '')}/api/auth/admin/users`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ name, email, password, role }),
    })
    const data = await response.json().catch(() => ({}))
    if (!response.ok) return NextResponse.json({ ok: false, reason: data?.message || 'Unable to create user.' }, { status: response.status })
    return NextResponse.json({ ok: true, user: data?.user || null }, { status: 201 })
  } catch (_error) {
    return NextResponse.json({ ok: false, reason: 'users_unavailable' }, { status: 502 })
  }
}
