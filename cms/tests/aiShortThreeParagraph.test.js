import assert from 'node:assert/strict'
import test from 'node:test'
import sharp from 'sharp'
import { handleAiVideoRequest } from '../lib/aiVideoHttp.js'
import {
  SHORT_DURATION_OPTIONS,
  SHORT_SCENE_DURATION_MAP,
  composeSceneTextOverlay,
  extractBracketOverlay,
  parseThreeParagraphShortInput,
  validateShortDuration,
} from '../lib/shortThreeParagraph.js'
import { validateSyncLabsDuration, videoSpec } from '../lib/aiVideo.js'

const EXAMPLE_INPUT =
  'Jupiter brings new opportunities in your career [NEW OPPORTUNITIES]. Your financial situation may improve through careful decisions [FINANCIAL GROWTH]. Family support brings happiness and stability [FAMILY HAPPINESS].'

function buildMockWords(baseSentence, targetCount) {
  const words = baseSentence.split(/\s+/).filter(Boolean)
  while (words.length < targetCount) {
    words.push('clearly')
  }
  return words.slice(0, targetCount).join(' ') + '.'
}

function makeMockLlmFetch({ onCall, status = 200, paragraphsOverride = null } = {}) {
  return async (url, init = {}) => {
    const u = String(url)
    if (u.startsWith('https://media.aheadterra.com/') && String(init.method || 'GET').toUpperCase() === 'HEAD') {
      return new Response(null, { status: 200, headers: { 'Content-Type': 'image/jpeg' } })
    }
    if (u.includes('/chat/completions')) {
      const body = JSON.parse(init.body || '{}')
      const userPayload = JSON.parse(body.messages?.[1]?.content || '{}')
      if (onCall) onCall({ url: u, body, userPayload })
      if (status !== 200) {
        return new Response(JSON.stringify({ error: { message: 'Upstream LLM error' } }), { status })
      }
      const targetWords = Math.max(8, Number(userPayload.targetWordsPerScene) || 16)
      const rewrittenParagraphs = paragraphsOverride || [
        {
          order: 1,
          narration: buildMockWords('Rewritten scene one explains Jupiter career growth and exciting opportunities ahead', targetWords),
          overlayText: 'WRONG AI OVERLAY 1',
          visualPrompt: 'Glowing Jupiter above modern career skyline in vertical 9:16 portrait',
        },
        {
          order: 2,
          narration: buildMockWords('Rewritten scene two highlights thoughtful financial choices that build steady progress', targetWords),
          overlayText: 'WRONG AI OVERLAY 2',
          visualPrompt: 'Golden balance scale and rising light chart in vertical 9:16 portrait',
        },
        {
          order: 3,
          narration: buildMockWords('Rewritten scene three celebrates warm family support bringing peace and lasting stability', targetWords),
          overlayText: 'WRONG AI OVERLAY 3',
          visualPrompt: 'Warm sunlit family living room gathering in vertical 9:16 portrait',
        },
      ]
      return new Response(JSON.stringify({
        model: 'gpt-4o-mini',
        choices: [{
          message: {
            content: JSON.stringify({
              title: 'Jupiter Career, Finance & Family Guide',
              description: 'Polished 3-scene horoscope guidance.',
              paragraphs: rewrittenParagraphs,
            }),
          },
        }],
        usage: { prompt_tokens: 100, completion_tokens: 120, total_tokens: 220 },
      }), { status: 200, headers: { 'Content-Type': 'application/json' } })
    }
    throw new Error(`Unexpected external fetch: ${u}`)
  }
}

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
      { order: 1, overlayText: 'NEW OPPORTUNITIES', narration: 'Jupiter brings new opportunities in your career.' },
      { order: 2, overlayText: 'FINANCIAL GROWTH', narration: 'Your financial situation may improve through careful decisions.' },
      { order: 3, overlayText: 'FAMILY HAPPINESS', narration: 'Family support brings happiness and stability.' },
    ],
  )
  assert.equal(parsed.script.includes('['), false)
  assert.equal(parsed.script.includes(']'), false)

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
    create: { width: 576, height: 1024, channels: 3, background: { r: 24, g: 48, b: 84 } },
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

test('AI Short Writer 3-paragraph workflow calls LLM rewrite, preserves exact overlayText, generates 1 overlaid image per paragraph, and requires preview before approval', async () => {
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
      async find() { return { docs: [] } },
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

    const llmCalls = []
    const cfPrompts = []
    const overlayCalls = []
    const env = {
      OPENAI_API_KEY: 'sk-mock-test-key',
      CLOUDFLARE_SCENE_IMAGES_ENABLED: 'true',
      CLOUDFLARE_ACCOUNT_ID: 'acct-mock',
      CLOUDFLARE_API_TOKEN: 'tok-mock',
      R2_BUCKET: 'aheadterra-media',
      R2_PUBLIC_BASE_URL: 'https://media.aheadterra.com',
    }
    const services = {
      fetchImpl: makeMockLlmFetch({ onCall: (info) => llmCalls.push(info) }),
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

    // 1. Convert 3 full-stop sentences into 3 LLM-rewritten ordered paragraphs/scenes
    const scriptRes = await req({
      action: 'script',
      jobId: JOB_ID,
      writerKind: 'short',
      threeParagraphMode: true,
      topic: EXAMPLE_INPUT,
      tone: 'Inspirational',
      languageKind: 'hinglish',
      videoFormat: 'short',
      videoMode: 'face-free-scenes',
      durationSeconds: 60,
    })
    assert.equal(scriptRes.status, 200)
    const scriptBody = await scriptRes.json()
    assert.equal(scriptBody.ok, true)
    assert.equal(scriptBody.threeParagraphMode, true)
    assert.equal(scriptBody.aiRewritten, true)
    assert.equal(scriptBody.model, 'gpt-4o-mini')

    // Confirm an actual LLM HTTP POST was sent with all 3 original clean paragraphs
    assert.equal(llmCalls.length, 1)
    assert.match(llmCalls[0].url, /chat\/completions/)
    assert.equal(llmCalls[0].userPayload.paragraphs.length, 3)
    assert.equal(llmCalls[0].userPayload.paragraphs[0].originalText.includes('['), false)
    assert.equal(llmCalls[0].userPayload.totalDurationSeconds, 60)
    assert.equal(llmCalls[0].userPayload.perSceneDurationSeconds, 20)

    // Confirm rewritten text is used AND exact original bracket overlayText is preserved (not AI's WRONG AI OVERLAY)
    assert.equal(scriptBody.job.scenes.length, 3)
    assert.deepEqual(scriptBody.job.scenes.map((s) => s.order), [1, 2, 3])
    assert.deepEqual(
      scriptBody.job.scenes.map((s) => s.overlayText),
      ['NEW OPPORTUNITIES', 'FINANCIAL GROWTH', 'FAMILY HAPPINESS'],
    )
    assert.match(scriptBody.job.scenes[0].narration, /^Rewritten scene one/)
    assert.match(scriptBody.job.scenes[1].narration, /^Rewritten scene two/)
    assert.match(scriptBody.job.scenes[2].narration, /^Rewritten scene three/)
    for (const sc of scriptBody.job.scenes) {
      assert.equal(sc.narration.includes('['), false)
      assert.equal(sc.visualPrompt.includes('['), false)
      assert.equal(sc.visualApproved, false)
    }

    // 2. Generate exactly 1 separate image per paragraph with exact text overlay
    const imgRes = await req({ action: 'generate-scene-images', jobId: JOB_ID })
    assert.equal(imgRes.status, 200)
    const imgBody = await imgRes.json()
    assert.equal(imgBody.ok, true)
    assert.equal(imgBody.generatedCount, 3)
    assert.equal(cfPrompts.length, 3)
    assert.deepEqual(
      overlayCalls.map((c) => c.overlayText),
      ['NEW OPPORTUNITIES', 'FINANCIAL GROWTH', 'FAMILY HAPPINESS'],
    )

    const finalScenes = imgBody.job.scenes
    assert.equal(new Set(finalScenes.map((s) => s.visualMediaId)).size, 3)
    for (let i = 0; i < 3; i += 1) {
      assert.equal(finalScenes[i].order, i + 1)
      assert.equal(finalScenes[i].visualApproved, false)
      assert.ok(mediaMap.get(finalScenes[i].visualMediaId).caption.startsWith(`[${finalScenes[i].overlayText}]`))
    }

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

test('LLM provider failure and wrong paragraph count return clear errors without falling back to unchanged input', async () => {
  const originalFetch = global.fetch
  global.fetch = async () => new Response(JSON.stringify({
    user: { id: 'admin-1', email: 'admin@aheadterra.com', role: 'useradmin' },
  }), { status: 200, headers: { 'Content-Type': 'application/json' } })

  try {
    const JOB_ID = '507f1f77bcf86cd799439855'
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
    const payload = {
      async findByID({ collection, id }) {
        return collection === 'ai-video-jobs' ? (jobsMap.get(String(id)) || null) : null
      },
      async find() { return { docs: [] } },
      async update({ collection, id, data }) {
        const next = { ...jobsMap.get(String(id)), ...data }
        jobsMap.set(String(id), next)
        return next
      },
    }
    const env = { OPENAI_API_KEY: 'sk-mock-test-key' }

    // Case 1: LLM HTTP 500 error
    const failRes = await handleAiVideoRequest(
      new Request('https://cms.test/api/cms-auth/ai-blog-video', {
        method: 'POST',
        headers: { Authorization: 'Bearer tok', 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'script',
          jobId: JOB_ID,
          writerKind: 'short',
          threeParagraphMode: true,
          topic: EXAMPLE_INPUT,
          durationSeconds: 60,
        }),
      }),
      { getPayload: async () => payload, env, services: { fetchImpl: makeMockLlmFetch({ status: 500 }) } },
    )
    assert.equal(failRes.status, 500)
    const failBody = await failRes.json()
    assert.equal(failBody.ok, false)
    assert.equal(failBody.reason, 'ai_provider_failed')
    assert.equal(jobsMap.get(JOB_ID).scenes.length, 0, 'Must not save unchanged input on LLM failure')

    // Case 2: LLM returns only 2 paragraphs instead of 3
    const badCountRes = await handleAiVideoRequest(
      new Request('https://cms.test/api/cms-auth/ai-blog-video', {
        method: 'POST',
        headers: { Authorization: 'Bearer tok', 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'script',
          jobId: JOB_ID,
          writerKind: 'short',
          threeParagraphMode: true,
          topic: EXAMPLE_INPUT,
          durationSeconds: 60,
        }),
      }),
      {
        getPayload: async () => payload,
        env,
        services: {
          fetchImpl: makeMockLlmFetch({
            paragraphsOverride: [
              { order: 1, narration: 'Only one paragraph returned here by the model.' },
              { order: 2, narration: 'Only two paragraphs returned here by the model.' },
            ],
          }),
        },
      },
    )
    assert.equal(badCountRes.status, 502)
    const badCountBody = await badCountRes.json()
    assert.equal(badCountBody.ok, false)
    assert.equal(badCountBody.reason, 'invalid_provider_output')
    assert.equal(jobsMap.get(JOB_ID).scenes.length, 0)
  } finally {
    global.fetch = originalFetch
  }
})

test('all five Short duration values (24, 60, 90, 120, 180) map cleanly across 3 scenes without clamping', async () => {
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
    const env = { OPENAI_API_KEY: 'sk-mock-test-key' }
    for (const [total, perScene] of expectedPairs) {
      assert.equal(SHORT_SCENE_DURATION_MAP[total], perScene)
      assert.deepEqual(validateShortDuration(total), {
        totalDurationSeconds: total,
        perSceneSeconds: perScene,
      })
      const spec = videoSpec('short', total)
      assert.equal(spec.durationSeconds, total)
      assert.equal(spec.width, 1080)
      assert.equal(spec.height, 1920)
      assert.equal(spec.aspect, '9:16')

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
        { getPayload: async () => payload, env, services: { fetchImpl: makeMockLlmFetch() } },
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
      assert.equal(scriptBody.aiRewritten, true)
      assert.equal(scriptBody.durationSeconds, total)
      assert.equal(scriptBody.perSceneDurationSeconds, perScene)
      assert.equal(scriptBody.job.durationSeconds, total)
      assert.equal(scriptBody.job.scenes.length, 3)
      assert.deepEqual(
        scriptBody.job.scenes.map((s) => s.estimatedDuration),
        [perScene, perScene, perScene],
      )
    }

    assert.throws(() => validateShortDuration(15), (err) => err.code === 'invalid_short_duration' && err.status === 400)
    assert.throws(() => validateShortDuration(300), (err) => err.code === 'invalid_short_duration' && err.status === 400)
    assert.throws(() => validateSyncLabsDuration(20))
    assert.throws(() => validateSyncLabsDuration(30))
    assert.throws(() => validateSyncLabsDuration(40))
    assert.throws(() => validateSyncLabsDuration(60))
  } finally {
    global.fetch = originalFetch
  }
})

test('180-second safe expansion validates ~123 words/scene, rejects under-length output, and surfaces insufficient_source_for_duration', async () => {
  const { generateThreeParagraphShortRewrite } = await import('../lib/aiBlog.js')
  const parsed = parseThreeParagraphShortInput(EXAMPLE_INPUT, { durationSeconds: 180 })
  const env = { OPENAI_API_KEY: 'sk-mock-test-key' }

  // 1. Valid 180s expansion (~123 words/scene = 369 words total -> ~180s)
  let capturedSystem = ''
  const expanded = await generateThreeParagraphShortRewrite(
    {
      paragraphs: parsed.paragraphs,
      durationSeconds: 180,
      perSceneSeconds: 60,
      languageKind: 'hinglish',
    },
    {
      env,
      fetchImpl: makeMockLlmFetch({
        onCall: ({ body, userPayload }) => {
          capturedSystem = body.messages?.[0]?.content || ''
          assert.equal(userPayload.targetWordsPerScene, 123)
          assert.equal(userPayload.totalTargetWords, 369)
          assert.equal(userPayload.minWordsPerScene, 98)
          assert.equal(userPayload.maxWordsPerScene, 148)
        },
      }),
    },
  )
  assert.match(capturedSystem, /EXPAND/i)
  assert.equal(expanded.output.paragraphs.length, 3)
  assert.equal(expanded.output.totalWords, 369)
  assert.equal(expanded.output.estimatedTotalSeconds, 180)
  assert.deepEqual(
    expanded.output.paragraphs.map((p) => p.overlayText),
    ['NEW OPPORTUNITIES', 'FINANCIAL GROWTH', 'FAMILY HAPPINESS'],
  )

  // 2. Under-length output (e.g., 50 words/scene for 60s) -> insufficient_source_for_duration (400)
  await assert.rejects(
    () => generateThreeParagraphShortRewrite(
      { paragraphs: parsed.paragraphs, durationSeconds: 180, perSceneSeconds: 60, languageKind: 'hinglish' },
      {
        env,
        fetchImpl: makeMockLlmFetch({
          paragraphsOverride: [
            { order: 1, narration: buildMockWords('Short paragraph one only slightly rewritten', 50) },
            { order: 2, narration: buildMockWords('Short paragraph two only slightly rewritten', 50) },
            { order: 3, narration: buildMockWords('Short paragraph three only slightly rewritten', 50) },
          ],
        }),
      },
    ),
    (err) => err.code === 'insufficient_source_for_duration' && err.status === 400,
  )

  // 3. Explicit insufficientSource signal from LLM -> insufficient_source_for_duration (400)
  await assert.rejects(
    () => generateThreeParagraphShortRewrite(
      { paragraphs: parsed.paragraphs, durationSeconds: 180, perSceneSeconds: 60, languageKind: 'hinglish' },
      {
        env,
        fetchImpl: async () => new Response(JSON.stringify({
          model: 'gpt-4o-mini',
          choices: [{
            message: {
              content: JSON.stringify({
                insufficientSource: true,
                reason: 'Not enough factual detail to safely expand to 180 seconds.',
              }),
            },
          }],
        }), { status: 200, headers: { 'Content-Type': 'application/json' } }),
      },
    ),
    (err) => err.code === 'insufficient_source_for_duration' && err.status === 400,
  )
})

test('isCrossZodiacOrPlanetMismatch rejects Vrishabh, Mesh, and Mars on Mithun/Gemini jobs and avoids substring false positives', async () => {
  const { isCrossZodiacOrPlanetMismatch, zodiacIdentity } = await import('../lib/pixabayMedia.js')
  assert.equal(zodiacIdentity('Mithun Rashi 2027 Rashifal: Guru Aur Shani Ka Gochar'), 'gemini')
  assert.equal(zodiacIdentity('Clean frame diagram for cosmic energy'), '')
  assert.equal(isCrossZodiacOrPlanetMismatch('Mithun Rashi 2027 Guru Shani', 'वृषभ राशि 2027 शनि गोचर'), true)
  assert.equal(isCrossZodiacOrPlanetMismatch('Mithun Rashi 2027 Guru Shani', 'मेष राशि 2027 की शुरुआत'), true)
  assert.equal(isCrossZodiacOrPlanetMismatch('Mithun Rashi 2027 Guru Shani', 'Mars planet in space'), true)
  assert.equal(isCrossZodiacOrPlanetMismatch('Mithun Rashi 2027 Guru Shani', 'Mithun Rashi 2027 cosmic sky'), false)
  assert.equal(isCrossZodiacOrPlanetMismatch('Aries 2027 forecast', 'Mars planet in space'), false)
})

test('combine-scene-audio rejects incomplete scenes (Scene 3-only success) and combines Scene 1 -> 2 -> 3 in order', async () => {
  const originalFetch = global.fetch
  global.fetch = async () => new Response(JSON.stringify({
    user: { id: 'admin-1', email: 'admin@aheadterra.com', role: 'useradmin' },
  }), { status: 200, headers: { 'Content-Type': 'application/json' } })

  try {
    const JOB_ID = '507f1f77bcf86cd799439955'
    const jobsMap = new Map([
      [JOB_ID, {
        id: JOB_ID,
        _id: JOB_ID,
        title: 'Mithun 2027 Short',
        videoFormat: 'short',
        videoMode: 'face-free-scenes',
        durationSeconds: 60,
        status: 'script-ready',
        approved: false,
        scenes: [
          { order: 1, heading: 'P1', narration: 'One.', status: 'pending', audioKey: '', audioDurationSec: 0 },
          { order: 2, heading: 'P2', narration: 'Two.', status: 'pending', audioKey: 'k2-stale', audioDurationSec: 0 },
          { order: 3, heading: 'P3', narration: 'Three.', status: 'pending', audioKey: 'k3.wav', audioDurationSec: 20 },
        ],
      }],
    ])
    const payload = {
      async findByID({ collection, id }) {
        return collection === 'ai-video-jobs' ? (jobsMap.get(String(id)) || null) : null
      },
      async find() { return { docs: [] } },
      async update({ collection, id, data }) {
        const next = { ...jobsMap.get(String(id)), ...data }
        jobsMap.set(String(id), next)
        return next
      },
    }
    const downloadedKeys = []
    const services = {
      downloadR2Object: async (key) => { downloadedKeys.push(key) },
      concatAudioFiles: async (paths) => {
        assert.equal(paths.length, 3)
        return { durationSeconds: 60.4 }
      },
      uploadVideoArtifact: async () => ({ key: 'aheadterra/video/public/combined-123.wav' }),
    }
    const req = (body) => handleAiVideoRequest(
      new Request('https://cms.test/api/cms-auth/ai-blog-video', {
        method: 'POST',
        headers: { Authorization: 'Bearer tok', 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      }),
      { getPayload: async () => payload, services },
    )

    // 1. Scene 1 missing + Scene 2 zero duration -> MUST reject with 400 scene_audio_incomplete
    const incompleteRes = await req({ action: 'combine-scene-audio', jobId: JOB_ID })
    assert.equal(incompleteRes.status, 400)
    const incompleteBody = await incompleteRes.json()
    assert.equal(incompleteBody.reason, 'scene_audio_incomplete')
    assert.deepEqual(incompleteBody.missingScenes, [1, 2])
    assert.equal(downloadedKeys.length, 0)

    // 2. All 3 scenes valid -> combines strictly in order 1 -> 2 -> 3
    jobsMap.get(JOB_ID).scenes = [
      { order: 1, heading: 'P1', narration: 'One.', status: 'pending', audioKey: 'k1.wav', audioDurationSec: 20.1 },
      { order: 2, heading: 'P2', narration: 'Two.', status: 'pending', audioKey: 'k2.wav', audioDurationSec: 20.2 },
      { order: 3, heading: 'P3', narration: 'Three.', status: 'pending', audioKey: 'k3.wav', audioDurationSec: 20.1 },
    ]
    const okRes = await req({ action: 'combine-scene-audio', jobId: JOB_ID })
    assert.equal(okRes.status, 200)
    const okBody = await okRes.json()
    assert.equal(okBody.ok, true)
    assert.deepEqual(downloadedKeys, ['k1.wav', 'k2.wav', 'k3.wav'])
    assert.deepEqual(okBody.sceneOrder, [1, 2, 3])
    assert.equal(okBody.combinedAudioDurationSec, 60.4)
    assert.equal(okBody.combinedAudioKey, 'aheadterra/video/public/combined-123.wav')
    assert.equal(okBody.job.combinedAudioDurationSec, 60.4)
  } finally {
    global.fetch = originalFetch
  }
})
