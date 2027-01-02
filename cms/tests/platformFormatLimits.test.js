import assert from 'node:assert/strict'
import test from 'node:test'
import { handleAiVideoRequest } from '../lib/aiVideoHttp.js'

const ADMIN = { id: 'admin-1', role: 'useradmin', email: 'admin@aheadterra.com' }
const TEST_ENV = {
  FRONTEND_ORIGIN: 'https://aheadterra.com',
  NEXT_PUBLIC_SITE_URL: 'https://aheadterra.com',
  PAYLOAD_PUBLIC_SITE_URL: 'https://cms.aheadterra.com',
}

function makeRequest(body) {
  return new Request('https://cms.aheadterra.com/api/cms-auth/ai-blog-video', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: 'Bearer mock-jwt',
    },
    body: JSON.stringify(body),
  })
}

function makeJob(overrides = {}) {
  return {
    id: '6b33a95314f5d804ef3de080',
    title: 'Format Limit Test Video',
    videoFormat: 'long',
    durationSeconds: 300,
    outputDurationSec: 0,
    status: 'approved',
    approved: true,
    outputKey: 'aheadterra/video/public/test/video.mp4',
    approvedOutputKey: 'aheadterra/video/public/test/video.mp4',
    outputUrl: 'https://media.aheadterra.com/aheadterra/video/public/test/video.mp4',
    facebookVideoId: '',
    facebookPublishStatus: 'idle',
    instagramMediaId: '',
    instagramPublishStatus: 'idle',
    pinterestPinId: '',
    pinterestPublishStatus: 'idle',
    linkedinPostUrn: '',
    linkedinPublishStatus: 'idle',
    threadsPostId: '',
    threadsPublishStatus: 'idle',
    ...overrides,
  }
}

function makePayload(job) {
  return {
    findByID: async ({ collection }) => {
      if (collection === 'ai-video-jobs') return { ...job }
      return null
    },
    find: async () => ({ docs: [], totalDocs: 0 }),
    update: async ({ data }) => ({ ...job, ...data }),
  }
}

test('backend publish handlers enforce platform duration limits using effective duration (outputDurationSec || combinedAudioDurationSec || durationSeconds)', async () => {
  const origFetch = globalThis.fetch
  globalThis.fetch = async () => new Response(JSON.stringify({ user: ADMIN }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  })

  try {
    // Facebook Page: > 1200s blocked (both durationSeconds and outputDuration)
    const fbOver = await handleAiVideoRequest(
      makeRequest({ action: 'facebook-publish', jobId: '6b33a95314f5d804ef3de080' }),
      { env: TEST_ENV, getPayload: async () => makePayload(makeJob({ durationSeconds: 1201 })) },
    )
    assert.equal(fbOver.status, 409)
    assert.equal((await fbOver.json()).reason, 'facebook_duration_exceeded')

    const fbOutputOver = await handleAiVideoRequest(
      makeRequest({ action: 'facebook-publish', jobId: '6b33a95314f5d804ef3de080' }),
      { env: TEST_ENV, getPayload: async () => makePayload(makeJob({ durationSeconds: 900, outputDurationSec: 1205 })) },
    )
    assert.equal(fbOutputOver.status, 409)
    assert.equal((await fbOutputOver.json()).reason, 'facebook_duration_exceeded')

    // Instagram Reels: > 900s blocked (Long <= 900s passes duration guard and reaches connection check)
    const igOver = await handleAiVideoRequest(
      makeRequest({ action: 'instagram-publish', jobId: '6b33a95314f5d804ef3de080' }),
      { env: TEST_ENV, getPayload: async () => makePayload(makeJob({ durationSeconds: 901 })) },
    )
    assert.equal(igOver.status, 409)
    assert.equal((await igOver.json()).reason, 'instagram_duration_exceeded')

    // Pinterest: > 900s blocked via outputDurationSec
    const pinOver = await handleAiVideoRequest(
      makeRequest({ action: 'pinterest-publish', jobId: '6b33a95314f5d804ef3de080', boardId: 'board-1' }),
      { env: TEST_ENV, getPayload: async () => makePayload(makeJob({ durationSeconds: 600, outputDurationSec: 901 })) },
    )
    assert.equal(pinOver.status, 409)
    assert.equal((await pinOver.json()).reason, 'pinterest_duration_exceeded')

    // LinkedIn: > 900s blocked, 900s passes duration guard (reaches linkedin_not_connected)
    const liOver = await handleAiVideoRequest(
      makeRequest({ action: 'linkedin-publish', jobId: '6b33a95314f5d804ef3de080' }),
      { env: TEST_ENV, getPayload: async () => makePayload(makeJob({ durationSeconds: 901 })) },
    )
    assert.equal(liOver.status, 409)
    assert.equal((await liOver.json()).reason, 'linkedin_duration_exceeded')

    const liOk = await handleAiVideoRequest(
      makeRequest({ action: 'linkedin-publish', jobId: '6b33a95314f5d804ef3de080' }),
      { env: TEST_ENV, getPayload: async () => makePayload(makeJob({ durationSeconds: 900 })) },
    )
    assert.equal(liOk.status, 409)
    assert.equal((await liOk.json()).reason, 'linkedin_not_connected')

    // Threads: Long <= 300s is NO LONGER blocked by threads_short_required; > 300s blocked
    const thLongOk = await handleAiVideoRequest(
      makeRequest({ action: 'threads-publish', jobId: '6b33a95314f5d804ef3de080' }),
      { env: TEST_ENV, getPayload: async () => makePayload(makeJob({ videoFormat: 'long', durationSeconds: 300 })) },
    )
    assert.equal(thLongOk.status, 409)
    const thLongOkJson = await thLongOk.json()
    assert.notEqual(thLongOkJson.reason, 'threads_short_required')
    assert.notEqual(thLongOkJson.reason, 'threads_duration_exceeded')
    assert.equal(thLongOkJson.reason, 'threads_not_connected')

    const thOver = await handleAiVideoRequest(
      makeRequest({ action: 'threads-publish', jobId: '6b33a95314f5d804ef3de080' }),
      { env: TEST_ENV, getPayload: async () => makePayload(makeJob({ videoFormat: 'long', durationSeconds: 301 })) },
    )
    assert.equal(thOver.status, 409)
    assert.equal((await thOver.json()).reason, 'threads_duration_exceeded')
  } finally {
    globalThis.fetch = origFetch
  }
})
