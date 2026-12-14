import { NextResponse } from 'next/server.js'
import { authenticateAheadTerraJwt, getAheadTerraToken, canAccessAdmin } from '../../../../lib/aheadterraAuth.js'

export const runtime = 'nodejs'

export async function GET(request) {
  const apiUrl = process.env.AHEADTERRA_API_URL || 'https://service-marketplace-backend.onrender.com'
  const token = getAheadTerraToken(request.headers)
  const result = await authenticateAheadTerraJwt({ token, apiUrl })

  if (!result.ok) {
    return NextResponse.json({ ok: false, reason: result.reason }, { status: 401 })
  }

  return NextResponse.json({
    ok: true,
    user: result.user,
    canAccessAdmin: canAccessAdmin(result.user.role),
  })
}
