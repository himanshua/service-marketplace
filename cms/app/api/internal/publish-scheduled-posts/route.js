import { getPayload } from 'payload'
import config from '../../../../payload.config'
import { publishScheduledBlogPosts } from '../../../../lib/blog.js'

export const runtime = 'nodejs'

function authorized(request) {
  const configured = String(process.env.CRON_SECRET || '')
  if (!configured) return false
  const header = request.headers.get('authorization') || ''
  return header === `Bearer ${configured}`
}
export async function GET(request) {
  if (!authorized(request)) return Response.json({ ok: false, reason: 'unauthorized' }, { status: 401 })

  const payload = await getPayload({ config })
  const { due, published, failures } = await publishScheduledBlogPosts(payload)

  return Response.json(
    { ok: failures.length === 0, due, published, failures },
    { status: failures.length ? 207 : 200, headers: { 'Cache-Control': 'no-store' } },
  )
}
