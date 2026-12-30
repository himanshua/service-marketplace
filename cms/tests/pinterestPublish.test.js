import assert from 'node:assert/strict'
import { writeFile } from 'node:fs/promises'
import test from 'node:test'
import { encryptPinterestToken } from '../lib/pinterestOAuth.js'
import { buildPinterestPinDescription, publishVideoPinToPinterest } from '../lib/pinterestPublish.js'
import { handleAiVideoRequest } from '../lib/aiVideoHttp.js'

const TEST_ENV = {
  PINTEREST_APP_ID: 'pin-app-id-test',
  PINTEREST_APP_SECRET: 'pin-app-secret-test',
  PINTEREST_OAUTH_REDIRECT_URI: 'https://cms.aheadterra.com/api/cms-auth/pinterest/callback',
  PINTEREST_TOKEN_ENCRYPTION_KEY: 'abcdef0123456789abcdef0123456789abcdef0123456789abcdef0123456789',
  PAYLOAD_SECRET: 'payload-secret-test',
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
    facebookVideoId: '2095139574798243',
    instagramMediaId: 'ig-existing-999',
    sitePublishedVideoId: 'site-vid-1',
    showContactBranding: true,
    pinterestMediaId: '',
    pinterestPinId: '',
    pinterestPinUrl: '',
    pinterestBoardId: '',
    pinterestPublishStatus: '',
    pinterestLastError: '',
    ...overrides,
  }
}

function makeConnection(overrides = {}) {
  const encAccess = encryptPinterestToken('pin-secret-access-token-888', TEST_ENV)
  const encRefresh = encryptPinterestToken('pin-secret-refresh-token-888', TEST_ENV)
  return {
    id: 'pin-conn-1',
    ownerId: ADMIN.id,
    ownerEmail: ADMIN.email,
    pinterestUserId: 'pin-user-101',
    username: 'aheadterra',
    accountType: 'BUSINESS',
    scopes: 'user_accounts:read,boards:read,pins:read,pins:write',
    accessTokenCiphertext: encAccess.ciphertext,
    accessTokenIv: encAccess.iv,
    accessTokenTag: encAccess.tag,
    refreshTokenCiphertext: encRefresh.ciphertext,
    refreshTokenIv: encRefresh.iv,
    refreshTokenTag: encRefresh.tag,
    tokenExpiresAt: new Date(Date.now() + 86_400_000).toISOString(),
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
            if (state.job.pinterestPinId || state.job.pinterestPublishStatus === 'publishing') return null
            state.job.pinterestPublishStatus = 'publishing'
            state.job.pinterestLastError = ''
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
      if (collection === 'pinterest-connections') {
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

test('buildPinterestPinDescription reuses blog metadata, adds optional WhatsApp branding, and caps at 800 chars', () => {
  const desc = buildPinterestPinDescription(
    { title: 'Title', showContactBranding: true },
    { slug: 'singh-rashi-2027', seo: { youtubeDescription: 'Detailed astrology forecast.' } },
  )
  assert.match(desc, /Detailed astrology forecast\./)
  assert.match(desc, /https:\/\/aheadterra\.com\/blog\/singh-rashi-2027/)
  assert.match(desc, /\+91 93362 54564/)

  const longDesc = buildPinterestPinDescription({ title: 'x'.repeat(1200), showContactBranding: false }, null)
  assert.equal(longDesc.length, 800)
})

test('publishVideoPinToPinterest runs full 4-step upload without leaking token to presigned URL, handles failure, timeout, and 401', async () => {
  let pollCount = 0
  let registeredId = ''
  const mp4 = Buffer.from('mock-mp4-binary-data')

  const ok = await publishVideoPinToPinterest({
    accessToken: 'pin-secret-access-token-888',
    boardId: '9988776655',
    videoBuffer: mp4,
    title: 'Singh Rashi 2027',
    description: 'Forecast description',
    link: 'https://aheadterra.com/blog/singh-rashi-2027',
    env: TEST_ENV,
    sleepImpl: async () => {},
    onMediaRegistered: async (id) => { registeredId = id },
    fetchImpl: async (url, init) => {
      const u = String(url)
      if (u.endsWith('/v5/media')) {
        assert.equal(init.headers.Authorization, 'Bearer pin-secret-access-token-888')
        assert.deepEqual(JSON.parse(init.body), { media_type: 'video' })
        return new Response(JSON.stringify({
          media_id: 'media-123',
          upload_url: 'https://pinterest-media-upload.s3.amazonaws.com/',
          upload_parameters: { key: 'uploads/123.mp4', policy: 'pol-abc' },
        }), { status: 201 })
      }
      if (u === 'https://pinterest-media-upload.s3.amazonaws.com/') {
        // Bearer token MUST NOT be sent to presigned S3 upload_url
        assert.equal(init.headers?.Authorization, undefined)
        assert.equal(init.method, 'POST')
        assert.ok(init.body instanceof FormData)
        assert.equal(init.body.get('key'), 'uploads/123.mp4')
        assert.equal(init.body.get('policy'), 'pol-abc')
        assert.ok(init.body.get('file'))
        return new Response(null, { status: 204 })
      }
      if (u.endsWith('/v5/media/media-123')) {
        pollCount += 1
        return new Response(JSON.stringify({ status: pollCount < 2 ? 'processing' : 'succeeded' }), { status: 200 })
      }
      if (u.endsWith('/v5/pins')) {
        assert.equal(init.headers.Authorization, 'Bearer pin-secret-access-token-888')
        const body = JSON.parse(init.body)
        assert.equal(body.board_id, '9988776655')
        assert.equal(body.link, 'https://aheadterra.com/blog/singh-rashi-2027')
        assert.deepEqual(body.media_source, { source_type: 'video_id', media_id: 'media-123' })
        return new Response(JSON.stringify({ id: 'pin-456789' }), { status: 201 })
      }
      throw new Error(`Unexpected URL: ${u}`)
    },
  })
  assert.equal(registeredId, 'media-123')
  assert.equal(pollCount, 2)
  assert.equal(ok.pinId, 'pin-456789')
  assert.equal(ok.pinUrl, 'https://www.pinterest.com/pin/pin-456789/')

  // Non-HTTPS presigned upload_url rejected safely
  await assert.rejects(
    () => publishVideoPinToPinterest({
      accessToken: 'pin-secret-access-token-888',
      boardId: '9988776655',
      videoBuffer: mp4,
      env: TEST_ENV,
      fetchImpl: async () => new Response(JSON.stringify({
        media_id: 'media-bad',
        upload_url: 'http://insecure.example/upload',
        upload_parameters: {},
      }), { status: 201 }),
    }),
    (err) => err.code === 'pinterest_invalid_upload_url' && !err.uncertain,
  )

  // Bounded polling timeout -> uncertain, never auto-retry
  let timeoutPolls = 0
  await assert.rejects(
    () => publishVideoPinToPinterest({
      accessToken: 'pin-secret-access-token-888',
      boardId: '9988776655',
      videoBuffer: mp4,
      env: TEST_ENV,
      maxPollAttempts: 3,
      sleepImpl: async () => {},
      fetchImpl: async (url) => {
        const u = String(url)
        if (u.endsWith('/v5/media')) {
          return new Response(JSON.stringify({
            media_id: 'media-slow',
            upload_url: 'https://pinterest-media-upload.s3.amazonaws.com/',
            upload_parameters: { key: 'k' },
          }), { status: 201 })
        }
        if (u === 'https://pinterest-media-upload.s3.amazonaws.com/') return new Response(null, { status: 204 })
        timeoutPolls += 1
        return new Response(JSON.stringify({ status: 'processing' }), { status: 200 })
      },
    }),
    (err) => err.code === 'pinterest_processing_timeout' && err.uncertain === true && err.mediaId === 'media-slow',
  )
  assert.equal(timeoutPolls, 3)

  // 401 token error redacted
  await assert.rejects(
    () => publishVideoPinToPinterest({
      accessToken: 'pin-secret-access-token-888',
      boardId: '9988776655',
      videoBuffer: mp4,
      env: TEST_ENV,
      fetchImpl: async () => new Response(JSON.stringify({ message: 'Unauthorized pin-secret-access-token-888' }), { status: 401 }),
    }),
    (err) => err.code === 'pinterest_token_expired' && !err.message.includes('pin-secret-access-token-888'),
  )
})

test('pinterest-boards and pinterest-publish actions enforce guards, reuse downloadR2Object, and preserve YT/FB/IG/Blog fields', async () => {
  const baseDeps = (payload, extraServices = {}) => ({
    env: TEST_ENV,
    getPayload: async () => payload,
    services: {
      listPinterestBoards: async (tok) => {
        assert.equal(tok, 'pin-secret-access-token-888')
        return [{ id: 'board-1', name: 'Astrology 2027', description: '', privacy: 'PUBLIC' }]
      },
      downloadR2Object: async (key, outputPath) => {
        assert.equal(key, 'aheadterra/videos/job-1.mp4')
        await writeFile(outputPath, Buffer.from('r2-mp4-bytes'))
      },
      publishVideoPinToPinterest: async (args) => {
        assert.equal(args.boardId, 'board-1')
        assert.equal(args.accessToken, 'pin-secret-access-token-888')
        assert.equal(args.videoBuffer.toString('utf8'), 'r2-mp4-bytes')
        assert.equal(args.link, 'https://aheadterra.com/blog/singh-rashi-2027')
        if (typeof args.onMediaRegistered === 'function') await args.onMediaRegistered('media-99')
        return { mediaId: 'media-99', pinId: 'pin-99', pinUrl: 'https://www.pinterest.com/pin/pin-99/' }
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
    // 1. List boards
    const boardsRes = await handleAiVideoRequest(
      makeRequest({ action: 'pinterest-boards' }),
      baseDeps(makePayload({ job: makeJob() })),
    )
    assert.equal(boardsRes.status, 200)
    assert.deepEqual((await boardsRes.json()).boards, [
      { id: 'board-1', name: 'Astrology 2027', description: '', privacy: 'PUBLIC' },
    ])

    // 2. Successful publish preserves YT/FB/IG/Blog fields
    const okRes = await handleAiVideoRequest(
      makeRequest({ action: 'pinterest-publish', postId: '6b32cdefa5a772166feec23b', jobId: '6b33a95314f5d804ef3de080', boardId: 'board-1' }),
      baseDeps(makePayload({ job: makeJob() })),
    )
    assert.equal(okRes.status, 200)
    const okJson = await okRes.json()
    assert.equal(okJson.ok, true)
    assert.equal(okJson.job.pinterestPinId, 'pin-99')
    assert.equal(okJson.job.pinterestMediaId, 'media-99')
    assert.equal(okJson.job.pinterestPinUrl, 'https://www.pinterest.com/pin/pin-99/')
    assert.equal(okJson.job.pinterestBoardId, 'board-1')
    assert.equal(okJson.job.pinterestPublishStatus, 'published')
    assert.equal(okJson.job.youtubeVideoId, 'yt-existing-123')
    assert.equal(okJson.job.facebookVideoId, '2095139574798243')
    assert.equal(okJson.job.instagramMediaId, 'ig-existing-999')
    assert.equal(okJson.job.sitePublishedVideoId, 'site-vid-1')
    assert.equal(okJson.job.status, 'approved')

    // 3. Missing boardId blocked
    const noBoardRes = await handleAiVideoRequest(
      makeRequest({ action: 'pinterest-publish', postId: '6b32cdefa5a772166feec23b', jobId: '6b33a95314f5d804ef3de080' }),
      baseDeps(makePayload({ job: makeJob() })),
    )
    assert.equal(noBoardRes.status, 400)
    assert.equal((await noBoardRes.json()).reason, 'pinterest_board_required')

    // 4. Unapproved video blocked
    const unappRes = await handleAiVideoRequest(
      makeRequest({ action: 'pinterest-publish', postId: '6b32cdefa5a772166feec23b', jobId: '6b33a95314f5d804ef3de080', boardId: 'board-1' }),
      baseDeps(makePayload({ job: makeJob({ approved: false, status: 'draft' }) })),
    )
    assert.equal(unappRes.status, 409)
    assert.equal((await unappRes.json()).reason, 'approval_required')

    // 5. Duration > 900s blocked
    const longRes = await handleAiVideoRequest(
      makeRequest({ action: 'pinterest-publish', postId: '6b32cdefa5a772166feec23b', jobId: '6b33a95314f5d804ef3de080', boardId: 'board-1' }),
      baseDeps(makePayload({ job: makeJob({ durationSeconds: 1200 }) })),
    )
    assert.equal(longRes.status, 409)
    assert.equal((await longRes.json()).reason, 'pinterest_duration_exceeded')

    // 6. Duplicate blocked
    const dupRes = await handleAiVideoRequest(
      makeRequest({ action: 'pinterest-publish', postId: '6b32cdefa5a772166feec23b', jobId: '6b33a95314f5d804ef3de080', boardId: 'board-1' }),
      baseDeps(makePayload({ job: makeJob({ pinterestPinId: 'pin-99', pinterestPublishStatus: 'published' }) })),
    )
    assert.equal(dupRes.status, 409)
    assert.equal((await dupRes.json()).reason, 'pinterest_already_published')

    // 7. Concurrent claim blocked
    const concRes = await handleAiVideoRequest(
      makeRequest({ action: 'pinterest-publish', postId: '6b32cdefa5a772166feec23b', jobId: '6b33a95314f5d804ef3de080', boardId: 'board-1' }),
      baseDeps(makePayload({ job: makeJob(), allowClaim: false })),
    )
    assert.equal(concRes.status, 409)
    assert.equal((await concRes.json()).reason, 'pinterest_publish_in_progress')

    // 8. Disconnected account blocked
    const discRes = await handleAiVideoRequest(
      makeRequest({ action: 'pinterest-publish', postId: '6b32cdefa5a772166feec23b', jobId: '6b33a95314f5d804ef3de080', boardId: 'board-1' }),
      baseDeps(makePayload({ job: makeJob(), connection: null })),
    )
    assert.equal(discRes.status, 409)
    assert.equal((await discRes.json()).reason, 'pinterest_not_connected')

    // 9. Uncertain failure stores mediaId, marks status 'uncertain', blocks retry, redacts token
    const uncPayload = makePayload({ job: makeJob() })
    const uncRes = await handleAiVideoRequest(
      makeRequest({ action: 'pinterest-publish', postId: '6b32cdefa5a772166feec23b', jobId: '6b33a95314f5d804ef3de080', boardId: 'board-1' }),
      baseDeps(uncPayload, {
        publishVideoPinToPinterest: async () => {
          throw Object.assign(new Error('Timeout with pin-secret-access-token-888'), {
            code: 'pinterest_publish_uncertain',
            uncertain: true,
            mediaId: 'media-unc-77',
          })
        },
      }),
    )
    assert.equal(uncRes.status, 409)
    const uncJson = await uncRes.json()
    assert.equal(uncJson.reason, 'pinterest_publish_uncertain')
    assert.equal(uncJson.uncertain, true)
    assert.equal(uncJson.job.pinterestMediaId, 'media-unc-77')
    assert.equal(uncJson.job.pinterestPublishStatus, 'uncertain')
    assert.equal(uncJson.job.actions.publishToPinterest, false)
    assert.doesNotMatch(uncJson.message, /pin-secret-access-token-888/)

    // Subsequent publish attempt on uncertain job is blocked without calling API again
    let retryCalled = false
    const blockedRetryRes = await handleAiVideoRequest(
      makeRequest({ action: 'pinterest-publish', postId: '6b32cdefa5a772166feec23b', jobId: '6b33a95314f5d804ef3de080', boardId: 'board-1' }),
      baseDeps(uncPayload, {
        publishVideoPinToPinterest: async () => {
          retryCalled = true
          throw new Error('should not be called')
        },
      }),
    )
    assert.equal(blockedRetryRes.status, 409)
    assert.equal((await blockedRetryRes.json()).reason, 'pinterest_publish_uncertain')
    assert.equal(retryCalled, false)

    // 10. Definite failure marks status 'failed' and keeps normal retry allowed
    const defPayload = makePayload({ job: makeJob() })
    const defRes = await handleAiVideoRequest(
      makeRequest({ action: 'pinterest-publish', postId: '6b32cdefa5a772166feec23b', jobId: '6b33a95314f5d804ef3de080', boardId: 'board-1' }),
      baseDeps(defPayload, {
        publishVideoPinToPinterest: async () => {
          throw Object.assign(new Error('Pinterest video processing failed.'), {
            code: 'pinterest_media_failed',
            uncertain: false,
            mediaId: 'media-def-88',
          })
        },
      }),
    )
    assert.equal(defRes.status, 502)
    const defJson = await defRes.json()
    assert.equal(defJson.reason, 'pinterest_media_failed')
    assert.equal(defJson.uncertain, false)
    assert.equal(defJson.job.pinterestMediaId, 'media-def-88')
    assert.equal(defJson.job.pinterestPublishStatus, 'failed')
    assert.equal(defJson.job.actions.publishToPinterest, true)
  } finally {
    globalThis.fetch = origFetch
  }
})
