import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

test('Blog Comments collection protects private email and defaults to pending moderation', async () => {
  const source = fs.readFileSync(path.join(__dirname, '../collections/BlogComments.ts'), 'utf8')
  assert.match(source, /slug: 'blog-comments'/)
  assert.match(source, /name: 'email'/)
  assert.match(source, /access: \{ read: privateAdminField/)
  assert.match(source, /defaultValue: 'pending'/)
  assert.match(source, /create: \(\) => false/)
})

test('comment validation rejects injection and validates bounded reader fields', async () => {
  const helpers = await import('../lib/blogComments.js')
  const safe = helpers.validateCommentSubmission({
    postId: '6b27fabd0c13500ad42d4a16',
    authorName: 'Reader',
    email: 'reader@example.test',
    content: 'A useful comment.',
  })
  assert.equal(safe.error, undefined)
  assert.equal(helpers.validateCommentSubmission({
    ...safe.value,
    postId: safe.value.postId,
    content: '<script>alert(1)</script>',
  }).error, 'comment_blocked')
  assert.equal(helpers.publicComment({ ...safe.value, email: 'private@example.test', id: 'comment-1' }).email, undefined)
})

test('Posts reader settings are opt-in and registered alongside the Blog Comments collection', () => {
  const posts = fs.readFileSync(path.join(__dirname, '../collections/Posts.ts'), 'utf8')
  const payload = fs.readFileSync(path.join(__dirname, '../payload.config.ts'), 'utf8')
  assert.match(posts, /commentsEnabled/)
  assert.match(posts, /defaultValue: false/)
  assert.match(posts, /whatsappContactEnabled/)
  assert.match(payload, /BlogComments/)
})

test('public comment route does not shadow Payload collection REST', () => {
  assert.equal(fs.existsSync(path.join(__dirname, '../app/api/blog-comments/route.js')), false)
  assert.equal(fs.existsSync(path.join(__dirname, '../app/api/public/blog-comments/route.js')), true)
})
