import { NextResponse } from 'next/server.js'
import { CMS_AUTH_COOKIE } from '../../../../lib/aheadterraAuth.js'

export const runtime = 'nodejs'

export async function POST(request) {
  const body = await request.json().catch(() => ({}))
  const email = String(body?.email || '').trim()
  const password = String(body?.password || '')
  const apiUrl = process.env.AHEADTERRA_API_URL || 'https://service-marketplace-backend.onrender.com'

  if (!email || !password) {
    return NextResponse.json({ message: 'Email and password are required.' }, { status: 400 })
  }

  try {
    const response = await fetch(`${apiUrl.replace(/\/$/, '')}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
      cache: 'no-store',
    })
    const data = await response.json().catch(() => ({}))

    if (!response.ok || !data?.token) {
      return NextResponse.json({ message: data?.message || 'Unable to log in.' }, { status: response.status || 401 })
    }

    const result = NextResponse.json({ ok: true, user: data?.user || null })
    result.cookies.set(CMS_AUTH_COOKIE, data.token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 7,
    })
    return result
  } catch (_error) {
    return NextResponse.json({ message: 'Authentication service unavailable.' }, { status: 503 })
  }
}
