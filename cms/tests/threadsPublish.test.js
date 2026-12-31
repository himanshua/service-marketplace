import assert from 'node:assert/strict'
import test from 'node:test'
import { encryptThreadsToken } from '../lib/threadsOAuth.js'
import {
  THREADS_FINAL_PUBLISH_RESERVE_MS,
  THREADS_PUBLISH_BUDGET_MS,
  THREADS_TEXT_LIMIT,
  buildThreadsPostText,
  publishToThreads,
} from '../lib/threadsPublish.js'
import { handleAiVideoRequest } from '../lib/aiVideoHttp.js'

const TEST_ENV = {
  THREADS_APP_ID: 'threads-app-id-test',
  THREADS_APP_SECRET: 'threads-app-secret-test',
  THREADS_OAUTH_REDIRECT_URI: 'https://cms.aheadterra.com/api/cms-auth/threads/callback',
  THREADS_TOKEN_ENCRYPTION_KEY: '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef',
  PAYLOAD_SECRET: 'payload-secret-test',
}
const ADMIN = { id: 'admin-1', email: 'admin@aheadterra.com', role: 'useradmin' }

function makeJob(overrides = {}) {
  return {
    id: '6b33a95314f5d804ef3de080',
    post: '6b32cdefa5a772166feec23b',
    title: 'Mesh Rashi 2027 Horoscope',
    videoFormat: 'short',
    durationSeconds: 60,
    status: 'approved',
    approved: true,
    outputKey: 'aheadterra/videos/job-1.mp4',
    approvedOutputKey: 'aheadterra/videos/job-1.mp4',
    outputUrl: 'https://media.aheadterra.com/aheadterra/videos/job-1.mp4',
    youtubeVideoId: 'yt-1',
    facebookVideoId: 'fb-1',
    instagramMediaId: 'ig-1',
    pinterestPinId: 'pin-1',
    telegramMessageId: 'tg-1',
    linkedinPostUrn: 'urn:li:ugcPost:1',
    xPostId: 'x-1',
    threadsContainerId: '',
    threadsPostId: '',
    threadsPostUrl: '',
    threadsPublishStatus: '',
    threadsPublishedAt: '',
    threadsLastError: '',
    ...overrides,
  }
}

function makeConnection() {
  const enc = encryptThreadsToken('th-secret-access-token', TEST_ENV)
  return {
    id: 'th-conn-1',
    ownerId: ADMIN.id,
    ownerEmail: ADMIN.email,
    threadsUserId: 'th-user-1',
    username: 'aheadterra',
    displayName: 'AheadTerra',
    scopes: 'threads_basic,threads_content_publish',
    accessTokenCiphertext: enc.ciphertext,
    accessTokenIv: enc.iv,
    accessTokenTag: enc.tag,
    tokenIssuedAt: new Date(Date.now() - 3600_000).toISOString(),
    tokenExpiresAt: new Date(Date.now() + 86_400_000).toISOString(),
    connectedAt: new Date().toISOString(),
    verifiedAt: new Date().toISOString(),
    status: 'connected',
    lastError: '',
  }
}

function makePayload({ job, connection = makeConnection(), allowClaim = true }) {
  const state = {
    job: { ...job },
    connection: connection ? { ...connection } : null,
    post: { id: '6b32cdefa5a772166feec23b', slug: 'mesh-rashi-2027', title: 'Mesh Rashi 2027' },
  }
  return {
    state,
    db: {
      collections: {
        'ai-video-jobs': {
          findOneAndUpdate: async () => {
            if (!allowClaim) return null
            if (state.job.threadsPostId || state.job.threadsPublishStatus === 'publishing' || state.job.threadsPublishStatus === 'uncertain') return null
            state.job.threadsPublishStatus = 'publishing'
            state.job.threadsLastError = ''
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
      if (collection === 'threads-connections') return { docs: state.connection ? [{ ...state.connection }] : [] }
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

test('buildThreadsPostText preserves blog link and caps at 500 characters', () => {
  const txt = buildThreadsPostText({ title: 'A'.repeat(700), showContactBranding: true }, { slug: 'mesh-rashi-2027' })
  assert.ok(txt.length <= THREADS_TEXT_LIMIT)
  assert.match(txt, /https:\/\/aheadterra\.com\/blog\/mesh-rashi-2027/)
})

test('publishToThreads supports TEXT, IMAGE, and VIDEO, rejects HTTP URLs, and protects polling timeout & uncertain publish', async () => {
  assert.equal(THREADS_PUBLISH_BUDGET_MS, 210_000)
  assert.equal(THREADS_FINAL_PUBLISH_RESERVE_MS, 30_000)

  // 1. TEXT post skips polling
  const textRes = await publishToThreads({
    threadsUserId: 'th-user-1',
    accessToken: 'th-secret-access-token',
    mediaType: 'TEXT',
    text: 'Hello Threads!',
    env: TEST_ENV,
    fetchImpl: async (url) => {
      const u = String(url)
      if (u.endsWith('/th-user-1/threads')) return new Response(JSON.stringify({ id: 'c-text-1' }), { status: 200 })
      if (u.endsWith('/th-user-1/threads_publish')) return new Response(JSON.stringify({ id: 'post-text-1' }), { status: 200 })
      if (u.includes('/post-text-1')) return new Response(JSON.stringify({ permalink: 'https://www.threads.net/@aheadterra/post/1' }), { status: 200 })
      throw new Error(`Unexpected URL: ${u}`)
    },
  })
  assert.equal(textRes.postId, 'post-text-1')
  assert.equal(textRes.postUrl, 'https://www.threads.net/@aheadterra/post/1')

  // 2. IMAGE post rejects HTTP URL
  await assert.rejects(
    () => publishToThreads({
      threadsUserId: 'th-user-1',
      accessToken: 'th-secret-access-token',
      mediaType: 'IMAGE',
      imageUrl: 'http://insecure.example/pic.jpg',
      env: TEST_ENV,
    }),
    (err) => err.code === 'threads_invalid_image_url' && err.uncertain === false,
  )

  // 3. IMAGE post succeeds with polling
  const imgRes = await publishToThreads({
    threadsUserId: 'th-user-1',
    accessToken: 'th-secret-access-token',
    mediaType: 'IMAGE',
    text: 'Image caption',
    imageUrl: 'https://media.aheadterra.com/pic.jpg',
    env: TEST_ENV,
    initialPollDelayMs: 0,
    sleepImpl: async () => {},
    fetchImpl: async (url) => {
      const u = String(url)
      if (u.endsWith('/th-user-1/threads')) return new Response(JSON.stringify({ id: 'c-img-1' }), { status: 200 })
      if (u.includes('/c-img-1')) return new Response(JSON.stringify({ status: 'FINISHED' }), { status: 200 })
      if (u.endsWith('/th-user-1/threads_publish')) return new Response(JSON.stringify({ id: 'post-img-1' }), { status: 200 })
      return new Response(JSON.stringify({ permalink: 'https://www.threads.net/@aheadterra/post/2' }), { status: 200 })
    },
  })
  assert.equal(imgRes.postId, 'post-img-1')

  // 4. VIDEO polling timeout is NOT uncertain and never calls threads_publish
  let finalPublishCalled = false
  await assert.rejects(
    () => publishToThreads({
      threadsUserId: 'th-user-1',
      accessToken: 'th-secret-access-token',
      mediaType: 'VIDEO',
      videoUrl: 'https://media.aheadterra.com/video.mp4',
      env: TEST_ENV,
      initialPollDelayMs: 0,
      maxPollAttempts: 2,
      pollIntervalMs: 0,
      sleepImpl: async () => {},
      fetchImpl: async (url) => {
        const u = String(url)
        if (u.endsWith('/th-user-1/threads')) return new Response(JSON.stringify({ id: 'c-vid-slow' }), { status: 200 })
        if (u.includes('/c-vid-slow')) return new Response(JSON.stringify({ status: 'IN_PROGRESS' }), { status: 200 })
        if (u.endsWith('/th-user-1/threads_publish')) finalPublishCalled = true
        return new Response('{}', { status: 200 })
      },
    }),
    (err) => err.code === 'threads_processing_timeout' && err.uncertain === false && err.containerId === 'c-vid-slow',
  )
  assert.equal(finalPublishCalled, false)

  // 5. Final publish 5xx MUST be uncertain to prevent duplicate posts
  await assert.rejects(
    () => publishToThreads({
      threadsUserId: 'th-user-1',
      accessToken: 'th-secret-access-token',
      mediaType: 'VIDEO',
      videoUrl: 'https://media.aheadterra.com/video.mp4',
      env: TEST_ENV,
      initialPollDelayMs: 0,
      sleepImpl: async () => {},
      fetchImpl: async (url) => {
        const u = String(url)
        if (u.endsWith('/th-user-1/threads')) return new Response(JSON.stringify({ id: 'c-vid-5xx' }), { status: 200 })
        if (u.includes('/c-vid-5xx')) return new Response(JSON.stringify({ status: 'FINISHED' }), { status: 200 })
        if (u.endsWith('/th-user-1/threads_publish')) return new Response(JSON.stringify({ error: { message: 'boom th-secret-access-token' } }), { status: 500 })
        throw new Error(`Unexpected URL: ${u}`)
      },
    }),
    (err) => err.code === 'threads_publish_uncertain' && err.uncertain === true && err.containerId === 'c-vid-5xx',
  )
})

test('threads-publish action enforces guards, blocks uncertain retries, and preserves all other platform fields', async () => {
  const origFetch = globalThis.fetch
  globalThis.fetch = async () => new Response(JSON.stringify({ user: ADMIN }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  })
  try {
    const baseDeps = (payload, extra = {}) => ({
      env: TEST_ENV,
      getPayload: async () => payload,
      services: {
        publishToThreads: async (args) => {
          assert.equal(args.mediaType, 'VIDEO')
          assert.equal(args.videoUrl, 'https://media.aheadterra.com/aheadterra/videos/job-1.mp4')
          if (args.onContainerCreated) await args.onContainerCreated('c-99')
          return { containerId: 'c-99', postId: 'tp-99', postUrl: 'https://www.threads.net/@aheadterra/post/99' }
        },
        ...extra,
      },
    })

    // Success preserves all existing platform IDs
    const okRes = await handleAiVideoRequest(
      makeRequest({ action: 'threads-publish', postId: '6b32cdefa5a772166feec23b', jobId: '6b33a95314f5d804ef3de080' }),
      baseDeps(makePayload({ job: makeJob() })),
    )
    assert.equal(okRes.status, 200)
    const okJson = await okRes.json()
    assert.equal(okJson.job.threadsPostId, 'tp-99')
    assert.equal(okJson.job.threadsPublishStatus, 'published')
    assert.equal(okJson.job.youtubeVideoId, 'yt-1')
    assert.equal(okJson.job.facebookVideoId, 'fb-1')
    assert.equal(okJson.job.instagramMediaId, 'ig-1')
    assert.equal(okJson.job.pinterestPinId, 'pin-1')
    assert.equal(okJson.job.telegramMessageId, 'tg-1')
    assert.equal(okJson.job.linkedinPostUrn, 'urn:li:ugcPost:1')
    assert.equal(okJson.job.xPostId, 'x-1')

    // Uncertain outcome persists 'uncertain' and blocks subsequent retry
    const uncPayload = makePayload({ job: makeJob() })
    const uncRes = await handleAiVideoRequest(
      makeRequest({ action: 'threads-publish', postId: '6b32cdefa5a772166feec23b', jobId: '6b33a95314f5d804ef3de080' }),
      baseDeps(uncPayload, {
        publishToThreads: async () => {
          throw Object.assign(new Error('Uncertain th-secret-access-token'), {
            code: 'threads_publish_uncertain',
            uncertain: true,
            containerId: 'c-unc-1',
          })
        },
      }),
    )
    assert.equal(uncRes.status, 409)
    const uncJson = await uncRes.json()
    assert.equal(uncJson.job.threadsPublishStatus, 'uncertain')
    assert.equal(uncJson.job.actions.publishToThreads, false)
    assert.doesNotMatch(uncJson.message, /th-secret-access-token/)

    const retryBlocked = await handleAiVideoRequest(
      makeRequest({ action: 'threads-publish', postId: '6b32cdefa5a772166feec23b', jobId: '6b33a95314f5d804ef3de080' }),
      baseDeps(uncPayload),
    )
    assert.equal(retryBlocked.status, 409)
    assert.equal((await retryBlocked.json()).reason, 'threads_publish_uncertain')

    // Long format blocked
    const longRes = await handleAiVideoRequest(
      makeRequest({ action: 'threads-publish', postId: '6b32cdefa5a772166feec23b', jobId: '6b33a95314f5d804ef3de080' }),
      baseDeps(makePayload({ job: makeJob({ videoFormat: 'long' }) })),
    )
    assert.equal(longRes.status, 409)
    assert.equal((await longRes.json()).reason, 'threads_short_required')
  } finally {
    globalThis.fetch = origFetch
  }
})
