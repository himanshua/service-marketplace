import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  buildSrt,
  pollSyncLabsGeneration,
  splitVideoScenes,
  submitSyncLabsGeneration,
  syncLabsOutputExpiry,
  validateSyncLabsDuration,
  validateVideoJobInput,
  videoSpec,
  youtubeUploadConfig,
  youtubeMetadata,
} from '../lib/aiVideo.js'
import { claimJobTransition, handleAiVideoRequest, parseYouTubeVideoId } from '../lib/aiVideoHttp.js'
import { decryptYouTubeToken, encryptYouTubeToken, publicYouTubeStatus, youtubeOAuthConfig } from '../lib/youtubeOAuth.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

test('short and long formats share both supported video modes', () => {
  for (const format of ['short', 'long']) {
    for (const mode of ['full-face-lipsync', 'intro-outro-anime']) {
      const validated = validateVideoJobInput({ videoFormat: format, videoMode: mode, durationSeconds: format === 'short' ? 60 : 600 })
      assert.equal(validated.videoFormat, format)
      assert.equal(validated.videoMode, mode)
    }
  }
  assert.deepEqual(videoSpec('short', 60), {
    aspect: '9:16',
    width: 1080,
    height: 1920,
    defaultDuration: 60,
    min: 45,
    max: 90,
    videoFormat: 'short',
    durationSeconds: 60,
  })
  assert.equal(videoSpec('long', 600).aspect, '16:9')
  assert.equal(videoSpec('long', 600).width, 1920)
})

test('long narrations split into provider-safe scenes without padding', () => {
  const paragraph = Array.from({ length: 300 }, () => 'हिंदी').join(' ')
  const narration = `${paragraph}\n\n${paragraph}\n\n${paragraph}`
  const scenes = splitVideoScenes(narration, videoSpec('long', 600))
  assert.ok(scenes.length >= 2)
  assert.ok(scenes.every((scene) => scene.estimatedDuration <= 150))
  assert.equal(scenes.map((scene) => scene.narration).join('\n\n'), narration)
})

test('Hindi subtitle timestamps are synchronized and bounded', () => {
  const srt = buildSrt([{ part: 'नमस्ते', start: 100, end: 900 }], 2)
  assert.match(srt, /00:00:02,100 --> 00:00:02,900/)
  assert.match(srt, /नमस्ते/)
})

test('YouTube metadata differs safely for Shorts and long videos', () => {
  const short = youtubeMetadata({ videoFormat: 'short', title: 'एक उपयोगी वीडियो', description: 'विवरण', tags: [{ tag: 'हिंदी' }] }, { YOUTUBE_DEFAULT_PRIVACY: 'private' })
  const long = youtubeMetadata({ videoFormat: 'long', title: 'एक विस्तृत वीडियो', description: 'विवरण', tags: [] }, { YOUTUBE_DEFAULT_PRIVACY: 'unlisted' })
  assert.match(short.title, /#Shorts/)
  assert.match(short.description, /#Shorts/)
  assert.equal(short.privacyStatus, 'private')
  assert.equal(long.privacyStatus, 'unlisted')
  assert.doesNotMatch(long.title, /#Shorts/)
})

test('YouTube status is verified only for the exact configured channel', () => {
  const connection = {
    status: 'connected',
    channelId: 'channel-1',
    channelHandle: '@himanshutiwari8855',
    verifiedAt: '2025-01-01T00:00:00.000Z',
  }
  const verified = publicYouTubeStatus(connection, { YOUTUBE_EXPECTED_CHANNEL_HANDLE: '@himanshutiwari8855' })
  assert.equal(verified.connected, true)
  assert.equal(verified.verified, true)
  assert.equal(verified.hasConnection, true)
  const wrongChannel = publicYouTubeStatus({ ...connection, channelHandle: '@someone-else' }, {
    YOUTUBE_EXPECTED_CHANNEL_HANDLE: '@himanshutiwari8855',
  })
  assert.equal(wrongChannel.connected, true)
  assert.equal(wrongChannel.verified, false)
})

test('YouTube credentials are encrypted and supported video URLs normalize without exposing tokens', () => {
  const env = { YOUTUBE_TOKEN_ENCRYPTION_KEY: Buffer.alloc(32, 7).toString('base64') }
  const encrypted = encryptYouTubeToken('refresh-token-value', env)
  assert.equal(decryptYouTubeToken({
    refreshTokenCiphertext: encrypted.ciphertext,
    refreshTokenIv: encrypted.iv,
    refreshTokenTag: encrypted.tag,
  }, env), 'refresh-token-value')
  assert.equal(parseYouTubeVideoId('https://youtu.be/AbCdEf123_-'), 'AbCdEf123_-')
  assert.equal(parseYouTubeVideoId('https://www.youtube.com/watch?v=AbCdEf123_-'), 'AbCdEf123_-')
  assert.equal(parseYouTubeVideoId('https://www.youtube.com/shorts/AbCdEf123_-'), 'AbCdEf123_-')
  assert.equal(parseYouTubeVideoId('https://example.com/video/AbCdEf123_-'), '')
})

test('YouTube upload resolves new OAuth variables with legacy fallback', () => {
  assert.deepEqual(youtubeOAuthConfig({
    GOOGLE_CLIENT_ID: 'legacy-client-id',
    GOOGLE_CLIENT_SECRET: 'legacy-client-secret',
    YOUTUBE_OAUTH_REDIRECT_URI: 'https://cms.aheadterra.com/api/cms-auth/youtube/callback',
  }), {
    clientId: 'legacy-client-id',
    clientSecret: 'legacy-client-secret',
    redirectUri: 'https://cms.aheadterra.com/api/cms-auth/youtube/callback',
  })
  const current = youtubeUploadConfig({
    YOUTUBE_GOOGLE_CLIENT_ID: 'youtube-client-id',
    YOUTUBE_GOOGLE_CLIENT_SECRET: 'youtube-client-secret',
    YOUTUBE_REFRESH_TOKEN: 'youtube-refresh-token',
    GOOGLE_CLIENT_ID: 'legacy-client-id',
  })
  assert.deepEqual(current, {
    clientId: 'youtube-client-id',
    clientSecret: 'youtube-client-secret',
    refreshToken: 'youtube-refresh-token',
  })
  assert.deepEqual(youtubeUploadConfig({
    GOOGLE_CLIENT_ID: 'legacy-client-id',
    GOOGLE_CLIENT_SECRET: 'legacy-client-secret',
    GOOGLE_REFRESH_TOKEN: 'legacy-refresh-token',
  }), {
    clientId: 'legacy-client-id',
    clientSecret: 'legacy-client-secret',
    refreshToken: 'legacy-refresh-token',
  })
})

test('video job source is registered and supports fallback, approval and upload history', () => {
  const config = fs.readFileSync(path.join(__dirname, '../payload.config.ts'), 'utf8')
  const collection = fs.readFileSync(path.join(__dirname, '../collections/AiVideoJobs.ts'), 'utf8')
  const posts = fs.readFileSync(path.join(__dirname, '../collections/Posts.ts'), 'utf8')
  const service = fs.readFileSync(path.join(__dirname, '../lib/aiVideo.js'), 'utf8')
  const http = fs.readFileSync(path.join(__dirname, '../lib/aiVideoHttp.js'), 'utf8')
  assert.match(config, /AiVideoJobs/)
  assert.match(collection, /full-face-lipsync/)
  assert.match(collection, /intro-outro-anime/)
  assert.match(collection, /youtubeVideoId/)
  assert.match(collection, /sitePublishedAt/)
  assert.match(collection, /approvedOutputKey/)
  assert.match(posts, /name: 'videos'/)
  assert.match(config, /VideoAssets/)
  assert.match(config, /YouTubeConnections/)
  assert.match(http, /publish-to-blog/)
  assert.match(service, /discoverSadTalkerEndpoint/)
  assert.match(service, /view_api/)
  assert.match(service, /submitSyncLabsGeneration/)
  assert.match(service, /pollSyncLabsGeneration/)
  assert.match(collection, /providerGenerationId/)
  assert.match(collection, /providerIdempotencyKey/)
  assert.match(collection, /providerResultExpiresAt/)
  assert.doesNotMatch(http, /provider = `anime-fallback:/)
  assert.match(http, /reason: job\.videoMode === 'full-face-lipsync' \? 'lip_sync_failed'/)
  assert.match(http, /action === 'use-anime-fallback'/)
  assert.match(http, /status: job\.videoMode === 'full-face-lipsync' \? 'lip-sync-failed' : 'failed'/)
  assert.match(http, /videoMode: 'intro-outro-anime'/)
  assert.match(http, /approval_required/)
  assert.match(service, /GetObjectCommand/)
  assert.match(http, /downloadR2Object\(job\.scenes\[index\]\.videoKey, local, env\)/)
  assert.doesNotMatch(http, /downloadUrl\(`https:\/\/media\.aheadterra\.com\/\$\{job\.scenes\[index\]\.videoKey\}`/)
  const next = fs.readFileSync(path.join(__dirname, '../next.config.mjs'), 'utf8')
  assert.match(next, /serverExternalPackages/)
  assert.match(next, /['"]ws['"]/)
  assert.match(next, /outputFileTracingIncludes/)
  assert.match(next, /ffmpeg-static/)
})

test('video job API rejects missing administrator authentication', async () => {
  const originalFetch = global.fetch
  global.fetch = async () => new Response('{}', { status: 401 })
  try {
    const response = await handleAiVideoRequest(new Request('https://cms.test/api/cms-auth/ai-blog-video', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'list', postId: '' }),
    }), { getPayload: async () => { throw new Error('must not load Payload') } })
    assert.equal(response.status, 403)
    assert.equal((await response.json()).reason, 'useradmin_required')
  } finally {
    global.fetch = originalFetch
  }
})

function legacyRecoveryFixture(overrides = {}) {
  const jobId = '6b283264cbb947e28563e142'
  const postId = '6b280491d691564ccb7d253c'
  const outputKey = 'aheadterra/video/public/b7f325fb-13d1-4d3b-bf75-08c1b633b8ee/video.mp4'
  const job = {
    _id: jobId,
    id: jobId,
    post: postId,
    title: 'Aries finalized video',
    status: 'uploading',
    approved: true,
    approvedAt: '2026-12-21T20:54:18.355Z',
    approvedById: '68f3f7188fb9782356d038f6',
    outputKey,
    outputUrl: `https://media.aheadterra.com/${outputKey}`,
    subtitleKey: 'aheadterra/video/public/dfbffe4e-644d-4bda-9fc8-b99dad3db70b/captions.hi.srt',
    thumbnailKey: 'aheadterra/video/public/154df5bc-fe02-44ec-9d38-ce3f264e4703/thumbnail.jpg',
    thumbnailUrl: 'https://media.aheadterra.com/aheadterra/video/public/154df5bc-fe02-44ec-9d38-ce3f264e4703/thumbnail.jpg',
    videoFormat: 'short',
    videoMode: 'full-face-lipsync',
    durationSeconds: 60,
    scenes: [{
      order: 0,
      heading: 'मुख्य भाग',
      narration: 'नमस्ते',
      estimatedDuration: 73,
      status: 'rendered',
      audioKey: 'aheadterra/video/public/a35019d3-de8e-48d7-9f6a-af2ab6458cb4/scene-0.mp3',
      subtitleKey: 'aheadterra/video/public/c39a0b85-ac99-411f-91b5-80fdd60eb393/scene-0.srt',
      videoKey: 'aheadterra/video/public/c45ea9d7-b112-4380-80a9-6b7644b96013/scene-0.mp4',
      error: '',
    }],
    ...overrides,
  }
  const post = {
    _id: postId,
    id: postId,
    title: 'Aries post',
    status: 'published',
    videos: [],
    videoEmbeds: [],
  }
  const atomicCalls = []
  let claimed = true
  const payload = {
    findByID: async ({ collection, id }) => collection === 'posts'
      ? structuredClone(post)
      : collection === 'ai-video-jobs' && id === jobId ? structuredClone(job) : null,
    db: {
      collections: {
        'ai-video-jobs': {
          findOneAndUpdate: async (filter, update, options) => {
            atomicCalls.push({ filter, update, options })
            if (!claimed) return null
            claimed = false
            Object.assign(job, update.$set)
            const lean = structuredClone(job)
            delete lean.id
            return lean
          },
        },
      },
    },
  }
  return { job, post, payload, atomicCalls, setClaimed: (value) => { claimed = value } }
}

function legacyRecoveryRequest(jobId = '6b283264cbb947e28563e142') {
  return new Request('https://cms.test/api/cms-auth/ai-blog-video', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer test-token' },
    body: JSON.stringify({
      action: 'recover-legacy-finalized',
      jobId,
      postId: '6b280491d691564ccb7d253c',
      videoFormat: 'short',
      videoMode: 'full-face-lipsync',
      durationSeconds: 60,
    }),
  })
}

function legacyRecoveryServices(contentTypeOverrides = {}) {
  return {
    headR2Object: async (key) => ({
      key,
      contentLength: 1024,
      contentType: contentTypeOverrides[key]
        || (key.endsWith('.mp4') ? 'video/mp4' : key.endsWith('.srt') ? 'application/x-subrip' : 'image/jpeg'),
    }),
  }
}

test('legacy finalized recovery is atomic and preserves all media keys', async () => {
  const originalFetch = global.fetch
  global.fetch = authorizedVideoFetch()
  try {
    const { job, post, payload, atomicCalls } = legacyRecoveryFixture()
    const before = structuredClone(job)
    const response = await handleAiVideoRequest(legacyRecoveryRequest(), {
      getPayload: async () => payload,
      env: {},
      services: legacyRecoveryServices(),
    })
    assert.equal(response.status, 200)
    const body = await response.json()
    assert.equal(body.recovered, true)
    assert.equal(body.job.id, '6b283264cbb947e28563e142')
    assert.equal(body.job.status, 'preview-ready')
    assert.equal(body.job.approved, false)
    assert.equal(job.outputKey, before.outputKey)
    assert.equal(job.outputUrl, before.outputUrl)
    assert.equal(job.subtitleKey, before.subtitleKey)
    assert.equal(job.thumbnailKey, before.thumbnailKey)
    assert.deepEqual(job.scenes, before.scenes)
    assert.deepEqual(post.videos, [])
    assert.equal(atomicCalls.length, 1)
    assert.equal(atomicCalls[0].filter.status, 'uploading')
    assert.equal(atomicCalls[0].update.$set.status, 'preview-ready')
    assert.equal(atomicCalls[0].update.$set.approved, false)
    assert.equal(atomicCalls[0].update.$set.outputKey, undefined)
  } finally {
    global.fetch = originalFetch
  }
})

test('legacy finalized recovery fails closed for wrong job, changed artifacts and lost CAS', async () => {
  const originalFetch = global.fetch
  global.fetch = authorizedVideoFetch()
  try {
    const wrongJob = await handleAiVideoRequest(legacyRecoveryRequest('507f1f77bcf86cd799439099'), {
      getPayload: async () => ({
        findByID: async () => { throw new Error('must not load other job') },
      }),
      env: {},
      services: legacyRecoveryServices(),
    })
    assert.equal(wrongJob.status, 403)
    assert.equal((await wrongJob.json()).reason, 'recovery_job_not_allowed')

    const changed = legacyRecoveryFixture({ outputKey: 'aheadterra/video/public/changed/video.mp4' })
    const artifactFailure = await handleAiVideoRequest(legacyRecoveryRequest(), {
      getPayload: async () => changed.payload,
      env: {},
      services: legacyRecoveryServices(),
    })
    assert.equal(artifactFailure.status, 409)
    assert.equal((await artifactFailure.json()).reason, 'recovery_artifact_mismatch')
    assert.equal(changed.atomicCalls.length, 0)

    const invalidR2 = legacyRecoveryFixture()
    const badR2Response = await handleAiVideoRequest(legacyRecoveryRequest(), {
      getPayload: async () => invalidR2.payload,
      env: {},
      services: legacyRecoveryServices({
        'aheadterra/video/public/b7f325fb-13d1-4d3b-bf75-08c1b633b8ee/video.mp4': 'text/plain',
      }),
    })
    assert.equal(badR2Response.status, 409)
    assert.equal((await badR2Response.json()).reason, 'recovery_r2_verification_failed')
    assert.equal(invalidR2.atomicCalls.length, 0)

    const lost = legacyRecoveryFixture()
    lost.setClaimed(false)
    const lostResponse = await handleAiVideoRequest(legacyRecoveryRequest(), {
      getPayload: async () => lost.payload,
      env: {},
      services: legacyRecoveryServices(),
    })
    assert.equal(lostResponse.status, 409)
    assert.equal((await lostResponse.json()).reason, 'recovery_compare_and_set_failed')
  } finally {
    global.fetch = originalFetch
  }
})

test('video generation and upload actions reject busy or unapprovable jobs without provider calls', async () => {
  const originalFetch = global.fetch
  global.fetch = authorizedVideoFetch()
  const id = '507f1f77bcf86cd799439099'
  const job = {
    id,
    post: '507f1f77bcf86cd799439030',
    title: 'Busy job',
    script: 'Existing script',
    scenes: [{ order: 0, heading: 'Scene', narration: 'नमस्ते', status: 'rendered' }],
    status: 'uploading',
    approved: true,
    outputKey: 'aheadterra/video/public/busy/video.mp4',
    approvedOutputKey: 'aheadterra/video/public/busy/video.mp4',
    outputUrl: 'https://media.aheadterra.com/aheadterra/video/public/busy/video.mp4',
  }
  const payload = { findByID: async () => structuredClone(job) }
  const request = (action) => handleAiVideoRequest(new Request('https://cms.test/api/cms-auth/ai-blog-video', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer test-token' },
    body: JSON.stringify({
      action,
      jobId: id,
      postId: job.post,
      videoFormat: 'short',
      videoMode: 'full-face-lipsync',
      durationSeconds: 60,
      sceneIndex: 0,
      script: 'Existing script with enough Hindi narration.',
    }),
  }), { getPayload: async () => payload, env: {} })
  try {
    for (const action of ['script', 'save-script', 'render-scene']) {
      const response = await request(action)
      assert.equal(response.status, 400)
      const body = await response.json()
      assert.equal(body.reason, 'youtube_upload_in_progress', `${action}: ${JSON.stringify(body)}`)
    }
    const upload = await request('upload')
    assert.equal(upload.status, 409)
    assert.equal((await upload.json()).reason, 'youtube_upload_in_progress')

    const preview = structuredClone(job)
    preview.status = 'preview-ready'
    preview.approved = false
    preview.approvedOutputKey = ''
    preview.outputKey = ''
    payload.findByID = async () => structuredClone(preview)
    const approve = await request('approve')
    assert.equal(approve.status, 409)
    assert.equal((await approve.json()).reason, 'preview_required')
  } finally {
    global.fetch = originalFetch
  }
})

test('video operation claims use compare-and-set transitions for duplicate request protection', async () => {
  let claimed = false
  const calls = []
  const payload = {
    db: {
      collections: {
        'ai-video-jobs': {
          findOneAndUpdate: async (filter, update, options) => {
            calls.push({ filter, update, options })
            if (claimed) return null
            claimed = true
            return { id: '507f1f77bcf86cd799439099', status: 'uploading' }
          },
        },
      },
    },
  }
  const filter = { status: { $ne: 'uploading' }, approved: true }
  const first = await claimJobTransition(payload, { id: '507f1f77bcf86cd799439099' }, filter, { status: 'uploading' })
  const duplicate = await claimJobTransition(payload, { id: '507f1f77bcf86cd799439099' }, filter, { status: 'uploading' })
  assert.equal(first.status, 'uploading')
  assert.equal(duplicate, null)
  assert.deepEqual(calls[0].filter.status, { $ne: 'uploading' })
  assert.equal(calls[0].options.lean, true)
})

test('personal avatar settings save, reopen and remove without changing video jobs', async () => {
  const originalFetch = global.fetch
  const avatar = {
    id: '507f1f77bcf86cd799439011',
    url: 'https://media.aheadterra.com/avatar.jpg',
    _objectKey: 'avatar-object',
    thumbnailURL: 'https://media.aheadterra.com/avatar-thumbnail.jpg',
    filename: 'avatar.jpg',
    sizes: { thumbnail: { filename: 'avatar-400x300.jpg' } },
    altText: 'My Personal Avatar',
    mimeType: 'image/jpeg',
    siteKey: 'vlog',
    uploadedById: 'admin-1',
  }
  let setting = null
  const payload = {
    findByID: async ({ collection }) => {
      assert.equal(collection, 'public-media')
      return avatar
    },
    find: async () => ({ docs: setting ? [setting] : [] }),
    create: async ({ data }) => {
      setting = { id: '507f1f77bcf86cd799439012', ...data, personalAvatar: avatar }
      return setting
    },
    update: async ({ data }) => {
      setting = { ...setting, ...data, personalAvatar: data.personalAvatar ? avatar : null }
      return setting
    },
  }
  global.fetch = async () => new Response(JSON.stringify({
    user: { id: 'admin-1', email: 'admin@aheadterra.com', role: 'useradmin' },
  }), { status: 200, headers: { 'Content-Type': 'application/json' } })
  const request = (action, avatarId = '') => handleAiVideoRequest(new Request('https://cms.test/api/cms-auth/ai-blog-video', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer test-token' },
    body: JSON.stringify({ action, avatarId }),
  }), { getPayload: async () => payload })
  try {
    const saved = await request('save-personal-avatar', avatar.id)
    assert.equal(saved.status, 200)
    assert.equal((await saved.json()).settings.personalAvatar.id, avatar.id)

    const reopened = await request('vlog-settings')
    const reopenedAvatar = (await reopened.json()).settings.personalAvatar
    assert.equal(reopenedAvatar.url, 'https://media.aheadterra.com/aheadterra/media/public/avatar-object/avatar.jpg')
    assert.equal(reopenedAvatar.thumbnailUrl, 'https://media.aheadterra.com/aheadterra/media/public/avatar-object/avatar-400x300.jpg')

    const removed = await request('save-personal-avatar')
    assert.equal((await removed.json()).settings.personalAvatar, null)
  } finally {
    global.fetch = originalFetch
  }
})

function blogPublishFixture() {
  const post = {
    _id: '507f1f77bcf86cd799439030',
    id: '507f1f77bcf86cd799439030',
    siteKey: 'aheadterra',
    status: 'published',
    publishedAt: '2025-01-01T00:00:00.000Z',
    title: 'Associated post',
    featuredImage: '507f1f77bcf86cd799439029',
    videos: [],
  }
  const jobs = new Map()
  const videoAssets = new Map()
  const createdPosts = []
  const model = {
    findOneAndUpdate: async (filter, update) => {
      const duplicate = post.videos.some((video) => video.jobId === filter['videos.jobId']?.$ne)
      if (duplicate) return null
      post.videos.push(update.$push.videos)
      return structuredClone(post)
    },
    findOne: (filter) => ({
      lean: async () => post.videos.some((video) => video.jobId === filter['videos.jobId'])
        ? structuredClone(post)
        : null,
    }),
  }
  const payload = {
    db: { collections: { posts: model } },
    findByID: async ({ collection, id }) => {
      if (collection === 'posts') return structuredClone(post)
      return jobs.get(String(id))
    },
    update: async ({ collection, id, data }) => {
      if (collection === 'ai-video-jobs') {
        const job = jobs.get(String(id))
        Object.assign(job, data)
        return job
      }
      if (collection === 'video-assets') {
        const asset = videoAssets.get(String(id))
        Object.assign(asset, data)
        return asset
      }
      throw new Error(`Unexpected update for ${collection}`)
    },
    find: async ({ collection, where }) => {
      if (collection === 'video-assets') {
        const key = where?.assetKey?.equals
        return { docs: [...videoAssets.values()].filter((asset) => asset.assetKey === key) }
      }
      if (collection === 'posts') {
        if (where?.independentVideoAsset?.equals) {
          const found = [...videoAssets.values()].find((asset) => asset.id === where.independentVideoAsset.equals)
          return { docs: found?.independentPost ? [{ id: found.independentPost, status: 'draft' }] : [] }
        }
        return { docs: [] }
      }
      return { docs: [] }
    },
    create: async ({ collection, data }) => {
      if (collection === 'video-assets') {
        const asset = { id: `asset-${videoAssets.size + 1}`, ...data }
        videoAssets.set(String(asset.id), asset)
        return asset
      }
      if (collection === 'posts') {
        const created = {
          id: `draft-${videoAssets.size + 1}`,
          status: 'draft',
          slug: data.slug,
          title: data.title,
          ...data,
        }
        createdPosts.push(created)
        return created
      }
      throw new Error(`Unexpected create for ${collection}`)
    },
  }
  return { post, jobs, payload, videoAssets, createdPosts }
}

function publishRequest(jobId, postId = '507f1f77bcf86cd799439030') {
  return new Request('https://cms.test/api/cms-auth/ai-blog-video', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer test-token' },
    body: JSON.stringify({
      action: 'publish-to-blog',
      jobId,
      postId,
      videoFormat: 'short',
      videoMode: 'full-face-lipsync',
      durationSeconds: 60,
    }),
  })
}

test('approved videos append to the correct published Blog Post without overwriting prior videos', async () => {
  const originalFetch = global.fetch
  global.fetch = authorizedVideoFetch()
  try {
    const { post, jobs, payload } = blogPublishFixture()
    for (const [id, title] of [
      ['507f1f77bcf86cd799439031', 'First video'],
      ['507f1f77bcf86cd799439032', 'Second video'],
    ]) {
      jobs.set(id, {
        id,
        post: post.id,
        title,
        status: 'approved',
        approved: true,
        approvedOutputKey: `aheadterra/video/public/${id}/video.mp4`,
        videoFormat: 'short',
        videoMode: 'full-face-lipsync',
        durationSeconds: 60,
        outputKey: `aheadterra/video/public/${id}/video.mp4`,
        outputUrl: `https://media.aheadterra.com/aheadterra/video/public/${id}/video.mp4`,
        thumbnailUrl: `https://media.aheadterra.com/aheadterra/video/public/${id}/thumbnail.jpg`,
      })
      const response = await handleAiVideoRequest(publishRequest(id), {
        getPayload: async () => payload,
        env: {},
      })
      assert.equal(response.status, 200)
      const body = await response.json()
      assert.equal(body.job.sitePublishedPostId, post.id)
      assert.equal(body.video.jobId, id)
    }
    assert.equal(post.videos.length, 2)
    assert.equal(new Set(post.videos.map((video) => video.videoId)).size, 2)
    assert.deepEqual(post.videos.map((video) => video.title), ['First video', 'Second video'])
    const republished = await handleAiVideoRequest(publishRequest('507f1f77bcf86cd799439031'), {
      getPayload: async () => payload,
      env: {},
    })
    assert.equal(republished.status, 200)
    assert.equal(post.videos.length, 2)
  } finally {
    global.fetch = originalFetch
  }
})

test('Blog publication requires approval and ignores a mismatched request post ID', async () => {
  const originalFetch = global.fetch
  global.fetch = authorizedVideoFetch()
  try {
    const { post, jobs, payload } = blogPublishFixture()
    const id = '507f1f77bcf86cd799439033'
    jobs.set(id, {
      id,
      post: post.id,
      title: 'Unapproved video',
      status: 'preview-ready',
      approved: false,
      approvedOutputKey: null,
      outputUrl: 'https://media.aheadterra.com/aheadterra/video/public/video.mp4',
      outputKey: 'aheadterra/video/public/video.mp4',
    })
    const denied = await handleAiVideoRequest(publishRequest(id), {
      getPayload: async () => payload,
      env: {},
    })
    assert.equal(denied.status, 400)
    assert.equal((await denied.json()).reason, 'approval_required')
    assert.equal(post.videos.length, 0)

    jobs.get(id).approved = true
    jobs.get(id).approvedOutputKey = jobs.get(id).outputKey
    jobs.get(id).status = 'approved'
    const wrongPostBody = await handleAiVideoRequest(publishRequest(id, '507f1f77bcf86cd799439099'), {
      getPayload: async () => payload,
      env: {},
    })
    assert.equal(wrongPostBody.status, 200)
    assert.equal(post.videos.length, 1)
    assert.equal(post.videos.at(-1).jobId, id)
  } finally {
    global.fetch = originalFetch
  }
})

test('Blog publication rejects stale approval after output replacement', async () => {
  const originalFetch = global.fetch
  global.fetch = authorizedVideoFetch()
  try {
    const { post, jobs, payload } = blogPublishFixture()
    const id = '507f1f77bcf86cd799439034'
    jobs.set(id, {
      id,
      post: post.id,
      title: 'Regenerated video',
      status: 'approved',
      approved: true,
      approvedOutputKey: 'aheadterra/video/public/old/video.mp4',
      outputKey: 'aheadterra/video/public/new/video.mp4',
      outputUrl: 'https://media.aheadterra.com/aheadterra/video/public/new/video.mp4',
    })
    const response = await handleAiVideoRequest(publishRequest(id), {
      getPayload: async () => payload,
      env: {},
    })
    assert.equal(response.status, 400)
    assert.equal((await response.json()).reason, 'approval_required')
    assert.equal(post.videos.length, 0)
  } finally {
    global.fetch = originalFetch
  }
})

test('approved jobs can attach one existing YouTube URL without uploading', async () => {
  const originalFetch = global.fetch
  global.fetch = authorizedVideoFetch()
  try {
    const { post, jobs, payload } = blogPublishFixture()
    const id = '507f1f77bcf86cd799439036'
    jobs.set(id, {
      id,
      post: post.id,
      title: 'Existing YouTube video',
      status: 'approved',
      approved: true,
      approvedOutputKey: 'aheadterra/video/public/existing/video.mp4',
      outputKey: 'aheadterra/video/public/existing/video.mp4',
      outputUrl: 'https://media.aheadterra.com/aheadterra/video/public/existing/video.mp4',
    })
    const request = (youtubeUrl) => new Request('https://cms.test/api/cms-auth/ai-blog-video', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer test-token' },
      body: JSON.stringify({
        action: 'set-youtube-url',
        jobId: id,
        postId: post.id,
        youtubeUrl,
        videoFormat: 'short',
        videoMode: 'full-face-lipsync',
        durationSeconds: 60,
      }),
    })
    const saved = await handleAiVideoRequest(request('https://www.youtube.com/watch?v=AbCdEf123_-'), {
      getPayload: async () => payload,
      env: {},
    })
    assert.equal(saved.status, 200)
    assert.equal((await saved.json()).job.youtubeVideoId, 'AbCdEf123_-')
    const duplicate = await handleAiVideoRequest(request('https://youtu.be/ZyXwVu987_-'), {
      getPayload: async () => payload,
      env: {},
    })
    assert.equal(duplicate.status, 409)
    assert.equal((await duplicate.json()).reason, 'youtube_video_already_set')
  } finally {
    global.fetch = originalFetch
  }
})

test('approved jobs materialize one reusable Video Library asset and one independent draft Post', async () => {
  const originalFetch = global.fetch
  global.fetch = authorizedVideoFetch()
  try {
    const { post, jobs, payload, videoAssets, createdPosts } = blogPublishFixture()
    const id = '507f1f77bcf86cd799439035'
    jobs.set(id, {
      id,
      post: post.id,
      title: 'Independent video post',
      description: 'A persistent video asset.',
      language: 'en',
      status: 'approved',
      approved: true,
      approvedOutputKey: 'aheadterra/video/public/library/video.mp4',
      outputKey: 'aheadterra/video/public/library/video.mp4',
      outputUrl: 'https://media.aheadterra.com/aheadterra/video/public/library/video.mp4',
      thumbnailUrl: 'https://media.aheadterra.com/aheadterra/video/public/library/thumb.jpg',
      durationSeconds: 60,
      videoFormat: 'short',
      scenes: [{
        visualMedia: {
          id: '507f1f77bcf86cd799439037',
          mimeType: 'image/jpeg',
        },
      }],
    })
    const saveRequest = () => new Request('https://cms.test/api/cms-auth/ai-blog-video', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer test-token' },
      body: JSON.stringify({
        action: 'save-video-to-library',
        jobId: id,
        postId: post.id,
        videoFormat: 'short',
        videoMode: 'full-face-lipsync',
        durationSeconds: 60,
      }),
    })
    const saved = await handleAiVideoRequest(saveRequest(), { getPayload: async () => payload, env: {} })
    assert.equal(saved.status, 200)
    assert.equal(videoAssets.size, 1)
    const firstAsset = [...videoAssets.values()][0]
    const savedAgain = await handleAiVideoRequest(saveRequest(), { getPayload: async () => payload, env: {} })
    assert.equal(savedAgain.status, 200)
    assert.equal(videoAssets.size, 1)

    const created = await handleAiVideoRequest(new Request('https://cms.test/api/cms-auth/ai-blog-video', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer test-token' },
      body: JSON.stringify({
        action: 'create-video-post',
        jobId: id,
        postId: post.id,
        videoFormat: 'short',
        videoMode: 'full-face-lipsync',
        durationSeconds: 60,
      }),
    }), { getPayload: async () => payload, env: {} })
    assert.equal(created.status, 201)
    const body = await created.json()
    assert.equal(body.post.status, 'draft')
    assert.equal(body.asset.independentPost, body.post.id)
    assert.match(body.post.slug, /independent-video-post-video/)
    assert.equal(firstAsset.sourcePost, post.id)
    assert.equal(createdPosts[0].featuredImage, post.featuredImage)
  } finally {
    global.fetch = originalFetch
  }
})

test('approved postless jobs create a new draft Post using scene image and authenticated author', async () => {
  const originalFetch = global.fetch
  global.fetch = authorizedVideoFetch()
  try {
    const { jobs, payload, videoAssets, createdPosts } = blogPublishFixture()
    const id = '507f1f77bcf86cd799439038'
    jobs.set(id, {
      id,
      post: null,
      title: 'Standalone Aries video',
      description: 'A standalone video post.',
      language: 'hi',
      status: 'approved',
      approved: true,
      approvedOutputKey: 'aheadterra/video/public/standalone/video.mp4',
      outputKey: 'aheadterra/video/public/standalone/video.mp4',
      outputUrl: 'https://media.aheadterra.com/aheadterra/video/public/standalone/video.mp4',
      durationSeconds: 60,
      videoFormat: 'short',
      scenes: [{
        visualMedia: {
          id: '507f1f77bcf86cd799439039',
          mimeType: 'image/jpeg',
        },
      }],
    })
    const response = await handleAiVideoRequest(new Request('https://cms.test/api/cms-auth/ai-blog-video', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer test-token' },
      body: JSON.stringify({
        action: 'create-video-post',
        jobId: id,
        postId: '',
        videoFormat: 'short',
        videoMode: 'face-free-scenes',
        durationSeconds: 60,
      }),
    }), { getPayload: async () => payload, env: {} })

    assert.equal(response.status, 201)
    const body = await response.json()
    const createdPost = createdPosts[0]
    const asset = [...videoAssets.values()][0]
    assert.equal(body.post.status, 'draft')
    assert.equal(asset.sourcePost, undefined)
    assert.equal(createdPost.featuredImage, '507f1f77bcf86cd799439039')
    assert.equal(createdPost.title, 'Standalone Aries video')
    assert.equal(createdPost.language, 'hi')
    assert.equal(createdPost.author.displayName, 'admin')
    assert.equal(createdPost.author.identityId, 'admin-1')
    assert.equal(createdPost.author.identityEmail, 'admin@aheadterra.com')
    assert.equal(createdPost.independentVideoAsset, asset.id)
  } finally {
    global.fetch = originalFetch
  }
})

test('anime fallback requires an explicitly failed lip-sync job', async () => {
  const originalFetch = global.fetch
  const job = {
    id: '507f1f77bcf86cd799439013',
    post: '507f1f77bcf86cd799439014',
    title: 'Personal avatar test',
    videoFormat: 'short',
    videoMode: 'full-face-lipsync',
    durationSeconds: 60,
    avatar: { id: '507f1f77bcf86cd799439011', siteKey: 'vlog', altText: 'My Personal Avatar' },
    scenes: [{ order: 0, heading: 'Test', narration: 'नमस्ते', status: 'failed', error: 'sadtalker_timeout: timed out', videoKey: 'old.mp4' }],
    status: 'lip-sync-failed',
    provider: 'sadtalker',
    lastError: 'sadtalker_timeout: timed out',
  }
  const payload = {
    findByID: async () => job,
    update: async ({ data }) => Object.assign(job, data),
  }
  global.fetch = async () => new Response(JSON.stringify({
    user: { id: 'admin-1', email: 'admin@aheadterra.com', role: 'useradmin' },
  }), { status: 200, headers: { 'Content-Type': 'application/json' } })
  try {
    const response = await handleAiVideoRequest(new Request('https://cms.test/api/cms-auth/ai-blog-video', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer test-token' },
      body: JSON.stringify({
        action: 'use-anime-fallback',
        jobId: job.id,
        postId: job.post,
        videoFormat: 'short',
        videoMode: 'full-face-lipsync',
        durationSeconds: 60,
      }),
    }), { getPayload: async () => payload })
    assert.equal(response.status, 200)
    const body = await response.json()
    assert.equal(body.job.videoMode, 'intro-outro-anime')
    assert.equal(body.job.status, 'script-ready')
    assert.equal(body.job.scenes[0].status, 'pending')
    assert.equal(body.job.scenes[0].videoKey, '')
    assert.equal(body.job.avatarKind, 'personal-avatar')
    assert.equal(body.job.lastError, '')
  } finally {
    global.fetch = originalFetch
  }
})

test('Sync Labs adapter submits image and Hindi audio with server-only API key and polls exact statuses', async () => {
  const calls = []
  const fetchImpl = async (url, options = {}) => {
    calls.push({ url, options })
    if (url.endsWith('/v2/generate')) {
      return Response.json({
        id: 'generation-123',
        model: 'sync-3',
        status: 'PENDING',
        createdAt: new Date().toISOString(),
        input: [],
      }, { status: 201 })
    }
    return Response.json({
      id: 'generation-123',
      model: 'sync-3',
      status: 'PROCESSING',
      input: [],
    })
  }
  const submitted = await submitSyncLabsGeneration({
    imageUrl: 'https://media.aheadterra.com/avatar.jpg',
    audioUrl: 'https://media.aheadterra.com/audio.mp3',
    idempotencyKey: 'aheadterra-test-1',
    env: { SYNC_API_KEY: 'secret-test-key' },
    fetchImpl,
  })
  const polled = await pollSyncLabsGeneration({
    generationId: submitted.id,
    env: { SYNC_API_KEY: 'secret-test-key' },
    fetchImpl,
  })
  assert.equal(submitted.status, 'PENDING')
  assert.equal(submitted.httpStatus, 201)
  assert.equal(polled.status, 'PROCESSING')
  assert.equal(calls[0].options.headers['x-api-key'], 'secret-test-key')
  assert.equal(calls[0].options.headers['Idempotency-Key'], 'aheadterra-test-1')
  assert.deepEqual(JSON.parse(calls[0].options.body), {
    model: 'sync-3',
    input: [
      { type: 'image', url: 'https://media.aheadterra.com/avatar.jpg' },
      { type: 'audio', url: 'https://media.aheadterra.com/audio.mp3' },
    ],
  })
  assert.equal(calls[1].url, 'https://api.sync.so/v2/generate/generation-123')
})

test('Sync Labs adapter fails closed for missing keys, quota/payment errors and invalid duration', async () => {
  await assert.rejects(
    submitSyncLabsGeneration({
      imageUrl: 'https://example.com/a.jpg',
      audioUrl: 'https://example.com/a.mp3',
      idempotencyKey: 'test',
      env: {},
      fetchImpl: async () => { throw new Error('must not request') },
    }),
    (error) => error.code === 'sync_not_configured',
  )
  await assert.rejects(
    submitSyncLabsGeneration({
      imageUrl: 'https://example.com/a.jpg',
      audioUrl: 'https://example.com/a.mp3',
      idempotencyKey: 'test',
      env: { SYNC_API_KEY: 'secret-test-key' },
      fetchImpl: async () => Response.json({
        statusCode: 402,
        errorCode: 'insufficient_credits',
        message: 'Free quota exhausted.',
      }, { status: 402 }),
    }),
    (error) => error.code === 'sync_quota_or_payment_blocked' && !error.message.includes('secret-test-key'),
  )
  assert.equal(validateSyncLabsDuration(15), 15)
  assert.throws(() => validateSyncLabsDuration(15.001), (error) => error.code === 'sync_duration_exceeded')
  assert.match(syncLabsOutputExpiry('https://provider.test/video.mp4?Expires=2000000000'), /^2033-/)
})

test('Sync Labs Test rejects unauthorized requests before loading or modifying jobs', async () => {
  const originalFetch = global.fetch
  global.fetch = async () => new Response('{}', { status: 401 })
  try {
    const response = await handleAiVideoRequest(
      syncTestRequest('sync-labs-submit', 0, { quotaConfirmed: true }),
      { getPayload: async () => { throw new Error('must not load jobs') } },
    )
    assert.equal(response.status, 403)
    assert.equal((await response.json()).reason, 'useradmin_required')
  } finally {
    global.fetch = originalFetch
  }
})

function syncTestJob(overrides = {}) {
  return {
    id: '507f1f77bcf86cd799439020',
    post: '507f1f77bcf86cd799439021',
    title: 'Sync test',
    videoFormat: 'short',
    videoMode: 'full-face-lipsync',
    durationSeconds: 60,
    avatar: {
      id: '507f1f77bcf86cd799439022',
      url: 'https://media.aheadterra.com/aheadterra/media/public/avatar/avatar.jpg',
      filename: 'avatar.jpg',
      mimeType: 'image/jpeg',
      siteKey: 'vlog',
    },
    scenes: [{
      order: 0,
      heading: '15 second test',
      narration: 'यह एक छोटा हिंदी परीक्षण है।',
      estimatedDuration: 10,
      status: 'pending',
    }],
    status: 'script-ready',
    ...overrides,
  }
}

function confirmSyncQuota(job, token = 'server-issued-confirmation') {
  job.syncLabsQuotaConfirmedAt = new Date().toISOString()
  job.syncLabsQuotaConfirmedById = 'admin-1'
  job.syncLabsQuotaConfirmationToken = token
  return token
}

function syncTestPayload(job) {
  return {
    db: {
      collections: {
        'media-reconciliation-locks': {
          findOneAndUpdate: async () => ({ acknowledged: true }),
          findOne: () => ({
            lean: async () => ({
              lockKey: 'ai-video-sync-labs-submission',
              ownerId: 'mock-owner',
              expiresAt: new Date(Date.now() + 600000).toISOString(),
            }),
          }),
        },
      },
    },
    findByID: async ({ id }) => id === job.id ? job : job.avatar,
    find: async () => ({ docs: [job] }),
    create: async ({ collection, data }) => {
      if (collection === 'media-reconciliation-locks') return { id: 'lock', ...data }
      throw new Error(`Unexpected create for ${collection}`)
    },
    update: async ({ data }) => {
      Object.assign(job, data)
      return job
    },
  }
}

function syncTestRequest(action, sceneIndex = 0, extra = {}) {
  return new Request('https://cms.test/api/cms-auth/ai-blog-video', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer test-token' },
    body: JSON.stringify({
      action,
      jobId: '507f1f77bcf86cd799439020',
      postId: '507f1f77bcf86cd799439021',
      sceneIndex,
      videoFormat: 'short',
      videoMode: 'full-face-lipsync',
      durationSeconds: 60,
      avatarId: '507f1f77bcf86cd799439022',
      ...extra,
    }),
  })
}

function authorizedVideoFetch() {
  return async () => new Response(JSON.stringify({
    user: { id: 'admin-1', email: 'admin@aheadterra.com', role: 'useradmin' },
  }), { status: 200, headers: { 'Content-Type': 'application/json' } })
}

function syncPreparationServices(overrides = {}) {
  return {
    synthesizeHindiAudio: async (_text, outputPath) => ({
      audioPath: outputPath,
      cues: [{ part: 'नमस्ते', start: 0, end: 1000 }],
    }),
    probeMediaDuration: async () => 12,
    trimAudio: async (_inputPath, outputPath, maxDuration) => ({
      path: outputPath,
      duration: Math.min(14.5, Number(maxDuration)),
    }),
    uploadVideoArtifact: async (filePath, contentType) => ({
      key: `aheadterra/video/public/test/${path.basename(filePath)}`,
      url: `https://media.aheadterra.com/aheadterra/video/public/test/${path.basename(filePath)}`,
      contentType,
    }),
    submitSyncLabsGeneration: async () => ({
      id: 'generation-sync-test',
      status: 'PENDING',
      outputUrl: '',
    }),
    pollSyncLabsGeneration: async () => ({
      id: 'generation-sync-test',
      status: 'PENDING',
      outputUrl: '',
    }),
    downloadUrl: async () => ({}),
    ...overrides,
  }
}

test('Sync Labs admin submission enforces quota confirmation, 15 seconds and duplicate prevention', async () => {
  const originalFetch = global.fetch
  global.fetch = authorizedVideoFetch()
  try {
    const job = syncTestJob()
    const payload = syncTestPayload(job)
    const noConfirmation = await handleAiVideoRequest(
      syncTestRequest('sync-labs-submit'),
      { getPayload: async () => payload, env: { SYNC_API_KEY: 'test-key' }, services: syncPreparationServices() },
    )
    assert.equal((await noConfirmation.json()).reason, 'sync_quota_confirmation_required')
    const directBoolean = await handleAiVideoRequest(
      syncTestRequest('sync-labs-submit', 0, { quotaConfirmed: true }),
      { getPayload: async () => payload, env: { SYNC_API_KEY: 'test-key' }, services: syncPreparationServices() },
    )
    assert.equal((await directBoolean.json()).reason, 'sync_quota_confirmation_required')

    let submitCalls = 0
    const services = syncPreparationServices({
      submitSyncLabsGeneration: async () => {
        submitCalls += 1
        return { id: 'generation-sync-test', status: 'PENDING', outputUrl: '' }
      },
    })
    const confirmationToken = confirmSyncQuota(job)
    const submitted = await handleAiVideoRequest(
      syncTestRequest('sync-labs-submit', 0, { quotaConfirmationToken: confirmationToken }),
      { getPayload: async () => payload, env: { SYNC_API_KEY: 'test-key' }, services },
    )
    assert.equal(submitted.status, 202, JSON.stringify(await submitted.clone().json()))
    assert.equal((await submitted.json()).job.scenes[0].providerGenerationId, 'generation-sync-test')
    const savedAgain = await handleAiVideoRequest(
      syncTestRequest('save-script', 0, { script: job.scenes[0].narration }),
      { getPayload: async () => payload, env: { SYNC_API_KEY: 'test-key' }, services },
    )
    assert.equal(savedAgain.status, 400)
    assert.equal((await savedAgain.json()).reason, 'sync_job_immutable')
    const duplicateToken = confirmSyncQuota(job, 'duplicate-confirmation')
    const duplicate = await handleAiVideoRequest(
      syncTestRequest('sync-labs-submit', 0, { quotaConfirmationToken: duplicateToken }),
      { getPayload: async () => payload, env: { SYNC_API_KEY: 'test-key' }, services },
    )
    assert.equal((await duplicate.json()).reason, 'sync_duplicate_submission')
    assert.equal(submitCalls, 1)

    const tooLongJob = syncTestJob()
    const tooLongToken = confirmSyncQuota(tooLongJob)
    const tooLong = await handleAiVideoRequest(
      syncTestRequest('sync-labs-submit', 0, { quotaConfirmationToken: tooLongToken }),
      {
        getPayload: async () => syncTestPayload(tooLongJob),
        env: { SYNC_API_KEY: 'test-key' },
        services: syncPreparationServices({ probeMediaDuration: async () => 15.01 }),
      },
    )
    assert.equal(tooLong.status, 502)
    assert.equal((await tooLong.json()).reason, 'sync_duration_exceeded')
  } finally {
    global.fetch = originalFetch
  }
})

test('Sync Labs polling stores completed MP4 in R2 and preserves pending, failed and rejected states', async () => {
  const originalFetch = global.fetch
  global.fetch = authorizedVideoFetch()
  try {
    for (const providerStatus of ['PENDING', 'PROCESSING']) {
      const job = syncTestJob({
        scenes: [{
          ...syncTestJob().scenes[0],
          provider: 'sync-labs',
          providerGenerationId: `generation-${providerStatus}`,
          providerStatus,
        }],
      })
      const response = await handleAiVideoRequest(
        syncTestRequest('sync-labs-poll'),
        {
          getPayload: async () => syncTestPayload(job),
          env: { SYNC_API_KEY: 'test-key' },
          services: syncPreparationServices({
            pollSyncLabsGeneration: async () => ({ id: `generation-${providerStatus}`, status: providerStatus }),
          }),
        },
      )
      assert.equal(response.status, 200, JSON.stringify(await response.clone().json()))
      assert.equal((await response.json()).job.scenes[0].providerStatus, providerStatus)
    }

    const completedJob = syncTestJob({
      scenes: [{
        ...syncTestJob().scenes[0],
        provider: 'sync-labs',
        providerGenerationId: 'generation-completed',
        providerStatus: 'PROCESSING',
      }],
    })
    let downloaded = false
    const completed = await handleAiVideoRequest(
      syncTestRequest('sync-labs-poll'),
      {
        getPayload: async () => syncTestPayload(completedJob),
        env: { SYNC_API_KEY: 'test-key' },
        services: syncPreparationServices({
          pollSyncLabsGeneration: async () => ({
            id: 'generation-completed',
            status: 'COMPLETED',
            outputUrl: 'https://sync.example/output.mp4?Expires=2000000000',
            finishedAt: '2026-12-22T00:00:00.000Z',
          }),
          downloadUrl: async () => { downloaded = true },
        }),
      },
    )
    assert.equal(completed.status, 200)
    const completedScene = (await completed.json()).job.scenes[0]
    assert.equal(downloaded, true)
    assert.equal(completedScene.status, 'rendered')
    assert.match(completedScene.videoKey, /^aheadterra\/video\/public\//)
    assert.match(completedScene.videoUrl, /^https:\/\/media\.aheadterra\.com\//)

    for (const providerStatus of ['FAILED', 'REJECTED', 'NO_OP']) {
      const job = syncTestJob({
        scenes: [{
          ...syncTestJob().scenes[0],
          provider: 'sync-labs',
          providerGenerationId: `generation-${providerStatus}`,
          providerStatus: 'PROCESSING',
        }],
      })
      const response = await handleAiVideoRequest(
        syncTestRequest('sync-labs-poll'),
        {
          getPayload: async () => syncTestPayload(job),
          env: { SYNC_API_KEY: 'test-key' },
          services: syncPreparationServices({
            pollSyncLabsGeneration: async () => ({
              id: `generation-${providerStatus}`,
              status: providerStatus,
              error: 'Provider rejected image.',
              errorCode: 'generation_rejected',
            }),
          }),
        },
      )
      assert.equal(response.status, 200)
      const body = await response.json()
      assert.equal(body.job.status, 'lip-sync-failed')
      assert.equal(body.job.scenes[0].status, 'failed')
    }
  } finally {
    global.fetch = originalFetch
  }
})

test('Sync Labs uncertain submissions reconcile with the stored key without re-preparing inputs', async () => {
  const originalFetch = global.fetch
  global.fetch = authorizedVideoFetch()
  try {
    const job = syncTestJob({
      scenes: [{
        ...syncTestJob().scenes[0],
        provider: 'sync-labs',
        providerIdempotencyKey: 'aheadterra-existing-key',
        providerStatus: 'SUBMISSION_UNKNOWN',
        providerSubmittedAt: new Date().toISOString(),
        providerImageUrl: 'https://media.aheadterra.com/aheadterra/media/public/avatar/avatar.jpg',
        providerAudioUrl: 'https://media.aheadterra.com/aheadterra/video/public/existing/audio.mp3',
        audioKey: 'aheadterra/video/public/existing/audio.mp3',
      }],
    })
    const token = confirmSyncQuota(job)
    let prepared = false
    let submittedArgs
    const response = await handleAiVideoRequest(
      syncTestRequest('sync-labs-submit', 0, { quotaConfirmationToken: token }),
      {
        getPayload: async () => syncTestPayload(job),
        env: { SYNC_API_KEY: 'test-key' },
        services: syncPreparationServices({
          synthesizeHindiAudio: async () => {
            prepared = true
            throw new Error('must not recreate audio')
          },
          submitSyncLabsGeneration: async (args) => {
            submittedArgs = args
            return { id: 'generation-reconciled', status: 'PROCESSING' }
          },
        }),
      },
    )
    assert.equal(response.status, 202, JSON.stringify(await response.clone().json()))
    assert.equal(prepared, false)
    assert.equal(submittedArgs.idempotencyKey, 'aheadterra-existing-key')
    assert.equal(submittedArgs.audioUrl, job.scenes[0].providerAudioUrl)
    assert.equal((await response.json()).job.scenes[0].providerGenerationId, 'generation-reconciled')
  } finally {
    global.fetch = originalFetch
  }
})

test('Sync Labs terminal submit responses fail immediately and FAILED retries reuse the original key and payload', async () => {
  const originalFetch = global.fetch
  global.fetch = authorizedVideoFetch()
  try {
    const noOpJob = syncTestJob()
    const noOpToken = confirmSyncQuota(noOpJob)
    const noOp = await handleAiVideoRequest(
      syncTestRequest('sync-labs-submit', 0, { quotaConfirmationToken: noOpToken }),
      {
        getPayload: async () => syncTestPayload(noOpJob),
        env: { SYNC_API_KEY: 'test-key' },
        services: syncPreparationServices({
          submitSyncLabsGeneration: async () => ({
            id: 'generation-no-op',
            status: 'NO_OP',
            error: 'No mouth movement was produced.',
            httpStatus: 201,
          }),
        }),
      },
    )
    assert.equal(noOp.status, 202)
    const noOpBody = await noOp.json()
    assert.equal(noOpBody.job.status, 'lip-sync-failed')
    assert.equal(noOpBody.job.scenes[0].status, 'failed')
    assert.equal(noOpBody.job.scenes[0].providerStatus, 'NO_OP')

    const failedJob = syncTestJob({
      scenes: [{
        ...syncTestJob().scenes[0],
        provider: 'sync-labs',
        providerIdempotencyKey: 'aheadterra-existing-terminal-key',
        providerGenerationId: 'generation-failed',
        providerLastAttemptId: 'generation-failed',
        providerStatus: 'FAILED',
        providerImageUrl: 'https://media.aheadterra.com/avatar.jpg',
        providerAudioUrl: 'https://media.aheadterra.com/audio.mp3',
        providerAttemptCount: 1,
        providerBillableAttemptCount: 1,
      }],
    })
    const retryToken = confirmSyncQuota(failedJob)
    let retryArgs
    const retried = await handleAiVideoRequest(
      syncTestRequest('sync-labs-submit', 0, { quotaConfirmationToken: retryToken }),
      {
        getPayload: async () => syncTestPayload(failedJob),
        env: { SYNC_API_KEY: 'test-key' },
        services: syncPreparationServices({
          submitSyncLabsGeneration: async (args) => {
            retryArgs = args
            return { id: 'generation-retried', status: 'PENDING', httpStatus: 201 }
          },
        }),
      },
    )
    assert.equal(retried.status, 202)
    assert.equal(retryArgs.idempotencyKey, 'aheadterra-existing-terminal-key')
    assert.equal(retryArgs.imageUrl, 'https://media.aheadterra.com/avatar.jpg')
    assert.equal(retryArgs.audioUrl, 'https://media.aheadterra.com/audio.mp3')
    const retriedScene = (await retried.json()).job.scenes[0]
    assert.equal(retriedScene.providerGenerationId, 'generation-retried')
    assert.equal(retriedScene.providerAttemptCount, 2)
    assert.equal(retriedScene.providerBillableAttemptCount, 2)
    assert.equal(retriedScene.providerLastHttpStatus, 201)
  } finally {
    global.fetch = originalFetch
  }
})

test('Sync Labs keyed reconciliation rejects expired or missing original input URLs', async () => {
  const originalFetch = global.fetch
  global.fetch = authorizedVideoFetch()
  try {
    for (const inputState of [
      {
        providerImageUrl: 'https://media.example/avatar.jpg?Expires=1',
        providerAudioUrl: 'https://media.example/audio.mp3',
        reason: 'sync_image_expired',
      },
      {
        providerAudioUrl: 'https://media.example/audio.mp3',
        reason: 'sync_original_payload_missing',
      },
    ]) {
      const job = syncTestJob({
        scenes: [{
          ...syncTestJob().scenes[0],
          provider: 'sync-labs',
          providerIdempotencyKey: 'aheadterra-original-key',
          providerStatus: 'SUBMISSION_UNKNOWN',
          providerSubmittedAt: new Date().toISOString(),
          ...inputState,
        }],
      })
      const token = confirmSyncQuota(job)
      let submitted = false
      const response = await handleAiVideoRequest(
        syncTestRequest('sync-labs-submit', 0, { quotaConfirmationToken: token }),
        {
          getPayload: async () => syncTestPayload(job),
          env: { SYNC_API_KEY: 'test-key' },
          services: syncPreparationServices({
            submitSyncLabsGeneration: async () => {
              submitted = true
            },
          }),
        },
      )
      assert.equal(response.status, 502)
      assert.equal((await response.json()).reason, inputState.reason)
      assert.equal(submitted, false)
    }
  } finally {
    global.fetch = originalFetch
  }
})

test('Sync Labs idempotent 200 replay counts the original accepted generation only once', async () => {
  const originalFetch = global.fetch
  global.fetch = authorizedVideoFetch()
  try {
    const job = syncTestJob({
      scenes: [{
        ...syncTestJob().scenes[0],
        provider: 'sync-labs',
        providerIdempotencyKey: 'aheadterra-replay-key',
        providerStatus: 'SUBMISSION_UNKNOWN',
        providerSubmittedAt: new Date().toISOString(),
        providerImageUrl: 'https://media.example/avatar.jpg',
        providerAudioUrl: 'https://media.example/audio.mp3',
        providerAttemptCount: 1,
        providerBillableAttemptCount: 0,
      }],
    })
    const token = confirmSyncQuota(job)
    const response = await handleAiVideoRequest(
      syncTestRequest('sync-labs-submit', 0, { quotaConfirmationToken: token }),
      {
        getPayload: async () => syncTestPayload(job),
        env: { SYNC_API_KEY: 'test-key' },
        services: syncPreparationServices({
          submitSyncLabsGeneration: async () => ({
            id: 'generation-original',
            status: 'PROCESSING',
            httpStatus: 200,
            idempotencyReplayed: true,
          }),
        }),
      },
    )
    assert.equal(response.status, 202, JSON.stringify(await response.clone().json()))
    const scene = (await response.json()).job.scenes[0]
    assert.equal(scene.providerBillableAttemptCount, 1)
    assert.equal(scene.providerLastHttpStatus, 200)
    assert.equal(scene.providerIdempotencyReplayed, true)
  } finally {
    global.fetch = originalFetch
  }
})

test('Sync Labs submission lock fails closed when another request owns the lease', async () => {
  const originalFetch = global.fetch
  global.fetch = authorizedVideoFetch()
  try {
    const job = syncTestJob()
    confirmSyncQuota(job)
    const payload = syncTestPayload(job)
    payload.create = async ({ collection }) => {
      if (collection === 'media-reconciliation-locks') throw new Error('duplicate lock')
      throw new Error('unexpected create')
    }
    payload.db.collections['media-reconciliation-locks'].findOneAndUpdate = async () => null
    const response = await handleAiVideoRequest(
      syncTestRequest('sync-labs-submit', 0, { quotaConfirmationToken: job.syncLabsQuotaConfirmationToken }),
      { getPayload: async () => payload, env: { SYNC_API_KEY: 'test-key' }, services: syncPreparationServices() },
    )
    assert.equal(response.status, 409)
    assert.equal((await response.json()).reason, 'sync_submission_lock_busy')
  } finally {
    global.fetch = originalFetch
  }
})

test('isolated Sync Labs test trims 45/60-second scenes to 14.5 seconds without mutating production scenes', async () => {
  const originalFetch = global.fetch
  global.fetch = authorizedVideoFetch()
  try {
    for (const sourceDuration of [45, 60]) {
      const job = syncTestJob({
        scenes: [{
          ...syncTestJob().scenes[0],
          estimatedDuration: sourceDuration,
          audioKey: `production-audio-${sourceDuration}.mp3`,
          subtitleKey: `production-subtitles-${sourceDuration}.srt`,
          videoKey: `production-video-${sourceDuration}.mp4`,
          status: 'rendered',
        }],
      })
      const originalScene = structuredClone(job.scenes[0])
      const token = confirmSyncQuota(job)
      let trimmedPath = ''
      let providerAudioUrl = ''
      const payload = syncTestPayload(job)
      const response = await handleAiVideoRequest(
        syncTestRequest('sync-labs-test-submit', 0, { quotaConfirmationToken: token, durationSeconds: sourceDuration }),
        {
          getPayload: async () => payload,
          env: { SYNC_API_KEY: 'test-key' },
          services: syncPreparationServices({
            probeMediaDuration: (() => {
              let calls = 0
              return async (filePath) => filePath.includes('sync-test-14.5s')
                ? 14.5
                : sourceDuration
            })(),
            trimAudio: async (_inputPath, outputPath, maxDuration) => {
              trimmedPath = outputPath
              return { path: outputPath, duration: maxDuration }
            },
            submitSyncLabsGeneration: async ({ audioUrl }) => {
              providerAudioUrl = audioUrl
              return { id: 'generation-isolated', status: 'PENDING', httpStatus: 201 }
            },
          }),
        },
      )
      assert.equal(response.status, 202)
      const body = await response.json()
      assert.deepEqual(body.job.scenes[0], {
        ...originalScene,
        submissionNeedsReconciliation: false,
        videoUrl: `https://media.aheadterra.com/${originalScene.videoKey}`,
      })
      assert.equal(body.job.syncLabsTest.label, '15-second Sync Labs Test')
      assert.equal(body.job.syncLabsTest.sourceDuration, sourceDuration)
      assert.equal(body.job.syncLabsTest.trimmedDuration, 14.5)
      assert.equal(body.job.syncLabsTest.providerBillableAttemptCount, 1)
      assert.match(trimmedPath, /sync-test-14\.5s\.mp3$/)
      assert.match(providerAudioUrl, /sync-test-14\.5s\.mp3$/)
    }
  } finally {
    global.fetch = originalFetch
  }
})

test('isolated Sync test fails before provider call for uncertain or over-limit trim duration and rejects duplicates', async () => {
  const originalFetch = global.fetch
  global.fetch = authorizedVideoFetch()
  try {
    for (const invalidTrimDuration of [NaN, 14.6]) {
      const job = syncTestJob({ scenes: [{ ...syncTestJob().scenes[0], estimatedDuration: 60 }] })
      const token = confirmSyncQuota(job)
      let providerCalls = 0
      const response = await handleAiVideoRequest(
        syncTestRequest('sync-labs-test-submit', 0, { quotaConfirmationToken: token }),
        {
          getPayload: async () => syncTestPayload(job),
          env: { SYNC_API_KEY: 'test-key' },
          services: syncPreparationServices({
            probeMediaDuration: async (filePath) => filePath.includes('sync-test-14.5s') ? invalidTrimDuration : 60,
            trimAudio: async (_inputPath, outputPath) => ({ path: outputPath, duration: 14.5 }),
            submitSyncLabsGeneration: async () => { providerCalls += 1 },
          }),
        },
      )
      assert.equal(response.status, 502)
      assert.equal(providerCalls, 0)
      assert.equal((await response.clone().json()).reason, 'sync_trimmed_duration_unverified', JSON.stringify(await response.json()))
    }

    const job = syncTestJob({ scenes: [{ ...syncTestJob().scenes[0], estimatedDuration: 60 }] })
    const token = confirmSyncQuota(job)
    const payload = syncTestPayload(job)
    const first = await handleAiVideoRequest(
      syncTestRequest('sync-labs-test-submit', 0, { quotaConfirmationToken: token }),
      {
        getPayload: async () => payload,
        env: { SYNC_API_KEY: 'test-key' },
        services: syncPreparationServices({
          probeMediaDuration: async (filePath) => filePath.includes('sync-test-14.5s') ? 14.5 : 60,
          submitSyncLabsGeneration: async () => ({ id: 'one-test-only', status: 'FAILED', httpStatus: 201 }),
        }),
      },
    )
    assert.equal(first.status, 202)
    const duplicateToken = confirmSyncQuota(job, 'duplicate-test-token')
    const duplicate = await handleAiVideoRequest(
      syncTestRequest('sync-labs-test-submit', 0, { quotaConfirmationToken: duplicateToken }),
      {
        getPayload: async () => payload,
        env: { SYNC_API_KEY: 'test-key' },
        services: syncPreparationServices(),
      },
    )
    assert.equal(duplicate.status, 409)
    assert.equal((await duplicate.json()).reason, 'sync_test_duplicate_submission')
  } finally {
    global.fetch = originalFetch
  }
})

test('Sync Labs submission blocks missing keys and payment/quota errors, and polling handles expired URLs', async () => {
  const originalFetch = global.fetch
  global.fetch = authorizedVideoFetch()
  try {
    const missingJob = syncTestJob()
    const missingToken = confirmSyncQuota(missingJob)
    const missing = await handleAiVideoRequest(
      syncTestRequest('sync-labs-submit', 0, { quotaConfirmationToken: missingToken }),
      { getPayload: async () => syncTestPayload(missingJob), env: {}, services: syncPreparationServices() },
    )
    assert.equal(missing.status, 502, JSON.stringify(await missing.clone().json()))
    assert.equal((await missing.json()).reason, 'sync_not_configured')

    const blockedJob = syncTestJob()
    const blockedToken = confirmSyncQuota(blockedJob)
    const blocked = await handleAiVideoRequest(
      syncTestRequest('sync-labs-submit', 0, { quotaConfirmationToken: blockedToken }),
      {
        getPayload: async () => syncTestPayload(blockedJob),
        env: { SYNC_API_KEY: 'test-key' },
        services: syncPreparationServices({
          submitSyncLabsGeneration: async () => {
            throw Object.assign(new Error('Free quota exhausted.'), {
              code: 'sync_quota_or_payment_blocked',
              providerErrorCode: 'insufficient_credits',
            })
          },
        }),
      },
    )
    assert.equal(blocked.status, 402)
    assert.equal((await blocked.json()).reason, 'sync_quota_or_payment_blocked')

    const expiredJob = syncTestJob({
      scenes: [{
        ...syncTestJob().scenes[0],
        provider: 'sync-labs',
        providerGenerationId: 'generation-expired',
        providerStatus: 'PROCESSING',
      }],
    })
    const expired = await handleAiVideoRequest(
      syncTestRequest('sync-labs-poll'),
      {
        getPayload: async () => syncTestPayload(expiredJob),
        env: { SYNC_API_KEY: 'test-key' },
        services: syncPreparationServices({
          pollSyncLabsGeneration: async () => ({
            id: 'generation-expired',
            status: 'COMPLETED',
            outputUrl: 'https://sync.example/output.mp4?Expires=1000',
          }),
        }),
      },
    )
    assert.equal(expired.status, 502)
    const expiredBody = await expired.json()
    assert.equal(expiredBody.reason, 'sync_result_expired')
    assert.equal(expiredBody.job.scenes[0].providerErrorCode, 'sync_result_expired')

    const unavailableJob = syncTestJob({
      scenes: [{
        ...syncTestJob().scenes[0],
        provider: 'sync-labs',
        providerGenerationId: 'generation-unavailable',
        providerStatus: 'PROCESSING',
      }],
    })
    const unavailable = await handleAiVideoRequest(
      syncTestRequest('sync-labs-poll'),
      {
        getPayload: async () => syncTestPayload(unavailableJob),
        env: { SYNC_API_KEY: 'test-key' },
        services: syncPreparationServices({
          pollSyncLabsGeneration: async () => ({
            id: 'generation-unavailable',
            status: 'COMPLETED',
            outputUrl: 'https://sync.example/output.mp4',
          }),
          downloadUrl: async () => {
            throw Object.assign(new Error('Provider URL is no longer available.'), { code: 'media_download_failed' })
          },
        }),
      },
    )
    assert.equal(unavailable.status, 502)
    const unavailableBody = await unavailable.json()
    assert.equal(unavailableBody.job.scenes[0].providerErrorCode, 'media_download_failed')
    assert.equal(unavailableBody.job.scenes[0].status, 'rendering')
    assert.equal(unavailableBody.job.scenes[0].providerStatus, 'COMPLETED')
  } finally {
    global.fetch = originalFetch
  }
})

test('generateCloudflareSceneImage surfaces Cloudflare JSON error code and message without exposing secrets', async () => {
  const { generateCloudflareSceneImage } = await import('../lib/cloudflareSceneImages.js')
  await assert.rejects(
    () => generateCloudflareSceneImage({
      prompt: 'Aries cosmic temple',
      videoFormat: 'long',
      env: {
        CLOUDFLARE_SCENE_IMAGES_ENABLED: 'true',
        CLOUDFLARE_ACCOUNT_ID: 'acct-test',
        CLOUDFLARE_API_TOKEN: 'super-secret-token-value',
      },
      fetchImpl: async () => new Response(JSON.stringify({
        success: false,
        errors: [{ code: 10000, message: 'Authentication error' }],
      }), {
        status: 403,
        headers: { 'Content-Type': 'application/json' },
      }),
    }),
    (err) => {
      assert.equal(err.code, 'cloudflare_ai_failed')
      assert.equal(err.cloudflareStatus, 403)
      assert.equal(err.cloudflareCode, 10000)
      assert.match(err.message, /HTTP 403 \[10000\]: Authentication error/)
      assert.doesNotMatch(err.message, /super-secret-token-value/)
      return true
    },
  )
})

test('generate-scene-images suppresses PublicMedia fallback when Cloudflare FLUX fails for a scene', async () => {
  const job = {
    id: '6b2d282889259fbd27a06623',
    postId: 'post-1',
    videoFormat: 'long',
    videoMode: 'face-free-scenes',
    durationSeconds: 600,
    status: 'script-ready',
    scenes: [
      { index: 0, heading: 'Aries', narration: 'Aries cosmic energy', visualPrompt: 'Aries cosmic temple', status: 'pending' },
    ],
  }
  const payload = {
    find: async ({ collection }) => {
      if (collection === 'ai-video-jobs') return { docs: [job] }
      if (collection === 'public-media') {
        return {
          docs: [{
            id: 'fallback-media-1',
            url: 'https://media.aheadterra.com/fallback.jpg',
            mimeType: 'image/jpeg',
            width: 1920,
            height: 1080,
            siteKey: 'blog-ai-scene',
            sourceProvider: 'nasa',
          }],
        }
      }
      return { docs: [] }
    },
    findByID: async () => job,
    create: async ({ data }) => ({ id: 'lock-1', ...data }),
    delete: async () => ({}),
    update: async ({ data }) => ({ ...job, ...data }),
  }
  const req = new Request('http://localhost:3100/api/cms-auth/ai-blog-video', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer test-jwt' },
    body: JSON.stringify({
      action: 'generate-scene-images',
      postId: 'post-1',
      jobId: '6b2d282889259fbd27a06623',
      sceneIndex: 0,
      videoFormat: 'long',
      videoMode: 'face-free-scenes',
      durationSeconds: 600,
    }),
  })
  const originalFetch = global.fetch
  global.fetch = async () => new Response(JSON.stringify({
    user: { id: 'admin-1', email: 'admin@aheadterra.com', role: 'useradmin' },
  }), { status: 200, headers: { 'Content-Type': 'application/json' } })
  try {
    const res = await handleAiVideoRequest(req, {
      getPayload: async () => payload,
      env: {
        AHEADTERRA_API_URL: 'https://aheadterra.example',
        CLOUDFLARE_SCENE_IMAGES_ENABLED: 'true',
        CLOUDFLARE_ACCOUNT_ID: 'acct-test',
        CLOUDFLARE_API_TOKEN: 'cf-token',
      },
      services: {
        reserveCloudflareImageSlot: async () => ({ slot: 0, neuronsReserved: 105, release: async () => {} }),
        generateCloudflareSceneImage: async () => {
          throw Object.assign(new Error('Cloudflare Workers AI returned HTTP 403 [10000]: Authentication error'), {
            code: 'cloudflare_ai_failed',
            status: 502,
          })
        },
      },
    })
    const body = await res.json()
    assert.equal(res.status, 503, JSON.stringify(body))
    assert.equal(body.ok, false)
    assert.equal(body.reason, 'cloudflare_ai_failed')
    assert.equal(body.generatedCount, 0)
    assert.equal(body.sourceCounts.fallback, 0)
    assert.equal(body.sceneErrors.length, 1)
    assert.equal(body.sceneErrors[0].sceneIndex, 0)
    assert.equal(body.sceneErrors[0].reason, 'cloudflare_ai_failed')
    assert.match(body.sceneErrors[0].message, /HTTP 403 \[10000\]: Authentication error/)
  } finally {
    global.fetch = originalFetch
  }
})

test('generateCloudflareSceneImage sends multipart FormData without manual Content-Type and decodes image response', async () => {
  const { generateCloudflareSceneImage } = await import('../lib/cloudflareSceneImages.js')
  const pngHeader = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=', 'base64')
  let capturedInit = null
  const result = await generateCloudflareSceneImage({
    prompt: 'Aries cosmic temple',
    videoFormat: 'long',
    env: {
      CLOUDFLARE_SCENE_IMAGES_ENABLED: 'true',
      CLOUDFLARE_ACCOUNT_ID: 'acct-test',
      CLOUDFLARE_API_TOKEN: 'cf-token',
    },
    fetchImpl: async (_url, init) => {
      capturedInit = init
      return new Response(JSON.stringify({
        success: true,
        result: { image: pngHeader.toString('base64') },
      }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })
    },
  })
  assert.ok(capturedInit.body instanceof FormData)
  assert.equal(capturedInit.body.get('prompt'), 'Aries cosmic temple')
  assert.equal(capturedInit.body.get('width'), '1024')
  assert.equal(capturedInit.body.get('height'), '576')
  assert.equal(capturedInit.headers['Content-Type'], undefined)
  assert.equal(capturedInit.headers['content-type'], undefined)
  assert.equal(result.mimeType, 'image/png')
  assert.equal(result.width, 1024)
  assert.equal(result.height, 576)
  assert.ok(result.buffer.equals(pngHeader))
})

test('publicJob normalizes private R2 S3 visualMediaUrl to media.aheadterra.com without touching public URLs', async () => {
  const { publicJob } = await import('../lib/aiVideoHttp.js')
  const job = publicJob({
    id: '6b2d282889259fbd27a06623',
    videoFormat: 'long',
    videoMode: 'face-free-scenes',
    status: 'script-ready',
    scenes: [
      {
        index: 0,
        heading: 'Aries',
        narration: 'Aries cosmic energy',
        status: 'pending',
        visualMedia: {
          id: 'media-1',
          url: 'https://acct123.r2.cloudflarestorage.com/aheadterra-media/aheadterra/public-media/scene-1.png',
          mimeType: 'image/png',
          sourceProvider: 'cloudflare-ai',
        },
      },
      {
        index: 1,
        heading: 'Taurus',
        narration: 'Taurus energy',
        status: 'pending',
        visualMedia: {
          id: 'media-2',
          url: 'https://media.aheadterra.com/aheadterra/public-media/scene-2.png',
          mimeType: 'image/png',
          sourceProvider: 'cloudflare-ai',
        },
      },
    ],
  })
  assert.equal(
    job.scenes[0].visualMediaUrl,
    'https://media.aheadterra.com/aheadterra/public-media/scene-1.png',
  )
  assert.equal(
    job.scenes[1].visualMediaUrl,
    'https://media.aheadterra.com/aheadterra/public-media/scene-2.png',
  )
})

test('generate-scene-images never selects job.avatar as a scene visual', async () => {
  const { publicJob } = await import('../lib/aiVideoHttp.js')
  const job = publicJob({
    id: '6b2d282889259fbd27a06623',
    videoFormat: 'long',
    videoMode: 'face-free-scenes',
    status: 'script-ready',
    avatar: {
      id: 'avatar-1',
      url: 'https://aheadterra.com/images/Himanshu-Tiwari.png',
    },
    scenes: [
      {
        index: 0,
        heading: 'Aries',
        narration: 'Aries cosmic energy',
        status: 'pending',
      },
    ],
  })
  assert.equal(job.scenes[0].visualMediaUrl, '')
  assert.equal(job.scenes[0].visualMediaId, '')
})

test('reserveCloudflareImageSlot advances past Payload ValidationError on duplicate lockKey', async () => {
  const { reserveCloudflareImageSlot } = await import('../lib/cloudflareSceneImages.js')
  const createdKeys = []
  const payload = {
    create: async ({ data }) => {
      if (data.lockKey.endsWith(':0')) {
        const err = new Error('The following field is invalid: lockKey')
        err.name = 'ValidationError'
        err.data = { errors: [{ path: 'lockKey', message: 'Value must be unique' }] }
        throw err
      }
      createdKeys.push(data.lockKey)
      return { id: 'slot-1', ...data }
    },
  }
  const slot = await reserveCloudflareImageSlot(payload, 'long', { CLOUDFLARE_DAILY_NEURON_LIMIT: '9000' }, Date.UTC(2026, 11, 24, 18, 0, 0))
  assert.equal(slot.slot, 1)
  assert.equal(createdKeys[0], 'cf-ai-img-slot:2026-12-24:1')
})

test('generate-scene-images distinguishes R2 HeadObject failure vs public delivery 404 without attaching broken visual', async () => {
  const pngBuffer = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=', 'base64')
  const makeReq = () => new Request('http://localhost:3100/api/cms-auth/ai-blog-video', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer test-jwt' },
    body: JSON.stringify({
      action: 'generate-scene-images',
      postId: 'post-1',
      jobId: '6b2d282889259fbd27a06623',
      sceneIndex: 0,
      videoFormat: 'long',
      videoMode: 'face-free-scenes',
      durationSeconds: 600,
    }),
  })
  const job = {
    id: '6b2d282889259fbd27a06623',
    postId: 'post-1',
    videoFormat: 'long',
    videoMode: 'face-free-scenes',
    durationSeconds: 600,
    status: 'script-ready',
    scenes: [{ index: 0, heading: 'Aries', narration: 'Aries cosmic energy', visualPrompt: 'Aries', status: 'pending' }],
  }
  const payload = {
    find: async ({ collection }) => (collection === 'ai-video-jobs' ? { docs: [job] } : { docs: [] }),
    findByID: async () => job,
    create: async ({ collection, data }) => (
      collection === 'public-media'
        ? { id: 'pm-1', url: 'https://media.aheadterra.com/aheadterra/media/public/u1/scene.png', ...data }
        : { id: 'lock-1', ...data }
    ),
    delete: async () => ({}),
    update: async ({ data }) => ({ ...job, ...data }),
  }
  const originalFetch = global.fetch
  global.fetch = async () => new Response(JSON.stringify({
    user: { id: 'admin-1', email: 'admin@aheadterra.com', role: 'useradmin' },
  }), { status: 200, headers: { 'Content-Type': 'application/json' } })
  try {
    // 1. R2 HeadObject fails
    const r2FailRes = await handleAiVideoRequest(makeReq(), {
      getPayload: async () => payload,
      env: { AHEADTERRA_API_URL: 'https://aheadterra.example', CLOUDFLARE_SCENE_IMAGES_ENABLED: 'true' },
      services: {
        reserveCloudflareImageSlot: async () => ({ slot: 0, neuronsReserved: 105, release: async () => {} }),
        generateCloudflareSceneImage: async () => ({ buffer: pngBuffer, mimeType: 'image/png', filename: 'scene.png', width: 1024, height: 576, estimatedNeurons: 105 }),
        headR2Object: async () => { throw new Error('NotFound') },
      },
    })
    const r2FailBody = await r2FailRes.json()
    assert.equal(r2FailBody.generatedCount, 0)
    assert.equal(r2FailBody.sceneErrors[0].reason, 'r2_storage_verification_failed')
    assert.equal(r2FailBody.job.scenes[0].visualMediaId, '')

    // 2. R2 HeadObject succeeds, public URL returns 404
    const cdnFailRes = await handleAiVideoRequest(makeReq(), {
      getPayload: async () => payload,
      env: { AHEADTERRA_API_URL: 'https://aheadterra.example', CLOUDFLARE_SCENE_IMAGES_ENABLED: 'true' },
      services: {
        reserveCloudflareImageSlot: async () => ({ slot: 0, neuronsReserved: 105, release: async () => {} }),
        generateCloudflareSceneImage: async () => ({ buffer: pngBuffer, mimeType: 'image/png', filename: 'scene.png', width: 1024, height: 576, estimatedNeurons: 105 }),
        headR2Object: async () => ({ ContentLength: pngBuffer.length }),
        fetchImpl: async () => new Response(null, { status: 404 }),
      },
    })
    const cdnFailBody = await cdnFailRes.json()
    assert.equal(cdnFailBody.generatedCount, 0)
    assert.equal(cdnFailBody.sceneErrors[0].reason, 'r2_public_delivery_failed')
    assert.equal(cdnFailBody.job.scenes[0].visualMediaId, '')

    // 3. Both succeed
    const okRes = await handleAiVideoRequest(makeReq(), {
      getPayload: async () => payload,
      env: { AHEADTERRA_API_URL: 'https://aheadterra.example', CLOUDFLARE_SCENE_IMAGES_ENABLED: 'true' },
      services: {
        reserveCloudflareImageSlot: async () => ({ slot: 0, neuronsReserved: 105, release: async () => {} }),
        generateCloudflareSceneImage: async () => ({ buffer: pngBuffer, mimeType: 'image/png', filename: 'scene.png', width: 1024, height: 576, estimatedNeurons: 105 }),
        headR2Object: async () => ({ ContentLength: pngBuffer.length }),
        fetchImpl: async () => new Response(null, { status: 200 }),
      },
    })
    const okBody = await okRes.json()
    assert.equal(okBody.ok, true)
    assert.equal(okBody.generatedCount, 1)
    assert.equal(okBody.sceneDiagnostics[0].status, 'success')
    assert.equal(okBody.sceneDiagnostics[0].r2ObjectKey, 'aheadterra/media/public/u1/scene.png')
    assert.equal(okBody.sceneDiagnostics[0].headObjectStatus, 'ok')
    assert.equal(okBody.sceneDiagnostics[0].publicHeadStatus, 200)

    // 4. bypassCache skips cached PublicMedia and forces fresh FLUX generation
    const bypassReq = new Request('http://localhost:3100/api/cms-auth/ai-blog-video', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer test-jwt' },
      body: JSON.stringify({
        action: 'generate-scene-images',
        postId: 'post-1',
        jobId: '6b2d282889259fbd27a06623',
        sceneIndex: 0,
        replaceExisting: true,
        bypassCache: true,
        videoFormat: 'long',
        videoMode: 'face-free-scenes',
        durationSeconds: 600,
      }),
    })
    const cachedPayload = {
      ...payload,
      find: async ({ collection }) => {
        if (collection === 'ai-video-jobs') return { docs: [job] }
        if (collection === 'public-media') {
          return {
            docs: [{
              id: 'old-cached-pm',
              url: 'https://media.aheadterra.com/old-broken.jpg',
              mimeType: 'image/jpeg',
              width: 1024,
              height: 576,
              siteKey: 'blog-ai-scene',
              sourceProvider: 'cloudflare-ai',
            }],
          }
        }
        return { docs: [] }
      },
    }
    const bypassRes = await handleAiVideoRequest(bypassReq, {
      getPayload: async () => cachedPayload,
      env: { AHEADTERRA_API_URL: 'https://aheadterra.example', CLOUDFLARE_SCENE_IMAGES_ENABLED: 'true' },
      services: {
        reserveCloudflareImageSlot: async () => ({ slot: 0, neuronsReserved: 105, release: async () => {} }),
        generateCloudflareSceneImage: async () => ({ buffer: pngBuffer, mimeType: 'image/png', filename: 'fresh.png', width: 1024, height: 576, estimatedNeurons: 105 }),
        headR2Object: async () => ({ ContentLength: pngBuffer.length }),
        fetchImpl: async () => new Response(null, { status: 200 }),
      },
    })
    const bypassBody = await bypassRes.json()
    assert.equal(bypassBody.ok, true)
    assert.equal(bypassBody.sourceCounts.cache, 0)
    assert.equal(bypassBody.sourceCounts.cloudflare, 1)
    assert.equal(bypassBody.sceneDiagnostics[0].cacheStatus, 'BYPASSED')
    assert.equal(bypassBody.sceneDiagnostics[0].publicMediaId, 'pm-1')
  } finally {
    global.fetch = originalFetch
  }
})

test('headR2Object includes safe AWS HTTP status and error code for 404 and 403 without exposing secrets', async () => {
  const { headR2Object } = await import('../lib/aiVideo.js')
  const env = {
    R2_ENDPOINT: 'http://127.0.0.1:1',
    R2_ACCOUNT_ID: 'acct-test',
    R2_ACCESS_KEY_ID: 'secret-key-id',
    R2_SECRET_ACCESS_KEY: 'secret-access-key',
    R2_BUCKET: 'aheadterra-media',
  }
  await assert.rejects(
    () => headR2Object('aheadterra/media/public/missing.jpg', env),
    (err) => {
      assert.equal(err.code, 'media_head_failed')
      assert.doesNotMatch(err.message, /secret-key-id|secret-access-key/)
      return true
    },
  )
})

test('generate-scene-images falls back to direct R2 upload when initial HeadObject returns 404 and updates PublicMedia', async () => {
  const pngBuffer = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=', 'base64')
  const job = {
    id: '6b2d2eac12afb6989c1b4a7f',
    postId: 'post-1',
    videoFormat: 'long',
    videoMode: 'face-free-scenes',
    durationSeconds: 600,
    status: 'script-ready',
    scenes: [{ index: 0, heading: 'Aries', narration: 'Aries cosmic energy', visualPrompt: 'Aries', status: 'pending' }],
  }
  let updatedMediaData = null
  let createdMediaData = null
  const payload = {
    find: async ({ collection }) => (collection === 'ai-video-jobs' ? { docs: [job] } : { docs: [] }),
    findByID: async () => job,
    create: async ({ collection, data }) => {
      if (collection === 'public-media') {
        createdMediaData = data
        return { id: 'pm-direct-1', url: 'https://media.aheadterra.com/aheadterra/media/public/missing.png', ...data }
      }
      return { id: 'lock-1', ...data }
    },
    delete: async () => ({}),
    update: async ({ collection, data }) => {
      if (collection === 'public-media') {
        updatedMediaData = data
        return { id: 'pm-direct-1', ...data }
      }
      return { ...job, ...data }
    },
  }
  const req = new Request('http://localhost:3100/api/cms-auth/ai-blog-video', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer test-jwt' },
    body: JSON.stringify({
      action: 'generate-scene-images',
      postId: 'post-1',
      jobId: '6b2d2eac12afb6989c1b4a7f',
      sceneIndex: 0,
      replaceExisting: true,
      bypassCache: true,
      videoFormat: 'long',
      videoMode: 'face-free-scenes',
      durationSeconds: 600,
    }),
  })
  const originalFetch = global.fetch
  global.fetch = async () => new Response(JSON.stringify({
    user: { id: 'admin-1', email: 'admin@aheadterra.com', role: 'useradmin' },
  }), { status: 200, headers: { 'Content-Type': 'application/json' } })
  try {
    let headCalls = 0
    const res = await handleAiVideoRequest(req, {
      getPayload: async () => payload,
      env: { AHEADTERRA_API_URL: 'https://aheadterra.example', CLOUDFLARE_SCENE_IMAGES_ENABLED: 'true' },
      services: {
        reserveCloudflareImageSlot: async () => ({ slot: 0, neuronsReserved: 105, release: async () => {} }),
        generateCloudflareSceneImage: async () => ({ buffer: pngBuffer, mimeType: 'image/png', filename: 'scene.png', width: 1024, height: 576, estimatedNeurons: 105 }),
        headR2Object: async (key) => {
          headCalls += 1
          if (headCalls === 1) throw new Error('R2 media verification failed for ' + key + ' (HTTP 404 NotFound).')
          return { key, contentLength: pngBuffer.length }
        },
        uploadPublicMediaR2Object: async () => ({
          key: 'aheadterra/media/public/scene-1798142334341-0ee8f589.jpg',
          url: 'https://media.aheadterra.com/aheadterra/media/public/scene-1798142334341-0ee8f589.jpg',
          filename: 'scene-1798142334341-0ee8f589.jpg',
        }),
        fetchImpl: async () => new Response(null, { status: 200 }),
      },
    })
    const body = await res.json()
    assert.equal(body.ok, true)
    assert.equal(body.generatedCount, 1)
    assert.equal(headCalls, 2)
    assert.equal(createdMediaData._objectKey, '')
    assert.equal(updatedMediaData._objectKey, '')
    assert.equal(updatedMediaData.url, 'https://media.aheadterra.com/aheadterra/media/public/scene-1798142334341-0ee8f589.jpg')
    assert.equal(body.sceneDiagnostics[0].r2UploadStatus, 'direct_fallback_ok')
    assert.equal(body.sceneDiagnostics[0].r2ObjectKey, 'aheadterra/media/public/scene-1798142334341-0ee8f589.jpg')
  } finally {
    global.fetch = originalFetch
  }
})

test('publicJob strips Payload UUID folder from media.aheadterra.com scene-* URLs', async () => {
  const { publicJob } = await import('../lib/aiVideoHttp.js')
  const job = publicJob({
    id: '6b2d2eac12afb6989c1b4a7f',
    videoFormat: 'long',
    videoMode: 'face-free-scenes',
    status: 'script-ready',
    scenes: [
      {
        index: 0,
        heading: 'Aries',
        narration: 'Aries cosmic energy',
        status: 'pending',
        visualMedia: {
          id: '6b2d7984fd82e44b75414e27',
          url: 'https://media.aheadterra.com/aheadterra/media/public/1e528b8e-e34c-42ab-ab9b-cff22bdc36a7/scene-1798142334341-0ee8f589.jpg',
          mimeType: 'image/jpeg',
          sourceProvider: 'cloudflare-ai',
        },
      },
    ],
  })
  assert.equal(
    job.scenes[0].visualMediaUrl,
    'https://media.aheadterra.com/aheadterra/media/public/scene-1798142334341-0ee8f589.jpg',
  )
})

test('publicJob strips Payload UUID folder from the stored private R2 scene URL', async () => {
  const { publicJob } = await import('../lib/aiVideoHttp.js')
  const job = publicJob({
    id: '6b2d2eac12afb6989c1b4a7f',
    videoFormat: 'long',
    videoMode: 'face-free-scenes',
    status: 'script-ready',
    scenes: [{
      index: 0,
      heading: 'Aries',
      narration: 'Aries cosmic energy',
      status: 'pending',
      visualMedia: {
        id: '6b2d7984fd82e44b75414e27',
        url: 'https://b1d0aa9b3c81917a0f74af68f1e38fe2.r2.cloudflarestorage.com/aheadterra-media/aheadterra/media/public/1e528b8e-e34c-42ab-ab9b-cff22bdc36a7/scene-1798142334341-0ee8f589.jpg',
        _objectKey: '1e528b8e-e34c-42ab-ab9b-cff22bdc36a7',
        filename: 'scene-1798142334341-0ee8f589.jpg',
        mimeType: 'image/jpeg',
        sourceProvider: 'cloudflare-ai',
      },
    }],
  })
  assert.equal(
    job.scenes[0].visualMediaUrl,
    'https://media.aheadterra.com/aheadterra/media/public/scene-1798142334341-0ee8f589.jpg',
  )
})
