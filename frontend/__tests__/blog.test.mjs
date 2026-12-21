import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {
  blogCanonicalUrl,
  blogPublished,
  fetchBlogCategories,
  fetchBlogPost,
  fetchBlogPosts,
  fetchBlogPreview,
  fetchRelatedBlogPosts,
} from '../lib/blog.js'

const publishedPost = {
  id: 'post-1',
  siteKey: 'aheadterra',
  status: 'published',
  title: 'Reusable content system',
  slug: 'reusable-content-system',
  excerpt: 'A useful summary.',
  publishedAt: '2025-01-01T00:00:00.000Z',
  updatedAt: '2025-01-02T00:00:00.000Z',
  readingTime: 3,
  author: { displayName: 'AheadTerra', identityEmail: 'private@example.test' },
  categories: [{ name: 'Technology', slug: 'technology' }],
  tags: [{ name: 'CMS' }],
  featuredImage: {
    altText: 'CMS article',
    mimeType: 'image/webp',
    url: 'https://media.aheadterra.com/aheadterra/media/public/blog.webp',
  },
}

function jsonResponse(body, ok = true) {
  return { ok, json: async () => body }
}

test('blog public data excludes drafts and private author identity', async () => {
  const fetchImpl = async () => jsonResponse({
    docs: [publishedPost, { ...publishedPost, id: 'draft', status: 'draft' }],
    page: 1,
    totalPages: 1,
    totalDocs: 2,
  })
  const result = await fetchBlogPosts({ limit: 9 }, fetchImpl)
  assert.equal(result.docs.length, 1)
  assert.equal(result.docs[0].author.identityEmail, undefined)
  assert.equal(result.docs[0].featuredImageUrl, publishedPost.featuredImage.url)
})
test('blog post lookup, taxonomy and related articles use published content', async () => {
  const withVideos = {
    ...publishedPost,
    videos: [
      { videoId: 'video-1', jobId: 'job-1', title: 'First', url: 'https://media.aheadterra.com/aheadterra/video/public/first.mp4' },
      { videoId: 'video-2', jobId: 'job-2', title: 'Unsafe', url: 'https://example.com/video.mp4' },
    ],
    videoEmbeds: [{
      title: 'Library video',
      placement: 'before-article-body',
      video: {
        id: 'asset-1',
        title: 'Library asset',
        url: 'https://media.aheadterra.com/aheadterra/video/public/library.mp4',
        durationSeconds: 60,
        status: 'published',
        publishedAt: '2025-01-01T00:00:00.000Z',
      },
    }],
  }
  const other = { ...publishedPost, id: 'post-2', slug: 'other', title: 'Other article' }
  const fetchImpl = async () => jsonResponse({ docs: [withVideos, other], page: 1, totalPages: 1, totalDocs: 2 })
  const post = await fetchBlogPost(publishedPost.slug, fetchImpl)
  assert.equal(post.slug, publishedPost.slug)
  assert.equal(post.videos.length, 2)
  assert.equal(post.videos[0].id, 'video-1')
  assert.equal(post.videos[1].id, 'asset-1')
  assert.equal(post.videos[1].placement, 'before-article-body')
  assert.deepEqual((await fetchBlogCategories(fetchImpl)).map((item) => item.slug), ['technology'])
  assert.deepEqual((await fetchRelatedBlogPosts(post, 3, fetchImpl)).map((item) => item.id), ['post-2'])
})

test('blog preview remains capability-token based and canonical URLs stay on the main site', async () => {
  let requested = ''
  const fetchImpl = async (url) => {
    requested = url
    return jsonResponse({ ok: true, post: { ...publishedPost, status: 'draft' } })
  }
  const post = await fetchBlogPreview(publishedPost.slug, 'signed-token', fetchImpl)
  assert.equal(post.status, 'draft')
  assert.match(requested, /token=signed-token/)
  assert.equal(blogCanonicalUrl(publishedPost), 'https://aheadterra.com/blog/reusable-content-system')
  assert.equal(blogCanonicalUrl({ ...publishedPost, canonicalUrl: 'https://evil.test/blog/post' }), 'https://aheadterra.com/blog/reusable-content-system')
  assert.equal(blogPublished({ ...publishedPost, publishedAt: '2999-01-01' }), false)
})

test('main blog routes, middleware activation and sitemap remain controlled', () => {
  const listing = fs.readFileSync(new URL('../app/blog/page.js', import.meta.url), 'utf8')
  const article = fs.readFileSync(new URL('../app/blog/[slug]/page.js', import.meta.url), 'utf8')
  const middleware = fs.readFileSync(new URL('../middleware.js', import.meta.url), 'utf8')
  const sitemap = fs.readFileSync(new URL('../app/sitemap.js', import.meta.url), 'utf8')
  assert.match(listing, /fetchBlogPosts/)
  assert.match(listing, /Blog pagination/)
  assert.match(article, /BlogPosting/)
  assert.match(article, /dangerouslySetInnerHTML/)
  assert.match(article, /post\.videos\?\.length/)
  assert.match(article, /<video/)
  assert.match(middleware, /pathname === "\/blog"/)
  assert.match(sitemap, /fetchBlogPosts/)
  assert.match(sitemap, /post\.noIndex !== true/)
  assert.match(sitemap, /STATIC_ROUTES[\s\S]*["']\/blog["']/)
})
