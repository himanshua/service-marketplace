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
  assert.match(http, /anime-fallback/)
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
