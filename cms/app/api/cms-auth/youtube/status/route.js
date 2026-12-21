import { getPayload } from 'payload'
import config from '../../../../../payload.config'
import { findYouTubeConnection, publicYouTubeStatus, youtubeAdminUser } from '../../../../../lib/youtubeOAuth.js'

export const runtime = 'nodejs'

export async function GET(request) {
  const user = await youtubeAdminUser(request)
  if (!user) return Response.json({ ok: false, reason: 'useradmin_required' }, { status: 403 })
  const payload = await getPayload({ config })
  const connection = await findYouTubeConnection(payload, user.id)
  return Response.json({ ok: true, connection: publicYouTubeStatus(connection) })
}
