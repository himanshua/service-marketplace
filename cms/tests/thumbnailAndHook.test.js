import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import sharp from 'sharp'
import { buildPrimaryThumbnailConcepts, composePrimaryThumbnail } from '../lib/primaryThumbnail.js'
import { handleAiVideoRequest, prependOpeningHookAudioIfNeeded } from '../lib/aiVideoHttp.js'
import {
  STALE_THUMBNAIL_LOCK_MIN_AGE_MS,
  inspectPrimaryThumbnailLock,
  persistCloudflareImageResultWithR2Backup,
  primaryThumbnailActiveLockIdentity,
  primaryThumbnailRecoveryR2Key,
  recoverCloudflareImageFromR2,
  releaseStalePrimaryThumbnailLock,
} from '../lib/cloudflareSceneImages.js'

test('buildPrimaryThumbnailConcepts produces 3 distinct variants incorporating Blog Post title, content, and approved script', () => {
  const concepts = buildPrimaryThumbnailConcepts({
    title: 'Video Title',
    postTitle: 'कर्क राशि 2027 राशिफल',
    postContent: 'गुरु गोचर से करियर में नई दिशा और स्थिरता के संकेत।',
    script: 'इस साल सावधानीपूर्वक लिए गए निर्णय लाभ देंगे।',
    tags: [{ name: 'Kark Rashi' }, { name: 'Cancer 2027' }],
  })
  assert.equal(concepts.length, 3)
  assert.deepEqual(concepts.map((c) => c.designVariant), ['editorial', 'outcome', 'documentary'])
  assert.equal(new Set(concepts.map((c) => c.headline)).size, 3)
  for (const c of concepts) {
    assert.match(c.visualPrompt, /कर्क राशि 2027 राशिफल/)
    assert.match(c.visualPrompt, /गुरु गोचर से करियर/)
    assert.match(c.visualPrompt, /सावधानीपूर्वक लिए गए निर्णय/)
  }
})

test('composePrimaryThumbnail renders visible Hindi Devanagari headline and AheadTerra branding at 1280x720', async () => {
  const bg = await sharp({
    create: { width: 1280, height: 720, channels: 4, background: { r: 220, g: 232, b: 245, alpha: 1 } },
  }).png().toBuffer()

  const result = await composePrimaryThumbnail({
    backgroundBuffer: bg,
    headline: 'कर्क राशि 2027: बड़ी भविष्यवाणी',
  })
  assert.equal(result.width, 1280)
  assert.equal(result.height, 720)
  assert.equal(result.brandLabel, 'AHEADTERRA')
  assert.equal(result.fontLanguage, 'hi')

  const meta = await sharp(result.buffer).metadata()
  assert.equal(meta.width, 1280)
  assert.equal(meta.height, 720)

  const bgRaw = await sharp(bg).resize(1280, 720).removeAlpha().raw().toBuffer()
  const outRaw = await sharp(result.buffer).raw().toBuffer()
  let changedPixels = 0
  for (let i = 0; i < bgRaw.length; i += 3) {
    const diff = Math.abs(bgRaw[i] - outRaw[i])
      + Math.abs(bgRaw[i + 1] - outRaw[i + 1])
      + Math.abs(bgRaw[i + 2] - outRaw[i + 2])
    if (diff > 50) changedPixels += 1
  }
  assert.ok(changedPixels > 10000, `Expected prominent rendered Hindi headline and brand badge pixels, got ${changedPixels}`)
})

test('generate-primary-thumbnails protects approved thumbnail without explicit confirmation and generate-opening-hook prevents duplicates', async () => {
  const originalFetch = global.fetch
  global.fetch = async () => new Response(JSON.stringify({
    user: { id: 'admin-1', email: 'admin@aheadterra.com', role: 'useradmin' },
  }), { status: 200, headers: { 'Content-Type': 'application/json' } })

  try {
    const JOB_ID = '507f1f77bcf86cd799436601'
    const POST_ID = '507f1f77bcf86cd799436602'
    const jobsMap = new Map([[JOB_ID, {
      id: JOB_ID,
      _id: JOB_ID,
      post: POST_ID,
      title: 'Kark Rashi 2027',
      videoFormat: 'short',
      videoMode: 'face-free-scenes',
      status: 'script-ready',
      approved: false,
      script: 'Kark rashi ke liye 2027 mein career sudhar ke yog hain.',
      primaryThumbnailApproved: true,
      primaryThumbnail: 'approved-thumb-1',
      visualTimelineApproved: true,
      scenes: [
        { order: 1, heading: 'Scene 1', narration: 'Pehla scene.', visualMedia: 'img-1', audioKey: 'aud-1', status: 'pending' },
        { order: 2, heading: 'Scene 2', narration: 'Dusra scene.', visualMedia: 'img-2', audioKey: 'aud-2', status: 'pending' },
      ],
    }]])
    const postsMap = new Map([[POST_ID, {
      id: POST_ID,
      _id: POST_ID,
      title: 'कर्क राशि 2027 संपूर्ण राशिफल',
      content: { root: { children: [{ text: '2027 में कर्क राशि के लिए करियर और धन में प्रगति के संकेत।' }] } },
      tags: [{ name: 'Kark Rashi' }],
    }]])

    const payload = {
      async findByID({ collection, id }) {
        if (collection === 'ai-video-jobs') return jobsMap.get(String(id)) || null
        if (collection === 'posts') return postsMap.get(String(id)) || null
        return null
      },
      async find() { return { docs: [] } },
      async update({ collection, id, data }) {
        if (collection === 'ai-video-jobs') {
          const next = { ...jobsMap.get(String(id)), ...data }
          jobsMap.set(String(id), next)
          return next
        }
        return null
      },
    }

    let hookCalls = 0
    const services = {
      fetchImpl: async () => {
        hookCalls += 1
        return new Response(JSON.stringify({
          model: 'gemini-2.5-flash',
          choices: [{
            message: {
              content: JSON.stringify({
                narration: hookCalls === 1
                  ? 'क्या 2027 में कर्क राशि की किस्मत बदलेगी?'
                  : '2027 में कर्क राशि के लिए नया मोड़!',
                overlayText: hookCalls === 1 ? 'कर्क राशि 2027' : 'नया मोड़ 2027',
                visualPrompt: 'Bright golden sunrise over modern European skyline, photorealistic, no text.',
              }),
            },
          }],
        }), { status: 200, headers: { 'Content-Type': 'application/json' } })
      },
    }
    const post = (body) => handleAiVideoRequest(
      new Request('https://cms.test/api/cms-auth/ai-blog-video', {
        method: 'POST',
        headers: { Authorization: 'Bearer tok', 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      }),
      { getPayload: async () => payload, env: { OPENAI_API_KEY: 'mock-key' }, services },
    )

    // 1. Approved thumbnail cannot be replaced without confirmReplaceApproved: true
    const blockedThumb = await post({
      action: 'generate-primary-thumbnails',
      jobId: JOB_ID,
      confirmedEstimatedNeurons: true,
    })
    assert.equal(blockedThumb.status, 409)
    assert.equal((await blockedThumb.json()).reason, 'approved_thumbnail_confirmation_required')
    assert.equal(jobsMap.get(JOB_ID).primaryThumbnail, 'approved-thumb-1')

    // 2. First generate-opening-hook inserts as order 1, shifts existing scenes, preserves their media/audio, resets timeline approval
    const hookRes = await post({ action: 'generate-opening-hook', jobId: JOB_ID })
    assert.equal(hookRes.status, 200)
    const hookBody = await hookRes.json()
    assert.equal(hookBody.ok, true)
    const updatedJob = jobsMap.get(JOB_ID)
    assert.equal(updatedJob.scenes.length, 3)
    assert.equal(updatedJob.scenes[0].order, 1)
    assert.equal(updatedJob.scenes[0].heading, 'Opening Hook (3s)')
    assert.equal(updatedJob.scenes[0].estimatedDuration, 3)
    assert.equal(updatedJob.scenes[1].order, 2)
    assert.equal(updatedJob.scenes[1].visualMedia, 'img-1')
    assert.equal(updatedJob.scenes[1].audioKey, 'aud-1')
    assert.equal(updatedJob.scenes[2].order, 3)
    assert.equal(updatedJob.scenes[2].visualMedia, 'img-2')
    assert.equal(updatedJob.visualTimelineApproved, false)

    // 3. Duplicate hook rejected without replaceExistingHook: true
    const dupHook = await post({ action: 'generate-opening-hook', jobId: JOB_ID })
    assert.equal(dupHook.status, 409)
    assert.equal((await dupHook.json()).reason, 'opening_hook_already_exists')
    assert.equal(hookCalls, 1)

    // 4. Explicit replaceExistingHook: true replaces Scene 1 only (still 3 scenes total)
    const repHook = await post({ action: 'generate-opening-hook', jobId: JOB_ID, replaceExistingHook: true })
    assert.equal(repHook.status, 200)
    assert.equal(jobsMap.get(JOB_ID).scenes.length, 3)
    assert.equal(jobsMap.get(JOB_ID).scenes[0].overlayText, 'नया मोड़ 2027')
    assert.equal(hookCalls, 2)
  } finally {
    global.fetch = originalFetch
  }
})

test('prependOpeningHookAudioIfNeeded prepends [hook, originalCombinedAudio] in order and is idempotent on retry', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'aheadterra-hook-audio-'))
  try {
    const downloads = []
    const concatCalls = []
    const uploads = []
    const r2Download = async (key, dest) => {
      downloads.push(key)
      await fs.writeFile(dest, Buffer.from(`audio:${key}`))
    }
    const runConcatAudio = async (inputs, output) => {
      const contents = []
      for (const file of inputs) contents.push((await fs.readFile(file)).toString())
      concatCalls.push(contents)
      await fs.writeFile(output, Buffer.from(contents.join(' | ')))
    }
    const probeDur = async () => 63.25
    const runUploadArtifact = async (localPath, key, mime) => {
      uploads.push({ key, mime, bytes: (await fs.readFile(localPath)).toString() })
      return { key }
    }

    const job = {
      id: '507f1f77bcf86cd799436699',
      combinedAudioKey: 'aheadterra/video/public/orig-combined.wav',
      combinedAudioDurationSec: 60,
      scenes: [
        { order: 1, heading: 'Opening Hook (3s)', audioKey: 'aheadterra/video/public/hook-0.wav', audioDurationSec: 3.25 },
        { order: 2, heading: 'P1', narration: 'One' },
        { order: 3, heading: 'P2', narration: 'Two' },
        { order: 4, heading: 'P3', narration: 'Three' },
      ],
    }

    // 1. First call merges [hook, originalCombined] in exact order and uploads with deterministic marker
    const first = await prependOpeningHookAudioIfNeeded({
      job,
      directory: dir,
      r2Download,
      runConcatAudio,
      probeDur,
      runUploadArtifact,
      env: {},
    })
    assert.equal(first.prepended, true)
    assert.equal(first.alreadyMerged, false)
    assert.equal(first.durationSec, 63.25)
    assert.match(first.key, /hook-merged-[a-f0-9]{12}\.wav$/)
    assert.deepEqual(downloads, ['aheadterra/video/public/hook-0.wav', 'aheadterra/video/public/orig-combined.wav'])
    assert.deepEqual(concatCalls, [['audio:aheadterra/video/public/hook-0.wav', 'audio:aheadterra/video/public/orig-combined.wav']])
    assert.equal(uploads[0].bytes, 'audio:aheadterra/video/public/hook-0.wav | audio:aheadterra/video/public/orig-combined.wav')

    // 2. Retry with merged combinedAudioKey skips concatenation completely (no duplicate hook)
    const second = await prependOpeningHookAudioIfNeeded({
      job: { ...job, combinedAudioKey: first.key, combinedAudioDurationSec: first.durationSec },
      directory: dir,
      r2Download,
      runConcatAudio,
      probeDur,
      runUploadArtifact,
      env: {},
    })
    assert.equal(second.prepended, false)
    assert.equal(second.alreadyMerged, true)
    assert.equal(second.key, first.key)
    assert.equal(concatCalls.length, 1, 'Retry must NOT re-concatenate or duplicate hook audio')
    assert.equal(uploads.length, 1, 'Retry must NOT re-upload duplicate merged audio')

    // 3. Replacing hook with a DIFFERENT hook audioKey on an already-merged combinedAudioKey is blocked cleanly
    await assert.rejects(
      () => prependOpeningHookAudioIfNeeded({
        job: {
          ...job,
          combinedAudioKey: first.key,
          combinedAudioDurationSec: first.durationSec,
          scenes: [
            { order: 1, heading: 'Opening Hook (3s)', audioKey: 'aheadterra/video/public/hook-REPLACED.wav', audioDurationSec: 3.1 },
            ...job.scenes.slice(1),
          ],
        },
        directory: dir,
        r2Download,
        runConcatAudio,
        probeDur,
        runUploadArtifact,
        env: {},
      }),
      (err) => err?.code === 'opening_hook_audio_already_merged' && err?.status === 409 && /duplicate hook audio/i.test(err.message),
    )
    assert.equal(concatCalls.length, 1, 'Must NOT concatenate a second hook onto already-merged audio')
    assert.equal(uploads.length, 1)
  } finally {
    await fs.rm(dir, { recursive: true, force: true })
  }
})

test('4-scene Short job with Opening Hook keeps Scene 1 on 576x1024 + composeThumbnailTextOverlay Devanagari path', async () => {
  const originalFetch = global.fetch
  global.fetch = async () => new Response(JSON.stringify({
    user: { id: 'admin-1', email: 'admin@aheadterra.com', role: 'useradmin' },
  }), { status: 200, headers: { 'Content-Type': 'application/json' } })

  try {
    const JOB_ID = '507f1f77bcf86cd799436688'
    const jobsMap = new Map([[JOB_ID, {
      id: JOB_ID,
      _id: JOB_ID,
      title: 'Kark Rashi Hook Test',
      videoFormat: 'short',
      videoMode: 'face-free-scenes',
      status: 'script-ready',
      approved: false,
      scenes: [
        { order: 1, heading: 'Opening Hook (3s)', narration: 'क्या 2027 में बदलाव होगा?', overlayText: 'कर्क राशि 2027', visualPrompt: 'Golden sunrise over European skyline, photorealistic, no text.', sceneMode: 'face-free', status: 'pending' },
        { order: 2, heading: 'P1', narration: 'One.', sceneMode: 'face-free', status: 'pending' },
        { order: 3, heading: 'P2', narration: 'Two.', sceneMode: 'face-free', status: 'pending' },
        { order: 4, heading: 'P3', narration: 'Three.', sceneMode: 'face-free', status: 'pending' },
      ],
    }]])
    const portraitPng = await sharp({
      create: { width: 576, height: 1024, channels: 4, background: { r: 225, g: 235, b: 248, alpha: 1 } },
    }).png().toBuffer()
    const fluxCalls = []
    const payload = {
      async findByID({ collection, id }) {
        if (collection === 'ai-video-jobs') return jobsMap.get(String(id)) || null
        return null
      },
      async find() { return { docs: [] } },
      async create({ collection, data }) {
        return { id: 'hook-media-1', _id: 'hook-media-1', ...data, url: 'https://media.test/hook-1.jpg' }
      },
      async update({ id, data }) {
        const next = { ...jobsMap.get(String(id)), ...data }
        jobsMap.set(String(id), next)
        return next
      },
    }
    const services = {
      reserveCloudflareImageSlot: async () => ({ release: async () => {} }),
      fetchImpl: async (input) => {
        const form = await input.formData()
        fluxCalls.push({ width: form.get('width'), height: form.get('height') })
        return new Response(portraitPng, { status: 200, headers: { 'Content-Type': 'image/png' } })
      },
      uploadPublicMediaR2Object: async (_buf, mime, filename) => ({
        objectKey: `aheadterra/media/public/${filename}`,
        bucket: 'aheadterra-media',
        r2UploadStatus: 'ok',
        mimeType: mime,
      }),
      headR2Object: async () => ({ ok: true, contentLength: portraitPng.length }),
    }
    const res = await handleAiVideoRequest(
      new Request('https://cms.test/api/cms-auth/ai-blog-video', {
        method: 'POST',
        headers: { Authorization: 'Bearer tok', 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'generate-scene-images',
          jobId: JOB_ID,
          sceneIndex: 0,
          replaceExisting: true,
          bypassCache: true,
          customPrompt: 'Bright golden sunrise over modern European skyline, no text',
        }),
      }),
      {
        getPayload: async () => payload,
        env: { CLOUDFLARE_SCENE_IMAGES_ENABLED: 'true', CLOUDFLARE_ACCOUNT_ID: 'acct', CLOUDFLARE_API_TOKEN: 'tok', R2_BUCKET: 'aheadterra-media' },
        services,
      },
    )
    assert.equal(res.status, 200)
    const body = await res.json()
    assert.equal(fluxCalls[0].width, '576')
    assert.equal(fluxCalls[0].height, '1024')
    assert.equal(body.sceneDiagnostics[0].overlayMode, 'composited-thumbnail')
    assert.equal(body.sceneDiagnostics[0].overlayText, 'कर्क राशि 2027')
    assert.equal(body.sceneDiagnostics[0].overlayLanguage, 'hi')
  } finally {
    global.fetch = originalFetch
  }
})

test('primary thumbnail actions remain allowed on approved jobs, block during uploading/rendering, and preserve cost/replace guards', async () => {
  const originalFetch = global.fetch
  global.fetch = async () => new Response(JSON.stringify({
    user: { id: 'admin-1', email: 'admin@aheadterra.com', role: 'useradmin' },
  }), { status: 200, headers: { 'Content-Type': 'application/json' } })

  try {
    const JOB_ID = '507f1f77bcf86cd799439997'
    const job = {
      id: JOB_ID,
      title: 'Leo 2027 Approved Short',
      status: 'approved',
      approved: true,
      outputKey: 'master/leo.mp4',
      outputUrl: 'https://media.aheadterra.com/master/leo.mp4',
      approvedOutputKey: 'master/leo.mp4',
      script: 'Singh Rashi 2027 horoscope narration script.',
      primaryThumbnailApproved: true,
      primaryThumbnailCandidates: [{
        candidateId: 'c1',
        headline: 'Leo 2027',
        visualPrompt: 'Golden sunlit balcony',
        designVariant: 'editorial',
        backgroundMedia: 'bg-1',
        compositeMedia: 'comp-1',
      }],
    }
    const payload = {
      findByID: async ({ collection }) => (collection === 'ai-video-jobs' ? { ...job } : null),
      update: async ({ data }) => Object.assign(job, data),
    }
    const call = (body) => handleAiVideoRequest(
      new Request('https://cms.aheadterra.com/api/cms-auth/ai-blog-video', {
        method: 'POST',
        headers: { Authorization: 'Bearer tok', 'Content-Type': 'application/json' },
        body: JSON.stringify({ jobId: JOB_ID, ...body }),
      }),
      { getPayload: async () => payload, env: { CLOUDFLARE_SCENE_IMAGES_ENABLED: 'true' }, services: {} },
    )

    // 1. Approved job still enforces confirmReplaceApproved
    const noConfirm = await call({ action: 'generate-primary-thumbnails', confirmedEstimatedNeurons: true })
    assert.equal(noConfirm.status, 409)
    assert.equal((await noConfirm.json()).reason, 'approved_thumbnail_confirmation_required')

    // 2. Approved job still enforces Neuron cost confirmation
    const noCost = await call({ action: 'generate-primary-thumbnails', confirmReplaceApproved: true })
    assert.equal(noCost.status, 409)
    assert.equal((await noCost.json()).reason, 'primary_thumbnail_cost_confirmation_required')

    // 3. Approved job allows approving an existing candidate without touching MP4/approvedOutputKey
    const approveRes = await call({ action: 'approve-primary-thumbnail', candidateIndex: 0 })
    assert.equal(approveRes.status, 200)
    assert.equal(job.outputKey, 'master/leo.mp4')
    assert.equal(job.approvedOutputKey, 'master/leo.mp4')
    assert.equal(job.primaryThumbnailApproved, true)

    // 4. Blocked while uploading
    job.status = 'uploading'
    const uploadingRes = await call({ action: 'generate-primary-thumbnails', confirmReplaceApproved: true, confirmedEstimatedNeurons: true })
    assert.equal(uploadingRes.status, 409)
    assert.equal((await uploadingRes.json()).reason, 'youtube_upload_in_progress')

    // 5. Blocked while rendering
    job.status = 'rendering'
    const renderingRes = await call({ action: 'approve-primary-thumbnail', candidateIndex: 0 })
    assert.equal(renderingRes.status, 409)
    assert.equal((await renderingRes.json()).reason, 'video_generation_in_progress')
  } finally {
    global.fetch = originalFetch
  }
})

test('media-reconciliation-locks.payloadJson allows >40k Base64 image payloads and preserves 8 MiB recovery cap', async () => {
  const { readFile } = await import('node:fs/promises')
  const { persistCloudflareImageResult } = await import('../lib/cloudflareSceneImages.js')

  const schemaSrc = await readFile(new URL('../collections/MediaReconciliationLocks.ts', import.meta.url), 'utf8')
  const match = schemaSrc.match(/name:\s*'payloadJson'[^}]*maxLength:\s*([\d_]+)/)
  assert.ok(match, 'Expected explicit maxLength on payloadJson')
  const maxLength = Number(match[1].replace(/_/g, ''))
  assert.equal(maxLength, 12_000_000)
  assert.ok(maxLength > 40_000 && maxLength < 16 * 1024 * 1024)

  // Realistic 60 KiB JPEG buffer -> ~80,000 Base64 chars (> Payload's 40k default)
  const realisticBuffer = Buffer.alloc(60 * 1024, 0xAB)
  let savedPayloadJson = ''
  const claim = { record: { id: 'lock-1', payloadJson: JSON.stringify({ state: 'claimed_not_submitted', requestHash: 'abc' }) } }
  const payload = {
    update: async ({ data }) => {
      assert.ok(data.payloadJson.length > 40_000)
      assert.ok(data.payloadJson.length <= maxLength)
      savedPayloadJson = data.payloadJson
      return { id: 'lock-1', ...data }
    },
  }
  await persistCloudflareImageResult(payload, claim, {
    buffer: realisticBuffer,
    mimeType: 'image/jpeg',
    filename: 'thumb.jpg',
    width: 1280,
    height: 720,
  })
  assert.equal(JSON.parse(savedPayloadJson).state, 'provider_succeeded_pending_persistence')

  // Existing 8 MiB recovery limit remains enforced
  await assert.rejects(
    () => persistCloudflareImageResult(payload, claim, {
      buffer: Buffer.alloc(8 * 1024 * 1024 + 1),
      mimeType: 'image/jpeg',
      filename: 'too-big.jpg',
    }),
    (error) => error?.code === 'cloudflare_result_recovery_unavailable',
  )
})

test('single-image generate-primary-thumbnail clamps prompts <=1600, calls Cloudflare once, and preserves approved thumbnail until explicit approval', async () => {
  const { MAX_VISUAL_PROMPT_LENGTH, buildPrimaryThumbnailConcept, buildPrimaryThumbnailConcepts, composePrimaryThumbnail, primaryThumbnailDimensions } = await import('../lib/primaryThumbnail.js')
  assert.deepEqual(primaryThumbnailDimensions('short'), { width: 576, height: 1024, aspect: '9:16' })
  assert.deepEqual(primaryThumbnailDimensions('long'), { width: 1280, height: 720, aspect: '16:9' })
  const hugeContent = 'Leo 2027 career finance astrology insight. '.repeat(200)
  const allConcepts = buildPrimaryThumbnailConcepts({ title: 'Leo 2027', postContent: hugeContent, script: hugeContent, videoFormat: 'short' })
  for (const c of allConcepts) {
    assert.ok(c.visualPrompt.length <= MAX_VISUAL_PROMPT_LENGTH, `Prompt exceeded ${MAX_VISUAL_PROMPT_LENGTH}: ${c.visualPrompt.length}`)
    assert.match(c.visualPrompt, /9:16/)
  }
  const single = buildPrimaryThumbnailConcept({
    title: 'Leo 2027',
    postContent: hugeContent,
    scenes: [{ overlayText: 'Singh Rashi' }, { heading: 'Career Growth' }],
    customPrompt: '',
    videoFormat: 'short',
  })
  assert.ok(single.visualPrompt.length <= MAX_VISUAL_PROMPT_LENGTH)
  assert.match(single.visualPrompt, /Singh Rashi/)
  assert.match(single.visualPrompt, /Career Growth/)
  const clampedCustom = buildPrimaryThumbnailConcept({ title: 'Leo 2027', postContent: hugeContent, customPrompt: 'x'.repeat(2000), videoFormat: 'short' })
  assert.equal(clampedCustom.visualPrompt.length, MAX_VISUAL_PROMPT_LENGTH)

  const shortBg = await sharp({
    create: { width: 576, height: 1024, channels: 3, background: { r: 24, g: 48, b: 96 } },
  }).jpeg({ quality: 80 }).toBuffer()
  const shortComposed = await composePrimaryThumbnail({ backgroundBuffer: shortBg, headline: 'सिंह राशि 2027', videoFormat: 'short' })
  assert.equal(shortComposed.width, 1080)
  assert.equal(shortComposed.height, 1920)
  assert.ok(shortComposed.buffer.length <= 2 * 1024 * 1024)

  const longBg = await sharp({
    create: { width: 1280, height: 720, channels: 3, background: { r: 24, g: 48, b: 96 } },
  }).jpeg({ quality: 80 }).toBuffer()
  const longComposed = await composePrimaryThumbnail({ backgroundBuffer: longBg, headline: 'Leo 2027 Guide', videoFormat: 'long' })
  assert.equal(longComposed.width, 1280)
  assert.equal(longComposed.height, 720)

  const originalFetch = global.fetch
  global.fetch = async () => new Response(JSON.stringify({
    user: { id: 'admin-1', email: 'admin@aheadterra.com', role: 'useradmin' },
  }), { status: 200, headers: { 'Content-Type': 'application/json' } })

  try {
    const JOB_ID = '507f1f77bcf86cd799439995'
    const jpeg9x16 = await sharp({
      create: { width: 576, height: 1024, channels: 3, background: { r: 24, g: 48, b: 96 } },
    }).jpeg({ quality: 80 }).toBuffer()
    const locks = new Map()
    const mediaMap = new Map()
    let mediaSeq = 1
    let cfCalls = 0
    let slotCalls = 0
    let shouldFailCf = false
    const job = {
      id: JOB_ID,
      title: 'Leo 2027 Approved Short',
      videoFormat: 'short',
      status: 'approved',
      approved: true,
      outputKey: 'master/leo.mp4',
      outputUrl: 'https://media.aheadterra.com/master/leo.mp4',
      approvedOutputKey: 'master/leo.mp4',
      script: 'Singh Rashi 2027 horoscope guidance.',
      primaryThumbnail: 'old-approved-media',
      primaryThumbnailHeadline: 'Old Approved Leo',
      primaryThumbnailApproved: true,
      primaryThumbnailApprovedAt: '2026-12-28T10:00:00.000Z',
      primaryThumbnailCandidates: [{
        candidateId: 'old-c1',
        headline: 'Old Approved Leo',
        visualPrompt: 'Original golden Leo sunrise',
        designVariant: 'editorial',
        backgroundMedia: 'old-bg',
        compositeMedia: 'old-approved-media',
      }],
    }
    const payload = {
      db: {
        collections: {
          'media-reconciliation-locks': {
            indexes: async () => [{ name: 'lockKey_1', unique: true, key: { lockKey: 1 } }],
            findOneAndUpdate: async () => null,
            deleteOne: async (filter) => {
              const cur = locks.get(filter.lockKey)
              if (cur && (!filter.payloadJson || cur.payloadJson === filter.payloadJson)) {
                locks.delete(filter.lockKey)
                return { deletedCount: 1 }
              }
              return { deletedCount: 0 }
            },
          },
        },
      },
      find: async ({ collection, where }) => {
        if (collection === 'media-reconciliation-locks') {
          const all = [...locks.values()]
          if (where?.lockKey?.equals) return { docs: all.filter((d) => d.lockKey === where.lockKey.equals) }
          if (where?.ownerId?.equals) return { docs: all.filter((d) => d.ownerId === where.ownerId.equals) }
          return { docs: all }
        }
        return { docs: [] }
      },
      findByID: async ({ collection, id }) => {
        if (collection === 'ai-video-jobs') return { ...job }
        if (collection === 'public-media') return mediaMap.get(String(id)) || null
        return null
      },
      create: async ({ collection, data }) => {
        if (collection === 'media-reconciliation-locks') {
          const doc = { id: `lock-${locks.size + 1}`, ...data }
          locks.set(data.lockKey, doc)
          return doc
        }
        if (collection === 'public-media') {
          const id = `media-${mediaSeq++}`
          const doc = { id, _id: id, url: `https://media.aheadterra.com/${id}.jpg`, ...data }
          mediaMap.set(id, doc)
          return doc
        }
        return { id: 'doc-1', ...data }
      },
      update: async ({ collection, id, data }) => {
        if (collection === 'media-reconciliation-locks') {
          const found = [...locks.values()].find((d) => d.id === id)
          if (found) Object.assign(found, data)
          return found
        }
        if (collection === 'ai-video-jobs') {
          Object.assign(job, data)
          return { ...job }
        }
        return { id, ...data }
      },
      delete: async ({ collection, id }) => {
        if (collection === 'media-reconciliation-locks') {
          for (const [k, v] of locks.entries()) {
            if (v.id === id) locks.delete(k)
          }
        }
        return { id }
      },
    }
    const call = (body) => handleAiVideoRequest(
      new Request('https://cms.aheadterra.com/api/cms-auth/ai-blog-video', {
        method: 'POST',
        headers: { Authorization: 'Bearer tok', 'Content-Type': 'application/json' },
        body: JSON.stringify({ jobId: JOB_ID, ...body }),
      }),
      {
        getPayload: async () => payload,
        env: { CLOUDFLARE_SCENE_IMAGES_ENABLED: 'true', CLOUDFLARE_ACCOUNT_ID: 'acct', CLOUDFLARE_API_TOKEN: 'tok', R2_BUCKET: 'aheadterra-media' },
        services: {
          cloudflareIndexVerified: true,
          reserveCloudflareImageSlot: async () => {
            slotCalls += 1
            return { release: async () => {} }
          },
          generateCloudflareSceneImage: async ({ width, height }) => {
            cfCalls += 1
            assert.equal(width, 576)
            assert.equal(height, 1024)
            if (shouldFailCf) throw Object.assign(new Error('Cloudflare failed'), { code: 'cloudflare_ai_failed', status: 502 })
            return { buffer: jpeg9x16, mimeType: 'image/jpeg', filename: `single-${cfCalls}.jpg`, width: 576, height: 1024, model: '@cf/black-forest-labs/flux-2-klein-4b', estimatedNeurons: 105 }
          },
          uploadPublicMediaR2Object: async (_buf, key) => ({ key, url: `https://media.aheadterra.com/${key}` }),
          headR2Object: async () => ({ exists: true }),
        },
      },
    )

    // 1. Rejects oversized customPrompt (>1600) before calling Cloudflare or reserving quota
    const badPrompt = await call({
      action: 'generate-primary-thumbnail',
      customPrompt: 'z'.repeat(1601),
      confirmReplaceApproved: true,
      confirmedEstimatedNeurons: true,
    })
    assert.equal(badPrompt.status, 400)
    assert.equal((await badPrompt.json()).reason, 'invalid_visual_prompt')
    assert.equal(cfCalls, 0)
    assert.equal(slotCalls, 0)

    // 2. Single generation calls Cloudflare ONCE, reserves 1 slot, and preserves existing approved thumbnail
    const genRes = await call({
      action: 'generate-primary-thumbnail',
      customPrompt: 'Golden sunlit European balcony with confident modern adult, clean left space for typography',
      headline: 'New Leo 2027 Cover',
      confirmReplaceApproved: true,
      confirmedEstimatedNeurons: true,
      cloudflareRequestId: 'req-single-1',
    })
    const genBody = await genRes.clone().json().catch(() => ({}))
    assert.equal(genRes.status, 200, JSON.stringify(genBody))
    assert.equal(cfCalls, 1)
    assert.equal(slotCalls, 1)
    assert.equal(job.primaryThumbnail, 'old-approved-media', 'Existing approved thumbnail must stay intact until explicit approval')
    assert.equal(job.primaryThumbnailHeadline, 'Old Approved Leo')
    assert.equal(job.primaryThumbnailApproved, true)
    assert.notEqual(job.primaryThumbnailCandidates[0].compositeMedia, 'old-approved-media')

    // 3. Explicit approval switches to the newly generated candidate
    const approveRes = await call({ action: 'approve-primary-thumbnail', candidateIndex: 0 })
    assert.equal(approveRes.status, 200)
    assert.equal(job.primaryThumbnail, job.primaryThumbnailCandidates[0].compositeMedia)
    assert.equal(job.primaryThumbnailApproved, true)

    // 4. Failed regeneration preserves previous candidate and approval
    const prevCandidate = job.primaryThumbnailCandidates[0].compositeMedia
    shouldFailCf = true
    const failRes = await call({
      action: 'generate-primary-thumbnail',
      customPrompt: 'Another sunlit Leo portrait prompt',
      confirmReplaceApproved: true,
      confirmedEstimatedNeurons: true,
      cloudflareRequestId: 'req-single-2',
    })
    assert.ok(failRes.status >= 500)
    assert.equal(job.primaryThumbnailCandidates[0].compositeMedia, prevCandidate)
    assert.equal(job.primaryThumbnail, prevCandidate)
    assert.equal(job.primaryThumbnailApproved, true)
  } finally {
    global.fetch = originalFetch
  }
})

function makeLockPayload(initialDocs = []) {
  const docs = initialDocs.map((d, i) => ({ id: d.id || `lock-${i + 1}`, ...d }))
  const match = (doc, where = {}) => {
    if (where.lockKey?.equals) return doc.lockKey === where.lockKey.equals
    if (where.ownerId?.equals) return doc.ownerId === where.ownerId.equals
    return true
  }
  return {
    docs,
    db: {
      collections: {
        'media-reconciliation-locks': {
          collection: {
            indexes: async () => [{ unique: true, key: { lockKey: 1 } }],
            deleteOne: async (filter) => {
              const idx = docs.findIndex((d) => d.lockKey === filter.lockKey && d.payloadJson === filter.payloadJson)
              if (idx < 0) return { deletedCount: 0 }
              docs.splice(idx, 1)
              return { deletedCount: 1 }
            },
          },
        },
      },
    },
    async find({ where }) {
      return { docs: docs.filter((d) => match(d, where)) }
    },
    async delete({ id }) {
      const idx = docs.findIndex((d) => d.id === id)
      if (idx >= 0) docs.splice(idx, 1)
      return { id }
    },
  }
}

test('inspectPrimaryThumbnailLock blocks old pending locks (outcome_unknown), recovered results, reconciliation states, and owner mismatches', async () => {
  const jobId = '6b328b8d28675063002658a3'
  const id = primaryThumbnailActiveLockIdentity(jobId)
  const reqKey = 'cf-ai-request:42e7c92742dbdbb807e6eaa40c1d38df629265bf01399857a26002a22dce9930'
  const now = Date.parse('2026-12-29T00:00:00.000Z')
  const staleIso = new Date(now - STALE_THUMBNAIL_LOCK_MIN_AGE_MS - 60_000).toISOString()
  const veryOldIso = new Date(now - 24 * 60 * 60 * 1000).toISOString()
  const freshIso = new Date(now - 60_000).toISOString()

  // 1. Even a 24h-old provider_submission_pending with recoveredResult: null must NOT be cleared
  {
    const payload = makeLockPayload([
      { lockKey: id.activeLockKey, ownerId: id.activeOwnerId, payloadJson: JSON.stringify({ state: 'active_request', requestLockKey: reqKey, submittedAt: veryOldIso }) },
      { lockKey: reqKey, ownerId: id.requestOwnerId, payloadJson: JSON.stringify({ state: 'provider_submission_pending', recoveredResult: null, updatedAt: veryOldIso }) },
    ])
    const res = await inspectPrimaryThumbnailLock(payload, { jobId, now })
    assert.equal(res.eligible, false)
    assert.equal(res.reason, 'outcome_unknown')
    await assert.rejects(() => releaseStalePrimaryThumbnailLock(payload, { jobId, now }), { code: 'outcome_unknown' })
    assert.equal(payload.docs.length, 2)
  }

  // 2. Missing request record must NOT be cleared (outcome_unknown)
  {
    const payload = makeLockPayload([
      { lockKey: id.activeLockKey, ownerId: id.activeOwnerId, payloadJson: JSON.stringify({ state: 'active_request', requestLockKey: reqKey, submittedAt: veryOldIso }) },
    ])
    const res = await inspectPrimaryThumbnailLock(payload, { jobId, now })
    assert.equal(res.eligible, false)
    assert.equal(res.reason, 'outcome_unknown')
    assert.equal(payload.docs.length, 1)
  }

  // 3. Recent unsubmitted claim must NOT be cleared
  {
    const payload = makeLockPayload([
      { lockKey: id.activeLockKey, ownerId: id.activeOwnerId, payloadJson: JSON.stringify({ state: 'active_request', requestLockKey: reqKey, submittedAt: freshIso }) },
      { lockKey: reqKey, ownerId: id.requestOwnerId, payloadJson: JSON.stringify({ state: 'claimed_not_submitted', updatedAt: freshIso }) },
    ])
    const res = await inspectPrimaryThumbnailLock(payload, { jobId, now })
    assert.equal(res.eligible, false)
    assert.equal(res.reason, 'lock_not_stale_yet')
    assert.equal(payload.docs.length, 2)
  }

  // 4. Lock with recoveredResult must NEVER be cleared
  {
    const payload = makeLockPayload([
      { lockKey: id.activeLockKey, ownerId: id.activeOwnerId, payloadJson: JSON.stringify({ state: 'active_request', requestLockKey: reqKey, submittedAt: staleIso }) },
      { lockKey: reqKey, ownerId: id.requestOwnerId, payloadJson: JSON.stringify({ state: 'provider_submission_pending', recoveredResult: { base64: 'AAAA' }, updatedAt: staleIso }) },
    ])
    const res = await inspectPrimaryThumbnailLock(payload, { jobId, now })
    assert.equal(res.eligible, false)
    assert.equal(res.reason, 'result_present_reconciliation_required')
  }

  // 5. Reconciliation state must NEVER be cleared
  {
    const payload = makeLockPayload([
      { lockKey: id.activeLockKey, ownerId: id.activeOwnerId, payloadJson: JSON.stringify({ state: 'active_request', requestLockKey: reqKey, submittedAt: staleIso }) },
      { lockKey: reqKey, ownerId: id.requestOwnerId, payloadJson: JSON.stringify({ state: 'provider_succeeded_pending_persistence', updatedAt: staleIso }) },
    ])
    const res = await inspectPrimaryThumbnailLock(payload, { jobId, now })
    assert.equal(res.eligible, false)
    assert.equal(res.reason, 'reconciliation_required')
  }

  // 6. Owner mismatch must NEVER be cleared
  {
    const payload = makeLockPayload([
      { lockKey: id.activeLockKey, ownerId: 'cloudflare-active:other-job:primary-thumbnail-batch:all', payloadJson: JSON.stringify({ state: 'active_request', requestLockKey: reqKey, submittedAt: staleIso }) },
      { lockKey: reqKey, ownerId: id.requestOwnerId, payloadJson: JSON.stringify({ state: 'provider_submission_pending', recoveredResult: null, updatedAt: staleIso }) },
    ])
    const res = await inspectPrimaryThumbnailLock(payload, { jobId, now })
    assert.equal(res.eligible, false)
    assert.equal(res.reason, 'lock_owner_mismatch')
  }
})

test('releaseStalePrimaryThumbnailLock clears only verified non-submission, definitive failure, or completed orphan locks', async () => {
  const jobId = '6b328b8d28675063002658a3'
  const id = primaryThumbnailActiveLockIdentity(jobId)
  const reqKey = 'cf-ai-request:42e7c92742dbdbb807e6eaa40c1d38df629265bf01399857a26002a22dce9930'
  const now = Date.parse('2026-12-29T00:00:00.000Z')
  const staleIso = new Date(now - STALE_THUMBNAIL_LOCK_MIN_AGE_MS - 60_000).toISOString()

  // A. Expired claimed_not_submitted (verified non-submission)
  {
    const payload = makeLockPayload([
      { lockKey: id.activeLockKey, ownerId: id.activeOwnerId, payloadJson: JSON.stringify({ state: 'active_request', requestLockKey: reqKey, submittedAt: staleIso }) },
      { lockKey: reqKey, ownerId: id.requestOwnerId, payloadJson: JSON.stringify({ state: 'claimed_not_submitted', updatedAt: staleIso }) },
      { lockKey: 'cf-ai-img-slot:2026-12-29:0', ownerId: 'cloudflare-quota', payloadJson: '{}' },
      { lockKey: 'cf-ai-active:other', ownerId: 'cloudflare-active:other-job:primary-thumbnail-batch:all', payloadJson: '{}' },
    ])
    const result = await releaseStalePrimaryThumbnailLock(payload, { jobId, now })
    assert.equal(result.released, true)
    assert.equal(result.reason, 'stale_unsubmitted_claim')
    assert.equal(result.activeDeleted, true)
    assert.equal(result.requestDeleted, true)
    assert.deepEqual(payload.docs.map((d) => d.lockKey), ['cf-ai-img-slot:2026-12-29:0', 'cf-ai-active:other'])
  }

  // B. Definitive provider failure
  {
    const payload = makeLockPayload([
      { lockKey: id.activeLockKey, ownerId: id.activeOwnerId, payloadJson: JSON.stringify({ state: 'active_request', requestLockKey: reqKey, submittedAt: staleIso }) },
      { lockKey: reqKey, ownerId: id.requestOwnerId, payloadJson: JSON.stringify({ state: 'provider_failed_definitive', definitiveFailure: true, updatedAt: staleIso }) },
    ])
    const result = await releaseStalePrimaryThumbnailLock(payload, { jobId, now })
    assert.equal(result.released, true)
    assert.equal(result.reason, 'definitive_provider_failure')
    assert.equal(result.activeDeleted, true)
    assert.equal(result.requestDeleted, true)
    assert.equal(payload.docs.length, 0)
  }

  // C. Completed request with orphaned active lock keeps completed request record
  {
    const payload = makeLockPayload([
      { lockKey: id.activeLockKey, ownerId: id.activeOwnerId, payloadJson: JSON.stringify({ state: 'active_request', requestLockKey: reqKey, submittedAt: staleIso }) },
      { lockKey: reqKey, ownerId: id.requestOwnerId, payloadJson: JSON.stringify({ state: 'completed', updatedAt: staleIso }) },
    ])
    const result = await releaseStalePrimaryThumbnailLock(payload, { jobId, now })
    assert.equal(result.released, true)
    assert.equal(result.reason, 'completed_active_lock_orphan')
    assert.equal(result.activeDeleted, true)
    assert.equal(result.requestDeleted, false)
    assert.deepEqual(payload.docs.map((d) => d.lockKey), [reqKey])
  }
})

test('release-stale-primary-thumbnail-lock HTTP action refuses outcome_unknown pending locks and allows confirmed verified recovery', async () => {
  const jobId = '6b328b8d28675063002658a3'
  const id = primaryThumbnailActiveLockIdentity(jobId)
  const reqKey = 'cf-ai-request:42e7c92742dbdbb807e6eaa40c1d38df629265bf01399857a26002a22dce9930'
  const veryOldIso = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()
  const lockStore = makeLockPayload([
    { lockKey: id.activeLockKey, ownerId: id.activeOwnerId, payloadJson: JSON.stringify({ state: 'active_request', requestLockKey: reqKey, submittedAt: veryOldIso }) },
    { lockKey: reqKey, ownerId: id.requestOwnerId, payloadJson: JSON.stringify({ state: 'provider_submission_pending', recoveredResult: null, updatedAt: veryOldIso }) },
  ])
  const job = {
    id: jobId,
    _id: jobId,
    post: 'post-leo',
    status: 'approved',
    videoFormat: 'short',
    title: 'Singh Rashi 2027',
    script: 'Singh Rashi 2027 script text.',
    primaryThumbnailApproved: false,
    primaryThumbnailCandidates: [],
    scenes: [],
  }
  const payload = {
    ...lockStore,
    async auth() {
      return { user: { id: 'admin-1', role: 'useradmin', email: 'admin@example.com' } }
    },
    async findByID({ collection }) {
      if (collection === 'ai-video-jobs') return job
      return null
    },
  }
  let cfCalls = 0
  const originalFetch = global.fetch
  global.fetch = async () => new Response(JSON.stringify({ user: { id: 'admin-1', role: 'useradmin', email: 'admin@example.com' } }), {
    status: 200,
    headers: { 'content-type': 'application/json' },
  })
  try {
    const services = {
      generateCloudflareSceneImage: async () => { cfCalls += 1; throw new Error('Must not call Cloudflare') },
    }
    const call = (body) => handleAiVideoRequest(new Request('https://cms.aheadterra.com/api/cms-auth/ai-blog-video', {
      method: 'POST',
      headers: { Authorization: 'Bearer tok', 'content-type': 'application/json' },
      body: JSON.stringify({ postId: 'post-leo', jobId, ...body }),
    }), { getPayload: async () => payload, env: { CLOUDFLARE_SCENE_IMAGES_ENABLED: 'true' }, services })

    // Even with confirmation, a 24h-old provider_submission_pending lock must stay locked with outcome_unknown
    const blocked = await call({ action: 'release-stale-primary-thumbnail-lock', confirmReleaseStaleLock: true })
    assert.equal(blocked.status, 409)
    const blockedJson = await blocked.json()
    assert.equal(blockedJson.reason, 'outcome_unknown')
    assert.equal(blockedJson.lockRecovery.eligible, false)
    assert.equal(lockStore.docs.length, 2)
    assert.equal(cfCalls, 0)

    // Switch request record to verified non-submission (expired claimed_not_submitted)
    lockStore.docs[1].payloadJson = JSON.stringify({ state: 'claimed_not_submitted', updatedAt: veryOldIso })

    // Unconfirmed call returns 409 and keeps both locks
    const unconfirmed = await call({ action: 'release-stale-primary-thumbnail-lock' })
    assert.equal(unconfirmed.status, 409)
    const unconfirmedJson = await unconfirmed.json()
    assert.equal(unconfirmedJson.reason, 'stale_thumbnail_lock_confirmation_required')
    assert.equal(unconfirmedJson.lockRecovery.eligible, true)
    assert.equal(lockStore.docs.length, 2)
    assert.equal(cfCalls, 0)

    // Confirmed call releases only the verified non-submitted lock pair and never calls Cloudflare
    const confirmed = await call({ action: 'release-stale-primary-thumbnail-lock', confirmReleaseStaleLock: true })
    assert.equal(confirmed.status, 200)
    const confirmedJson = await confirmed.json()
    assert.equal(confirmedJson.released.released, true)
    assert.equal(confirmedJson.released.reason, 'stale_unsubmitted_claim')
    assert.equal(lockStore.docs.length, 0)
    assert.equal(cfCalls, 0)
  } finally {
    global.fetch = originalFetch
  }
})

test('persistCloudflareImageResultWithR2Backup spills image to R2 when MongoDB fails and recovers without a second provider call', async () => {
  const requestHash = 'a'.repeat(64)
  const expectedKey = primaryThumbnailRecoveryR2Key(requestHash, 0)
  const r2Store = new Map()
  const imageBuffer = await sharp({
    create: { width: 576, height: 1024, channels: 3, background: { r: 40, g: 80, b: 140 } },
  }).jpeg({ quality: 80 }).toBuffer()
  const generated = {
    buffer: imageBuffer,
    mimeType: 'image/jpeg',
    filename: 'leo-short.jpg',
    width: 576,
    height: 1024,
    model: '@cf/black-forest-labs/flux-2-klein-4b',
    estimatedNeurons: 105,
  }
  const claim = {
    record: {
      id: 'lock-1',
      lockKey: `cf-ai-request:${requestHash}`,
      payloadJson: JSON.stringify({ state: 'provider_submission_pending', requestHash, recoveredResult: null }),
    },
    activeLockKey: 'cf-ai-active:test',
  }

  // Inject failure on BOTH the main recoveredResult write AND the tiny fallback pointer write
  const failingPayload = {
    async find() { return { docs: [] } },
    async update() { throw new Error('Simulated MongoDB validation failure: Payload Json') },
  }

  await assert.rejects(
    () => persistCloudflareImageResultWithR2Backup(
      failingPayload,
      claim,
      generated,
      { candidateIndex: 0 },
      { putRecoveryObject: async (k, obj) => { r2Store.set(k, obj) } },
    ),
    { code: 'cloudflare_persistence_failed_recovered_to_r2' },
  )

  // Image bytes MUST be durably stored in R2 at the deterministic key
  assert.equal(r2Store.has(expectedKey), true)
  const recovered = await recoverCloudflareImageFromR2(claim, 0, {
    getRecoveryObject: async (k) => r2Store.get(k) || null,
  })
  assert.ok(recovered)
  assert.equal(Buffer.compare(recovered.buffer, imageBuffer), 0)
  assert.equal(recovered.width, 576)
  assert.equal(recovered.height, 1024)

  // Absent R2 object (like historic job 6b328b8d28675063002658a3) returns null
  const missing = await recoverCloudflareImageFromR2(claim, 0, {
    getRecoveryObject: async () => null,
  })
  assert.equal(missing, null)
})

test('generate-primary-thumbnail resumes from R2 backup after MongoDB persistence failure without calling Cloudflare again', async () => {
  const JOB_ID = '6b328b8d2867506300265801'
  const locks = new Map()
  const mediaMap = new Map()
  const r2Store = new Map()
  let mediaSeq = 0
  let cfCalls = 0
  let failPersistOnce = true

  const job = {
    id: JOB_ID,
    _id: JOB_ID,
    status: 'approved',
    videoFormat: 'short',
    title: 'Singh Rashi 2027 Recovery Test',
    script: 'Singh Rashi 2027 script for durable recovery test.',
    primaryThumbnailApproved: false,
    primaryThumbnailCandidates: [],
    scenes: [],
  }
  const thumbBuffer = await sharp({
    create: { width: 576, height: 1024, channels: 3, background: { r: 24, g: 56, b: 96 } },
  }).jpeg({ quality: 82 }).toBuffer()

  const payload = {
    db: {
      collections: {
        'media-reconciliation-locks': {
          indexes: async () => [{ name: 'lockKey_1', unique: true, key: { lockKey: 1 } }],
          collection: {
            indexes: async () => [{ name: 'lockKey_1', unique: true, key: { lockKey: 1 } }],
            deleteOne: async (filter) => {
              const cur = locks.get(filter.lockKey)
              if (cur && (!filter.payloadJson || cur.payloadJson === filter.payloadJson)) {
                locks.delete(filter.lockKey)
                return { deletedCount: 1 }
              }
              return { deletedCount: 0 }
            },
          },
          findOneAndUpdate: async () => null,
          deleteOne: async () => ({ deletedCount: 0 }),
        },
      },
    },
    find: async ({ collection, where }) => {
      if (collection === 'media-reconciliation-locks') {
        const all = [...locks.values()]
        if (where?.lockKey?.equals) return { docs: all.filter((d) => d.lockKey === where.lockKey.equals) }
        if (where?.ownerId?.equals) return { docs: all.filter((d) => d.ownerId === where.ownerId.equals) }
        return { docs: all }
      }
      return { docs: [] }
    },
    findByID: async ({ collection, id }) => {
      if (collection === 'ai-video-jobs') return { ...job }
      if (collection === 'public-media') return mediaMap.get(String(id)) || null
      return null
    },
    create: async ({ collection, data }) => {
      if (collection === 'media-reconciliation-locks') {
        const doc = { id: `lock-${locks.size + 1}`, ...data }
        locks.set(data.lockKey, doc)
        return doc
      }
      if (collection === 'public-media') {
        mediaSeq += 1
        const doc = { id: `media-${mediaSeq}`, url: `https://media.aheadterra.com/test-${mediaSeq}.jpg`, ...data }
        mediaMap.set(doc.id, doc)
        return doc
      }
      return { id: `doc-${Date.now()}`, ...data }
    },
    update: async ({ collection, id, data }) => {
      if (collection === 'media-reconciliation-locks') {
        const found = [...locks.values()].find((d) => d.id === id)
        if (failPersistOnce && String(data?.payloadJson || '').includes('"recoveredResult":{"base64"')) {
          failPersistOnce = false
          throw new Error('The following field is invalid: Payload Json')
        }
        if (found) Object.assign(found, data)
        return found || { id, ...data }
      }
      if (collection === 'ai-video-jobs') {
        Object.assign(job, data)
        return { ...job }
      }
      return { id, ...data }
    },
    delete: async ({ collection, id }) => {
      if (collection === 'media-reconciliation-locks') {
        for (const [k, v] of locks.entries()) {
          if (v.id === id) locks.delete(k)
        }
      }
      return { id }
    },
  }

  const originalFetch = global.fetch
  global.fetch = async () => new Response(JSON.stringify({ user: { id: 'admin-1', role: 'useradmin', email: 'admin@example.com' } }), {
    status: 200,
    headers: { 'content-type': 'application/json' },
  })
  try {
    const call = (body) => handleAiVideoRequest(
      new Request('https://cms.aheadterra.com/api/cms-auth/ai-blog-video', {
        method: 'POST',
        headers: { Authorization: 'Bearer tok', 'content-type': 'application/json' },
        body: JSON.stringify({ jobId: JOB_ID, ...body }),
      }),
      {
        getPayload: async () => payload,
        env: { CLOUDFLARE_SCENE_IMAGES_ENABLED: 'true', CLOUDFLARE_ACCOUNT_ID: 'acct', CLOUDFLARE_API_TOKEN: 'tok', R2_BUCKET: 'aheadterra-media' },
        services: {
          cloudflareIndexVerified: true,
          reserveCloudflareImageSlot: async () => ({ release: async () => {} }),
          generateCloudflareSceneImage: async () => {
            cfCalls += 1
            return { buffer: thumbBuffer, mimeType: 'image/jpeg', filename: 'thumb.jpg', width: 576, height: 1024 }
          },
          uploadPublicMediaR2Object: async ({ filename }) => ({ key: `aheadterra/media/public/test/${filename}` }),
          headR2Object: async () => ({ ok: true }),
          putR2RecoveryObject: async (k, obj) => { r2Store.set(k, obj) },
          getR2RecoveryObject: async (k) => r2Store.get(k) || null,
        },
      },
    )

    // Attempt 1: Cloudflare succeeds, MongoDB rejects recoveredResult write -> spills to R2
    const first = await call({
      action: 'generate-primary-thumbnail',
      customPrompt: 'Sunlit Leo royal portrait for recovery test',
      confirmedEstimatedNeurons: true,
      cloudflareRequestId: 'req-recover-r2-1',
    })
    assert.equal(first.status, 503)
    const firstJson = await first.json()
    assert.equal(firstJson.reason, 'cloudflare_persistence_failed_recovered_to_r2')
    assert.equal(cfCalls, 1)
    assert.equal(r2Store.size, 1)

    // Attempt 2: Even with a NEW UI cloudflareRequestId, backend matches logicalHash and resumes from R2 without calling Cloudflare again
    const second = await call({
      action: 'generate-primary-thumbnail',
      customPrompt: 'Sunlit Leo royal portrait for recovery test',
      confirmedEstimatedNeurons: true,
      cloudflareRequestId: 'req-recover-r2-new-ui-attempt',
    })
    const secondJson = await second.clone().json().catch(() => ({}))
    assert.equal(second.status, 200, JSON.stringify(secondJson))
    assert.equal(cfCalls, 1, 'Retry MUST NOT call Cloudflare a second time even with a new UI attempt ID')
    assert.ok(job.primaryThumbnailCandidates[0]?.compositeMedia)
  } finally {
    global.fetch = originalFetch
  }
})

test('recover-persisted-primary-thumbnails reuses existing composites, recreates missing composite locally without Cloudflare, preserves approval and keeps locks untouched', async () => {
  const JOB_ID = '6b328b8d28675063002658a3'
  const id = primaryThumbnailActiveLockIdentity(JOB_ID)
  const reqKey = 'cf-ai-request:42e7c92742dbdbb807e6eaa40c1d38df629265bf01399857a26002a22dce9930'
  const bgBuffer = await sharp({
    create: { width: 1280, height: 720, channels: 3, background: { r: 28, g: 52, b: 84 } },
  }).jpeg({ quality: 82 }).toBuffer()

  const mediaMap = new Map([
    ['6b32a6b6d6f5b8ba1724638d', { id: '6b32a6b6d6f5b8ba1724638d', url: 'https://media.aheadterra.com/bg-0.jpg', filename: 'bg-0.jpg', mimeType: 'image/jpeg', _objectKey: 'k0' }],
    ['6b32a6d2d6f5b8ba172463d1', { id: '6b32a6d2d6f5b8ba172463d1', url: 'https://media.aheadterra.com/bg-1.jpg', filename: 'bg-1.jpg', mimeType: 'image/jpeg', _objectKey: 'k1' }],
    ['6b32a6d9d6f5b8ba172463e7', { id: '6b32a6d9d6f5b8ba172463e7', url: 'https://media.aheadterra.com/comp-1.jpg', filename: 'comp-1.jpg', mimeType: 'image/jpeg', _objectKey: 'c1' }],
    ['6b32a6eed6f5b8ba17246415', { id: '6b32a6eed6f5b8ba17246415', url: 'https://media.aheadterra.com/bg-2.jpg', filename: 'bg-2.jpg', mimeType: 'image/jpeg', _objectKey: 'k2' }],
    ['6b32a6f4d6f5b8ba1724642b', { id: '6b32a6f4d6f5b8ba1724642b', url: 'https://media.aheadterra.com/comp-2.jpg', filename: 'comp-2.jpg', mimeType: 'image/jpeg', _objectKey: 'c2' }],
  ])
  const locks = new Map([
    [id.activeLockKey, {
      id: 'active-1',
      lockKey: id.activeLockKey,
      ownerId: id.activeOwnerId,
      payloadJson: JSON.stringify({ state: 'active_request', requestLockKey: reqKey }),
    }],
    [reqKey, {
      id: 'req-1',
      lockKey: reqKey,
      ownerId: id.requestOwnerId,
      payloadJson: JSON.stringify({
        state: 'media_persisted_pending_job_update',
        persistedCandidates: {
          0: { candidateId: 'cand-0', headline: 'सिंह राशि 2027 विशेष', visualPrompt: 'Leo royal editorial', designVariant: 'editorial', backgroundMedia: '6b32a6b6d6f5b8ba1724638d', compositeMedia: '6b32a6bdd6f5b8ba172463a3' },
          1: { candidateId: 'cand-1', headline: 'सिंह राशि करियर 2027', visualPrompt: 'Leo outcome', designVariant: 'outcome', backgroundMedia: '6b32a6d2d6f5b8ba172463d1', compositeMedia: '6b32a6d9d6f5b8ba172463e7' },
          2: { candidateId: 'cand-2', headline: 'सिंह राशि राशिफल 2027', visualPrompt: 'Leo documentary', designVariant: 'documentary', backgroundMedia: '6b32a6eed6f5b8ba17246415', compositeMedia: '6b32a6f4d6f5b8ba1724642b' },
        },
      }),
    }],
  ])
  const job = {
    id: JOB_ID,
    _id: JOB_ID,
    status: 'approved',
    videoFormat: 'long',
    title: 'Singh Rashi 2027',
    script: 'Singh Rashi 2027 script.',
    primaryThumbnail: 'existing-approved-media',
    primaryThumbnailHeadline: 'Keep Approved',
    primaryThumbnailApproved: true,
    primaryThumbnailCandidates: [],
    scenes: [],
  }
  let createdSeq = 0
  let deletedLocks = 0
  let cfCalls = 0
  const payload = {
    find: async ({ collection, where }) => {
      if (collection === 'media-reconciliation-locks') {
        const all = [...locks.values()]
        if (where?.lockKey?.equals) return { docs: all.filter((d) => d.lockKey === where.lockKey.equals) }
        return { docs: all }
      }
      return { docs: [] }
    },
    findByID: async ({ collection, id: docId }) => {
      if (collection === 'ai-video-jobs') return { ...job }
      if (collection === 'public-media') return mediaMap.get(String(docId)) || null
      return null
    },
    create: async ({ collection, data }) => {
      if (collection === 'public-media') {
        createdSeq += 1
        const doc = { id: `recomposited-${createdSeq}`, url: `https://media.aheadterra.com/recomposited-${createdSeq}.jpg`, ...data }
        mediaMap.set(doc.id, doc)
        return doc
      }
      return { id: 'other', ...data }
    },
    update: async ({ collection, data }) => {
      if (collection === 'ai-video-jobs') {
        Object.assign(job, data)
        return { ...job }
      }
      return data
    },
    delete: async ({ collection }) => {
      if (collection === 'media-reconciliation-locks') deletedLocks += 1
      return {}
    },
  }

  const originalFetch = global.fetch
  global.fetch = async (url, opts) => {
    const u = String(url)
    if (opts?.method === 'HEAD') return new Response(null, { status: 200 })
    if (u.startsWith('https://media.aheadterra.com/')) return new Response(bgBuffer, { status: 200, headers: { 'content-type': 'image/jpeg' } })
    return new Response(JSON.stringify({ user: { id: 'admin-1', role: 'useradmin', email: 'admin@example.com' } }), {
      status: 200,
      headers: { 'content-type': 'application/json' },
    })
  }
  try {
    const res = await handleAiVideoRequest(
      new Request('https://cms.aheadterra.com/api/cms-auth/ai-blog-video', {
        method: 'POST',
        headers: { Authorization: 'Bearer tok', 'content-type': 'application/json' },
        body: JSON.stringify({ action: 'recover-persisted-primary-thumbnails', jobId: JOB_ID }),
      }),
      {
        getPayload: async () => payload,
        env: { R2_BUCKET: 'aheadterra-media' },
        services: {
          generateCloudflareSceneImage: async () => { cfCalls += 1; throw new Error('Must not call Cloudflare') },
          uploadPublicMediaR2Object: async ({ filename }) => ({ key: `aheadterra/media/public/rec/${filename}`, url: `https://media.aheadterra.com/aheadterra/media/public/rec/${filename}`, filename }),
          headR2Object: async () => ({ ok: true }),
          fetchImpl: global.fetch,
        },
      },
    )
    const body = await res.json()
    assert.equal(res.status, 200, JSON.stringify(body))
    assert.equal(cfCalls, 0)
    assert.equal(deletedLocks, 0)
    assert.equal(locks.size, 2)
    assert.equal(body.recovered.count, 3)
    assert.equal(body.recovered.lockUntouched, true)
    assert.deepEqual(body.recovered.reusedCompositeIds, ['6b32a6d9d6f5b8ba172463e7', '6b32a6f4d6f5b8ba1724642b'])
    assert.deepEqual(body.recovered.recompositedIndices, [0])
    assert.equal(job.primaryThumbnailCandidates.length, 3)
    assert.equal(job.primaryThumbnailCandidates[0].compositeMedia, 'recomposited-1')
    assert.equal(job.primaryThumbnailCandidates[1].compositeMedia, '6b32a6d9d6f5b8ba172463e7')
    assert.equal(job.primaryThumbnailCandidates[2].compositeMedia, '6b32a6f4d6f5b8ba1724642b')
    assert.equal(job.primaryThumbnail, 'existing-approved-media')
    assert.equal(job.primaryThumbnailApproved, true)
    assert.equal(job.primaryThumbnailHeadline, 'Keep Approved')
  } finally {
    global.fetch = originalFetch
  }
})

test('recover-persisted-primary-thumbnails normalizes overlong and empty visualPrompts for all 3 candidates without touching media, approval, or locks', async () => {
  const JOB_ID = '6b328b8d28675063002658a3'
  const id = primaryThumbnailActiveLockIdentity(JOB_ID)
  const reqKey = 'cf-ai-request:42e7c92742dbdbb807e6eaa40c1d38df629265bf01399857a26002a22dce9930'
  const overlongPrompt = `  ${'Cinematic royal Leo editorial backdrop '.repeat(60)}  `
  assert.ok(overlongPrompt.trim().length > 1600)

  const mediaMap = new Map([
    ['bg-0', { id: 'bg-0', url: 'https://media.aheadterra.com/bg-0.jpg', filename: 'bg-0.jpg', mimeType: 'image/jpeg' }],
    ['comp-0', { id: 'comp-0', url: 'https://media.aheadterra.com/comp-0.jpg', filename: 'comp-0.jpg', mimeType: 'image/jpeg' }],
    ['bg-1', { id: 'bg-1', url: 'https://media.aheadterra.com/bg-1.jpg', filename: 'bg-1.jpg', mimeType: 'image/jpeg' }],
    ['comp-1', { id: 'comp-1', url: 'https://media.aheadterra.com/comp-1.jpg', filename: 'comp-1.jpg', mimeType: 'image/jpeg' }],
    ['bg-2', { id: 'bg-2', url: 'https://media.aheadterra.com/bg-2.jpg', filename: 'bg-2.jpg', mimeType: 'image/jpeg' }],
    ['comp-2', { id: 'comp-2', url: 'https://media.aheadterra.com/comp-2.jpg', filename: 'comp-2.jpg', mimeType: 'image/jpeg' }],
  ])
  const locks = new Map([
    [id.activeLockKey, {
      id: 'active-1',
      lockKey: id.activeLockKey,
      ownerId: id.activeOwnerId,
      payloadJson: JSON.stringify({ state: 'active_request', requestLockKey: reqKey }),
    }],
    [reqKey, {
      id: 'req-1',
      lockKey: reqKey,
      ownerId: id.requestOwnerId,
      payloadJson: JSON.stringify({
        state: 'media_persisted_pending_job_update',
        persistedCandidates: {
          0: { candidateId: 'cand-0', headline: 'सिंह राशि 2027 विशेष', visualPrompt: overlongPrompt, designVariant: 'editorial', backgroundMedia: 'bg-0', compositeMedia: 'comp-0', generatedAt: '2026-12-28T10:00:00.000Z' },
          1: { candidateId: 'cand-1', headline: 'सिंह राशि करियर 2027', visualPrompt: '   ', designVariant: 'outcome', backgroundMedia: 'bg-1', compositeMedia: 'comp-1', generatedAt: '2026-12-28T10:01:00.000Z' },
          2: { candidateId: 'cand-2', headline: 'सिंह राशि राशिफल 2027', designVariant: 'documentary', backgroundMedia: 'bg-2', compositeMedia: 'comp-2', generatedAt: '2026-12-28T10:02:00.000Z' },
        },
      }),
    }],
  ])
  const job = {
    id: JOB_ID,
    _id: JOB_ID,
    status: 'approved',
    videoFormat: 'long',
    title: 'Singh Rashi 2027',
    script: 'Singh Rashi 2027 script.',
    primaryThumbnail: 'existing-approved-media',
    primaryThumbnailHeadline: 'Keep Approved',
    primaryThumbnailApproved: true,
    primaryThumbnailCandidates: [],
    scenes: [],
  }
  let deletedLocks = 0
  let cfCalls = 0
  const payload = {
    find: async ({ collection, where }) => {
      if (collection === 'media-reconciliation-locks') {
        const all = [...locks.values()]
        if (where?.lockKey?.equals) return { docs: all.filter((d) => d.lockKey === where.lockKey.equals) }
        return { docs: all }
      }
      return { docs: [] }
    },
    findByID: async ({ collection, id: docId }) => {
      if (collection === 'ai-video-jobs') return { ...job }
      if (collection === 'public-media') return mediaMap.get(String(docId)) || null
      return null
    },
    update: async ({ collection, data }) => {
      if (collection === 'ai-video-jobs') {
        for (const cand of data.primaryThumbnailCandidates || []) {
          assert.ok(typeof cand.visualPrompt === 'string' && cand.visualPrompt.length > 0 && cand.visualPrompt.length <= 1600)
        }
        Object.assign(job, data)
        return { ...job }
      }
      return data
    },
    delete: async ({ collection }) => {
      if (collection === 'media-reconciliation-locks') deletedLocks += 1
      return {}
    },
  }
  const originalFetch = global.fetch
  global.fetch = async () => new Response(JSON.stringify({ user: { id: 'admin-1', role: 'useradmin', email: 'admin@example.com' } }), {
    status: 200,
    headers: { 'content-type': 'application/json' },
  })
  try {
    const res = await handleAiVideoRequest(
      new Request('https://cms.aheadterra.com/api/cms-auth/ai-blog-video', {
        method: 'POST',
        headers: { Authorization: 'Bearer tok', 'content-type': 'application/json' },
        body: JSON.stringify({ action: 'recover-persisted-primary-thumbnails', jobId: JOB_ID }),
      }),
      {
        getPayload: async () => payload,
        env: { R2_BUCKET: 'aheadterra-media' },
        services: {
          generateCloudflareSceneImage: async () => { cfCalls += 1; throw new Error('Must not call Cloudflare') },
          fetchImpl: global.fetch,
        },
      },
    )
    const body = await res.json()
    assert.equal(res.status, 200, JSON.stringify(body))
    assert.equal(cfCalls, 0)
    assert.equal(deletedLocks, 0)
    assert.equal(locks.size, 2)
    assert.equal(body.recovered.count, 3)
    assert.equal(body.recovered.lockUntouched, true)
    assert.deepEqual(body.recovered.reusedCompositeIds, ['comp-0', 'comp-1', 'comp-2'])
    assert.deepEqual(body.recovered.recompositedIndices, [])

    const [c0, c1, c2] = job.primaryThumbnailCandidates
    assert.equal(c0.visualPrompt.length, 1600)
    assert.equal(c0.visualPrompt, overlongPrompt.replace(/\s+/g, ' ').trim().slice(0, 1600).trim())
    assert.equal(c1.visualPrompt, 'Recovered primary thumbnail visual for सिंह राशि करियर 2027')
    assert.equal(c2.visualPrompt, 'Recovered primary thumbnail visual for सिंह राशि राशिफल 2027')

    assert.equal(c0.candidateId, 'cand-0')
    assert.equal(c0.headline, 'सिंह राशि 2027 विशेष')
    assert.equal(c0.designVariant, 'editorial')
    assert.equal(c0.backgroundMedia, 'bg-0')
    assert.equal(c0.compositeMedia, 'comp-0')
    assert.equal(c0.generatedAt, '2026-12-28T10:00:00.000Z')

    assert.equal(c1.candidateId, 'cand-1')
    assert.equal(c1.headline, 'सिंह राशि करियर 2027')
    assert.equal(c1.designVariant, 'outcome')
    assert.equal(c1.backgroundMedia, 'bg-1')
    assert.equal(c1.compositeMedia, 'comp-1')
    assert.equal(c1.generatedAt, '2026-12-28T10:01:00.000Z')

    assert.equal(c2.candidateId, 'cand-2')
    assert.equal(c2.headline, 'सिंह राशि राशिफल 2027')
    assert.equal(c2.designVariant, 'documentary')
    assert.equal(c2.backgroundMedia, 'bg-2')
    assert.equal(c2.compositeMedia, 'comp-2')
    assert.equal(c2.generatedAt, '2026-12-28T10:02:00.000Z')

    assert.equal(job.primaryThumbnail, 'existing-approved-media')
    assert.equal(job.primaryThumbnailApproved, true)
    assert.equal(job.primaryThumbnailHeadline, 'Keep Approved')
  } finally {
    global.fetch = originalFetch
  }
})

function createMockLockRecoveryHarness({
  initialReqState = 'media_persisted_pending_job_update',
  recoveredResult = null,
  tamperUpdate = null,
  initialJob = null,
  videoFormat = 'short',
  persistedOverrides = {},
} = {}) {
  const JOB_ID = '6b328b8d28675063002658a3'
  const id = primaryThumbnailActiveLockIdentity(JOB_ID)
  const reqKey = 'cf-ai-request:760f66824295a4a8ef4d251050be7a26f9c8bae3a25d66a07538e0771254047f'
  const persistedCandidates = {
    0: { candidateId: 'cand-0', headline: 'Editorial 2027', visualPrompt: 'Leo editorial', designVariant: 'editorial', backgroundMedia: 'bg-0', compositeMedia: 'comp-0', generatedAt: '2026-12-28T10:00:00.000Z', ...(persistedOverrides[0] || {}) },
    1: { candidateId: 'cand-1', headline: 'Outcome 2027', visualPrompt: 'Leo outcome', designVariant: 'outcome', backgroundMedia: 'bg-1', compositeMedia: 'comp-1', generatedAt: '2026-12-28T10:01:00.000Z', ...(persistedOverrides[1] || {}) },
    2: { candidateId: 'cand-2', headline: 'Documentary 2027', visualPrompt: 'Leo documentary', designVariant: 'documentary', backgroundMedia: 'bg-2', compositeMedia: 'comp-2', generatedAt: '2026-12-28T10:02:00.000Z', ...(persistedOverrides[2] || {}) },
  }
  const mediaMap = new Map([
    ['bg-0', { id: 'bg-0', url: 'https://media.aheadterra.com/bg-0.jpg', filename: 'bg-0.jpg', mimeType: 'image/jpeg' }],
    ['comp-0', { id: 'comp-0', url: 'https://media.aheadterra.com/comp-0.jpg', filename: 'comp-0.jpg', mimeType: 'image/jpeg' }],
    ['bg-1', { id: 'bg-1', url: 'https://media.aheadterra.com/bg-1.jpg', filename: 'bg-1.jpg', mimeType: 'image/jpeg' }],
    ['comp-1', { id: 'comp-1', url: 'https://media.aheadterra.com/comp-1.jpg', filename: 'comp-1.jpg', mimeType: 'image/jpeg' }],
    ['bg-2', { id: 'bg-2', url: 'https://media.aheadterra.com/bg-2.jpg', filename: 'bg-2.jpg', mimeType: 'image/jpeg' }],
    ['comp-2', { id: 'comp-2', url: 'https://media.aheadterra.com/comp-2.jpg', filename: 'comp-2.jpg', mimeType: 'image/jpeg' }],
  ])
  const locks = new Map([
    [id.activeLockKey, {
      id: 'active-1',
      lockKey: id.activeLockKey,
      ownerId: id.activeOwnerId,
      payloadJson: JSON.stringify({ state: 'active_request', requestLockKey: reqKey, requestHash: 'hash-old' }),
    }],
    [reqKey, {
      id: 'req-1',
      lockKey: reqKey,
      ownerId: id.requestOwnerId,
      payloadJson: JSON.stringify({
        state: initialReqState,
        requestHash: 'hash-old',
        logicalHash: 'logical-old',
        recoveredResult,
        persistedCandidates,
      }),
    }],
  ])
  const job = initialJob || {
    id: JOB_ID,
    _id: JOB_ID,
    post: 'post-leo',
    status: 'approved',
    videoFormat,
    title: 'Singh Rashi 2027',
    script: 'Singh Rashi 2027 script.',
    primaryThumbnail: null,
    primaryThumbnailHeadline: '',
    primaryThumbnailApproved: false,
    primaryThumbnailCandidates: [],
    scenes: [],
  }
  const counts = { jobUpdates: 0, lockUpdates: 0, lockDeletes: 0, cfCalls: 0, mediaCreates: 0 }
  const payload = {
    db: {
      collections: {
        'media-reconciliation-locks': {
          collection: {
            indexes: async () => [{ key: { lockKey: 1 }, unique: true }],
          },
        },
      },
    },
    find: async ({ collection, where }) => {
      if (collection === 'media-reconciliation-locks') {
        let all = [...locks.values()]
        if (where?.lockKey?.equals) all = all.filter((d) => d.lockKey === where.lockKey.equals)
        if (where?.ownerId?.equals) all = all.filter((d) => d.ownerId === where.ownerId.equals)
        return { docs: all }
      }
      return { docs: [] }
    },
    findByID: async ({ collection, id: docId }) => {
      if (collection === 'ai-video-jobs') return { ...job }
      if (collection === 'public-media') return mediaMap.get(String(docId)) || null
      return null
    },
    create: async ({ collection, data }) => {
      if (collection === 'media-reconciliation-locks') {
        if (locks.has(data.lockKey)) {
          throw Object.assign(new Error('duplicate key'), { code: 11000 })
        }
        const doc = { id: `lock-${locks.size + 1}`, ...data }
        locks.set(data.lockKey, doc)
        return doc
      }
      if (collection === 'public-media') {
        counts.mediaCreates += 1
        const doc = { id: `created-media-${counts.mediaCreates}`, url: `https://media.aheadterra.com/created-${counts.mediaCreates}.jpg`, ...data }
        mediaMap.set(doc.id, doc)
        return doc
      }
      return { id: 'other', ...data }
    },
    update: async ({ collection, id: docId, data }) => {
      if (collection === 'ai-video-jobs') {
        counts.jobUpdates += 1
        const nextData = typeof tamperUpdate === 'function' ? tamperUpdate(data) : data
        Object.assign(job, nextData)
        return { ...job }
      }
      if (collection === 'media-reconciliation-locks') {
        counts.lockUpdates += 1
        for (const [k, v] of locks.entries()) {
          if (String(v.id) === String(docId)) {
            const updated = { ...v, ...data }
            locks.set(k, updated)
            return updated
          }
        }
        return data
      }
      return data
    },
    delete: async ({ collection, id: docId }) => {
      if (collection === 'media-reconciliation-locks') {
        counts.lockDeletes += 1
        for (const [k, v] of locks.entries()) {
          if (String(v.id) === String(docId)) {
            locks.delete(k)
            break
          }
        }
      }
      return {}
    },
  }
  return { JOB_ID, id, reqKey, persistedCandidates, mediaMap, locks, job, counts, payload }
}

test('Group 1: recovery verifies all 3 attached candidates before transitioning request record to completed and keeps active lock untouched', async () => {
  const h = createMockLockRecoveryHarness()
  const originalFetch = global.fetch
  global.fetch = async () => new Response(JSON.stringify({ user: { id: 'admin-1', role: 'useradmin', email: 'admin@example.com' } }), {
    status: 200,
    headers: { 'content-type': 'application/json' },
  })
  try {
    const res = await handleAiVideoRequest(
      new Request('https://cms.aheadterra.com/api/cms-auth/ai-blog-video', {
        method: 'POST',
        headers: { Authorization: 'Bearer tok', 'content-type': 'application/json' },
        body: JSON.stringify({ action: 'recover-persisted-primary-thumbnails', jobId: h.JOB_ID }),
      }),
      {
        getPayload: async () => h.payload,
        env: { R2_BUCKET: 'aheadterra-media' },
        services: { generateCloudflareSceneImage: async () => { h.counts.cfCalls += 1; throw new Error('Must not call Cloudflare') }, fetchImpl: global.fetch },
      },
    )
    const body = await res.json()
    assert.equal(res.status, 200, JSON.stringify(body))
    assert.equal(body.alreadyCompleted, false)
    assert.equal(body.recovered.requestState, 'completed')
    assert.equal(body.recovered.lockUntouched, true)
    assert.equal(h.counts.cfCalls, 0)
    assert.equal(h.counts.lockDeletes, 0)
    assert.equal(h.locks.size, 2)
    assert.ok(h.locks.has(h.id.activeLockKey))
    const reqParsed = JSON.parse(h.locks.get(h.reqKey).payloadJson)
    assert.equal(reqParsed.state, 'completed')
    assert.equal(reqParsed.requestHash, 'hash-old')
    assert.equal(reqParsed.reconciledCandidateCount, 3)
    assert.ok(reqParsed.reconciledAt)
    assert.deepEqual(Object.keys(reqParsed.persistedCandidates), ['0', '1', '2'])
  } finally {
    global.fetch = originalFetch
  }
})

test('Group 2: pending recoveredResult or mismatched attached candidate blocks transition to completed', async () => {
  const originalFetch = global.fetch
  global.fetch = async () => new Response(JSON.stringify({ user: { id: 'admin-1', role: 'useradmin', email: 'admin@example.com' } }), {
    status: 200,
    headers: { 'content-type': 'application/json' },
  })
  try {
    // Case A: unreconciled recoveredResult still present
    {
      const h = createMockLockRecoveryHarness({ recoveredResult: { base64: 'YWJj', mimeType: 'image/jpeg' } })
      const res = await handleAiVideoRequest(
        new Request('https://cms.aheadterra.com/api/cms-auth/ai-blog-video', {
          method: 'POST',
          headers: { Authorization: 'Bearer tok', 'content-type': 'application/json' },
          body: JSON.stringify({ action: 'recover-persisted-primary-thumbnails', jobId: h.JOB_ID }),
        }),
        { getPayload: async () => h.payload, env: { R2_BUCKET: 'aheadterra-media' }, services: { fetchImpl: global.fetch } },
      )
      const body = await res.json()
      assert.equal(res.status, 409)
      assert.equal(body.reason, 'recovery_pending_result_present')
      assert.equal(h.counts.jobUpdates, 0)
      assert.equal(h.counts.lockUpdates, 0)
      assert.equal(JSON.parse(h.locks.get(h.reqKey).payloadJson).state, 'media_persisted_pending_job_update')
    }

    // Case B: updated job returns mismatched compositeMedia on candidate 1
    {
      const h = createMockLockRecoveryHarness({
        tamperUpdate: (data) => ({
          ...data,
          primaryThumbnailCandidates: data.primaryThumbnailCandidates.map((c, i) => (
            i === 1 ? { ...c, compositeMedia: 'wrong-media-id' } : c
          )),
        }),
      })
      const res = await handleAiVideoRequest(
        new Request('https://cms.aheadterra.com/api/cms-auth/ai-blog-video', {
          method: 'POST',
          headers: { Authorization: 'Bearer tok', 'content-type': 'application/json' },
          body: JSON.stringify({ action: 'recover-persisted-primary-thumbnails', jobId: h.JOB_ID }),
        }),
        { getPayload: async () => h.payload, env: { R2_BUCKET: 'aheadterra-media' }, services: { fetchImpl: global.fetch } },
      )
      const body = await res.json()
      assert.equal(res.status, 409)
      assert.equal(body.reason, 'recovery_verification_incomplete')
      assert.deepEqual(body.mismatchedIndices, [1])
      assert.equal(h.counts.lockUpdates, 0)
      assert.equal(JSON.parse(h.locks.get(h.reqKey).payloadJson).state, 'media_persisted_pending_job_update')
    }
  } finally {
    global.fetch = originalFetch
  }
})

test('Group 3: idempotent re-run on already-completed request returns 200 with zero writes, zero Cloudflare calls, and zero lock deletions', async () => {
  const JOB_ID = '6b328b8d28675063002658a3'
  const h = createMockLockRecoveryHarness({
    initialReqState: 'completed',
    initialJob: {
      id: JOB_ID,
      _id: JOB_ID,
      post: 'post-leo',
      status: 'approved',
      videoFormat: 'short',
      title: 'Singh Rashi 2027',
      script: 'Singh Rashi 2027 script.',
      primaryThumbnail: null,
      primaryThumbnailHeadline: '',
      primaryThumbnailApproved: false,
      primaryThumbnailCandidates: [
        { candidateId: 'cand-0', headline: 'Editorial 2027', visualPrompt: 'Leo editorial', designVariant: 'editorial', backgroundMedia: 'bg-0', compositeMedia: 'comp-0', generatedAt: '2026-12-28T10:00:00.000Z' },
        { candidateId: 'cand-1', headline: 'Outcome 2027', visualPrompt: 'Leo outcome', designVariant: 'outcome', backgroundMedia: 'bg-1', compositeMedia: 'comp-1', generatedAt: '2026-12-28T10:01:00.000Z' },
        { candidateId: 'cand-2', headline: 'Documentary 2027', visualPrompt: 'Leo documentary', designVariant: 'documentary', backgroundMedia: 'bg-2', compositeMedia: 'comp-2', generatedAt: '2026-12-28T10:02:00.000Z' },
      ],
      scenes: [],
    },
  })
  const originalFetch = global.fetch
  global.fetch = async () => new Response(JSON.stringify({ user: { id: 'admin-1', role: 'useradmin', email: 'admin@example.com' } }), {
    status: 200,
    headers: { 'content-type': 'application/json' },
  })
  try {
    const res = await handleAiVideoRequest(
      new Request('https://cms.aheadterra.com/api/cms-auth/ai-blog-video', {
        method: 'POST',
        headers: { Authorization: 'Bearer tok', 'content-type': 'application/json' },
        body: JSON.stringify({ action: 'recover-persisted-primary-thumbnails', jobId: h.JOB_ID }),
      }),
      {
        getPayload: async () => h.payload,
        env: { R2_BUCKET: 'aheadterra-media' },
        services: { generateCloudflareSceneImage: async () => { h.counts.cfCalls += 1; throw new Error('Must not call Cloudflare') }, fetchImpl: global.fetch },
      },
    )
    const body = await res.json()
    assert.equal(res.status, 200, JSON.stringify(body))
    assert.equal(body.alreadyCompleted, true)
    assert.equal(body.recovered.requestState, 'completed')
    assert.equal(body.recovered.lockUntouched, true)
    assert.equal(h.counts.jobUpdates, 0)
    assert.equal(h.counts.lockUpdates, 0)
    assert.equal(h.counts.lockDeletes, 0)
    assert.equal(h.counts.cfCalls, 0)
    assert.equal(h.locks.size, 2)
  } finally {
    global.fetch = originalFetch
  }
})

test('Group 4: after completed, release-stale-primary-thumbnail-lock removes only the active lock and candidateIndex 0 generates 576x1024 preserving [1] and [2] with approval false', async () => {
  const JOB_ID = '6b328b8d28675063002658a3'
  const h = createMockLockRecoveryHarness({
    initialReqState: 'completed',
    initialJob: {
      id: JOB_ID,
      _id: JOB_ID,
      post: 'post-leo',
      status: 'approved',
      videoFormat: 'short',
      title: 'Singh Rashi 2027',
      script: 'Singh Rashi 2027 script.',
      primaryThumbnail: null,
      primaryThumbnailHeadline: '',
      primaryThumbnailApproved: false,
      primaryThumbnailCandidates: [
        { candidateId: 'cand-0', headline: 'Editorial 2027', visualPrompt: 'Leo editorial', designVariant: 'editorial', backgroundMedia: 'bg-0', compositeMedia: 'comp-0', generatedAt: '2026-12-28T10:00:00.000Z' },
        { candidateId: 'cand-1', headline: 'Outcome 2027', visualPrompt: 'Leo outcome', designVariant: 'outcome', backgroundMedia: 'bg-1', compositeMedia: 'comp-1', generatedAt: '2026-12-28T10:01:00.000Z' },
        { candidateId: 'cand-2', headline: 'Documentary 2027', visualPrompt: 'Leo documentary', designVariant: 'documentary', backgroundMedia: 'bg-2', compositeMedia: 'comp-2', generatedAt: '2026-12-28T10:02:00.000Z' },
      ],
      scenes: [],
    },
  })
  const portraitBuffer = await sharp({
    create: { width: 576, height: 1024, channels: 3, background: { r: 22, g: 48, b: 92 } },
  }).jpeg({ quality: 80 }).toBuffer()
  const originalFetch = global.fetch
  global.fetch = async (url, opts) => {
    if (opts?.method === 'HEAD') return new Response(null, { status: 200 })
    if (String(url).startsWith('https://media.aheadterra.com/')) return new Response(portraitBuffer, { status: 200, headers: { 'content-type': 'image/jpeg' } })
    return new Response(JSON.stringify({ user: { id: 'admin-1', role: 'useradmin', email: 'admin@example.com' } }), {
      status: 200,
      headers: { 'content-type': 'application/json' },
    })
  }
  try {
    // Step A: explicit release of the orphaned active lock only (completed request record preserved)
    const releaseRes = await handleAiVideoRequest(
      new Request('https://cms.aheadterra.com/api/cms-auth/ai-blog-video', {
        method: 'POST',
        headers: { Authorization: 'Bearer tok', 'content-type': 'application/json' },
        body: JSON.stringify({ action: 'release-stale-primary-thumbnail-lock', postId: 'post-leo', jobId: h.JOB_ID, confirmReleaseStaleLock: true }),
      }),
      { getPayload: async () => h.payload, env: { CLOUDFLARE_SCENE_IMAGES_ENABLED: 'true', R2_BUCKET: 'aheadterra-media' }, services: { fetchImpl: global.fetch } },
    )
    const releaseBody = await releaseRes.json()
    assert.equal(releaseRes.status, 200, JSON.stringify(releaseBody))
    assert.equal(releaseBody.released.reason, 'completed_active_lock_orphan')
    assert.equal(releaseBody.released.activeDeleted, true)
    assert.equal(releaseBody.released.requestDeleted, false)
    assert.equal(h.locks.has(h.id.activeLockKey), false)
    assert.equal(h.locks.has(h.reqKey), true)

    // Step B: mocked generate-primary-thumbnail for candidateIndex 0 produces 576x1024
    let generatedDims = null
    const genRes = await handleAiVideoRequest(
      new Request('https://cms.aheadterra.com/api/cms-auth/ai-blog-video', {
        method: 'POST',
        headers: { Authorization: 'Bearer tok', 'content-type': 'application/json' },
        body: JSON.stringify({
          action: 'generate-primary-thumbnail',
          postId: 'post-leo',
          jobId: h.JOB_ID,
          candidateIndex: 0,
          confirmedEstimatedNeurons: true,
          cloudflareRequestId: 'test-9x16-req-1',
        }),
      }),
      {
        getPayload: async () => h.payload,
        env: { CLOUDFLARE_SCENE_IMAGES_ENABLED: 'true', R2_BUCKET: 'aheadterra-media' },
        services: {
          generateCloudflareSceneImage: async ({ width, height }) => {
            h.counts.cfCalls += 1
            generatedDims = { width, height }
            return { buffer: portraitBuffer, mimeType: 'image/jpeg', filename: 'new-9x16.jpg', width, height, model: '@cf/black-forest-labs/flux-2-klein-4b', estimatedNeurons: 105 }
          },
          uploadPublicMediaR2Object: async ({ filename }) => ({ key: `aheadterra/media/public/test/${filename}`, url: `https://media.aheadterra.com/aheadterra/media/public/test/${filename}`, filename }),
          headR2Object: async () => ({ ok: true }),
          fetchImpl: global.fetch,
        },
      },
    )
    const genBody = await genRes.json()
    assert.equal(genRes.status, 200, JSON.stringify(genBody))
    assert.equal(h.counts.cfCalls, 1)
    assert.deepEqual(generatedDims, { width: 576, height: 1024 })
    assert.equal(h.job.primaryThumbnailCandidates.length, 3)
    assert.notEqual(h.job.primaryThumbnailCandidates[0].compositeMedia, 'comp-0')
    assert.equal(h.job.primaryThumbnailCandidates[1].compositeMedia, 'comp-1')
    assert.equal(h.job.primaryThumbnailCandidates[2].compositeMedia, 'comp-2')
    assert.equal(h.job.primaryThumbnailApproved, false)
    assert.equal(h.job.primaryThumbnail, null)
  } finally {
    global.fetch = originalFetch
  }
})

test('Regression: re-running completed legacy recovery after candidateIndex 0 is replaced with a newer 9:16 thumbnail stays finalized without overwriting or invalidating it', async () => {
  const JOB_ID = '6b328b8d28675063002658a3'
  const h = createMockLockRecoveryHarness({
    initialReqState: 'media_persisted_pending_job_update',
    initialJob: {
      id: JOB_ID,
      _id: JOB_ID,
      post: 'post-leo',
      status: 'approved',
      videoFormat: 'short',
      title: 'Singh Rashi 2027',
      script: 'Singh Rashi 2027 script.',
      primaryThumbnail: null,
      primaryThumbnailHeadline: '',
      primaryThumbnailApproved: false,
      primaryThumbnailCandidates: [],
      scenes: [],
    },
  })
  const portraitBuffer = await sharp({
    create: { width: 576, height: 1024, channels: 3, background: { r: 22, g: 48, b: 92 } },
  }).jpeg({ quality: 80 }).toBuffer()
  const originalFetch = global.fetch
  global.fetch = async (url, opts) => {
    if (opts?.method === 'HEAD') return new Response(null, { status: 200 })
    if (String(url).startsWith('https://media.aheadterra.com/')) return new Response(portraitBuffer, { status: 200, headers: { 'content-type': 'image/jpeg' } })
    return new Response(JSON.stringify({ user: { id: 'admin-1', role: 'useradmin', email: 'admin@example.com' } }), {
      status: 200,
      headers: { 'content-type': 'application/json' },
    })
  }
  try {
    // 1. Complete legacy recovery (attaches 3 candidates, marks reqDoc completed, leaves active lock intact)
    const recRes = await handleAiVideoRequest(
      new Request('https://cms.aheadterra.com/api/cms-auth/ai-blog-video', {
        method: 'POST',
        headers: { Authorization: 'Bearer tok', 'content-type': 'application/json' },
        body: JSON.stringify({ action: 'recover-persisted-primary-thumbnails', jobId: h.JOB_ID }),
      }),
      { getPayload: async () => h.payload, env: { R2_BUCKET: 'aheadterra-media' }, services: { fetchImpl: global.fetch } },
    )
    assert.equal(recRes.status, 200)
    assert.equal(JSON.parse(h.locks.get(h.reqKey).payloadJson).state, 'completed')

    // 2. Release only the orphaned active lock (preserving completed request record)
    const relRes = await handleAiVideoRequest(
      new Request('https://cms.aheadterra.com/api/cms-auth/ai-blog-video', {
        method: 'POST',
        headers: { Authorization: 'Bearer tok', 'content-type': 'application/json' },
        body: JSON.stringify({ action: 'release-stale-primary-thumbnail-lock', postId: 'post-leo', jobId: h.JOB_ID, confirmReleaseStaleLock: true }),
      }),
      { getPayload: async () => h.payload, env: { CLOUDFLARE_SCENE_IMAGES_ENABLED: 'true', R2_BUCKET: 'aheadterra-media' }, services: { fetchImpl: global.fetch } },
    )
    assert.equal(relRes.status, 200)
    assert.equal(h.locks.has(h.reqKey), true)

    // 3. Replace candidateIndex 0 with a newer 576x1024 thumbnail
    await new Promise((resolve) => setTimeout(resolve, 15))
    const genRes = await handleAiVideoRequest(
      new Request('https://cms.aheadterra.com/api/cms-auth/ai-blog-video', {
        method: 'POST',
        headers: { Authorization: 'Bearer tok', 'content-type': 'application/json' },
        body: JSON.stringify({
          action: 'generate-primary-thumbnail',
          postId: 'post-leo',
          jobId: h.JOB_ID,
          candidateIndex: 0,
          confirmedEstimatedNeurons: true,
          cloudflareRequestId: 'test-9x16-req-superseded',
        }),
      }),
      {
        getPayload: async () => h.payload,
        env: { CLOUDFLARE_SCENE_IMAGES_ENABLED: 'true', R2_BUCKET: 'aheadterra-media' },
        services: {
          generateCloudflareSceneImage: async ({ width, height }) => {
            h.counts.cfCalls += 1
            return { buffer: portraitBuffer, mimeType: 'image/jpeg', filename: 'new-9x16.jpg', width, height, model: '@cf/black-forest-labs/flux-2-klein-4b', estimatedNeurons: 105 }
          },
          uploadPublicMediaR2Object: async ({ filename }) => ({ key: `aheadterra/media/public/test/${filename}`, url: `https://media.aheadterra.com/aheadterra/media/public/test/${filename}`, filename }),
          headR2Object: async () => ({ ok: true }),
          fetchImpl: global.fetch,
        },
      },
    )
    assert.equal(genRes.status, 200)
    const newPrimaryId = h.job.primaryThumbnailCandidates[0].compositeMedia
    const newPrimaryGeneratedAt = h.job.primaryThumbnailCandidates[0].generatedAt
    assert.notEqual(newPrimaryId, 'comp-0')

    // 4. Re-run legacy recovery against the completed request explicitly by requestLockKey
    const beforeJobUpdates = h.counts.jobUpdates
    const beforeLockUpdates = h.counts.lockUpdates
    const beforeLockDeletes = h.counts.lockDeletes
    const beforeCfCalls = h.counts.cfCalls

    const rerunRes = await handleAiVideoRequest(
      new Request('https://cms.aheadterra.com/api/cms-auth/ai-blog-video', {
        method: 'POST',
        headers: { Authorization: 'Bearer tok', 'content-type': 'application/json' },
        body: JSON.stringify({
          action: 'recover-persisted-primary-thumbnails',
          jobId: h.JOB_ID,
          requestLockKey: h.reqKey,
        }),
      }),
      { getPayload: async () => h.payload, env: { R2_BUCKET: 'aheadterra-media' }, services: { fetchImpl: global.fetch } },
    )
    const rerunBody = await rerunRes.json()
    assert.equal(rerunRes.status, 200, JSON.stringify(rerunBody))
    assert.equal(rerunBody.alreadyCompleted, true)
    assert.deepEqual(rerunBody.supersededIndices, [0])
    assert.equal(rerunBody.recovered.requestState, 'completed')
    assert.equal(rerunBody.recovered.lockUntouched, true)
    assert.equal(h.counts.jobUpdates, beforeJobUpdates)
    assert.equal(h.counts.lockUpdates, beforeLockUpdates)
    assert.equal(h.counts.lockDeletes, beforeLockDeletes)
    assert.equal(h.counts.cfCalls, beforeCfCalls)
    assert.equal(h.job.primaryThumbnailCandidates[0].compositeMedia, newPrimaryId)
    assert.equal(h.job.primaryThumbnailCandidates[0].generatedAt, newPrimaryGeneratedAt)
    assert.equal(h.job.primaryThumbnailCandidates[1].compositeMedia, 'comp-1')
    assert.equal(h.job.primaryThumbnailCandidates[2].compositeMedia, 'comp-2')
    assert.equal(h.job.primaryThumbnailApproved, false)
    assert.equal(h.job.primaryThumbnail, null)

    // 5. Strictness check: an older/stale mismatch on a completed request STILL returns 409
    h.job.primaryThumbnailCandidates[1] = {
      ...h.job.primaryThumbnailCandidates[1],
      compositeMedia: 'stale-corrupted-id',
      generatedAt: '2026-12-27T00:00:00.000Z',
    }
    const invalidRes = await handleAiVideoRequest(
      new Request('https://cms.aheadterra.com/api/cms-auth/ai-blog-video', {
        method: 'POST',
        headers: { Authorization: 'Bearer tok', 'content-type': 'application/json' },
        body: JSON.stringify({
          action: 'recover-persisted-primary-thumbnails',
          jobId: h.JOB_ID,
          requestLockKey: h.reqKey,
        }),
      }),
      { getPayload: async () => h.payload, env: { R2_BUCKET: 'aheadterra-media' }, services: { fetchImpl: global.fetch } },
    )
    const invalidBody = await invalidRes.json()
    assert.equal(invalidRes.status, 409)
    assert.equal(invalidBody.reason, 'recovery_verification_incomplete')
    assert.deepEqual(invalidBody.mismatchedIndices, [0, 1])
  } finally {
    global.fetch = originalFetch
  }
})

test('publish-to-blog uses approved primaryThumbnail public CDN URL instead of legacy job.thumbnailUrl and keeps fallback when unapproved', async () => {
  const JOB_ID = '6b328b8d28675063002658a3'
  const POST_ID = '6b32cdefa5a772166feec23b'
  const APPROVED_MEDIA_ID = '6b32cce8234e1c620303f1ae'
  const APPROVED_R2_URL = 'https://b1d0aa9b3c81917a0f74af68f1e38fe2.r2.cloudflarestorage.com/aheadterra-media/aheadterra/media/public/primary-thumbnail-1798491362706-01006e-e26c0d0b.jpg'
  const EXPECTED_CDN_URL = 'https://media.aheadterra.com/aheadterra/media/public/primary-thumbnail-1798491362706-01006e-e26c0d0b.jpg'
  const LEGACY_URL = 'https://media.aheadterra.com/aheadterra/video/public/legacy/thumbnail.jpg'

  const runCase = async ({ primaryThumbnailApproved, primaryThumbnail }) => {
    const post = {
      id: POST_ID,
      _id: POST_ID,
      siteKey: 'aheadterra',
      status: 'published',
      publishedAt: '2026-12-28T00:00:00.000Z',
      title: 'Singh Rashi 2027 Horoscope: Guru Aur Shani Ka Bada Mod',
      videos: [],
    }
    const job = {
      id: JOB_ID,
      _id: JOB_ID,
      post: POST_ID,
      title: 'Singh Rashi 2027 Horoscope: Guru Aur Shani Ka Bada Mod',
      status: 'approved',
      approved: true,
      outputKey: 'aheadterra/video/public/test/video.mp4',
      approvedOutputKey: 'aheadterra/video/public/test/video.mp4',
      outputUrl: 'https://media.aheadterra.com/aheadterra/video/public/test/video.mp4',
      thumbnailUrl: LEGACY_URL,
      durationSeconds: 45,
      primaryThumbnailApproved,
      primaryThumbnail,
      primaryThumbnailCandidates: [],
    }
    const asset = { id: '6b32cdd0a5a772166feec222', thumbnailUrl: LEGACY_URL }
    const payload = {
      db: {
        collections: {
          posts: {
            findOneAndUpdate: async (filter, update) => {
              if (update?.$push?.videos && !post.videos.some((v) => v.jobId === JOB_ID)) {
                post.videos.push(update.$push.videos)
              }
              return { ...post }
            },
          },
        },
      },
      find: async ({ collection }) => (collection === 'video-assets' ? { docs: [asset] } : { docs: [] }),
      findByID: async ({ collection, id }) => {
        if (collection === 'ai-video-jobs' && String(id) === JOB_ID) return { ...job }
        if (collection === 'posts' && String(id) === POST_ID) return { ...post }
        if (collection === 'public-media' && String(id) === APPROVED_MEDIA_ID) {
          return { id: APPROVED_MEDIA_ID, url: APPROVED_R2_URL, mimeType: 'image/jpeg' }
        }
        return null
      },
      update: async ({ collection, data }) => {
        if (collection === 'video-assets') return { ...asset, ...data }
        if (collection === 'ai-video-jobs') return { ...job, ...data }
        return data
      },
    }
    const originalFetch = global.fetch
    global.fetch = async () => new Response(JSON.stringify({ user: { id: 'admin-1', role: 'useradmin', email: 'admin@example.com' } }), {
      status: 200,
      headers: { 'content-type': 'application/json' },
    })
    try {
      const res = await handleAiVideoRequest(
        new Request('https://cms.aheadterra.com/api/cms-auth/ai-blog-video', {
          method: 'POST',
          headers: { Authorization: 'Bearer tok', 'content-type': 'application/json' },
          body: JSON.stringify({ action: 'publish-to-blog', postId: POST_ID, jobId: JOB_ID }),
        }),
        { getPayload: async () => payload, env: { R2_BUCKET: 'aheadterra-media' }, services: { fetchImpl: global.fetch } },
      )
      const body = await res.json()
      assert.equal(res.status, 200, JSON.stringify(body))
      return { body, post }
    } finally {
      global.fetch = originalFetch
    }
  }

  // Case 1: approved primaryThumbnail overrides legacy job.thumbnailUrl with public CDN URL
  const approvedResult = await runCase({ primaryThumbnailApproved: true, primaryThumbnail: APPROVED_MEDIA_ID })
  assert.equal(approvedResult.post.videos.length, 1)
  assert.equal(approvedResult.body.video.thumbnailUrl, EXPECTED_CDN_URL)
  assert.equal(approvedResult.post.videos[0].thumbnailUrl, EXPECTED_CDN_URL)
  assert.equal(approvedResult.post.videos[0].assetId, '6b32cdd0a5a772166feec222')

  // Case 2: unapproved job keeps legacy job.thumbnailUrl fallback
  const fallbackResult = await runCase({ primaryThumbnailApproved: false, primaryThumbnail: null })
  assert.equal(fallbackResult.post.videos.length, 1)
  assert.equal(fallbackResult.body.video.thumbnailUrl, LEGACY_URL)
})
