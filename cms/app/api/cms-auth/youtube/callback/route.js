import { getPayload } from 'payload'
import config from '../../../../../payload.config'
import {
  YOUTUBE_OAUTH_COOKIE,
  encryptYouTubeToken,
  verifyOAuthState,
  verifyYouTubeChannel,
  youtubeAdminUser,
  youtubeOAuthClient,
} from '../../../../../lib/youtubeOAuth.js'

export const runtime = 'nodejs'

function cookieValue(cookieHeader, name) {
  const prefix = `${name}=`
  const raw = String(cookieHeader || '').split(';').map((item) => item.trim()).find((item) => item.startsWith(prefix))
  return raw ? decodeURIComponent(raw.slice(prefix.length)) : ''
}

export async function GET(request) {
  const redirectBase = process.env.YOUTUBE_OAUTH_UI_REDIRECT_URL || 'https://aheadterra.com/admin/blog'
  const redirect = (result, reason = '') => {
    const url = new URL(redirectBase)
    url.searchParams.set('youtube', result)
    if (reason) url.searchParams.set('reason', reason)
    return new Response(null, {
      status: 302,
      headers: {
        Location: url.toString(),
        'Set-Cookie': `${YOUTUBE_OAUTH_COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`,
        'Cache-Control': 'no-store',
      },
    })
  }
  const user = await youtubeAdminUser(request)
  if (!user) return redirect('error', 'useradmin_required')
  const url = new URL(request.url)
  const queryState = String(url.searchParams.get('state') || '')
  const cookieState = cookieValue(request.headers.get('cookie'), YOUTUBE_OAUTH_COOKIE)
  if (!queryState || queryState !== cookieState || !verifyOAuthState(queryState)) {
    return redirect('error', 'oauth_state_invalid')
  }
  const code = String(url.searchParams.get('code') || '')
  if (!code) return redirect('error', 'oauth_code_missing')
  try {
    const oauth = youtubeOAuthClient()
    const { tokens } = await oauth.getToken(code)
    if (!tokens.refresh_token) throw Object.assign(new Error('Google did not return a refresh token.'), { code: 'youtube_refresh_token_missing' })
    const channel = await verifyYouTubeChannel(tokens)
    const encrypted = encryptYouTubeToken(tokens.refresh_token)
    const payload = await getPayload({ config })
    const existing = await payload.find({
      collection: 'youtube-connections',
      limit: 1,
      where: { ownerId: { equals: String(user.id) } },
      overrideAccess: true,
    })
    const data = {
      ownerId: String(user.id),
      ownerEmail: String(user.email || ''),
      ...channel,
      scopes: tokens.scope || 'https://www.googleapis.com/auth/youtube.upload https://www.googleapis.com/auth/youtube.readonly https://www.googleapis.com/auth/youtube.force-ssl',
      refreshTokenCiphertext: encrypted.ciphertext,
      refreshTokenIv: encrypted.iv,
      refreshTokenTag: encrypted.tag,
      connectedAt: new Date().toISOString(),
      verifiedAt: new Date().toISOString(),
      status: 'connected',
      lastError: '',
    }
    if (existing.docs?.[0]) {
      await payload.update({ collection: 'youtube-connections', id: existing.docs[0].id, data, overrideAccess: true })
    } else {
      await payload.create({ collection: 'youtube-connections', data, overrideAccess: true })
    }
    return redirect('connected')
  } catch (error) {
    return redirect('error', error.code || 'oauth_callback_failed')
  }
}
