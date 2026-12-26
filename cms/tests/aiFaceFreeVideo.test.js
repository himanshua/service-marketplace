import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { spawn } from 'node:child_process'
import {
  combineScenes,
  getFfmpegPath,
  probeMedia,
  renderFaceFreeScene,
  splitVideoScenes,
  validateVideoJobInput,
  videoSpec,
} from '../lib/aiVideo.js'
import { handleAiVideoRequest } from '../lib/aiVideoHttp.js'
import { validateIncomingMedia } from '../lib/mediaValidation.js'

function runFfmpeg(args) {
  return new Promise((resolve, reject) => {
    const child = spawn(getFfmpegPath(), args, { stdio: ['ignore', 'ignore', 'pipe'] })
    let stderr = ''
    child.stderr.on('data', (chunk) => { stderr = (stderr + chunk.toString()).slice(-4000) })
    child.on('error', reject)
    child.on('close', (code) => (code === 0 ? resolve(stderr) : reject(new Error(stderr || `ffmpeg exited ${code}`))))
  })
}

async function probeDimensions(filePath) {
  return new Promise((resolve, reject) => {
    const child = spawn(getFfmpegPath(), ['-hide_banner', '-i', filePath, '-f', 'null', '-'], { stdio: ['ignore', 'ignore', 'pipe'] })
    let stderr = ''
    child.stderr.on('data', (chunk) => { stderr = (stderr + chunk.toString()).slice(-4000) })
    child.on('error', reject)
    child.on('close', () => {
      const m = /Video:[^\r\n]*?(\d{3,4}x\d{3,4})/.exec(stderr)
      resolve(m ? m[1] : '')
    })
  })
}

test('PublicMedia validation accepts valid MP4/MP3 and rejects corrupted MP4', async () => {
  const validMp4 = Buffer.from([0x00, 0x00, 0x00, 0x18, ...Buffer.from('ftypisom'), 0x00, 0x00, 0x02, 0x00])
  assert.equal(await validateIncomingMedia({ filename: 'cosmos.mp4', mimeType: 'video/mp4', buffer: validMp4, size: validMp4.length }), true)
  const validMp3 = Buffer.from([0x49, 0x44, 0x33, 0x03, 0x00, 0x00])
  assert.equal(await validateIncomingMedia({ filename: 'ambient.mp3', mimeType: 'audio/mpeg', buffer: validMp3, size: validMp3.length }), true)
  await assert.rejects(
    () => validateIncomingMedia({ filename: 'fake.mp4', mimeType: 'video/mp4', buffer: Buffer.from('not-an-mp4-header'), size: 17 }),
    /Corrupted or mismatched MP4/,
  )
})

test('validateVideoJobInput and splitVideoScenes support face-free-scenes with 30s scene cap', () => {
  const shortIn = validateVideoJobInput({ videoFormat: 'short', videoMode: 'face-free-scenes', durationSeconds: 60, postId: 'p1' })
  assert.equal(shortIn.videoMode, 'face-free-scenes')
  assert.equal(shortIn.videoFormat, 'short')
  const longIn = validateVideoJobInput({ videoFormat: 'long', videoMode: 'face-free-scenes', durationSeconds: 600, postId: 'p2' })
  assert.equal(longIn.videoMode, 'face-free-scenes')
  assert.equal(longIn.videoFormat, 'long')
  assert.equal(longIn.durationSeconds, 600)

  const para = Array.from({ length: 45 }, () => 'word').join(' ') // ~22s
  const script = [para, para, para, para].join('\n\n')
  const scenes = splitVideoScenes(script, videoSpec('long', 600), ['S1', 'S2', 'S3', 'S4'], { videoMode: 'face-free-scenes' })
  assert.ok(scenes.length >= 2, 'Expected long face-free script to split into <=30s scenes')
  for (const s of scenes) assert.ok(s.estimatedDuration <= 30)
})

test('renderFaceFreeScene and combineScenes produce normalized 9:16 and 16:9 MP4s with optional BGM and subtitles', { timeout: 30_000 }, async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'aheadterra-facefree-'))
  try {
    const imgPath = path.join(dir, 'scene.png')
    const clipPath = path.join(dir, 'clip.mp4')
    const audio1 = path.join(dir, 'narr1.mp3')
    const audio2 = path.join(dir, 'narr2.mp3')
    const bgmPath = path.join(dir, 'bgm.mp3')

    await runFfmpeg(['-y', '-f', 'lavfi', '-i', 'color=c=0x1e293b:s=640x360:d=1', '-frames:v', '1', imgPath])
    await runFfmpeg(['-y', '-f', 'lavfi', '-i', 'color=c=0x334155:s=1280x720:d=2', '-f', 'lavfi', '-i', 'sine=frequency=220:duration=2', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-c:a', 'aac', clipPath])
    await runFfmpeg(['-y', '-f', 'lavfi', '-i', 'sine=frequency=440:duration=1', '-c:a', 'libmp3lame', audio1])
    await runFfmpeg(['-y', '-f', 'lavfi', '-i', 'sine=frequency=550:duration=1', '-c:a', 'libmp3lame', audio2])
    await runFfmpeg(['-y', '-f', 'lavfi', '-i', 'sine=frequency=110:duration=2', '-c:a', 'libmp3lame', bgmPath])

    const shortOut1 = path.join(dir, 'short-img.mp4')
    const shortOut2 = path.join(dir, 'short-mp4.mp4')
    const shortCombined = path.join(dir, 'short-final.mp4')
    const shortSpec = videoSpec('short', 60)

    const r1 = await renderFaceFreeScene({
      visualPath: imgPath,
      isVideo: false,
      audioPath: audio1,
      bgmPath: '',
      burnSubtitles: false,
      outputPath: shortOut1,
      spec: shortSpec,
    })
    assert.ok(r1.bytes > 0)

    const r2 = await renderFaceFreeScene({
      visualPath: clipPath,
      isVideo: true,
      audioPath: audio2,
      bgmPath,
      bgmVolume: 0.1,
      burnSubtitles: false,
      outputPath: shortOut2,
      spec: shortSpec,
    })
    assert.ok(r2.bytes > 0)
    await combineScenes([shortOut1, shortOut2], shortCombined, shortSpec)
    const combinedProbe = await probeMedia(shortCombined)
    assert.ok(combinedProbe.bytes > 0)
    assert.equal(await probeDimensions(shortCombined), '1080x1920')

    const longOut = path.join(dir, 'long-mp4.mp4')
    const longSpec = videoSpec('long', 300)
    const rLong = await renderFaceFreeScene({
      visualPath: clipPath,
      isVideo: true,
      audioPath: audio1,
      bgmPath,
      bgmVolume: 0.1,
      burnSubtitles: false,
      outputPath: longOut,
      spec: longSpec,
    })
    assert.ok(rLong.bytes > 0)
    assert.equal(await probeDimensions(longOut), '1920x1080')
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test('face-free-scenes job supports per-scene visuals, no default BGM, retry preservation, and final combine', async () => {
  const originalFetch = global.fetch
  try {
    global.fetch = async () => new Response(JSON.stringify({
      user: { id: 'admin-ff-1', email: 'admin@example.test', role: 'useradmin' },
    }), { status: 200, headers: { 'Content-Type': 'application/json' } })

    const postId = '507f1f77bcf86cd799439011'
    const imgId = '507f1f77bcf86cd799439012'
    const mp4Id = '507f1f77bcf86cd799439013'
    const sequenceMedia = [14, 15, 16].map((suffix, index) => ({
      id: `507f1f77bcf86cd7994390${String(suffix).padStart(2, '0')}`,
      filename: `candidate-${index + 1}.png`,
      mimeType: 'image/png',
      url: `https://media.aheadterra.com/candidate-${index + 1}.png`,
    }))
    const jobs = new Map()
    let seq = 1
    const payload = {
      async findByID({ collection, id }) {
        if (collection === 'posts' && id === postId) return { id: postId, title: 'Cosmic Horoscope', slug: 'cosmic', content: {}, author: {} }
        if (collection === 'public-media' && id === imgId) return { id: imgId, filename: 'planet.jpg', mimeType: 'image/jpeg', url: 'https://media.aheadterra.com/planet.jpg', altText: 'Planet' }
        if (collection === 'public-media' && id === mp4Id) return { id: mp4Id, filename: 'galaxy.mp4', mimeType: 'video/mp4', url: 'https://media.aheadterra.com/galaxy.mp4', altText: 'Galaxy' }
        if (collection === 'public-media') return sequenceMedia.find((item) => item.id === id) || null
        if (collection === 'ai-video-jobs') return jobs.get(id) || null
        return null
      },
      async find({ collection }) {
        if (collection === 'ai-video-jobs') return { docs: [...jobs.values()] }
        return { docs: [] }
      },
      async create({ collection, data }) {
        if (collection === 'ai-video-jobs') {
          const id = `507f1f77bcf86cd7994390${String(20 + seq++).padStart(2, '0')}`
          const doc = { id, _id: id, ...data }
          jobs.set(id, doc)
          return doc
        }
        throw new Error(`Unexpected create: ${collection}`)
      },
      async update({ collection, id, data }) {
        if (collection === 'ai-video-jobs') {
          const next = { ...jobs.get(id), ...data }
          jobs.set(id, next)
          return next
        }
        return data
      },
    }

    const createRes = await handleAiVideoRequest(new Request('https://cms.test/api/cms-auth/ai-blog-video', {
      method: 'POST',
      headers: { Authorization: 'Bearer tok', 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'create', postId, videoFormat: 'long', videoMode: 'face-free-scenes', durationSeconds: 300 }),
    }), { getPayload: async () => payload })
    assert.equal(createRes.status, 201)
    const created = await createRes.json()
    assert.equal(created.job.videoMode, 'face-free-scenes')
    assert.equal(created.job.backgroundMusicId, '')
    assert.equal(created.job.burnSubtitles, true)

    const jobId = created.job.id
    const job = jobs.get(jobId)
    job.scenes = [
      {
        order: 0,
        heading: 'Scene 1',
        narration: 'First cosmic scene narration.',
        estimatedDuration: 15,
        status: 'pending',
        visualMedia: sequenceMedia[0].id,
        visualCandidates: sequenceMedia.map((media, index) => ({
          candidateId: `scene-candidate-${index + 1}`,
          visualMedia: media.id,
        })),
        selectedVisualCandidates: sequenceMedia.map((media, index) => ({
          candidateId: `scene-candidate-${index + 1}`,
          visualMedia: media.id,
        })),
        visualApproved: true,
        scriptApproved: true,
        audioApproved: true,
      },
      { order: 1, heading: 'Scene 2', narration: 'Second galaxy scene narration.', estimatedDuration: 15, status: 'pending', visualMedia: mp4Id, visualApproved: true, scriptApproved: true, audioApproved: true },
    ]
    job.visualTimeline = []
    job.status = 'script-ready'

    const renderedCalls = []
    const timelineCalls = []
    let failSecond = true
    const services = {
      downloadAvatarMedia: async (_asset, outPath) => { await import('node:fs/promises').then((fs) => fs.writeFile(outPath, Buffer.from('stub'))) },
      synthesizeHindiAudio: async (_text, outPath) => {
        await import('node:fs/promises').then((fs) => fs.writeFile(outPath, Buffer.from('mp3')))
        return { cues: [{ part: 'Test', start: 0, end: 1500 }] }
      },
      uploadVideoArtifact: async (filePath) => ({ key: `ai-video/${path.basename(filePath)}`, url: `https://media.aheadterra.com/ai-video/${path.basename(filePath)}` }),
      renderFaceFreeScene: async (opts) => {
        renderedCalls.push({ isVideo: opts.isVideo, bgmPath: opts.bgmPath, width: opts.spec.width, height: opts.spec.height })
        if (opts.isVideo && failSecond) {
          failSecond = false
          throw Object.assign(new Error('Simulated transient FFmpeg error'), { code: 'ffmpeg_transient' })
        }
        await import('node:fs/promises').then((fs) => fs.writeFile(opts.outputPath, Buffer.from('mp4')))
        return { bytes: 1234 }
      },
      renderVisualTimelineVideo: async (opts) => {
        timelineCalls.push(opts)
        await import('node:fs/promises').then((fs) => fs.writeFile(opts.outputPath, Buffer.from('timeline-mp4')))
        return { bytes: 5678 }
      },
    }

    const r0 = await handleAiVideoRequest(new Request('https://cms.test/api/cms-auth/ai-blog-video', {
      method: 'POST',
      headers: { Authorization: 'Bearer tok', 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'render-scene', postId, jobId, sceneIndex: 0 }),
    }), { getPayload: async () => payload, services })
    const r0Body = await r0.clone().text()
    assert.equal(r0.status, 200, r0Body)
    assert.equal(timelineCalls.length, 1, 'A selected scene sequence should render after the base scene clip')
    assert.deepEqual(timelineCalls[0].visualPaths.map((file) => path.basename(file)), [
      'scene-0-candidate-1.png',
      'scene-0-candidate-2.png',
      'scene-0-candidate-3.png',
    ])
    assert.equal(timelineCalls[0].audioSourcePath, timelineCalls[0].outputPath, 'The rendered scene audio remains the sequence audio source')

    const r1Fail = await handleAiVideoRequest(new Request('https://cms.test/api/cms-auth/ai-blog-video', {
      method: 'POST',
      headers: { Authorization: 'Bearer tok', 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'render-scene', postId, jobId, sceneIndex: 1 }),
    }), { getPayload: async () => payload, services })
    assert.equal(r1Fail.status, 502)
    assert.equal(jobs.get(jobId).scenes[0].status, 'rendered')
    assert.equal(jobs.get(jobId).scenes[1].status, 'failed')

    const r1Retry = await handleAiVideoRequest(new Request('https://cms.test/api/cms-auth/ai-blog-video', {
      method: 'POST',
      headers: { Authorization: 'Bearer tok', 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'render-scene', postId, jobId, sceneIndex: 1 }),
    }), { getPayload: async () => payload, services })
    assert.equal(r1Retry.status, 200)
    assert.equal(renderedCalls[0].isVideo, false)
    assert.equal(renderedCalls[0].bgmPath, '')
    assert.equal(renderedCalls[0].width, 1920)
    assert.equal(renderedCalls[1].isVideo, true)
    assert.equal(jobs.get(jobId).status, 'preview-ready')
  } finally {
    global.fetch = originalFetch
  }
})

test('hybrid-face-scenes routes explicit avatar-lipsync scenes to lip-sync and keeps remaining scenes face-free', async () => {
  const originalFetch = global.fetch
  try {
    global.fetch = async () => new Response(JSON.stringify({
      user: { id: 'admin-hyb-1', email: 'admin@example.test', role: 'useradmin' },
    }), { status: 200, headers: { 'Content-Type': 'application/json' } })

    const postId = '507f1f77bcf86cd799439031'
    const avatarId = '507f1f77bcf86cd799439032'
    const visualId = '507f1f77bcf86cd799439033'
    const jobs = new Map()
    const payload = {
      async findByID({ collection, id }) {
        if (collection === 'posts' && id === postId) return { id: postId, title: 'Hybrid Video', slug: 'hybrid', content: {}, author: {} }
        if (collection === 'public-media' && id === avatarId) return { id: avatarId, filename: 'avatar.jpg', mimeType: 'image/jpeg', url: 'https://media.aheadterra.com/avatar.jpg' }
        if (collection === 'public-media' && id === visualId) return { id: visualId, filename: 'temple.mp4', mimeType: 'video/mp4', url: 'https://media.aheadterra.com/temple.mp4' }
        if (collection === 'ai-video-jobs') return jobs.get(id) || null
        return null
      },
      async find({ collection }) {
        if (collection === 'ai-video-jobs') return { docs: [...jobs.values()] }
        return { docs: [] }
      },
      async create({ collection, data }) {
        if (collection === 'ai-video-jobs') {
          const id = '507f1f77bcf86cd799439034'
          const doc = { id, _id: id, ...data }
          jobs.set(id, doc)
          return doc
        }
        throw new Error(`Unexpected create: ${collection}`)
      },
      async update({ collection, id, data }) {
        if (collection === 'ai-video-jobs') {
          const next = { ...jobs.get(id), ...data }
          jobs.set(id, next)
          return next
        }
        return data
      },
    }

    const createRes = await handleAiVideoRequest(new Request('https://cms.test/api/cms-auth/ai-blog-video', {
      method: 'POST',
      headers: { Authorization: 'Bearer tok', 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'create', postId, videoFormat: 'short', videoMode: 'hybrid-face-scenes', durationSeconds: 60, avatarId }),
    }), { getPayload: async () => payload })
    assert.equal(createRes.status, 201)
    const jobId = (await createRes.json()).job.id
    const job = jobs.get(jobId)
    job.scenes = [
      { order: 0, heading: 'Intro', narration: 'Namaste from my studio.', estimatedDuration: 10, status: 'pending', sceneMode: 'face-free' },
      { order: 1, heading: 'Temple', narration: 'Look at this temple scene.', estimatedDuration: 10, status: 'pending', sceneMode: 'face-free', visualMedia: visualId, visualApproved: true, scriptApproved: true, audioApproved: true },
    ]
    job.status = 'script-ready'

    const updRes = await handleAiVideoRequest(new Request('https://cms.test/api/cms-auth/ai-blog-video', {
      method: 'POST',
      headers: { Authorization: 'Bearer tok', 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'update-face-free-options', postId, jobId, sceneIndex: 0, sceneMode: 'avatar-lipsync' }),
    }), { getPayload: async () => payload })
    assert.equal(updRes.status, 200)
    assert.equal(jobs.get(jobId).scenes[0].sceneMode, 'avatar-lipsync')
    assert.equal(jobs.get(jobId).scenes[1].sceneMode, 'face-free')

    let lipSyncCount = 0
    let faceFreeCount = 0
    const { writeFile } = await import('node:fs/promises')
    const { spawn } = await import('node:child_process')
    const services = {
      downloadAvatarMedia: async (_asset, outPath) => { await writeFile(outPath, Buffer.from('stub')) },
      synthesizeHindiAudio: async (_text, outPath) => {
        await writeFile(outPath, Buffer.from('mp3'))
        return { cues: [{ part: 'Test', start: 0, end: 1500 }] }
      },
      uploadVideoArtifact: async (filePath) => ({ key: `ai-video/${path.basename(filePath)}`, url: `https://media.aheadterra.com/ai-video/${path.basename(filePath)}` }),
      renderLipSyncScene: async ({ outputPath }) => {
        lipSyncCount += 1
        await new Promise((resolve, reject) => {
          const child = spawn(getFfmpegPath(), ['-y', '-f', 'lavfi', '-i', 'color=c=0x1e293b:s=640x360:d=1', '-f', 'lavfi', '-i', 'sine=frequency=440:duration=1', '-c:v', 'libx264', '-c:a', 'aac', outputPath], { stdio: 'ignore' })
          child.on('error', reject)
          child.on('close', (c) => (c === 0 ? resolve() : reject(new Error(`ffmpeg ${c}`))))
        })
        return { bytes: 1000, provider: 'sadtalker' }
      },
      renderFaceFreeScene: async (opts) => {
        faceFreeCount += 1
        assert.equal(opts.isVideo, true)
        await writeFile(opts.outputPath, Buffer.from('mp4'))
        return { bytes: 1200 }
      },
    }

    const r0 = await handleAiVideoRequest(new Request('https://cms.test/api/cms-auth/ai-blog-video', {
      method: 'POST',
      headers: { Authorization: 'Bearer tok', 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'render-scene', postId, jobId, sceneIndex: 0 }),
    }), { getPayload: async () => payload, services })
    const r0Body = await r0.clone().text()
    assert.equal(r0.status, 200, r0Body)

    const r1 = await handleAiVideoRequest(new Request('https://cms.test/api/cms-auth/ai-blog-video', {
      method: 'POST',
      headers: { Authorization: 'Bearer tok', 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'render-scene', postId, jobId, sceneIndex: 1 }),
    }), { getPayload: async () => payload, services })
    assert.equal(r1.status, 200)
    assert.equal(lipSyncCount, 1)
    assert.equal(faceFreeCount, 1)
    assert.equal(jobs.get(jobId).scenes[0].provider, 'sadtalker')
    assert.equal(jobs.get(jobId).scenes[1].provider, 'face-free-renderer')
  } finally {
    global.fetch = originalFetch
  }
})
