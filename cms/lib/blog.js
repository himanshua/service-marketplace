import { createHmac, timingSafeEqual } from 'node:crypto'

export function normalizeBlogSlug(value) {
  return String(value || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}
function lexicalText(node) {
  if (!node || typeof node !== 'object') return ''
  if (node.type === 'text') return String(node.text || '')
  if (!Array.isArray(node.children)) return ''
  return node.children.map(lexicalText).join(' ')
}

export function calculateReadingTimeMinutes(content) {
  const text = lexicalText(content?.root || content)
  const words = text.trim().split(/\s+/).filter(Boolean).length
  return Math.max(1, Math.ceil(words / 220))
}

export function createBlogPreviewToken(id, secret, { now = Date.now(), ttlMs = 15 * 60 * 1000 } = {}) {
  if (!secret) throw new Error('PAYLOAD_SECRET is required to create blog preview tokens.')
  const payload = Buffer.from(JSON.stringify({
    id: String(id),
    expiresAt: now + ttlMs,
  })).toString('base64url')
  const signature = createHmac('sha256', secret).update(payload).digest('base64url')
  return `${payload}.${signature}`
}

export function verifyBlogPreviewToken(token, secret, now = Date.now()) {
  if (!secret || typeof token !== 'string') return null
  const [encoded, signature] = token.split('.')
  if (!encoded || !signature) return null
  const expected = createHmac('sha256', secret).update(encoded).digest()
  let actual
  try {
    actual = Buffer.from(signature, 'base64url')
  } catch {
    return null
  }
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) return null
  try {
    const decoded = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'))
    if (!decoded?.id || !Number.isFinite(decoded.expiresAt) || decoded.expiresAt < now) return null
    return { id: String(decoded.id), expiresAt: decoded.expiresAt }
  } catch {
    return null
  }
}

export function blogPreviewUrl(post, secret) {
  if (!post?.id || !post?.slug || !secret) return null
  const base = String(process.env.NEXT_PUBLIC_FRONTEND_URL || 'https://aheadterra.com').replace(/\/$/, '')
  return `${base}/blog/${encodeURIComponent(post.slug)}?previewToken=${encodeURIComponent(createBlogPreviewToken(post.id, secret))}`
}

export async function publishScheduledBlogPosts(payload, now = new Date()) {
  const result = await payload.find({
    collection: 'posts',
    overrideAccess: true,
    where: {
      and: [
        { status: { equals: 'draft' } },
        { scheduledAt: { less_than_equal: now.toISOString() } },
        {
          or: [
            { 'aiMetadata.generatedByAI': { not_equals: true } },
            { 'aiMetadata.reviewApproved': { equals: true } },
          ],
        },
      ],
    },
    sort: 'scheduledAt',
    limit: 100,
    depth: 0,
  })

  const published = []
  const failures = []
  for (const post of result.docs) {
    try {
      const next = await payload.update({
        collection: 'posts',
        id: post.id,
        overrideAccess: true,
        data: {
          status: 'published',
          publishedAt: now.toISOString(),
          scheduledAt: null,
        },
        context: { blogScheduler: true },
      })
      published.push({ id: String(next.id), slug: next.slug })
    } catch (error) {
      failures.push({ id: String(post.id), message: 'Unable to publish scheduled post.' })
      console.error('[Blog scheduler] publish failed', { postId: String(post.id), error })
    }
  }

  return { due: result.totalDocs, published, failures }
}
