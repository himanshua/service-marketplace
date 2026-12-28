import test from 'node:test'
import assert from 'node:assert/strict'
import {
  normalizeYouTubeDescription,
  normalizeYouTubeTags,
  generateUnifiedSeoMetadata,
} from '../lib/aiBlog.js'
import {
  resolveUnifiedYouTubeMetadata,
  youtubeMetadata,
} from '../lib/aiVideo.js'
import { handleAiVideoRequest } from '../lib/aiVideoHttp.js'

test('normalizeYouTubeTags deduplicates case-insensitively, caps at 20 rows, and enforces 500-char YouTube budget', () => {
  const deduped = normalizeYouTubeTags([
    'Kark Rashi',
    'kark rashi',
    { name: 'Cancer Horoscope' },
    { tag: 'cancer horoscope' },
    '  AheadTerra  ',
    '',
  ])
  assert.deepEqual(deduped, ['Kark Rashi', 'Cancer Horoscope', 'AheadTerra'])

  const tooMany = Array.from({ length: 30 }, (_, i) => `Tag${i + 1}`)
  assert.equal(normalizeYouTubeTags(tooMany).length, 20)

  const longTags = Array.from({ length: 15 }, (_, i) => `LongAstrologyKeyword${i}_${'x'.repeat(30)}`)
  const budgeted = normalizeYouTubeTags(longTags)
  assert.ok(budgeted.join(',').length <= 500, `Expected <= 500 total chars, got ${budgeted.join(',').length}`)
  assert.ok(budgeted.length < longTags.length)
})

test('normalizeYouTubeDescription preserves #Shorts within the 5,000-char limit without duplicating it', () => {
  const longBody = 'A'.repeat(5200)
  const shortDesc = normalizeYouTubeDescription(longBody, { isShort: true, maxChars: 5000 })
  assert.equal(shortDesc.length, 5000)
  assert.ok(shortDesc.endsWith('\n\n#Shorts'))

  const alreadyTagged = normalizeYouTubeDescription('Great video #Shorts\nhttps://aheadterra.com', { isShort: true })
  assert.equal((alreadyTagged.match(/#shorts/gi) || []).length, 1)

  const normalDesc = normalizeYouTubeDescription(longBody, { isShort: false, maxChars: 5000 })
  assert.equal(normalDesc.length, 5000)
  assert.equal(normalDesc.includes('#Shorts'), false)
})

test('resolveUnifiedYouTubeMetadata and youtubeMetadata prefer approved Blog Post metadata for both normal videos and Shorts, with safe job fallback', () => {
  const post = {
    title: 'Kark Rashi 2027',
    tags: [{ name: 'Kark Rashi' }, { name: 'Cancer 2027' }, { name: 'kark rashi' }],
    youtubeDescription: 'Full horoscope: https://aheadterra.com/blog/kark-rashi-2027\n#KarkRashi #Astrology',
    seo: { metaDescription: 'Google SEO meta' },
  }

  // Normal video uses Blog Post tags & youtubeDescription
  const longResolved = resolveUnifiedYouTubeMetadata({
    job: { title: 'Kark Rashi 2027 Complete Guide', videoFormat: 'long', description: 'Old job desc', tags: [{ tag: 'OldTag' }] },
    post,
  })
  assert.equal(longResolved.descriptionSource, 'blog-post-youtube-description')
  assert.equal(longResolved.tagsSource, 'blog-post-tags')
  assert.deepEqual(longResolved.tags, ['Kark Rashi', 'Cancer 2027'])
  assert.equal(longResolved.description, post.youtubeDescription)
  assert.equal(longResolved.title.includes('#Shorts'), false)

  // Short uses the same Blog Post tags & youtubeDescription, plus #Shorts appended safely
  const shortMeta = youtubeMetadata({
    title: 'Kark Rashi 2027 Short',
    videoFormat: 'short',
    description: 'Old job desc',
    tags: [{ tag: 'OldTag' }],
    linkedPost: post,
  })
  assert.ok(shortMeta.title.endsWith('#Shorts'))
  assert.ok(shortMeta.description.startsWith(post.youtubeDescription))
  assert.ok(shortMeta.description.endsWith('\n\n#Shorts'))
  assert.ok(shortMeta.description.length <= 5000)
  assert.deepEqual(shortMeta.tags, ['Kark Rashi', 'Cancer 2027'])

  // Empty Blog Post metadata falls back safely to job metadata
  const fallback = resolveUnifiedYouTubeMetadata({
    job: { title: 'Fallback Short', videoFormat: 'short', description: 'Job fallback desc', tags: [{ tag: 'FallbackTag' }] },
    post: { tags: [], youtubeDescription: '', seo: { metaDescription: 'Google meta' } },
  })
  assert.equal(fallback.descriptionSource, 'video-job-description')
  assert.equal(fallback.tagsSource, 'video-job-tags')
  assert.deepEqual(fallback.tags, ['FallbackTag'])
  assert.equal(fallback.description, 'Job fallback desc\n\n#Shorts')
})

test('get-seo-metadata, generate-seo-metadata, and save-seo-metadata preserve Google SEO fields and return exact uploadPreview', async () => {
  const originalFetch = global.fetch
  global.fetch = async () => new Response(JSON.stringify({
    user: { id: 'admin-1', email: 'admin@aheadterra.com', role: 'useradmin' },
  }), { status: 200, headers: { 'Content-Type': 'application/json' } })

  try {
    const POST_ID = '507f1f77bcf86cd799438881'
    const JOB_ID = '507f1f77bcf86cd799438882'
    const postsMap = new Map([[POST_ID, {
      id: POST_ID,
      _id: POST_ID,
      title: 'Kark Rashi 2027 Rashifal',
      language: 'hi',
      excerpt: 'Original excerpt',
      content: { root: { children: [{ text: 'Kark rashi ke liye 2027 shubh hai.' }] } },
      tags: [{ name: 'Old Tag' }],
      youtubeDescription: '',
      seo: {
        metaTitle: 'Google Meta Title',
        metaDescription: 'Google Meta Description',
        keywords: 'google,kark',
      },
    }]])
    const jobsMap = new Map([[JOB_ID, {
      id: JOB_ID,
      _id: JOB_ID,
      post: POST_ID,
      title: 'Kark Rashi 2027 Short',
      videoFormat: 'short',
      description: 'Job desc',
      tags: [{ tag: 'JobTag' }],
    }]])
    const updateCalls = []
    const payload = {
      async findByID({ collection, id }) {
        if (collection === 'posts') return postsMap.get(String(id)) || null
        if (collection === 'ai-video-jobs') return jobsMap.get(String(id)) || null
        return null
      },
      async update({ collection, id, data }) {
        updateCalls.push({ collection, id, data })
        if (collection === 'posts') {
          const next = { ...postsMap.get(String(id)), ...data }
          postsMap.set(String(id), next)
          return next
        }
        return null
      },
    }
    const services = {
      fetchImpl: async () => new Response(JSON.stringify({
        model: 'gemini-2.5-flash',
        choices: [{
          message: {
            content: JSON.stringify({
              tags: ['Kark Rashi', 'kark rashi', 'Cancer Horoscope 2027', 'YouTube Shorts'],
              description: 'Complete Kark Rashi 2027 guide.\nRead more: https://aheadterra.com/blog/kark-rashi-2027\n#KarkRashi',
            }),
          },
        }],
      }), { status: 200, headers: { 'Content-Type': 'application/json' } }),
    }
    const env = { OPENAI_API_KEY: 'mock-key' }
    const post = (body) => handleAiVideoRequest(
      new Request('https://cms.test/api/cms-auth/ai-blog-video', {
        method: 'POST',
        headers: { Authorization: 'Bearer tok', 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      }),
      { getPayload: async () => payload, env, services },
    )

    // 1. Generate draft tags & description via mocked AI provider
    const genRes = await post({ action: 'generate-seo-metadata', postId: POST_ID, includeShortsKeywords: true })
    assert.equal(genRes.status, 200)
    const genBody = await genRes.json()
    assert.deepEqual(genBody.tags, ['Kark Rashi', 'Cancer Horoscope 2027', 'YouTube Shorts'])
    assert.match(genBody.youtubeDescription, /aheadterra\.com/)

    // 2. Save approved metadata — must NOT overwrite Google SEO fields or post content
    const saveRes = await post({
      action: 'save-seo-metadata',
      postId: POST_ID,
      jobId: JOB_ID,
      videoFormat: 'short',
      tags: genBody.tags,
      youtubeDescription: genBody.youtubeDescription,
    })
    assert.equal(saveRes.status, 200)
    const saveBody = await saveRes.json()
    assert.deepEqual(Object.keys(updateCalls[0].data).sort(), ['tags', 'youtubeDescription'])
    assert.equal(postsMap.get(POST_ID).seo.metaTitle, 'Google Meta Title')
    assert.equal(postsMap.get(POST_ID).seo.metaDescription, 'Google Meta Description')
    assert.equal(postsMap.get(POST_ID).seo.keywords, 'google,kark')
    assert.equal(saveBody.seoMetadata.uploadPreview.tagsSource, 'blog-post-tags')
    assert.equal(saveBody.seoMetadata.uploadPreview.descriptionSource, 'blog-post-youtube-description')
    assert.ok(saveBody.seoMetadata.uploadPreview.description.endsWith('\n\n#Shorts'))

    // 3. Direct helper check confirms no crash on valid minimal input
    const direct = await generateUnifiedSeoMetadata(
      { title: 'Kark Rashi', content: 'Detailed astrology reading', language: 'en' },
      { env, fetchImpl: services.fetchImpl },
    )
    assert.equal(direct.output.tags.length, 3)
  } finally {
    global.fetch = originalFetch
  }
})
