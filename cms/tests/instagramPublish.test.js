import assert from 'node:assert/strict'
import test from 'node:test'
import { encryptFacebookToken, hashFacebookUserId } from '../lib/facebookOAuth.js'
import { buildInstagramReelCaption, publishReelToInstagram } from '../lib/instagramPublish.js'
import { handleAiVideoRequest } from '../lib/aiVideoHttp.js'

const TEST_ENV = {
  META_APP_ID: 'app-id-test',
  META_APP_SECRET: 'app-secret-test',
  META_OAUTH_REDIRECT_URI: 'https://cms.aheadterra.com/api/cms-auth/facebook/callback',
  META_TOKEN_ENCRYPTION_KEY: '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef',
  META_USER_HASH_SALT: 'salt-for-unit-tests',
  PAYLOAD_SECRET: 'payload-secret-test',
  META_GRAPH_API_VERSION: 'v21.0',
}

const ADMIN = { id: 'admin-1', email: 'admin@aheadterra.com', role: 'useradmin' }

function makeJob(overrides = {}) {
  return {
    id: '6b33a95314f5d804ef3de080',
    post: '6b32cdefa5a772166feec23b',
    title: 'Singh Rashi 2027 Horoscope Short',
    videoFormat: 'short',
    videoMode: 'face-free',
    durationSeconds: 60,
    status: 'approved',
    approved: true,
    outputKey: 'aheadterra/videos/job-1.mp4',
    approvedOutputKey: 'aheadterra/videos/job-1.mp4',
    outputUrl: 'https://media.aheadterra.com/aheadterra/videos/job-1.mp4',
    primaryThumbnailApproved: true,
    primaryThumbnail: { id: 'thumb-1', url: 'https://media.aheadterra.com/thumb-1.jpg' },
    youtubeVideoId: 'yt-existing-123',
    facebookVideoId: '2095139574798243',
    sitePublishedVideoId: 'site-vid-1',
    showContactBranding: true,
    instagramMediaId: '',
    instagramContainerId: '',
    instagramPermalink: '',
    instagramPublishStatus: '',
    instagramLastError: '',
    ...overrides,
  }
}

function makeConnection(overrides = {}) {
  const enc = encryptFacebookToken('meta-secret-page-token-777', TEST_ENV)
  return {
    id: 'fb-conn-1',
    ownerId: ADMIN.id,
    ownerEmail: ADMIN.email,
    metaUserIdHash: hashFacebookUserId('fb-user-1', TEST_ENV),
    pageId: '656580901136471',
    pageName: 'Aheadterra',
    instagramAccountId: '17841402225175183',
    instagramUsername: 'himanshuactive',
    scopes: 'pages_show_list,pages_read_engagement,pages_manage_posts,business_management,instagram_basic,instagram_content_publish',
    pageTokenCiphertext: enc.ciphertext,
    pageTokenIv: enc.iv,
    pageTokenTag: enc.tag,
    connectedAt: '2026-12-30T10:00:00.000Z',
    verifiedAt: '2026-12-30T10:00:00.000Z',
    status: 'connected',
    lastError: '',
    ...overrides,
  }
}

function makePayload({ job, connection = makeConnection(), allowClaim = true }) {
  const state = {
    job: { ...job },
    connection: connection ? { ...connection } : null,
    post: {
      id: '6b32cdefa5a772166feec23b',
      slug: 'singh-rashi-2027',
      title: 'Singh Rashi 2027 Horoscope',
      seo: { youtubeDescription: 'Detailed Singh Rashi 2027 Reel predictions.' },
    },
  }
  return {
    state,
    db: {
      collections: {
        'ai-video-jobs': {
          findOneAndUpdate: async () => {
            if (!allowClaim) return null
            if (state.job.instagramMediaId || state.job.instagramPublishStatus === 'publishing') return null
            state.job.instagramPublishStatus = 'publishing'
            state.job.instagramLastError = ''
            return { ...state.job }
          },
        },
      },
    },
    findByID: async ({ collection, id }) => {
      if (collection === 'ai-video-jobs' && String(id) === String(state.job.id)) return { ...state.job }
      if (collection === 'posts' && String(id) === String(state.post.id)) return { ...state.post }
      return null
    },
    find: async ({ collection }) => {
      if (collection === 'facebook-connections') {
        return { docs: state.connection ? [{ ...state.connection }] : [] }
      }
      return { docs: [] }
    },
    update: async ({ collection, data }) => {
      if (collection === 'ai-video-jobs') {
        state.job = { ...state.job, ...data }
        return { ...state.job }
      }
      return data
    },
  }
}

function makeRequest(body) {
  return new Request('https://cms.aheadterra.com/api/cms-auth/ai-blog-video', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer mock-jwt' },
    body: JSON.stringify(body),
  })
}

test('buildInstagramReelCaption reuses blog metadata, adds permanent contact details, and caps at 2200 chars', () => {
  const caption = buildInstagramReelCaption(
    { title: 'Title', showContactBranding: true },
    { slug: 'singh-rashi-2027', seo: { youtubeDescription: 'Short desc.' } },
  )
  assert.match(caption, /Short desc\./)
  assert.match(caption, /https:\/\/aheadterra\.com\/blog\/singh-rashi-2027/)
  assert.match(caption, /📞 Call: \+91 9336254564/)
  assert.match(caption, /💬 WhatsApp: https:\/\/wa\.me\/919336254564/)
  assert.match(caption, /🌐 Website: https:\/\/aheadterra\.com/)
  assert.match(caption, /Bio \/ Story link/i)

  const longCaption = buildInstagramReelCaption(
    { title: 'x'.repeat(3000), showContactBranding: false },
    null,
  )
  assert.equal(longCaption.length, 2200)
  assert.match(longCaption, /📞 Call: \+91 9336254564/)
})

test('publishReelToInstagram rejects HTTP and malformed videoUrl/coverUrl before making any Meta API request', async () => {
  let fetchCalls = 0
  const spyFetch = async () => {
    fetchCalls += 1
    throw new Error('fetch should not be called for invalid URLs')
  }

  for (const badVideoUrl of ['http://media.aheadterra.com/v.mp4', 'not-a-url', 'ftp://media.aheadterra.com/v.mp4', 'javascript:alert(1)']) {
    await assert.rejects(
      () => publishReelToInstagram({
        igUserId: '17841402225175183',
        pageAccessToken: 'meta-secret-page-token-777',
        videoUrl: badVideoUrl,
        env: TEST_ENV,
        fetchImpl: spyFetch,
      }),
      (err) => err.code === 'instagram_invalid_video_url' && !err.uncertain,
    )
  }

  for (const badCoverUrl of ['http://media.aheadterra.com/c.jpg', 'not-a-url', 'data:image/jpeg;base64,abc']) {
    await assert.rejects(
      () => publishReelToInstagram({
        igUserId: '17841402225175183',
        pageAccessToken: 'meta-secret-page-token-777',
        videoUrl: 'https://media.aheadterra.com/v.mp4',
        coverUrl: badCoverUrl,
        env: TEST_ENV,
        fetchImpl: spyFetch,
      }),
      (err) => err.code === 'instagram_invalid_cover_url' && !err.uncertain,
    )
  }

  assert.equal(fetchCalls, 0)
})

test('publishReelToInstagram handles create -> poll -> publish -> permalink, container failure, timeout, and token 190', async () => {
  // 1. Success (IN_PROGRESS -> FINISHED)
  let pollCount = 0
  let savedContainer = ''
  const ok = await publishReelToInstagram({
    igUserId: '17841402225175183',
    pageAccessToken: 'meta-secret-page-token-777',
    videoUrl: 'https://media.aheadterra.com/aheadterra/videos/job-1.mp4',
    coverUrl: 'https://media.aheadterra.com/thumb-1.jpg',
    caption: 'Reel caption',
    env: TEST_ENV,
    sleepImpl: async () => {},
    onContainerCreated: async (id) => { savedContainer = id },
    fetchImpl: async (url, init) => {
      const u = String(url)
      assert.equal(init.headers.Authorization, 'Bearer meta-secret-page-token-777')
      if (u.endsWith('/17841402225175183/media')) {
        assert.match(init.body, /media_type=REELS/)
        assert.match(init.body, /cover_url=/)
        return new Response(JSON.stringify({ id: 'cont-101' }), { status: 200 })
      }
      if (u.includes('/cont-101?fields=status_code')) {
        pollCount += 1
        return new Response(JSON.stringify({ status_code: pollCount < 2 ? 'IN_PROGRESS' : 'FINISHED' }), { status: 200 })
      }
      if (u.endsWith('/17841402225175183/media_publish')) {
        assert.match(init.body, /creation_id=cont-101/)
        return new Response(JSON.stringify({ id: 'ig-media-202' }), { status: 200 })
      }
      if (u.includes('/ig-media-202?fields=permalink')) {
        return new Response(JSON.stringify({ permalink: 'https://www.instagram.com/reel/ABC123/' }), { status: 200 })
      }
      throw new Error(`Unexpected URL: ${u}`)
    },
  })
  assert.equal(savedContainer, 'cont-101')
  assert.equal(pollCount, 2)
  assert.equal(ok.mediaId, 'ig-media-202')
  assert.equal(ok.permalink, 'https://www.instagram.com/reel/ABC123/')

  // 1b. Omit cover_url from Graph request body when coverUrl is empty (default safe fallback)
  await publishReelToInstagram({
    igUserId: '17841402225175183',
    pageAccessToken: 'meta-secret-page-token-777',
    videoUrl: 'https://media.aheadterra.com/aheadterra/videos/job-1.mp4',
    coverUrl: '',
    caption: 'Reel caption without cover',
    env: TEST_ENV,
    sleepImpl: async () => {},
    fetchImpl: async (url, init) => {
      const u = String(url)
      if (u.endsWith('/17841402225175183/media')) {
        assert.match(init.body, /media_type=REELS/)
        assert.doesNotMatch(init.body, /cover_url=/)
        return new Response(JSON.stringify({ id: 'cont-no-cover' }), { status: 200 })
      }
      if (u.includes('/cont-no-cover?fields=status_code')) {
        return new Response(JSON.stringify({ status_code: 'FINISHED' }), { status: 200 })
      }
      if (u.endsWith('/17841402225175183/media_publish')) {
        return new Response(JSON.stringify({ id: 'ig-media-no-cover' }), { status: 200 })
      }
      return new Response(JSON.stringify({ permalink: 'https://www.instagram.com/reel/NOCOVER/' }), { status: 200 })
    },
  })

  // 2. Container processing ERROR
  await assert.rejects(
    () => publishReelToInstagram({
      igUserId: '17841402225175183',
      pageAccessToken: 'meta-secret-page-token-777',
      videoUrl: 'https://media.aheadterra.com/bad.mp4',
      env: TEST_ENV,
      sleepImpl: async () => {},
      fetchImpl: async (url) => {
        if (String(url).endsWith('/media')) return new Response(JSON.stringify({ id: 'cont-err' }), { status: 200 })
        return new Response(JSON.stringify({ status_code: 'ERROR', status: 'Unsupported codec' }), { status: 200 })
      },
    }),
    (err) => err.code === 'instagram_container_failed' && !err.uncertain && err.containerId === 'cont-err',
  )

  // 3. Bounded polling timeout -> uncertain
  let timeoutPolls = 0
  await assert.rejects(
    () => publishReelToInstagram({
      igUserId: '17841402225175183',
      pageAccessToken: 'meta-secret-page-token-777',
      videoUrl: 'https://media.aheadterra.com/slow.mp4',
      env: TEST_ENV,
      maxPollAttempts: 3,
      sleepImpl: async () => {},
      fetchImpl: async (url) => {
        if (String(url).endsWith('/media')) return new Response(JSON.stringify({ id: 'cont-slow' }), { status: 200 })
        timeoutPolls += 1
        return new Response(JSON.stringify({ status_code: 'IN_PROGRESS' }), { status: 200 })
      },
    }),
    (err) => err.code === 'instagram_processing_timeout' && err.uncertain === true && err.containerId === 'cont-slow',
  )
  assert.equal(timeoutPolls, 3)

  // 4. Token expiry error 190 -> redacted
  await assert.rejects(
    () => publishReelToInstagram({
      igUserId: '17841402225175183',
      pageAccessToken: 'meta-secret-page-token-777',
      videoUrl: 'https://media.aheadterra.com/v.mp4',
      env: TEST_ENV,
      fetchImpl: async () => new Response(JSON.stringify({ error: { code: 190, message: 'Expired token meta-secret-page-token-777' } }), { status: 400 }),
    }),
    (err) => err.code === 'instagram_token_expired' && !err.uncertain && !err.message.includes('meta-secret-page-token-777'),
  )
})

test('instagram-publish action succeeds, preserves FB/YT/Blog fields, and enforces Short-only, approval, duplicate, concurrency, and IG link guards', async () => {
  const baseDeps = (payload, extraServices = {}) => ({
    env: TEST_ENV,
    getPayload: async () => payload,
    services: {
      publishReelToInstagram: async (args) => {
        assert.equal(args.igUserId, '17841402225175183')
        assert.equal(args.pageAccessToken, 'meta-secret-page-token-777')
        assert.equal(args.coverUrl, 'https://media.aheadterra.com/thumb-1.jpg')
        if (typeof args.onContainerCreated === 'function') await args.onContainerCreated('cont-555')
        return {
          mediaId: 'ig-med-999',
          containerId: 'cont-555',
          permalink: 'https://www.instagram.com/reel/LIVE999/',
        }
      },
      ...extraServices,
    },
  })

  const origFetch = globalThis.fetch
  globalThis.fetch = async () => new Response(JSON.stringify({ user: ADMIN }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  })
  try {
    // 1. Success & preserves FB / YT / Blog fields
    const okPayload = makePayload({ job: makeJob() })
    const okRes = await handleAiVideoRequest(
      makeRequest({ action: 'instagram-publish', postId: '6b32cdefa5a772166feec23b', jobId: '6b33a95314f5d804ef3de080' }),
      baseDeps(okPayload),
    )
    assert.equal(okRes.status, 200)
    const okJson = await okRes.json()
    assert.equal(okJson.ok, true)
    assert.equal(okJson.job.instagramMediaId, 'ig-med-999')
    assert.equal(okJson.job.instagramContainerId, 'cont-555')
    assert.equal(okJson.job.instagramPermalink, 'https://www.instagram.com/reel/LIVE999/')
    assert.equal(okJson.job.instagramPublishStatus, 'published')
    assert.equal(okJson.job.facebookVideoId, '2095139574798243')
    assert.equal(okJson.job.youtubeVideoId, 'yt-existing-123')
    assert.equal(okJson.job.sitePublishedVideoId, 'site-vid-1')
    assert.equal(okJson.job.status, 'approved')

    // 2. Long (16:9) allowed up to 900s, blocked above 900s
    const longOkRes = await handleAiVideoRequest(
      makeRequest({ action: 'instagram-publish', postId: '6b32cdefa5a772166feec23b', jobId: '6b33a95314f5d804ef3de080' }),
      baseDeps(makePayload({ job: makeJob({ videoFormat: 'long', durationSeconds: 900 }) })),
    )
    assert.equal(longOkRes.status, 200)
    const longTooRes = await handleAiVideoRequest(
      makeRequest({ action: 'instagram-publish', postId: '6b32cdefa5a772166feec23b', jobId: '6b33a95314f5d804ef3de080' }),
      baseDeps(makePayload({ job: makeJob({ videoFormat: 'long', durationSeconds: 901 }) })),
    )
    assert.equal(longTooRes.status, 409)
    assert.equal((await longTooRes.json()).reason, 'instagram_duration_exceeded')

    // 3. Duplicate blocked
    const dupRes = await handleAiVideoRequest(
      makeRequest({ action: 'instagram-publish', postId: '6b32cdefa5a772166feec23b', jobId: '6b33a95314f5d804ef3de080' }),
      baseDeps(makePayload({ job: makeJob({ instagramMediaId: 'ig-med-999', instagramPublishStatus: 'published' }) })),
    )
    assert.equal(dupRes.status, 409)
    assert.equal((await dupRes.json()).reason, 'instagram_already_published')

    // 4. Concurrent claim blocked
    const concRes = await handleAiVideoRequest(
      makeRequest({ action: 'instagram-publish', postId: '6b32cdefa5a772166feec23b', jobId: '6b33a95314f5d804ef3de080' }),
      baseDeps(makePayload({ job: makeJob(), allowClaim: false })),
    )
    assert.equal(concRes.status, 409)
    assert.equal((await concRes.json()).reason, 'instagram_publish_in_progress')

    // 5. Unapproved blocked
    const unappRes = await handleAiVideoRequest(
      makeRequest({ action: 'instagram-publish', postId: '6b32cdefa5a772166feec23b', jobId: '6b33a95314f5d804ef3de080' }),
      baseDeps(makePayload({ job: makeJob({ approved: false, status: 'draft' }) })),
    )
    assert.equal(unappRes.status, 409)
    assert.equal((await unappRes.json()).reason, 'approval_required')

    // 6. Missing IG link / scopes blocked
    const missingIgRes = await handleAiVideoRequest(
      makeRequest({ action: 'instagram-publish', postId: '6b32cdefa5a772166feec23b', jobId: '6b33a95314f5d804ef3de080' }),
      baseDeps(makePayload({ job: makeJob(), connection: makeConnection({ instagramAccountId: '' }) })),
    )
    assert.equal(missingIgRes.status, 409)
    assert.equal((await missingIgRes.json()).reason, 'instagram_not_connected')

    // 7. Uncertain error saves containerId, marks failed, redacts token
    const uncRes = await handleAiVideoRequest(
      makeRequest({ action: 'instagram-publish', postId: '6b32cdefa5a772166feec23b', jobId: '6b33a95314f5d804ef3de080' }),
      baseDeps(makePayload({ job: makeJob() }), {
        publishReelToInstagram: async () => {
          throw Object.assign(new Error('Timeout leaking meta-secret-page-token-777'), {
            code: 'instagram_publish_uncertain',
            uncertain: true,
            containerId: 'cont-unc-77',
          })
        },
      }),
    )
    assert.equal(uncRes.status, 409)
    const uncJson = await uncRes.json()
    assert.equal(uncJson.reason, 'instagram_publish_uncertain')
    assert.equal(uncJson.uncertain, true)
    assert.equal(uncJson.job.instagramContainerId, 'cont-unc-77')
    assert.equal(uncJson.job.instagramPublishStatus, 'uncertain')
    assert.doesNotMatch(uncJson.message, /meta-secret-page-token-777/)
  } finally {
    globalThis.fetch = origFetch
  }
})
