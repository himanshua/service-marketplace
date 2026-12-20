import { getPayload } from 'payload'
import config from '../../../../payload.config'
import {
  commentSubmissionKey,
  consumeCommentRateLimit,
  publicComment,
  validateCommentSubmission,
} from '../../../../lib/blogComments.js'

export const runtime = 'nodejs'

function json(body, init = {}) {
  return Response.json(body, {
    ...init,
    headers: { 'Cache-Control': 'no-store', ...(init.headers || {}) },
  })
}

async function publishedPost(payload, postId) {
  return payload.findByID({
    collection: 'posts',
    id: postId,
    depth: 0,
    overrideAccess: true,
  }).then((post) => post?.siteKey === 'aheadterra'
    && post?.status === 'published'
    && post?.publishedAt
    && new Date(post.publishedAt).getTime() <= Date.now()
    ? post
    : null).catch(() => null)
}

export async function GET(request) {
  const postId = String(new URL(request.url).searchParams.get('postId') || '')
  if (!/^[a-f0-9]{24}$/i.test(postId)) return json({ ok: false, reason: 'invalid_post' }, { status: 400 })
  const payload = await getPayload({ config })
  const post = await publishedPost(payload, postId)
  if (!post) return json({ ok: false, reason: 'post_not_found' }, { status: 404 })
  if (post.readerFeatures?.commentsEnabled !== true) return json({ ok: true, docs: [] })
  const result = await payload.find({
    collection: 'blog-comments',
    overrideAccess: true,
    depth: 0,
    limit: 100,
    sort: 'createdAt',
    where: {
      and: [
        { post: { equals: postId } },
        { status: { equals: 'approved' } },
      ],
    },
  })
  return json({ ok: true, docs: result.docs.map(publicComment) })
}

export async function POST(request) {
  const origin = request.headers.get('origin') || ''
  try {
    const originUrl = new URL(origin)
    if (originUrl.protocol !== 'https:' || !(originUrl.hostname === 'aheadterra.com' || originUrl.hostname.endsWith('.aheadterra.com'))) {
      return json({ ok: false, reason: 'forbidden_origin' }, { status: 403 })
    }
  } catch {
    return json({ ok: false, reason: 'forbidden_origin' }, { status: 403 })
  }
  const body = await request.json().catch(() => null)
  if (String(body?.companyWebsite || '')) return json({ ok: false, reason: 'comment_blocked' }, { status: 400 })
  const validation = validateCommentSubmission(body)
  if (validation.error) return json({ ok: false, reason: validation.error }, { status: 400 })
  const payload = await getPayload({ config })
  const post = await publishedPost(payload, validation.value.postId)
  if (!post || post.readerFeatures?.commentsEnabled !== true) {
    return json({ ok: false, reason: 'comments_disabled' }, { status: 403 })
  }

  if (validation.value.parentId) {
    const parent = await payload.findByID({
      collection: 'blog-comments',
      id: validation.value.parentId,
      overrideAccess: true,
      depth: 0,
    }).catch(() => null)
    if (!parent || parent.status !== 'approved' || String(parent.post?.id || parent.post) !== validation.value.postId) {
      return json({ ok: false, reason: 'invalid_parent' }, { status: 400 })
    }
  }

  const submissionHash = commentSubmissionKey(request, validation.value.email)
  const rate = consumeCommentRateLimit(commentSubmissionKey(request))
  if (!rate.allowed) {
    return json({ ok: false, reason: 'rate_limited', retryAfter: rate.retryAfter }, {
      status: 429,
      headers: { 'Retry-After': String(rate.retryAfter) },
    })
  }

  const duplicate = await payload.find({
    collection: 'blog-comments',
    overrideAccess: true,
    depth: 0,
    limit: 1,
    where: {
      and: [
        { post: { equals: validation.value.postId } },
        { submissionHash: { equals: submissionHash } },
        { createdAt: { greater_than: new Date(Date.now() - 10 * 60 * 1000).toISOString() } },
      ],
    },
  })
  if (duplicate.docs.length) return json({ ok: false, reason: 'duplicate_comment' }, { status: 409 })

  await payload.create({
    collection: 'blog-comments',
    overrideAccess: true,
    data: {
      post: validation.value.postId,
      parent: validation.value.parentId || undefined,
      authorName: validation.value.authorName,
      email: validation.value.email,
      website: validation.value.website || undefined,
      content: validation.value.content,
      status: 'pending',
      submissionHash,
    },
  })
  return json({ ok: true, pending: true }, { status: 202 })
}
