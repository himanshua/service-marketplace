import assert from 'node:assert/strict'
import test from 'node:test'
import sharp from 'sharp'
import { handleAiVideoRequest } from '../lib/aiVideoHttp.js'
import {
  composeSceneTextOverlay,
  extractBracketOverlay,
  parseThreeParagraphShortInput,
} from '../lib/shortThreeParagraph.js'

const EXAMPLE_INPUT =
  'Jupiter brings new opportunities in your career [NEW OPPORTUNITIES]. Your financial situation may improve through careful decisions [FINANCIAL GROWTH]. Family support brings happiness and stability [FAMILY HAPPINESS].'

test('extractBracketOverlay extracts exact bracket text and removes brackets from narration', () => {
  const result = extractBracketOverlay('Jupiter brings new opportunities in your career [NEW OPPORTUNITIES].')
  assert.equal(result.overlayText, 'NEW OPPORTUNITIES')
  assert.equal(result.cleanText, 'Jupiter brings new opportunities in your career.')
  assert.equal(result.cleanText.includes('['), false)
  assert.equal(result.cleanText.includes(']'), false)
})

test('parseThreeParagraphShortInput parses exactly 3 segments with ordered mapping and rejects invalid counts', () => {
  const parsed = parseThreeParagraphShortInput(EXAMPLE_INPUT)
  assert.equal(parsed.paragraphs.length, 3)
  assert.deepEqual(
    parsed.paragraphs.map((p) => ({
      order: p.order,
      overlayText: p.overlayText,
      narration: p.narration,
    })),
    [
      {
        order: 1,
        overlayText: 'NEW OPPORTUNITIES',
        narration: 'Jupiter brings new opportunities in your career.',
      },
      {
        order: 2,
        overlayText: 'FINANCIAL GROWTH',
        narration: 'Your financial situation may improve through careful decisions.',
      },
      {
        order: 3,
        overlayText: 'FAMILY HAPPINESS',
        narration: 'Family support brings happiness and stability.',
      },
    ],
  )
  assert.equal(parsed.script.includes('['), false)
  assert.equal(parsed.script.includes(']'), false)
  assert.equal(parsed.script.split('\n\n').length, 3)

  assert.throws(
    () => parseThreeParagraphShortInput('Only one sentence. Only two sentences.'),
    (error) => error.code === 'short_three_segments_required' && error.status === 400,
  )
  assert.throws(
    () => parseThreeParagraphShortInput('One. Two. Three. Four.'),
    (error) => error.code === 'short_three_segments_required' && error.status === 400,
  )
})

test('composeSceneTextOverlay renders exact text overlay onto 9:16 image without losing dimensions', async () => {
  const baseBuffer = await sharp({
    create: {
      width: 576,
      height: 1024,
      channels: 3,
      background: { r: 24, g: 48, b: 84 },
    },
  }).png().toBuffer()

  const overlaid = await composeSceneTextOverlay({
    imageBuffer: baseBuffer,
    overlayText: 'NEW OPPORTUNITIES',
    width: 576,
    height: 1024,
  })
  assert.equal(overlaid.mimeType, 'image/jpeg')
  assert.equal(overlaid.width, 576)
  assert.equal(overlaid.height, 1024)
  assert.ok(overlaid.buffer.length > 0)
  const meta = await sharp(overlaid.buffer).metadata()
  assert.equal(meta.width, 576)
  assert.equal(meta.height, 1024)
  assert.notDeepEqual(overlaid.buffer, baseBuffer)
})

test('AI Short Writer 3-paragraph workflow creates 3 ordered scenes, generates 1 overlaid image per paragraph, and requires preview before approval', async () => {
  const originalFetch = global.fetch
  global.fetch = async () => new Response(JSON.stringify({
    user: { id: 'admin-1', email: 'admin@aheadterra.com', role: 'useradmin' },
  }), { status: 200, headers: { 'Content-Type': 'application/json' } })

  try {
    const JOB_ID = '507f1f77bcf86cd799439801'
    const jobsMap = new Map([
      [JOB_ID, {
        id: JOB_ID,
        _id: JOB_ID,
        title: 'AI Short Video',
        videoFormat: 'short',
        videoMode: 'face-free-scenes',
        durationSeconds: 60,
        status: 'draft',
        approved: false,
        scenes: [],
      }],
    ])
    const mediaMap = new Map()
    let mediaSeq = 1
    const payload = {
      async findByID({ collection, id }) {
        if (collection === 'ai-video-jobs') return jobsMap.get(String(id)) || null
        if (collection === 'public-media') return mediaMap.get(String(id)) || null
        return null
      },
      async find() {
        return { docs: [] }
      },
      async create({ collection, data }) {
        if (collection === 'public-media') {
          const id = `507f1f77bcf86cd79943981${mediaSeq++}`
          const doc = { id, _id: id, ...data, url: `https://media.aheadterra.com/${data.filename}` }
          mediaMap.set(id, doc)
          return doc
        }
        throw new Error(`Unexpected create: ${collection}`)
      },
      async update({ collection, id, data }) {
        if (collection === 'ai-video-jobs') {
          const next = { ...jobsMap.get(String(id)), ...data }
          jobsMap.set(String(id), next)
          return next
        }
        throw new Error(`Unexpected update: ${collection}`)
      },
    }

    const basePng = await sharp({
      create: { width: 576, height: 1024, channels: 3, background: { r: 20, g: 30, b: 60 } },
    }).png().toBuffer()

    const cfPrompts = []
    const overlayCalls = []
    const env = {
      CLOUDFLARE_SCENE_IMAGES_ENABLED: 'true',
      CLOUDFLARE_ACCOUNT_ID: 'acct-mock',
      CLOUDFLARE_API_TOKEN: 'tok-mock',
      R2_BUCKET: 'aheadterra-media',
      R2_PUBLIC_BASE_URL: 'https://media.aheadterra.com',
    }
    const services = {
      reserveCloudflareImageSlot: async () => ({ release: async () => {} }),
      generateCloudflareSceneImage: async ({ prompt }) => {
        cfPrompts.push(prompt)
        return {
          buffer: basePng,
          mimeType: 'image/png',
          filename: `mock-cf-${cfPrompts.length}.png`,
          width: 576,
          height: 1024,
          model: '@cf/black-forest-labs/flux-2-klein-4b',
          estimatedNeurons: 100,
        }
      },
      composeSceneTextOverlay: async ({ imageBuffer, overlayText, width, height }) => {
        overlayCalls.push({ overlayText, width, height })
        return composeSceneTextOverlay({ imageBuffer, overlayText, width, height })
      },
      uploadPublicMediaR2Object: async ({ filename }) => ({
        bucket: 'aheadterra-media',
        objectKey: `aheadterra/media/public/${filename}`,
        publicUrl: `https://media.aheadterra.com/${filename}`,
        r2UploadStatus: 'ok',
      }),
      headR2Object: async () => ({ exists: true, status: 200 }),
    }

    const req = (body) => handleAiVideoRequest(
      new Request('https://cms.test/api/cms-auth/ai-blog-video', {
        method: 'POST',
        headers: { Authorization: 'Bearer tok', 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      }),
      { getPayload: async () => payload, env, services },
    )

    // 1. Convert 3 full-stop sentences into 3 ordered paragraphs/scenes
    const scriptRes = await req({
      action: 'script',
      jobId: JOB_ID,
      writerKind: 'short',
      threeParagraphMode: true,
      topic: EXAMPLE_INPUT,
      videoFormat: 'short',
      videoMode: 'face-free-scenes',
      durationSeconds: 60,
    })
    assert.equal(scriptRes.status, 200)
    const scriptBody = await scriptRes.json()
    assert.equal(scriptBody.ok, true)
    assert.equal(scriptBody.threeParagraphMode, true)
    assert.equal(scriptBody.job.scenes.length, 3)
    assert.deepEqual(scriptBody.job.scenes.map((s) => s.order), [1, 2, 3])
    assert.deepEqual(
      scriptBody.job.scenes.map((s) => s.overlayText),
      ['NEW OPPORTUNITIES', 'FINANCIAL GROWTH', 'FAMILY HAPPINESS'],
    )
    assert.equal(scriptBody.job.script.includes('['), false)
    for (const sc of scriptBody.job.scenes) {
      assert.equal(sc.narration.includes('['), false)
      assert.equal(sc.visualPrompt.includes('['), false)
      assert.equal(sc.visualApproved, false)
    }

    // 2. Generate exactly 1 separate image per paragraph with exact text overlay
    const imgRes = await req({
      action: 'generate-scene-images',
      jobId: JOB_ID,
    })
    assert.equal(imgRes.status, 200)
    const imgBody = await imgRes.json()
    assert.equal(imgBody.ok, true)
    assert.equal(imgBody.generatedCount, 3)
    assert.equal(cfPrompts.length, 3)
    assert.deepEqual(
      overlayCalls.map((c) => c.overlayText),
      ['NEW OPPORTUNITIES', 'FINANCIAL GROWTH', 'FAMILY HAPPINESS'],
    )

    // Verify exact 1:1 Paragraph -> Image -> Overlay mapping and unapproved preview state
    const finalScenes = imgBody.job.scenes
    assert.equal(finalScenes.length, 3)
    const mediaIds = finalScenes.map((s) => s.visualMediaId)
    assert.equal(new Set(mediaIds).size, 3, 'Each paragraph must have its own distinct image')
    for (let i = 0; i < 3; i += 1) {
      assert.equal(finalScenes[i].order, i + 1)
      assert.equal(finalScenes[i].visualApproved, false)
      assert.ok(finalScenes[i].visualMediaId)
      const mediaDoc = mediaMap.get(finalScenes[i].visualMediaId)
      assert.ok(mediaDoc.caption.startsWith(`[${finalScenes[i].overlayText}]`))
    }
    assert.equal(jobsMap.get(JOB_ID).approved, false)

    // 3. Previously approved jobs remain protected
    const APPROVED_ID = '507f1f77bcf86cd799439899'
    jobsMap.set(APPROVED_ID, {
      id: APPROVED_ID,
      _id: APPROVED_ID,
      videoFormat: 'short',
      videoMode: 'face-free-scenes',
      status: 'approved',
      approved: true,
      outputKey: 'aheadterra/video/public/existing.mp4',
      scenes: [],
    })
    const blockedRes = await req({
      action: 'script',
      jobId: APPROVED_ID,
      writerKind: 'short',
      threeParagraphMode: true,
      topic: EXAMPLE_INPUT,
    })
    assert.equal(blockedRes.status, 400)
    assert.equal((await blockedRes.json()).reason, 'approved_output_immutable')
  } finally {
    global.fetch = originalFetch
  }
})

test('all five Short duration values (24, 60, 90, 120, 180) map cleanly across 3 scenes without clamping', async () => {
  const { validateSyncLabsDuration, videoSpec } = await import('../lib/aiVideo.js')
  const { SHORT_DURATION_OPTIONS, SHORT_SCENE_DURATION_MAP, validateShortDuration } = await import('../lib/shortThreeParagraph.js')

  assert.deepEqual(SHORT_DURATION_OPTIONS, [24, 60, 90, 120, 180])
  const expectedPairs = [
    [24, 8],
    [60, 20],
    [90, 30],
    [120, 40],
    [180, 60],
  ]

  const originalFetch = global.fetch
  global.fetch = async () => new Response(JSON.stringify({
    user: { id: 'admin-1', email: 'admin@aheadterra.com', role: 'useradmin' },
  }), { status: 200, headers: { 'Content-Type': 'application/json' } })

  try {
    for (const [total, perScene] of expectedPairs) {
      assert.equal(SHORT_SCENE_DURATION_MAP[total], perScene)
      assert.deepEqual(validateShortDuration(total), {
        totalDurationSeconds: total,
        perSceneSeconds: perScene,
      })
      const spec = videoSpec('short', total)
      assert.equal(spec.durationSeconds, total, `videoSpec must not clamp ${total}s`)
      assert.equal(spec.width, 1080)
      assert.equal(spec.height, 1920)
      assert.equal(spec.aspect, '9:16')

      const parsed = parseThreeParagraphShortInput(EXAMPLE_INPUT, { durationSeconds: total })
      assert.equal(parsed.totalDurationSeconds, total)
      assert.equal(parsed.perSceneSeconds, perScene)
      assert.deepEqual(parsed.paragraphs.map((p) => p.estimatedDuration), [perScene, perScene, perScene])

      const jobsMap = new Map()
      let seq = 1
      const payload = {
        async findByID({ collection, id }) {
          return collection === 'ai-video-jobs' ? (jobsMap.get(String(id)) || null) : null
        },
        async find() { return { docs: [] } },
        async create({ collection, data }) {
          if (collection === 'ai-video-jobs') {
            const id = `507f1f77bcf86cd79943990${seq++}`
            const doc = { id, _id: id, ...data }
            jobsMap.set(id, doc)
            return doc
          }
          throw new Error(`Unexpected create: ${collection}`)
        },
        async update({ collection, id, data }) {
          const next = { ...jobsMap.get(String(id)), ...data }
          jobsMap.set(String(id), next)
          return next
        },
      }
      const req = (body) => handleAiVideoRequest(
        new Request('https://cms.test/api/cms-auth/ai-blog-video', {
          method: 'POST',
          headers: { Authorization: 'Bearer tok', 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        }),
        { getPayload: async () => payload },
      )

      const createRes = await req({
        action: 'create',
        topic: EXAMPLE_INPUT,
        videoFormat: 'short',
        videoMode: 'face-free-scenes',
        durationSeconds: total,
      })
      assert.equal(createRes.status, 201)
      const createBody = await createRes.json()
      assert.equal(createBody.job.durationSeconds, total)

      const scriptRes = await req({
        action: 'script',
        jobId: createBody.job.id,
        writerKind: 'short',
        threeParagraphMode: true,
        topic: EXAMPLE_INPUT,
        videoFormat: 'short',
        videoMode: 'face-free-scenes',
        durationSeconds: total,
      })
      assert.equal(scriptRes.status, 200)
      const scriptBody = await scriptRes.json()
      assert.equal(scriptBody.durationSeconds, total)
      assert.equal(scriptBody.perSceneDurationSeconds, perScene)
      assert.equal(scriptBody.job.durationSeconds, total)
      assert.equal(scriptBody.job.scenes.length, 3)
      assert.deepEqual(
        scriptBody.job.scenes.map((s) => s.estimatedDuration),
        [perScene, perScene, perScene],
      )
    }

    // Unsupported durations rejected explicitly
    assert.throws(
      () => validateShortDuration(15),
      (err) => err.code === 'invalid_short_duration' && err.status === 400,
    )
    assert.throws(
      () => validateShortDuration(300),
      (err) => err.code === 'invalid_short_duration' && err.status === 400,
    )

    // Sync Labs per-request cap remains enforced at 15s
    assert.throws(() => validateSyncLabsDuration(20))
    assert.throws(() => validateSyncLabsDuration(30))
    assert.throws(() => validateSyncLabsDuration(40))
    assert.throws(() => validateSyncLabsDuration(60))
  } finally {
    global.fetch = originalFetch
  }
})
