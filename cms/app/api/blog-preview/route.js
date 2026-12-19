import { getPayload } from 'payload'
import config from '../../../payload.config'
import { verifyBlogPreviewToken } from '../../../lib/blog.js'

export const runtime = 'nodejs'

export async function GET(request) {
  const url = new URL(request.url)
  const token = url.searchParams.get('token') || ''
  const slug = url.searchParams.get('slug') || ''
  const decoded = verifyBlogPreviewToken(token, process.env.PAYLOAD_SECRET || '')
  if (!decoded) return Response.json({ error: 'Preview is invalid or expired.' }, { status: 404 })

  const payload = await getPayload({ config })
  const post = await payload.findByID({
    collection: 'posts',
    id: decoded.id,
    depth: 2,
    overrideAccess: true,
  }).catch(() => null)

  if (!post || post.slug !== slug) {
    return Response.json({ error: 'Preview not found.' }, { status: 404 })
  }
  return Response.json({ ok: true, post }, {
    headers: { 'Cache-Control': 'no-store, max-age=0, must-revalidate' },
  })
}
