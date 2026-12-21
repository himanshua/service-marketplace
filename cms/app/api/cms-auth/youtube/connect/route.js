import { randomBytes } from 'node:crypto'
import {
  YOUTUBE_OAUTH_COOKIE,
  YOUTUBE_SCOPES,
  signOAuthState,
  youtubeAdminUser,
  youtubeOAuthClient,
} from '../../../../../lib/youtubeOAuth.js'

export const runtime = 'nodejs'

export async function GET(request) {
  const user = await youtubeAdminUser(request)
  if (!user) return Response.json({ ok: false, reason: 'useradmin_required' }, { status: 403 })
  try {
    const state = signOAuthState(randomBytes(24).toString('base64url'))
    const client = youtubeOAuthClient()
    const url = client.generateAuthUrl({
      access_type: 'offline',
      prompt: 'consent',
      include_granted_scopes: false,
      scope: YOUTUBE_SCOPES,
      state,
    })
    return new Response(null, {
      status: 302,
      headers: {
        Location: url,
        'Set-Cookie': `${YOUTUBE_OAUTH_COOKIE}=${encodeURIComponent(state)}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=600`,
        'Cache-Control': 'no-store',
      },
    })
  } catch (error) {
    return Response.json({ ok: false, reason: error.code || 'youtube_oauth_not_configured', message: error.message }, { status: 503 })
  }
}
