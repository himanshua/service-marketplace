import { NextResponse } from 'next/server.js'
import { CMS_AUTH_COOKIE } from '../../../../lib/aheadterraAuth.js'

export async function POST() {
  const response = NextResponse.json({ ok: true })
  response.cookies.set(CMS_AUTH_COOKIE, '', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
  })
  return response
}
