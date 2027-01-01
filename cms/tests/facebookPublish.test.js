import assert from 'node:assert/strict'
import test from 'node:test'
import { encryptFacebookToken, hashFacebookUserId } from '../lib/facebookOAuth.js'
import { buildFacebookVideoDescription, publishVideoToFacebookPage } from '../lib/facebookPublish.js'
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
    title: 'Singh Rashi 2027 Horoscope',
    videoFormat: 'short',
    videoMode: 'face-free',
    durationSeconds: 60,
    status: 'approved',
    approved: true,
    outputKey: 'aheadterra/videos/job-1.mp4',
    approvedOutputKey: 'aheadterra/videos/job-1.mp4',
    outputUrl: 'https://media.aheadterra.com/aheadterra/videos/job-1.mp4',
    youtubeVideoId: 'yt-existing-123',
    youtubeUrl: 'https://youtu.be/yt-existing-123',
    sitePublishedVideoId: 'site-vid-1',
    showContactBranding: true,
    facebookVideoId: '',
    facebookPostUrl: '',
    facebookPublishStatus: '',
    facebookLastError: '',
    ...overrides,
  }
}

function makeConnection(overrides = {}) {
  const enc = encryptFacebookToken('fb-page-secret-token-999', TEST_ENV)
  return {
    id: 'fb-conn-1',
    ownerId: ADMIN.id,
    ownerEmail: ADMIN.email,
    metaUserIdHash: hashFacebookUserId('fb-user-1', TEST_ENV),
    pageId: '656580901136471',
    pageName: 'Aheadterra',
    scopes: 'pages_show_list,pages_read_engagement,pages_manage_posts,business_management',
    pageTokenCiphertext: enc.ciphertext,
    pageTokenIv: enc.iv,
    pageTokenTag: enc.tag,
    connectedAt: '2026-12-29T15:00:00.000Z',
    verifiedAt: '2026-12-29T15:00:00.000Z',
    status: 'connected',
    lastError: '',
    ...overrides,
  }
}

function makePayload({ job, connection = makeConnection(), post = null, allowClaim = true }) {
  const state = {
    job: { ...job },
    connection: connection ? { ...connection } : null,
    post: post || {
      id: '6b32cdefa5a772166feec23b',
      slug: 'singh-rashi-2027',
      title: 'Singh Rashi 2027 Horoscope',
      seo: { youtubeDescription: 'Detailed Singh Rashi 2027 predictions.' },
    },
  }
  return {
    state,
    db: {
      collections: {
        'ai-video-jobs': {
          findOneAndUpdate: async () => {
            if (!allowClaim) return null
            if (state.job.facebookVideoId || state.job.facebookPublishStatus === 'publishing') return null
            state.job.facebookPublishStatus = 'publishing'
            state.job.facebookLastError = ''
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

test('buildFacebookVideoDescription reuses blog SEO description, link, and permanent contact details', () => {
  const withBranding = buildFacebookVideoDescription(
    { title: 'Title', showContactBranding: true },
    { slug: 'singh-rashi-2027', seo: { youtubeDescription: 'Guru aur Shani ka mod.' } },
  )
  assert.match(withBranding, /Guru aur Shani ka mod\./)
  assert.match(withBranding, /https:\/\/aheadterra\.com\/blog\/singh-rashi-2027/)
  assert.match(withBranding, /📞 Call: \+91 9336254564/)
  assert.match(withBranding, /💬 WhatsApp: https:\/\/wa\.me\/919336254564/)
  assert.match(withBranding, /🌐 Website: https:\/\/aheadterra\.com/)

  const withoutBranding = buildFacebookVideoDescription(
    { title: 'Title', showContactBranding: false },
    { slug: 'singh-rashi-2027', seo: { youtubeDescription: 'Guru aur Shani ka mod.' } },
  )
  assert.match(withoutBranding, /📞 Call: \+91 9336254564/)
  assert.match(withoutBranding, /💬 WhatsApp: https:\/\/wa\.me\/919336254564/)
  assert.match(withoutBranding, /🌐 Website: https:\/\/aheadterra\.com/)
})

test('publishVideoToFacebookPage succeeds via mocked Graph API, handles token 190, timeout, and never retries uncertain outcomes', async () => {
  let calls = 0
  const ok = await publishVideoToFacebookPage({
    pageId: '656580901136471',
    pageAccessToken: 'fb-page-secret-token-999',
    videoUrl: 'https://media.aheadterra.com/aheadterra/videos/job-1.mp4',
    title: 'Singh Rashi 2027',
    description: 'Description text',
    env: TEST_ENV,
    fetchImpl: async (url, init) => {
      calls += 1
      assert.equal(String(url), 'https://graph-video.facebook.com/v21.0/656580901136471/videos')
      assert.equal(init.method, 'POST')
      assert.equal(init.headers.Authorization, 'Bearer fb-page-secret-token-999')
      assert.match(init.body, /file_url=/)
      return new Response(JSON.stringify({ id: '9876543210' }), { status: 200 })
    },
  })
  assert.equal(calls, 1)
  assert.equal(ok.videoId, '9876543210')
  assert.equal(ok.postUrl, 'https://www.facebook.com/watch/?v=9876543210')

  // Error 190 -> token expired, no token leak
  await assert.rejects(
    () => publishVideoToFacebookPage({
      pageId: '656580901136471',
      pageAccessToken: 'fb-page-secret-token-999',
      videoUrl: 'https://media.aheadterra.com/aheadterra/videos/job-1.mp4',
      env: TEST_ENV,
      fetchImpl: async () => new Response(JSON.stringify({ error: { code: 190, message: 'Invalid OAuth access token' } }), { status: 400 }),
    }),
    (err) => err.code === 'facebook_token_expired' && !err.uncertain && !err.message.includes('fb-page-secret-token-999'),
  )

  // Timeout -> uncertain, exactly 1 attempt (never auto-retry)
  let timeoutCalls = 0
  await assert.rejects(
    () => publishVideoToFacebookPage({
      pageId: '656580901136471',
      pageAccessToken: 'fb-page-secret-token-999',
      videoUrl: 'https://media.aheadterra.com/aheadterra/videos/job-1.mp4',
      env: TEST_ENV,
      fetchImpl: async () => {
        timeoutCalls += 1
        const abortErr = new Error('aborted')
        abortErr.name = 'AbortError'
        throw abortErr
      },
    }),
    (err) => err.code === 'facebook_publish_uncertain' && err.uncertain === true,
  )
  assert.equal(timeoutCalls, 1)
})

test('facebook-publish action succeeds, preserves YouTube/Blog fields, and blocks duplicate, concurrent, unapproved, and disconnected jobs', async () => {
  const baseDeps = (payload, extraServices = {}) => ({
    env: TEST_ENV,
    getPayload: async () => payload,
    services: {
      publishVideoToFacebookPage: async (args) => {
        assert.equal(args.pageId, '656580901136471')
        assert.equal(args.pageAccessToken, 'fb-page-secret-token-999')
        assert.equal(args.videoUrl, 'https://media.aheadterra.com/aheadterra/videos/job-1.mp4')
        assert.match(args.description, /Detailed Singh Rashi 2027 predictions\./)
        return {
          videoId: 'fb-vid-555',
          postUrl: 'https://www.facebook.com/watch/?v=fb-vid-555',
          thumbnailStatus: 'skipped',
          thumbnailWarning: '',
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
    // 1. Success & preserves YouTube / Blog fields
    const okPayload = makePayload({ job: makeJob() })
    const okRes = await handleAiVideoRequest(
      makeRequest({ action: 'facebook-publish', postId: '6b32cdefa5a772166feec23b', jobId: '6b33a95314f5d804ef3de080' }),
      baseDeps(okPayload),
    )
    assert.equal(okRes.status, 200)
    const okJson = await okRes.json()
    assert.equal(okJson.ok, true)
    assert.equal(okJson.job.facebookVideoId, 'fb-vid-555')
    assert.equal(okJson.job.facebookPostUrl, 'https://www.facebook.com/watch/?v=fb-vid-555')
    assert.equal(okJson.job.facebookPublishStatus, 'published')
    assert.equal(okJson.job.youtubeVideoId, 'yt-existing-123')
    assert.equal(okJson.job.sitePublishedVideoId, 'site-vid-1')
    assert.equal(okJson.job.status, 'approved')

    // 2. Duplicate blocked
    const dupPayload = makePayload({ job: makeJob({ facebookVideoId: 'fb-vid-555', facebookPublishStatus: 'published' }) })
    const dupRes = await handleAiVideoRequest(
      makeRequest({ action: 'facebook-publish', postId: '6b32cdefa5a772166feec23b', jobId: '6b33a95314f5d804ef3de080' }),
      baseDeps(dupPayload),
    )
    assert.equal(dupRes.status, 409)
    assert.equal((await dupRes.json()).reason, 'facebook_already_published')

    // 3. Concurrent in-progress blocked (atomic claim returns null)
    const concPayload = makePayload({ job: makeJob(), allowClaim: false })
    const concRes = await handleAiVideoRequest(
      makeRequest({ action: 'facebook-publish', postId: '6b32cdefa5a772166feec23b', jobId: '6b33a95314f5d804ef3de080' }),
      baseDeps(concPayload),
    )
    assert.equal(concRes.status, 409)
    assert.equal((await concRes.json()).reason, 'facebook_publish_in_progress')

    // 4. Unapproved video blocked
    const unappPayload = makePayload({ job: makeJob({ approved: false, status: 'draft' }) })
    const unappRes = await handleAiVideoRequest(
      makeRequest({ action: 'facebook-publish', postId: '6b32cdefa5a772166feec23b', jobId: '6b33a95314f5d804ef3de080' }),
      baseDeps(unappPayload),
    )
    assert.equal(unappRes.status, 409)
    assert.equal((await unappRes.json()).reason, 'approval_required')

    // 5. Disconnected Facebook Page blocked
    const discPayload = makePayload({ job: makeJob(), connection: null })
    const discRes = await handleAiVideoRequest(
      makeRequest({ action: 'facebook-publish', postId: '6b32cdefa5a772166feec23b', jobId: '6b33a95314f5d804ef3de080' }),
      baseDeps(discPayload),
    )
    assert.equal(discRes.status, 409)
    assert.equal((await discRes.json()).reason, 'facebook_not_connected')

    // 6. Uncertain error marks failed, surfaces uncertain=true, never leaks token
    const uncPayload = makePayload({ job: makeJob() })
    const uncRes = await handleAiVideoRequest(
      makeRequest({ action: 'facebook-publish', postId: '6b32cdefa5a772166feec23b', jobId: '6b33a95314f5d804ef3de080' }),
      baseDeps(uncPayload, {
        publishVideoToFacebookPage: async () => {
          throw Object.assign(new Error('Timeout with fb-page-secret-token-999'), {
            code: 'facebook_publish_uncertain',
            uncertain: true,
          })
        },
      }),
    )
    assert.equal(uncRes.status, 409)
    const uncJson = await uncRes.json()
    assert.equal(uncJson.reason, 'facebook_publish_uncertain')
    assert.equal(uncJson.uncertain, true)
    assert.doesNotMatch(uncJson.message, /fb-page-secret-token-999/)
    assert.equal(uncJson.job.facebookPublishStatus, 'uncertain')
  } finally {
    globalThis.fetch = origFetch
  }
})
