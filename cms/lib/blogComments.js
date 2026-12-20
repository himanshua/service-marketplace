import { createHash } from 'node:crypto'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const SPAM_PATTERN = /\b(?:viagra|casino|crypto loan|buy followers|adult dating)\b/i
const recentSubmissions = new Map()

export function normalizeCommentText(value, maxLength) {
  return String(value || '')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/\r\n?/g, '\n')
    .trim()
    .slice(0, maxLength)
}

export function validateCommentSubmission(body) {
  const authorName = normalizeCommentText(body?.authorName, 80)
  const email = normalizeCommentText(body?.email, 200).toLowerCase()
  const content = normalizeCommentText(body?.content, 3000)
  const website = normalizeCommentText(body?.website, 300)
  const postId = normalizeCommentText(body?.postId, 24)
  const parentId = normalizeCommentText(body?.parentId, 24)

  if (!/^[a-f0-9]{24}$/i.test(postId)) return { error: 'invalid_post' }
  if (parentId && !/^[a-f0-9]{24}$/i.test(parentId)) return { error: 'invalid_parent' }
  if (authorName.length < 2) return { error: 'name_required' }
  if (!EMAIL_PATTERN.test(email)) return { error: 'email_invalid' }
  if (content.length < 2 || content.length > 3000) return { error: 'comment_invalid' }
  if (website) {
    try {
      const url = new URL(website)
      if (!['http:', 'https:'].includes(url.protocol)) return { error: 'website_invalid' }
    } catch {
      return { error: 'website_invalid' }
    }
  }
  if (/<\/?(?:script|iframe|object|embed|svg)\b/i.test(content) || SPAM_PATTERN.test(content)) {
    return { error: 'comment_blocked' }
  }
  if ((content.match(/https?:\/\//gi) || []).length > 2) return { error: 'comment_blocked' }
  return { value: { postId, parentId, authorName, email, website, content } }
}

export function commentSubmissionKey(request, fingerprintSource = '') {
  const forwarded = String(request.headers.get('x-forwarded-for') || '').split(',')[0].trim()
  const source = forwarded || request.headers.get('cf-connecting-ip') || 'unknown'
  return createHash('sha256')
    .update(`${source}:${fingerprintSource}`)
    .digest('hex')
}

export function consumeCommentRateLimit(key, now = Date.now()) {
  const windowMs = 15 * 60 * 1000
  const limit = 5
  for (const [storedKey, entry] of recentSubmissions) {
    if (entry.expiresAt <= now) recentSubmissions.delete(storedKey)
  }
  const current = recentSubmissions.get(key)
  if (current && current.count >= limit) return { allowed: false, retryAfter: Math.ceil((current.expiresAt - now) / 1000) }
  recentSubmissions.set(key, current
    ? { ...current, count: current.count + 1 }
    : { count: 1, expiresAt: now + windowMs })
  return { allowed: true }
}

export function publicComment(comment) {
  return {
    id: String(comment.id),
    post: String(comment.post?.id || comment.post || ''),
    parent: comment.parent?.id || comment.parent || null,
    authorName: String(comment.authorName || 'Reader'),
    content: String(comment.content || ''),
    website: comment.website && /^https?:\/\//i.test(comment.website) ? String(comment.website) : '',
    createdAt: comment.createdAt || null,
  }
}
