import { getPayload } from 'payload'
import config from '../../../../../payload.config'
import {
  decryptYouTubeToken,
  findYouTubeConnection,
  publicYouTubeStatus,
  verifyYouTubeChannel,
  youtubeAdminUser,
} from '../../../../../lib/youtubeOAuth.js'

export const runtime = 'nodejs'

export async function POST(request) {
  const user = await youtubeAdminUser(request)
  if (!user) return Response.json({ ok: false, reason: 'useradmin_required' }, { status: 403 })
  const payload = await getPayload({ config })
  const connection = await findYouTubeConnection(payload, user.id)
  if (!connection) return Response.json({ ok: false, reason: 'youtube_not_connected' }, { status: 409 })
  try {
    const channel = await verifyYouTubeChannel({ refresh_token: decryptYouTubeToken(connection) })
    const updated = await payload.update({
      collection: 'youtube-connections',
      id: connection.id,
      overrideAccess: true,
      data: {
        ...channel,
        verifiedAt: new Date().toISOString(),
        status: 'connected',
        lastError: '',
      },
    })
    return Response.json({ ok: true, connection: publicYouTubeStatus(updated) })
  } catch (error) {
    await payload.update({
      collection: 'youtube-connections',
      id: connection.id,
      overrideAccess: true,
      data: { status: 'needs_reconnect', lastError: error.message },
    })
    return Response.json({ ok: false, reason: error.code || 'youtube_verify_failed', message: error.message }, { status: 502 })
  }
}
