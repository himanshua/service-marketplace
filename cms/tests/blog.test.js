import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { MongoMemoryServer } from 'mongodb-memory-server'
import { mongooseAdapter } from '@payloadcms/db-mongodb'
import { buildConfig, getPayload } from 'payload'
import { Posts } from '../collections/Posts.ts'
import { VideoAssets } from '../collections/VideoAssets.ts'
import {
  calculateReadingTimeMinutes,
  createBlogPreviewToken,
  normalizeBlogSlug,
  publishScheduledBlogPosts,
  verifyBlogPreviewToken,
} from '../lib/blog.js'

test('Posts collection reuses centralized media, Lexical, SEO and existing roles', () => {
  assert.equal(Posts.slug, 'posts')
  assert.ok(Posts.versions)
  const fields = Object.fromEntries(Posts.fields.map((field) => [field.name, field]))
  for (const field of ['siteKey', 'title', 'slug', 'excerpt', 'featuredImage', 'content', 'author', 'categories', 'tags', 'status', 'publishedAt', 'scheduledAt', 'readingTime', 'seo']) {
    assert.ok(fields[field], `missing ${field}`)
  }
  assert.equal(fields.featuredImage.relationTo, 'public-media')
  assert.ok(fields.content.editor)
  assert.equal(fields.seo.type, 'group')
  assert.equal(fields.status.access.update({ req: { user: { role: 'useradmin' } } }), true)
  assert.equal(fields.status.access.update({ req: { user: { role: 'userexpert' } } }), false)
  assert.equal(Posts.access.create({ req: { user: { role: 'userexpert' } } }), true)
  assert.equal(Posts.access.delete({ req: { user: { role: 'userexpert' } } }), false)
  const publicRead = Posts.access.read({ req: {} })
  assert.equal(publicRead.and[0].status.equals, 'published')
  assert.ok(publicRead.and[1].publishedAt.less_than_equal)
})
test('blog slugs and reading time are deterministic', () => {
  assert.equal(normalizeBlogSlug('  A Practical AheadTerra Guide! '), 'a-practical-aheadterra-guide')
  assert.equal(calculateReadingTimeMinutes({
    root: {
      type: 'root',
      children: [
        { type: 'paragraph', children: Array.from({ length: 221 }, (_, index) => ({ type: 'text', text: `word${index}` })) },
      ],
    },
  }), 2)
})

test('blog preview tokens are signed, short-lived and bound to a post', () => {
  const token = createBlogPreviewToken('post-1', 'test-secret', { now: 1_000, ttlMs: 5_000 })
  assert.deepEqual(verifyBlogPreviewToken(token, 'test-secret', 5_000), { id: 'post-1', expiresAt: 6_000 })
  assert.equal(verifyBlogPreviewToken(token, 'wrong-secret', 1_001), null)
  assert.equal(verifyBlogPreviewToken(token, 'test-secret', 6_001), null)
})

test('blog scheduler is protected and registered with a cron entry', () => {
  const route = fs.readFileSync(path.resolve('app/api/internal/publish-scheduled-posts/route.js'), 'utf8')
  const blog = fs.readFileSync(path.resolve('lib/blog.js'), 'utf8')
  assert.match(route, /CRON_SECRET/)
  assert.match(blog, /overrideAccess:\s*true/)
  assert.match(blog, /status:\s*'published'/)
  const vercel = JSON.parse(fs.readFileSync(path.resolve('vercel.json'), 'utf8'))
  assert.equal(vercel.crons[0].path, '/api/internal/publish-scheduled-posts')
  assert.equal(vercel.crons[0].schedule, '0 * * * *')
})

test('Posts persist drafts privately, publish revisions, reject duplicates and schedule safely', async (t) => {
  const mongo = await MongoMemoryServer.create()
  let payload
  try {
    const config = await buildConfig({
      secret: 'isolated-blog-test-secret',
      db: mongooseAdapter({ url: mongo.getUri() }),
      collections: [
        {
          slug: 'public-media',
          fields: [
            { name: 'altText', type: 'text' },
            { name: 'mimeType', type: 'text' },
            { name: 'url', type: 'text' },
          ],
        },
        VideoAssets,
        Posts,
      ],
    })
    payload = await getPayload({ config })
    const image = await payload.create({
      collection: 'public-media',
      overrideAccess: true,
      data: {
        altText: 'Blog feature',
        mimeType: 'image/webp',
        url: 'https://media.aheadterra.com/aheadterra/media/public/blog.webp',
      },
    })
    const content = {
      root: {
        type: 'root',
        children: [{ type: 'paragraph', children: [{ type: 'text', text: 'Draft article content' }] }],
      },
    }
    const draft = await payload.create({
      collection: 'posts',
      user: { id: 'admin-1', email: 'admin@example.test', role: 'useradmin', name: 'Admin' },
      overrideAccess: false,
      data: {
        siteKey: 'aheadterra',
        title: 'A Reusable Blog',
        slug: 'a-reusable-blog',
        excerpt: 'A reusable article summary.',
        featuredImage: image.id,
        content,
        author: { displayName: 'Admin' },
        categories: [{ name: 'Technology', slug: 'technology' }],
        tags: [{ name: 'CMS' }],
        status: 'draft',
        scheduledAt: new Date(Date.now() + 60_000).toISOString(),
      },
    })

    const publicDrafts = await payload.find({ collection: 'posts', overrideAccess: false })
    assert.equal(publicDrafts.totalDocs, 0)
    const visibleAdminDrafts = await payload.find({
      collection: 'posts',
      user: { id: 'admin-1', role: 'useradmin' },
      overrideAccess: false,
    })
    assert.equal(visibleAdminDrafts.totalDocs, 1)
    assert.equal(draft.readingTime, 1)
    assert.equal(draft.author.identityId, 'admin-1')

    await assert.rejects(() => payload.create({
      collection: 'posts',
      user: { id: 'admin-1', email: 'admin@example.test', role: 'useradmin' },
      overrideAccess: false,
      data: {
        siteKey: 'aheadterra',
        title: 'Duplicate',
        slug: draft.slug,
        excerpt: 'Duplicate slug.',
        featuredImage: image.id,
        content,
        author: { displayName: 'Admin' },
      },
    }), /already exists/)

    await payload.db.collections.posts.updateOne(
      { _id: draft.id },
      { $set: { scheduledAt: new Date(Date.now() - 1_000) } },
    )
    const scheduler = await publishScheduledBlogPosts(payload)
    assert.equal(scheduler.due, 1)
    assert.equal(scheduler.published.length, 1)
    const published = await payload.findByID({ collection: 'posts', id: draft.id, overrideAccess: true })
    assert.equal(published.status, 'published')
    assert.equal(published.scheduledAt, null)
    assert.ok(published.publishedAt)

    const publicPosts = await payload.find({ collection: 'posts', overrideAccess: false })
    assert.equal(publicPosts.totalDocs, 1)
    const versions = await payload.findVersions({ collection: 'posts', id: draft.id, overrideAccess: true })
    assert.ok(versions.totalDocs >= 2)

    await assert.rejects(() => payload.update({
      collection: 'posts',
      id: draft.id,
      user: { id: 'expert-1', email: 'expert@example.test', role: 'userexpert' },
      overrideAccess: false,
      data: { title: 'Expert cannot change published article' },
    }))

    const draftVersion = versions.docs.find((entry) => entry.version?.status === 'draft')
    assert.ok(draftVersion)
    const restored = await payload.restoreVersion({
      collection: 'posts',
      id: draftVersion.id,
      user: { id: 'admin-1', role: 'useradmin' },
      overrideAccess: false,
    })
    assert.equal(restored.status, 'draft')
    assert.equal((await payload.find({ collection: 'posts', overrideAccess: false })).totalDocs, 0)
  } finally {
    if (payload) await payload.destroy()
    await mongo.stop()
  }
})
