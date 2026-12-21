import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { buildSrt, splitVideoScenes, validateVideoJobInput, videoSpec, youtubeMetadata } from '../lib/aiVideo.js'
import { handleAiVideoRequest } from '../lib/aiVideoHttp.js'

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
  const short = youtubeMetadata({ videoFormat: 'short', title: 'एक उपयोगी वीडियो', description: 'विवरण', tags: [{ tag: 'हिंदी' }] })
  const long = youtubeMetadata({ videoFormat: 'long', title: 'एक विस्तृत वीडियो', description: 'विवरण', tags: [] })
  assert.match(short.title, /#Shorts/)
  assert.match(short.description, /#Shorts/)
  assert.doesNotMatch(long.title, /#Shorts/)
})

test('video job source is registered and supports fallback, approval and upload history', () => {
  const config = fs.readFileSync(path.join(__dirname, '../payload.config.ts'), 'utf8')
  const collection = fs.readFileSync(path.join(__dirname, '../collections/AiVideoJobs.ts'), 'utf8')
  const service = fs.readFileSync(path.join(__dirname, '../lib/aiVideo.js'), 'utf8')
  const http = fs.readFileSync(path.join(__dirname, '../lib/aiVideoHttp.js'), 'utf8')
  assert.match(config, /AiVideoJobs/)
  assert.match(collection, /full-face-lipsync/)
  assert.match(collection, /intro-outro-anime/)
  assert.match(collection, /youtubeVideoId/)
  assert.match(service, /discoverSadTalkerEndpoint/)
  assert.match(service, /view_api/)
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
