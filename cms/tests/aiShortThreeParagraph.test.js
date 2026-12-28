import assert from 'node:assert/strict'
import { writeFile } from 'node:fs/promises'
import test from 'node:test'
import sharp from 'sharp'
import { handleAiVideoRequest } from '../lib/aiVideoHttp.js'
import {
  SHORT_DURATION_OPTIONS,
  SHORT_SCENE_DURATION_MAP,
  composeSceneTextOverlay,
  extractBracketHeadlineRoman,
  extractBracketOverlay,
  parseThreeParagraphShortInput,
  transliterateHindiToRoman,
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
      fetchImpl: async (input, init) => {
        const url = typeof input === 'string' ? input : input.url
        if (url.includes('@cf/meta/llama-3.1-8b-instruct')) {
          const parsed = JSON.parse(init.body)
          const idx = cfPrompts.length
          const sceneLine = [
            'A modern European glass skyscraper plaza at golden hour with a confident professional walking beside sunlit reflections, candid 35mm DSLR photography, natural warmth, leaving clean empty negative space on the left for clear crisp typography.',
            'A bright contemporary American coastal terrace overlooking calm ocean water at golden hour with warm sunlight, minimalist seating, and breeze, candid 35mm DSLR photography, keeping clean empty negative space on the left side for framing.',
            'A warm minimalist Scandinavian home interior bathed in golden hour daylight with a smiling adult family relaxing together near oak furniture, candid 35mm DSLR photography, soft shadows, leaving clean empty negative space on the left.',
          ][idx] || parsed.messages[1].content
          return new Response(JSON.stringify({ result: { response: sceneLine } }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          })
        }
        if (url.includes('@cf/black-forest-labs/flux-2-klein-4b')) {
          const form = await input.formData()
          cfPrompts.push({
            prompt: form.get('prompt'),
            width: form.get('width'),
            height: form.get('height'),
          })
          return new Response(basePng, {
            status: 200,
            headers: { 'Content-Type': 'image/png' },
          })
        }
        return makeMockLlmFetch({ onCall: (info) => llmCalls.push(info) })(input, init)
      },
      reserveCloudflareImageSlot: async () => ({ release: async () => {} }),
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

    // 2. Generate exactly 1 separate image per paragraph using Llama 3.1 8B + FLUX.2 Klein 4B FormData (1024x576)
    const imgRes = await req({ action: 'generate-scene-images', jobId: JOB_ID })
    assert.equal(imgRes.status, 200)
    const imgBody = await imgRes.json()
    assert.equal(imgBody.ok, true)
    assert.equal(imgBody.generatedCount, 3)
    assert.equal(cfPrompts.length, 3)
    assert.equal(cfPrompts[0].width, '576')
    assert.equal(cfPrompts[0].height, '1024')
    assert.doesNotMatch(cfPrompts[0].prompt, /metallic gold 3D typography/i, 'FLUX prompt must stay clean without AI typography instructions')
    assert.doesNotMatch(cfPrompts[1].prompt, /metallic gold 3D typography/i)
    assert.doesNotMatch(cfPrompts[2].prompt, /metallic gold 3D typography/i)
    assert.equal(imgBody.sceneDiagnostics[0].overlayMode, 'composited-thumbnail')
    assert.equal(imgBody.sceneDiagnostics[0].overlayText, 'NEW OPPORTUNITIES')
    assert.equal(imgBody.sceneDiagnostics[1].overlayText, 'FINANCIAL GROWTH')
    assert.equal(imgBody.sceneDiagnostics[2].overlayText, 'FAMILY HAPPINESS')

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
    const receipts = new Set()
    const payload = {
      async findByID({ collection, id }) {
        return collection === 'ai-video-jobs' ? (jobsMap.get(String(id)) || null) : null
      },
      async find() { return { docs: [] } },
      async create({ data }) {
        const key = String(data?.receiptKey || data?.approvalId || receipts.size + 1)
        if (receipts.has(key)) {
          throw Object.assign(new Error('duplicate key'), { code: 11000 })
        }
        receipts.add(key)
        return { id: key, ...data }
      },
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
    const receipts = new Set()
    const payload = {
      async findByID({ collection, id }) {
        return collection === 'ai-video-jobs' ? (jobsMap.get(String(id)) || null) : null
      },
      async find() { return { docs: [] } },
      async create({ data }) {
        const key = String(data?.receiptKey || data?.approvalId || receipts.size + 1)
        if (receipts.has(key)) {
          throw Object.assign(new Error('duplicate key'), { code: 11000 })
        }
        receipts.add(key)
        return { id: key, ...data }
      },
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

test('request-full-tts-approval and generate-full-audio make exactly ONE TTS call with all 3 paragraphs in order and enforce provider char limit', async () => {
  const originalFetch = global.fetch
  global.fetch = async () => new Response(JSON.stringify({
    user: { id: 'admin-1', email: 'admin@aheadterra.com', role: 'useradmin' },
  }), { status: 200, headers: { 'Content-Type': 'application/json' } })

  try {
    const JOB_ID = '507f1f77bcf86cd799439977'
    const jobsMap = new Map([
      [JOB_ID, {
        id: JOB_ID,
        _id: JOB_ID,
        title: 'Mithun 2027 Single TTS',
        videoFormat: 'short',
        videoMode: 'face-free-scenes',
        durationSeconds: 60,
        status: 'script-ready',
        approved: false,
        voiceConfig: {
          provider: 'gemini',
          model: 'gemini-3.8-flash-lite-tts',
          voiceId: 'Achernar',
          displayName: 'Achernar',
          languageCode: 'hi-IN',
          languageKind: 'hindi',
        },
        scenes: [
          { order: 1, heading: 'P1', narration: 'Paragraph one text.', status: 'pending' },
          { order: 2, heading: 'P2', narration: 'Paragraph two text.', status: 'pending' },
          { order: 3, heading: 'P3', narration: 'Paragraph three text.', status: 'pending' },
        ],
      }],
    ])
    const receipts = new Set()
    const payload = {
      async findByID({ collection, id }) {
        return collection === 'ai-video-jobs' ? (jobsMap.get(String(id)) || null) : null
      },
      async find() { return { docs: [] } },
      async create({ data }) {
        const key = String(data?.receiptKey || data?.approvalId || receipts.size + 1)
        if (receipts.has(key)) {
          throw Object.assign(new Error('duplicate key'), { code: 11000 })
        }
        receipts.add(key)
        return { id: key, ...data }
      },
      async update({ collection, id, data }) {
        const next = { ...jobsMap.get(String(id)), ...data }
        jobsMap.set(String(id), next)
        return next
      },
    }
    const synthesizedTexts = []
    const services = {
      synthesizeJobSceneAudio: async (narration) => {
        synthesizedTexts.push(narration)
        return {
          durationSeconds: 58.6,
          mimeType: 'audio/wav',
          cues: [{ start: 0, end: 58600, part: narration }],
          timingMode: 'approximate',
        }
      },
      uploadVideoArtifact: async (_p, mime) => ({
        key: mime === 'audio/wav' ? 'aheadterra/video/public/full-one.wav' : 'aheadterra/video/public/full-one.srt',
      }),
    }
    const env = {
      TTS_AUDITION_APPROVAL_SECRET: 'test-secret-for-full-tts',
      AI_VIDEO_SCENE_TTS_ENABLED: 'true',
      GEMINI_FREE_TTS_API_KEY: 'mock-free-key',
    }
    const req = (body) => handleAiVideoRequest(
      new Request('https://cms.test/api/cms-auth/ai-blog-video', {
        method: 'POST',
        headers: { Authorization: 'Bearer tok', 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      }),
      { getPayload: async () => payload, env, services },
    )

    // 1. ONE cost approval for complete 3-paragraph narration
    const appRes = await req({ action: 'request-full-tts-approval', jobId: JOB_ID })
    assert.equal(appRes.status, 200)
    const appBody = await appRes.json()
    assert.equal(appBody.ok, true)
    assert.equal(appBody.paragraphCount, 3)
    assert.ok(appBody.approval?.token)

    // 2. ONE TTS generation call with Paragraph 1 + Paragraph 2 + Paragraph 3 in exact order
    const genRes = await req({
      action: 'generate-full-audio',
      jobId: JOB_ID,
      fullTtsApprovalToken: appBody.approval.token,
    })
    assert.equal(genRes.status, 200)
    const genBody = await genRes.json()
    assert.equal(genBody.ok, true)
    assert.equal(genBody.ttsCallCount, 1)
    assert.equal(synthesizedTexts.length, 1, 'Must make EXACTLY ONE TTS request, not 3')
    assert.equal(synthesizedTexts[0], 'Paragraph one text.\n\nParagraph two text.\n\nParagraph three text.')
    assert.equal(genBody.combinedAudioDurationSec, 58.6)
    assert.equal(genBody.combinedAudioKey, 'aheadterra/video/public/full-one.wav')

    // 2b. Approving scene audio succeeds when combinedAudioKey exists (without per-scene audioKey)
    const approveRes = await req({
      action: 'update-face-free-options',
      jobId: JOB_ID,
      sceneIndex: 0,
      audioApproved: true,
    })
    assert.equal(approveRes.status, 200)
    assert.equal((await approveRes.json()).ok, true)

    // 2c. Per-scene render refuses to silently trigger per-scene TTS when combinedAudioKey is active
    jobsMap.get(JOB_ID).scenes[0].scriptApproved = true
    jobsMap.get(JOB_ID).scenes[0].audioApproved = true
    jobsMap.get(JOB_ID).scenes[0].visualApproved = true
    const blockedRenderRes = await req({ action: 'render-scene', jobId: JOB_ID, sceneIndex: 0 })
    assert.equal(blockedRenderRes.status, 409)
    assert.equal((await blockedRenderRes.json()).reason, 'combined_audio_per_scene_render_unsupported')
    assert.equal(synthesizedTexts.length, 1, 'No per-scene TTS call allowed after single full TTS')

    // 3. Rejects honestly when combined narration exceeds provider single-request limit
    jobsMap.get(JOB_ID).scenes[0].narration = 'a'.repeat(5100)
    const tooLongRes = await req({ action: 'request-full-tts-approval', jobId: JOB_ID })
    assert.equal(tooLongRes.status, 400)
    assert.equal((await tooLongRes.json()).reason, 'full_narration_too_long')

    // 4. Rejects sceneTtsApprovalToken alone (only fullTtsApprovalToken accepted)
    jobsMap.get(JOB_ID).scenes[0].narration = 'Paragraph one text.'
    const wrongFieldRes = await req({
      action: 'generate-full-audio',
      jobId: JOB_ID,
      sceneTtsApprovalToken: 'legacy-token',
    })
    assert.equal(wrongFieldRes.status, 409)
    assert.equal((await wrongFieldRes.json()).reason, 'full_tts_approval_required')

    // 5. Concurrent generate-full-audio requests blocked by atomic DB lock
    const LOCK_JOB_ID = '507f1f77bcf86cd799439978'
    const lockedJob = {
      id: LOCK_JOB_ID,
      _id: LOCK_JOB_ID,
      title: 'Concurrent Lock Test',
      videoFormat: 'short',
      videoMode: 'face-free-scenes',
      durationSeconds: 60,
      status: 'rendering',
      approved: false,
      voiceConfig: null,
      scenes: [
        { order: 1, heading: 'P1', narration: 'One.', status: 'pending' },
        { order: 2, heading: 'P2', narration: 'Two.', status: 'pending' },
        { order: 3, heading: 'P3', narration: 'Three.', status: 'pending' },
      ],
    }
    const lockPayload = {
      ...payload,
      db: {
        collections: {
          'ai-video-jobs': {
            async findOneAndUpdate() {
              // Simulate another request already holding status='rendering'
              return null
            },
          },
        },
      },
      async findByID({ collection, id }) {
        return collection === 'ai-video-jobs' && String(id) === LOCK_JOB_ID ? lockedJob : null
      },
    }
    const lockRes = await handleAiVideoRequest(
      new Request('https://cms.test/api/cms-auth/ai-blog-video', {
        method: 'POST',
        headers: { Authorization: 'Bearer tok', 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'generate-full-audio', jobId: LOCK_JOB_ID }),
      }),
      { getPayload: async () => lockPayload, env, services },
    )
    assert.equal(lockRes.status, 409)
    assert.equal((await lockRes.json()).reason, 'full_audio_in_progress')
  } finally {
    global.fetch = originalFetch
  }
})

test('finalize supports single-pass combinedAudioKey render, preserves subtitleKey, and muxes combinedAudioKey when visualTimeline is empty', async () => {
  const originalFetch = global.fetch
  global.fetch = async () => new Response(JSON.stringify({
    user: { id: 'admin-1', email: 'admin@aheadterra.com', role: 'useradmin' },
  }), { status: 200, headers: { 'Content-Type': 'application/json' } })

  try {
    const SINGLE_PASS_ID = '507f1f77bcf86cd799439981'
    const EMPTY_TL_ID = '507f1f77bcf86cd799439982'
    const mediaMap = new Map([
      ['img-1', { id: 'img-1', mimeType: 'image/png', url: 'https://media.test/1.png' }],
      ['img-2', { id: 'img-2', mimeType: 'image/png', url: 'https://media.test/2.png' }],
      ['img-3', { id: 'img-3', mimeType: 'image/png', url: 'https://media.test/3.png' }],
    ])
    const jobsMap = new Map([
      [SINGLE_PASS_ID, {
        id: SINGLE_PASS_ID,
        _id: SINGLE_PASS_ID,
        title: 'Single-pass combined audio',
        videoFormat: 'short',
        videoMode: 'face-free-scenes',
        durationSeconds: 60,
        status: 'script-ready',
        approved: false,
        visualTimelineApproved: true,
        visualTimelineWorkflowVersion: 2,
        visualTimeline: [],
        visualTimelineApprovalSignature: 'v1:none',
        combinedAudioKey: 'aheadterra/video/public/full-one.wav',
        combinedAudioDurationSec: 58.6,
        subtitleKey: 'aheadterra/video/public/full-one.srt',
        scenes: [
          { order: 1, heading: 'P1', narration: 'One.', estimatedDuration: 20, status: 'pending', scriptApproved: true, audioApproved: true, visualApproved: true, visualMedia: 'img-1' },
          { order: 2, heading: 'P2', narration: 'Two.', estimatedDuration: 20, status: 'pending', scriptApproved: true, audioApproved: true, visualApproved: true, visualMedia: 'img-2' },
          { order: 3, heading: 'P3', narration: 'Three.', estimatedDuration: 20, status: 'pending', scriptApproved: true, audioApproved: true, visualApproved: true, visualMedia: 'img-3' },
        ],
      }],
      [EMPTY_TL_ID, {
        id: EMPTY_TL_ID,
        _id: EMPTY_TL_ID,
        title: 'Rendered scenes empty timeline',
        videoFormat: 'short',
        videoMode: 'face-free-scenes',
        durationSeconds: 60,
        status: 'preview-ready',
        approved: false,
        visualTimelineApproved: true,
        visualTimelineWorkflowVersion: 2,
        visualTimeline: [],
        visualTimelineApprovalSignature: 'v1:none',
        combinedAudioKey: 'aheadterra/video/public/full-two.wav',
        combinedAudioDurationSec: 60,
        subtitleKey: 'aheadterra/video/public/full-two.srt',
        scenes: [
          { order: 1, heading: 'P1', narration: 'One.', estimatedDuration: 20, status: 'rendered', videoKey: 's1.mp4' },
          { order: 2, heading: 'P2', narration: 'Two.', estimatedDuration: 20, status: 'rendered', videoKey: 's2.mp4' },
          { order: 3, heading: 'P3', narration: 'Three.', estimatedDuration: 20, status: 'rendered', videoKey: 's3.mp4' },
        ],
      }],
    ])

    const payload = {
      async findByID({ collection, id }) {
        if (collection === 'ai-video-jobs') return jobsMap.get(String(id)) || null
        if (collection === 'public-media') return mediaMap.get(String(id)) || null
        return null
      },
      async find() { return { docs: [] } },
      async update({ collection, id, data }) {
        const next = { ...jobsMap.get(String(id)), ...data }
        jobsMap.set(String(id), next)
        return next
      },
    }

    const calls = {
      downloadedKeys: [],
      combineCalled: 0,
      renderTimelineArgs: null,
      replaceAudioArgs: null,
      uploadedMimes: [],
    }
    const services = {
      downloadR2Object: async (key, dest) => {
        calls.downloadedKeys.push(key)
        await writeFile(dest, 'mock-bytes')
      },
      downloadAvatarMedia: async (media, dest) => {
        await writeFile(dest, `img:${media.id}`)
      },
      probeMediaDuration: async () => 58.6,
      combineScenes: async (_paths, out) => {
        calls.combineCalled += 1
        await writeFile(out, 'combined-mp4')
      },
      renderVisualTimelineVideo: async (args) => {
        calls.renderTimelineArgs = args
        await writeFile(args.outputPath, 'final-single-pass-mp4')
      },
      replaceVideoAudio: async (videoPath, audioPath, out) => {
        calls.replaceAudioArgs = { videoPath, audioPath, out }
        await writeFile(out, 'muxed-mp4')
      },
      uploadVideoArtifact: async (_p, mime) => {
        calls.uploadedMimes.push(mime)
        return {
          key: mime === 'video/mp4' ? 'out.mp4' : 'out.jpg',
          url: mime === 'video/mp4' ? 'https://media.test/out.mp4' : 'https://media.test/out.jpg',
        }
      },
      createThumbnail: async (_v, thumb) => {
        await writeFile(thumb, 'thumb')
      },
    }

    const req = (jobId) => handleAiVideoRequest(
      new Request('https://cms.test/api/cms-auth/ai-blog-video', {
        method: 'POST',
        headers: { Authorization: 'Bearer tok', 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'finalize', jobId }),
      }),
      { getPayload: async () => payload, env: {}, services },
    )

    // Case 1: Single-pass render without pre-rendered scene MP4 clips
    const r1 = await req(SINGLE_PASS_ID)
    assert.equal(r1.status, 200)
    assert.equal(calls.combineCalled, 0, 'Must NOT call combineScenes on single-pass render')
    assert.ok(calls.renderTimelineArgs?.audioSourcePath.endsWith('combined-narration.wav'))
    assert.equal(calls.renderTimelineArgs.visualSegments.length, 3)
    assert.ok(calls.renderTimelineArgs.visualSegments[0].visualPath.endsWith('single-pass-scene-1.png'))
    assert.ok(calls.renderTimelineArgs.visualSegments[1].visualPath.endsWith('single-pass-scene-2.png'))
    assert.ok(calls.renderTimelineArgs.visualSegments[2].visualPath.endsWith('single-pass-scene-3.png'))
    const segSum = calls.renderTimelineArgs.visualSegments.reduce((s, seg) => s + seg.durationSeconds, 0)
    assert.ok(Math.abs(segSum - 58.6) < 0.01)
    assert.equal(jobsMap.get(SINGLE_PASS_ID).subtitleKey, 'aheadterra/video/public/full-one.srt')
    assert.equal(calls.uploadedMimes.includes('application/x-subrip'), false, 'Must NOT overwrite full-narration subtitleKey')

    // Case 2: Empty visualTimeline still muxes combinedAudioKey onto final MP4
    calls.replaceAudioArgs = null
    calls.downloadedKeys = []
    calls.uploadedMimes = []
    const r2 = await req(EMPTY_TL_ID)
    assert.equal(r2.status, 200)
    assert.ok(calls.downloadedKeys.includes('aheadterra/video/public/full-two.wav'))
    assert.ok(calls.replaceAudioArgs?.audioPath.endsWith('combined-narration.wav'))
    assert.equal(jobsMap.get(EMPTY_TL_ID).subtitleKey, 'aheadterra/video/public/full-two.srt')
    assert.equal(calls.uploadedMimes.includes('application/x-subrip'), false, 'Must NOT overwrite full-narration subtitleKey')
  } finally {
    global.fetch = originalFetch
  }
})

test('3-paragraph Short generates exactly 1 daylight text-bearing image per scene (3 total), rejects generateCandidates=true, and composites each scene headline onto its own image', async () => {
  const originalFetch = global.fetch
  global.fetch = async () => new Response(JSON.stringify({
    user: { id: 'admin-1', email: 'admin@aheadterra.com', role: 'useradmin' },
  }), { status: 200, headers: { 'Content-Type': 'application/json' } })

  try {
    const JOB_ID = '507f1f77bcf86cd799439991'
    const jobsMap = new Map([
      [JOB_ID, {
        id: JOB_ID,
        _id: JOB_ID,
        title: 'Mithun 2027 3-Scene Short',
        videoFormat: 'short',
        videoMode: 'face-free-scenes',
        durationSeconds: 60,
        status: 'script-ready',
        approved: false,
        scenes: [
          { order: 1, heading: 'P1', narration: 'आज (मिथुन राशि) के जातकों के लिए शुभ दिन है।', overlayText: '', sceneMode: 'face-free', status: 'pending' },
          { order: 2, heading: 'P2', narration: 'आपके लिए (धनार्जन के नए द्वार) खुलेंगे।', overlayText: '', sceneMode: 'face-free', status: 'pending' },
          { order: 3, heading: 'P3', narration: 'इस सप्ताह नई योजना बनेगी बिना किसी ब्रैकेट के।', overlayText: '', sceneMode: 'face-free', status: 'pending' },
        ],
      }],
    ])
    const mediaMap = new Map()
    let seq = 1
    const payload = {
      async findByID({ collection, id }) {
        if (collection === 'ai-video-jobs') return jobsMap.get(String(id)) || null
        if (collection === 'public-media') return mediaMap.get(String(id)) || null
        return null
      },
      async find() { return { docs: [] } },
      async create({ collection, data }) {
        if (collection === 'public-media') {
          const id = `media-${seq++}`
          const doc = { id, _id: id, ...data, url: `https://media.test/${id}.png` }
          mediaMap.set(id, doc)
          return doc
        }
        return { id: 'rec', ...data }
      },
      async update({ collection, id, data }) {
        const next = { ...jobsMap.get(String(id)), ...data }
        jobsMap.set(String(id), next)
        return next
      },
    }

    const llamaCalls = []
    const fluxCalls = []
    const fakePng = await sharp({
      create: { width: 576, height: 1024, channels: 4, background: { r: 220, g: 235, b: 250, alpha: 1 } },
    }).png().toBuffer()

    const mockScenePrompts = [
      'A serene European lakeside promenade at golden hour where two stylish adults walk calmly beneath sunlit trees beside calm water under a bright blue sky, wide clean empty negative space on the left for framing.',
      'A bright contemporary American coastal highway overlooking sparkling ocean waves at golden hour with a modern coupe parked near a scenic overlook, candid photography, wide clean empty negative space on the left side for composition.',
      'A minimalist sunlit Scandinavian living room interior with warm oak furniture, soft sheer curtains, fresh daylight streaming across hardwood floors, calm hopeful mood, generous clean empty negative space on the left side wall for typography.',
    ]

    const services = {
      reserveCloudflareImageSlot: async () => ({ release: async () => {} }),
      fetchImpl: async (input, init) => {
        const url = typeof input === 'string' ? input : input.url
        if (url.includes('@cf/meta/llama-3.1-8b-instruct')) {
          const parsed = JSON.parse(init.body)
          llamaCalls.push({ url, parsed, auth: init.headers?.Authorization })
          const idx = llamaCalls.length - 1
          return new Response(JSON.stringify({ result: { response: mockScenePrompts[idx] || mockScenePrompts[0] } }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          })
        }
        if (url.includes('@cf/black-forest-labs/flux-2-klein-4b')) {
          const form = await input.formData()
          fluxCalls.push({
            url,
            auth: input.headers.get('Authorization'),
            prompt: form.get('prompt'),
            width: form.get('width'),
            height: form.get('height'),
          })
          return new Response(fakePng, {
            status: 200,
            headers: { 'Content-Type': 'image/png' },
          })
        }
        throw new Error(`Unexpected Cloudflare fetch URL: ${url}`)
      },
      uploadPublicMediaR2Object: async (_buf, mime, filename) => ({
        objectKey: `aheadterra/media/public/${filename}`,
        bucket: 'aheadterra-media',
        r2UploadStatus: 'ok',
        mimeType: mime,
      }),
      headR2Object: async () => ({ ok: true, contentLength: fakePng.length }),
    }

    const env = {
      CLOUDFLARE_SCENE_IMAGES_ENABLED: 'true',
      CLOUDFLARE_ACCOUNT_ID: 'mock-acct',
      CLOUDFLARE_API_TOKEN: 'mock-tok',
      R2_BUCKET: 'aheadterra-media',
    }
    const post = (body) => handleAiVideoRequest(
      new Request('https://cms.test/api/cms-auth/ai-blog-video', {
        method: 'POST',
        headers: { Authorization: 'Bearer tok', 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      }),
      { getPayload: async () => payload, env, services },
    )

    // 1. Rejects 3-candidate-per-scene mode on 3-paragraph Short job (0 provider calls)
    const blocked = await post({
      action: 'generate-scene-images',
      jobId: JOB_ID,
      sceneIndex: 0,
      replaceExisting: true,
      bypassCache: true,
      generateCandidates: true,
    })
    assert.equal(blocked.status, 409)
    assert.equal((await blocked.json()).reason, 'three_paragraph_single_image_only')
    assert.equal(llamaCalls.length, 0)
    assert.equal(fluxCalls.length, 0)

    // 2. Generates exactly 1 image per scene (3 total) using Llama 3.1 8B + FLUX.2 Klein 4B FormData (1024x576)
    for (let sceneIndex = 0; sceneIndex < 3; sceneIndex += 1) {
      const res = await post({
        action: 'generate-scene-images',
        jobId: JOB_ID,
        sceneIndex,
        replaceExisting: true,
        bypassCache: true,
        generateCandidates: false,
      })
      assert.equal(res.status, 200)
      const body = await res.json()
      assert.equal(body.ok, true)
      assert.equal(body.generatedCount, 1)
    }

    assert.equal(llamaCalls.length, 3, 'Must call @cf/meta/llama-3.1-8b-instruct once per paragraph')
    assert.equal(fluxCalls.length, 3, 'Must call @cf/black-forest-labs/flux-2-klein-4b once per paragraph')
    assert.equal(new Set(fluxCalls.map((c) => c.prompt)).size, 3, 'Each scene must have its own distinct combined prompt')

    // Complete paragraph sent to Llama 3.1 8B with Western/35-word/left-space/no-text instructions
    assert.equal(llamaCalls[0].parsed.messages[1].content, 'आज (मिथुन राशि) के जातकों के लिए शुभ दिन है।')
    assert.equal(llamaCalls[1].parsed.messages[1].content, 'आपके लिए (धनार्जन के नए द्वार) खुलेंगे।')
    assert.equal(llamaCalls[2].parsed.messages[1].content, 'इस सप्ताह नई योजना बनेगी बिना किसी ब्रैकेट के।')
    for (const call of llamaCalls) {
      assert.equal(call.auth, 'Bearer mock-tok')
      assert.match(call.parsed.messages[0].content, /35-word/i)
      assert.match(call.parsed.messages[0].content, /Western real-world/i)
      assert.match(call.parsed.messages[0].content, /negative space on the LEFT/i)
      assert.match(call.parsed.messages[0].content, /No existing text/i)
    }

    // FLUX.2 Klein 4B receives clean 35-word scene prompts (no AI typography instruction); server composites exact text
    for (const call of fluxCalls) {
      assert.equal(call.auth, 'Bearer mock-tok')
      assert.equal(call.width, '576')
      assert.equal(call.height, '1024')
      assert.doesNotMatch(call.prompt, /metallic gold 3D typography/i)
    }
    assert.equal(fluxCalls[0].prompt, mockScenePrompts[0])
    assert.equal(fluxCalls[1].prompt, mockScenePrompts[1])
    assert.equal(fluxCalls[2].prompt, mockScenePrompts[2])

    assert.equal(jobsMap.get(JOB_ID).scenes[0].overlayText, 'मिथुन राशि')
    assert.equal(jobsMap.get(JOB_ID).scenes[1].overlayText, 'धनार्जन के नए द्वार')
    assert.equal(jobsMap.get(JOB_ID).scenes[2].overlayText, '', 'No parentheses -> empty overlayText')
    assert.equal(jobsMap.get(JOB_ID).scenes[0].narration, 'आज (मिथुन राशि) के जातकों के लिए शुभ दिन है।', 'Original narration must remain untouched')
    assert.deepEqual(jobsMap.get(JOB_ID).scenes[0].visualCandidates, [])
    assert.deepEqual(jobsMap.get(JOB_ID).scenes[0].selectedVisualCandidates, [])
    assert.equal(new Set(jobsMap.get(JOB_ID).scenes.map((s) => String(s.visualMedia))).size, 3)

    // 3. Returns clean error when Llama prompt model fails AND redacts Bearer tokens/API keys
    const failServices = {
      ...services,
      fetchImpl: async () => new Response('upstream failure Bearer super-secret-tok api_token=hidden-key-123', { status: 500 }),
    }
    const failRes = await handleAiVideoRequest(
      new Request('https://cms.test/api/cms-auth/ai-blog-video', {
        method: 'POST',
        headers: { Authorization: 'Bearer tok', 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'generate-scene-images',
          jobId: JOB_ID,
          sceneIndex: 0,
          replaceExisting: true,
          bypassCache: true,
          generateCandidates: false,
        }),
      }),
      { getPayload: async () => payload, env, services: failServices },
    )
    const failBody = await failRes.json()
    assert.equal(failBody.generatedCount, 0, 'Must NOT save an image when Llama prompt generation fails')
    assert.equal(failBody.sceneErrors[0]?.reason, 'cloudflare_ai_failed')
    assert.doesNotMatch(failBody.sceneErrors[0]?.message || '', /super-secret-tok|hidden-key-123/)
    assert.match(failBody.sceneErrors[0]?.message || '', /Bearer \[redacted\]/)
    assert.match(failBody.sceneErrors[0]?.message || '', /api_token=\[redacted\]/)

    // 4. Retries once when Llama returns wrong word count, and fails after 2 invalid attempts
    let retryCalls = 0
    const retryOkServices = {
      ...services,
      fetchImpl: async (input, init) => {
        const url = typeof input === 'string' ? input : input.url
        if (url.includes('@cf/meta/llama-3.1-8b-instruct')) {
          retryCalls += 1
          const text = retryCalls === 1 ? 'too short scene prompt' : mockScenePrompts[0]
          return new Response(JSON.stringify({ result: { response: text } }), { status: 200, headers: { 'Content-Type': 'application/json' } })
        }
        return services.fetchImpl(input, init)
      },
    }
    const retryOkRes = await handleAiVideoRequest(
      new Request('https://cms.test/api/cms-auth/ai-blog-video', {
        method: 'POST',
        headers: { Authorization: 'Bearer tok', 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'generate-scene-images', jobId: JOB_ID, sceneIndex: 0, replaceExisting: true, bypassCache: true }),
      }),
      { getPayload: async () => payload, env, services: retryOkServices },
    )
    assert.equal(retryOkRes.status, 200)
    assert.equal(retryCalls, 2, 'Must retry exactly once when first Llama prompt is not 35 words')

    let invalidCalls = 0
    const invalidLenServices = {
      ...services,
      fetchImpl: async () => {
        invalidCalls += 1
        return new Response(JSON.stringify({ result: { response: 'still way too short' } }), { status: 200, headers: { 'Content-Type': 'application/json' } })
      },
    }
    const invalidLenRes = await handleAiVideoRequest(
      new Request('https://cms.test/api/cms-auth/ai-blog-video', {
        method: 'POST',
        headers: { Authorization: 'Bearer tok', 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'generate-scene-images', jobId: JOB_ID, sceneIndex: 0, replaceExisting: true, bypassCache: true }),
      }),
      { getPayload: async () => payload, env, services: invalidLenServices },
    )
    const invalidLenBody = await invalidLenRes.json()
    assert.equal(invalidCalls, 2, 'Must stop after at most 1 retry (2 attempts total)')
    assert.equal(invalidLenBody.generatedCount, 0)
    assert.equal(invalidLenBody.sceneErrors[0]?.reason, 'cloudflare_scene_prompt_invalid_length')
    assert.match(invalidLenBody.sceneErrors[0]?.message || '', /exactly 35 words/)

    // 5. Rejects landscape 16:9 image (1024x576) and never attaches it to the scene
    const landscapePng = await sharp({
      create: { width: 1024, height: 576, channels: 4, background: { r: 220, g: 235, b: 250, alpha: 1 } },
    }).png().toBuffer()
    const prevScene0Media = jobsMap.get(JOB_ID).scenes[0].visualMedia
    const landscapeServices = {
      ...services,
      fetchImpl: async (input, init) => {
        const url = typeof input === 'string' ? input : input.url
        if (url.includes('@cf/meta/llama-3.1-8b-instruct')) {
          return new Response(JSON.stringify({ result: { response: `  "${mockScenePrompts[0]}"  ` } }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          })
        }
        return new Response(landscapePng, { status: 200, headers: { 'Content-Type': 'image/png' } })
      },
    }
    const landscapeRes = await handleAiVideoRequest(
      new Request('https://cms.test/api/cms-auth/ai-blog-video', {
        method: 'POST',
        headers: { Authorization: 'Bearer tok', 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'generate-scene-images', jobId: JOB_ID, sceneIndex: 0, replaceExisting: true, bypassCache: true }),
      }),
      { getPayload: async () => payload, env, services: landscapeServices },
    )
    const landscapeBody = await landscapeRes.json()
    assert.equal(landscapeBody.generatedCount, 0, 'Must reject 16:9 landscape image for 9:16 scene')
    assert.equal(landscapeBody.sceneErrors[0]?.reason, 'invalid_scene_aspect_ratio')
    assert.match(landscapeBody.sceneErrors[0]?.message || '', /1024x576/)
    assert.equal(jobsMap.get(JOB_ID).scenes[0].visualMedia, prevScene0Media, 'Existing scene image must remain untouched')
  } finally {
    global.fetch = originalFetch
  }
})

test('extractBracketHeadlineRoman transliterates Hindi bracket phrases to natural Roman Hindi, never invents generic headlines, and returns empty when brackets are absent', async () => {
  assert.equal(extractBracketHeadlineRoman('आज (मिथुन राशि) के लिए अच्छा दिन है।'), 'Mithun Rashi')
  assert.equal(extractBracketHeadlineRoman('आपके लिए (धनार्जन के नए द्वार) खुलेंगे।'), 'Dhan Ke Naye Dwar')
  assert.equal(
    extractBracketHeadlineRoman('इस महीने (आप व्यापक स्तर पर व्यापारिक लेन-देन को अंजाम देंगे) और लाभ पाएंगे।'),
    'Vyaparik Lenden',
  )
  assert.equal(extractBracketHeadlineRoman('Career update (NEW OPPORTUNITIES).'), 'New Opportunities')
  assert.equal(extractBracketHeadlineRoman('इस वाक्य में कोई ब्रैकेट नहीं है।'), '')
  const genericCheck = transliterateHindiToRoman('शुभ समाचार')
  assert.equal(/[\u0900-\u097F]/.test(genericCheck), false)
  assert.doesNotMatch(genericCheck, /NEW CAREER OPPORTUNITIES|KEY MESSAGE/i)

  const baseImg = await sharp({
    create: { width: 1080, height: 1920, channels: 4, background: { r: 220, g: 235, b: 250, alpha: 1 } },
  }).png().toBuffer()

  const result = await composeSceneTextOverlay({
    imageBuffer: baseImg,
    overlayText: 'मिथुन राशि',
    width: 1080,
    height: 1920,
  })
  assert.equal(result.language, 'en')
  assert.equal(result.translatedFromHindi, true)
  assert.equal(result.overlayText, 'Mithun Rashi')
  assert.equal(/[\u0900-\u097F]/.test(result.overlayText), false)
  const meta = await sharp(result.buffer).metadata()
  assert.equal(meta.width, 1080)
  assert.equal(meta.height, 1920)
  const bottomStats = await sharp(result.buffer)
    .extract({ left: 60, top: 1500, width: 960, height: 300 })
    .stats()
  assert.ok(bottomStats.channels[0].stdev > 20)

  const noText = await composeSceneTextOverlay({
    imageBuffer: baseImg,
    overlayText: '',
    width: 1080,
    height: 1920,
  })
  assert.equal(noText.language, 'none')
  assert.equal(noText.overlayText, '')

  // Verify bundled NotoSans-Bold.ttf draws visible bright white headline pixels inside the dark panel (never an empty panel)
  const careerResult = await composeSceneTextOverlay({
    imageBuffer: baseImg,
    overlayText: 'New Career Opportunities',
    width: 1080,
    height: 1920,
  })
  assert.equal(careerResult.language, 'en')
  assert.equal(careerResult.overlayText, 'New Career Opportunities')
  const cardInterior = await sharp(careerResult.buffer)
    .extract({ left: 120, top: 1450, width: 840, height: 240 })
    .stats()
  assert.ok(cardInterior.channels[0].max > 220, 'Overlay panel interior must contain visible bright white text pixels')
  assert.ok(cardInterior.channels[0].stdev > 25, 'Overlay panel must not be blank')
})

test('cleanupObsoleteSceneMedia deletes only unreferenced job-specific blog-ai-scene media and preserves shared/referenced media', async () => {
  const { cleanupObsoleteSceneMedia } = await import('../lib/aiVideoHttp.js')
  const deleted = []
  const mediaDocs = new Map([
    ['old-orphan', { id: 'old-orphan', siteKey: 'blog-ai-scene' }],
    ['shared-in-other-job', { id: 'shared-in-other-job', siteKey: 'blog-ai-scene' }],
    ['shared-in-post', { id: 'shared-in-post', siteKey: 'blog-ai-scene' }],
    ['user-upload', { id: 'user-upload', siteKey: 'blog-upload' }],
  ])
  const mockPayload = {
    async find({ collection }) {
      if (collection === 'ai-video-jobs') {
        return {
          docs: [
            { id: 'current-job', scenes: [] },
            { id: 'other-job', scenes: [{ visualMedia: 'shared-in-other-job' }] },
          ],
        }
      }
      if (collection === 'posts') {
        return { docs: [{ id: 'post-1', heroImage: 'shared-in-post' }] }
      }
      if (collection === 'video-assets') {
        return { docs: [] }
      }
      return { docs: [] }
    },
    async findByID({ id }) {
      return mediaDocs.get(String(id)) || null
    },
    async delete({ id }) {
      deleted.push(String(id))
      return { id }
    },
  }

  const cleanup = await cleanupObsoleteSceneMedia(
    mockPayload,
    'current-job',
    ['old-orphan', 'shared-in-other-job', 'shared-in-post', 'user-upload'],
  )
  assert.deepEqual(deleted, ['old-orphan'])
  assert.deepEqual(cleanup.deletedIds, ['old-orphan'])
  assert.equal(cleanup.deletedCount, 1)
  assert.equal(cleanup.skippedReferencedCount, 3)
  assert.equal(cleanup.skippedUnverifiedCount, 0)
  assert.equal(cleanup.skippedReferenced.includes('shared-in-other-job'), true)
  assert.equal(cleanup.skippedReferenced.includes('shared-in-post'), true)
  assert.equal(cleanup.skippedReferenced.includes('user-upload'), true)
})

test('Gemini (Mithun) 3-paragraph job strips stale Taurus/bull prompts, uses Financial Growth Ahead on Scene 2, replaces all 3 images, and does not delete old media', async () => {
  const originalFetch = global.fetch
  global.fetch = async () => new Response(JSON.stringify({
    user: { id: 'admin-1', email: 'admin@aheadterra.com', role: 'useradmin' },
  }), { status: 200, headers: { 'Content-Type': 'application/json' } })

  try {
    const JOB_ID = '507f1f77bcf86cd799439995'
    const jobsMap = new Map([
      [JOB_ID, {
        id: JOB_ID,
        _id: JOB_ID,
        title: 'Mithun 2027 Gemini Short',
        videoFormat: 'short',
        videoMode: 'face-free-scenes',
        durationSeconds: 60,
        status: 'script-ready',
        approved: false,
        scenes: [
          {
            order: 1,
            heading: 'Scene 1 Taurus old',
            narration: 'आज (मिथुन राशि) के लोगों को आत्मविश्वास मिलेगा।',
            overlayText: '',
            visualPrompt: 'Golden Taurus bull charging in night sky',
            visualMedia: 'old-img-1',
            visualCandidates: [{ candidateId: 'c1', visualMedia: 'old-img-1' }],
            sceneMode: 'face-free',
            status: 'pending',
          },
          {
            order: 2,
            heading: 'Scene 2',
            narration: 'आपके व्यवसाय में आर्थिक लाभ और नए ग्राहक बढ़ेंगे।',
            overlayText: 'Financial Growth Ahead',
            visualPrompt: 'Stale Vrishabh bull coin chart',
            visualMedia: 'old-img-2',
            visualCandidates: [{ candidateId: 'c2', visualMedia: 'old-img-2' }],
            sceneMode: 'face-free',
            status: 'pending',
          },
          {
            order: 3,
            heading: 'Scene 3',
            narration: 'इस माह (आप व्यापक स्तर पर व्यापारिक लेन-देन को अंजाम देंगे) और सफलता पाएंगे।',
            overlayText: '',
            visualPrompt: 'Old unrelated bull image',
            visualMedia: 'old-img-3',
            visualCandidates: [{ candidateId: 'c3', visualMedia: 'old-img-3' }],
            sceneMode: 'face-free',
            status: 'pending',
          },
        ],
      }],
    ])

    const deletedIds = []
    const mediaMap = new Map([
      ['old-img-1', { id: 'old-img-1', siteKey: 'blog-ai-scene' }],
      ['old-img-2', { id: 'old-img-2', siteKey: 'blog-ai-scene' }],
      ['old-img-3', { id: 'old-img-3', siteKey: 'blog-ai-scene' }],
    ])
    let seq = 1
    const payload = {
      async findByID({ collection, id }) {
        if (collection === 'ai-video-jobs') return jobsMap.get(String(id)) || null
        if (collection === 'public-media') return mediaMap.get(String(id)) || null
        return null
      },
      async find() { return { docs: [] } },
      async create({ collection, data }) {
        if (collection === 'public-media') {
          const id = `new-img-${seq++}`
          const doc = { id, _id: id, ...data, url: `https://media.test/${id}.jpg` }
          mediaMap.set(id, doc)
          return doc
        }
        return { id: 'rec', ...data }
      },
      async update({ collection, id, data }) {
        const next = { ...jobsMap.get(String(id)), ...data }
        jobsMap.set(String(id), next)
        return next
      },
      async delete({ id }) {
        deletedIds.push(String(id))
        return { id }
      },
    }

    const llamaCalls = []
    const fluxCalls = []
    const fakePng = await sharp({
      create: { width: 576, height: 1024, channels: 4, background: { r: 220, g: 235, b: 250, alpha: 1 } },
    }).png().toBuffer()

    const mockScenePrompts = [
      'A stylish European cafe terrace in bright morning sunlight where two young professionals smile casually over coffee beside modern glass architecture, candid DSLR 35mm realism, warm natural tones, clean empty negative space on the left.',
      'A sleek contemporary American financial district skyline during warm golden hour with a confident entrepreneur walking near sunlit office windows, candid DSLR 35mm photography, calm mood, leaving clean empty negative space on the left side.',
      'A bright modern coastal office terrace overlooking calm blue water at golden hour where stylish colleagues review plans happily, candid 35mm DSLR photography, soft glow, clean empty negative space on the left side for typography.',
    ]

    const services = {
      reserveCloudflareImageSlot: async () => ({ release: async () => {} }),
      fetchImpl: async (input, init) => {
        const url = typeof input === 'string' ? input : input.url
        if (url.includes('@cf/meta/llama-3.1-8b-instruct')) {
          const parsed = JSON.parse(init.body)
          llamaCalls.push(parsed.messages[1].content)
          const idx = llamaCalls.length - 1
          return new Response(JSON.stringify({ result: { response: mockScenePrompts[idx] } }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          })
        }
        if (url.includes('@cf/black-forest-labs/flux-2-klein-4b')) {
          const form = await input.formData()
          fluxCalls.push({
            prompt: form.get('prompt'),
            width: form.get('width'),
            height: form.get('height'),
          })
          return new Response(fakePng, {
            status: 200,
            headers: { 'Content-Type': 'image/png' },
          })
        }
        throw new Error(`Unexpected Cloudflare fetch URL: ${url}`)
      },
      uploadPublicMediaR2Object: async (_buf, mime, filename) => ({
        objectKey: `aheadterra/media/public/${filename}`,
        bucket: 'aheadterra-media',
        r2UploadStatus: 'ok',
        mimeType: mime,
      }),
      headR2Object: async () => ({ ok: true, contentLength: fakePng.length }),
    }
    const env = {
      CLOUDFLARE_SCENE_IMAGES_ENABLED: 'true',
      CLOUDFLARE_ACCOUNT_ID: 'mock-acct',
      CLOUDFLARE_API_TOKEN: 'mock-tok',
      R2_BUCKET: 'aheadterra-media',
    }
    const res = await handleAiVideoRequest(
      new Request('https://cms.test/api/cms-auth/ai-blog-video', {
        method: 'POST',
        headers: { Authorization: 'Bearer tok', 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'generate-scene-images',
          jobId: JOB_ID,
          replaceExisting: true,
        }),
      }),
      { getPayload: async () => payload, env, services },
    )
    assert.equal(res.status, 200)
    const body = await res.json()
    assert.equal(body.generatedCount, 3)
    assert.equal(llamaCalls.length, 3)
    assert.equal(fluxCalls.length, 3)
    assert.equal(new Set(fluxCalls.map((c) => c.prompt)).size, 3)

    // Independent paragraph-to-scene mapping
    assert.ok(llamaCalls[0].includes('मिथुन राशि'))
    assert.ok(llamaCalls[1].includes('आर्थिक लाभ'))
    assert.ok(llamaCalls[2].includes('व्यापारिक लेन-देन'))

    // FLUX FormData 576x1024 (portrait 9:16) receives clean scene prompts (server composites exact text)
    for (const c of fluxCalls) {
      assert.equal(c.width, '576')
      assert.equal(c.height, '1024')
      assert.doesNotMatch(c.prompt, /Mithun 2027 Gemini Short|charging in night sky|coin chart|Old unrelated/i)
      assert.doesNotMatch(c.prompt, /metallic gold 3D typography/i)
    }
    assert.equal(body.sceneDiagnostics[0].overlayMode, 'composited-thumbnail')
    assert.equal(body.sceneDiagnostics[1].overlayMode, 'composited-thumbnail')
    assert.equal(body.sceneDiagnostics[2].overlayMode, 'composited-thumbnail')

    assert.equal(jobsMap.get(JOB_ID).scenes[0].overlayText, 'मिथुन राशि')
    assert.equal(jobsMap.get(JOB_ID).scenes[1].overlayText, 'Financial Growth Ahead')
    assert.equal(jobsMap.get(JOB_ID).scenes[2].overlayText, 'आप व्यापक स्तर पर व्यापारिक लेन-देन को अंजाम देंगे')

    // All 3 old image references replaced and candidates cleared
    assert.deepEqual(
      jobsMap.get(JOB_ID).scenes.map((s) => String(s.visualMedia)),
      ['new-img-1', 'new-img-2', 'new-img-3'],
    )
    for (const s of jobsMap.get(JOB_ID).scenes) {
      assert.deepEqual(s.visualCandidates, [])
      assert.deepEqual(s.selectedVisualCandidates, [])
    }

    // Old media must NOT be deleted
    assert.deepEqual(deletedIds, [])
  } finally {
    global.fetch = originalFetch
  }
})

test('finalize saves status=failed and includes FFmpeg stderr in lastError on render failure', async () => {
  const originalFetch = global.fetch
  global.fetch = async () => new Response(JSON.stringify({
    user: { id: 'admin-1', email: 'admin@aheadterra.com', role: 'useradmin' },
  }), { status: 200, headers: { 'Content-Type': 'application/json' } })

  try {
    const JOB_ID = '507f1f77bcf86cd799439996'
    const jobsMap = new Map([
      [JOB_ID, {
        id: JOB_ID,
        _id: JOB_ID,
        title: 'Mithun finalize failure test',
        videoFormat: 'short',
        videoMode: 'face-free-scenes',
        durationSeconds: 60,
        status: 'rendering',
        approved: false,
        visualTimelineApproved: true,
        visualTimelineWorkflowVersion: 2,
        visualTimeline: [],
        visualTimelineApprovalSignature: 'v1:none',
        combinedAudioKey: 'aheadterra/video/public/full-audio.wav',
        combinedAudioDurationSec: 157.11,
        subtitleKey: 'aheadterra/video/public/full-audio.srt',
        scenes: [
          { order: 1, heading: 'S1', narration: 'One.', estimatedDuration: 20, status: 'pending', scriptApproved: true, audioApproved: true, visualApproved: true, visualMedia: 'm1' },
          { order: 2, heading: 'S2', narration: 'Two.', estimatedDuration: 20, status: 'pending', scriptApproved: true, audioApproved: true, visualApproved: true, visualMedia: 'm2' },
          { order: 3, heading: 'S3', narration: 'Three.', estimatedDuration: 20, status: 'pending', scriptApproved: true, audioApproved: true, visualApproved: true, visualMedia: 'm3' },
        ],
      }],
    ])
    const payload = {
      async findByID({ collection, id }) {
        if (collection === 'ai-video-jobs') return jobsMap.get(String(id)) || null
        if (collection === 'public-media') return { id: String(id), mimeType: 'image/jpeg' }
        return null
      },
      async find() { return { docs: [] } },
      async update({ id, data }) {
        const next = { ...jobsMap.get(String(id)), ...data }
        jobsMap.set(String(id), next)
        return next
      },
    }
    const services = {
      downloadR2Object: async (_key, dest) => { await writeFile(dest, 'wav-bytes') },
      downloadAvatarMedia: async (_m, dest) => { await writeFile(dest, 'jpg-bytes') },
      probeMediaDuration: async () => 157.11,
      renderVisualTimelineVideo: async () => {
        throw Object.assign(new Error('FFmpeg failed with code 1.'), {
          code: 'render_failed',
          stderr: 'Could not find tag for codec pcm_s16le in stream #1, codec not currently supported in container',
        })
      },
    }
    const res = await handleAiVideoRequest(
      new Request('https://cms.test/api/cms-auth/ai-blog-video', {
        method: 'POST',
        headers: { Authorization: 'Bearer tok', 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'finalize', jobId: JOB_ID }),
      }),
      { getPayload: async () => payload, env: {}, services },
    )
    assert.equal(res.status, 502)
    const body = await res.json()
    assert.equal(body.ok, false)
    assert.equal(jobsMap.get(JOB_ID).status, 'failed')
    assert.match(jobsMap.get(JOB_ID).lastError, /pcm_s16le/)
  } finally {
    global.fetch = originalFetch
  }
})

test('AI Short Writer supports all three language options: Hindi (hi-IN), English (en-IN), and Hinglish (hi-Latn) in Roman script', async () => {
  const { generateThreeParagraphShortRewrite } = await import('../lib/aiBlog.js')
  const capturedBodies = []
  const makeWords = (prefix, count) => Array.from({ length: count }, (_, idx) => `${prefix}${idx + 1}`).join(' ')
  const mockFetch = async (_url, init) => {
    const parsedBody = JSON.parse(String(init?.body || '{}'))
    capturedBodies.push(parsedBody)
    const userPayload = JSON.parse(parsedBody.messages?.[1]?.content || '{}')
    const isHinglishReq = String(userPayload.language || '').includes('Hinglish')
    const p1 = isHinglishReq
      ? `Aaj aapke career mein naye opportunities ban sakte hain, ${makeWords('step', 7)} milega.`
      : makeWords('word', 16)
    const p2 = isHinglishReq
      ? `Financial decisions soch samajhkar lein taaki ${makeWords('growth', 7)} ho.`
      : makeWords('line', 16)
    const p3 = isHinglishReq
      ? `Family support se happiness aur peace ${makeWords('home', 7)} rahega.`
      : makeWords('text', 16)
    const content = JSON.stringify({
      title: 'Test Short',
      description: 'Test description',
      paragraphs: [
        { order: 1, narration: p1, visualPrompt: 'Bright daylight office' },
        { order: 2, narration: p2, visualPrompt: 'Bright daylight finance' },
        { order: 3, narration: p3, visualPrompt: 'Bright daylight family' },
      ],
    })
    return new Response(JSON.stringify({
      choices: [{ message: { content } }],
    }), { status: 200, headers: { 'Content-Type': 'application/json' } })
  }

  const parsed = parseThreeParagraphShortInput(EXAMPLE_INPUT, { durationSeconds: 24 })
  const env = { OPENAI_API_KEY: 'mock-openai-key' }

  const hiRes = await generateThreeParagraphShortRewrite(
    { paragraphs: parsed.paragraphs, durationSeconds: 24, perSceneSeconds: 8, languageKind: 'hindi' },
    { env, fetchImpl: mockFetch },
  )
  const enRes = await generateThreeParagraphShortRewrite(
    { paragraphs: parsed.paragraphs, durationSeconds: 24, perSceneSeconds: 8, languageKind: 'english' },
    { env, fetchImpl: mockFetch },
  )
  const hinglishRes = await generateThreeParagraphShortRewrite(
    { paragraphs: parsed.paragraphs, durationSeconds: 24, perSceneSeconds: 8, languageKind: 'hi-Latn' },
    { env, fetchImpl: mockFetch },
  )

  const hiUser = JSON.parse(capturedBodies[0].messages[1].content)
  const enUser = JSON.parse(capturedBodies[1].messages[1].content)
  const hlUser = JSON.parse(capturedBodies[2].messages[1].content)
  const hlSystem = capturedBodies[2].messages[0].content

  assert.equal(hiUser.language, 'Hindi')
  assert.equal(enUser.language, 'English')
  assert.match(hlUser.language, /Hinglish \(hi-Latn\)/i)
  assert.match(hlSystem, /Roman script/i)
  assert.match(hlSystem, /NEVER output a single Devanagari character/i)
  assert.match(hlSystem, /Sanskrit-heavy Hindi/i)

  // Preserves exact 3-paragraph structure & exact bracket overlays across all 3 options
  for (const r of [hiRes, enRes, hinglishRes]) {
    assert.equal(r.output.paragraphs.length, 3)
    assert.deepEqual(
      r.output.paragraphs.map((p) => p.overlayText),
      ['NEW OPPORTUNITIES', 'FINANCIAL GROWTH', 'FAMILY HAPPINESS'],
    )
  }
  for (const p of hinglishRes.output.paragraphs) {
    assert.equal(/[\u0900-\u097F]/.test(p.narration), false, 'Hinglish hi-Latn narration must use Roman script only')
  }
})

test('generateThreeParagraphShortRewrite safely parses wrapped/fenced/trailing-comma/array JSON and surfaces clear errors on truncated or malformed JSON', async () => {
  const { generateThreeParagraphShortRewrite } = await import('../lib/aiBlog.js')
  const makeWords = (prefix, count) => Array.from({ length: count }, (_, idx) => `${prefix}${idx + 1}`).join(' ')
  const validPayload = {
    title: 'Short Test',
    description: 'Short description',
    paragraphs: [
      { order: 1, narration: makeWords('one', 16), visualPrompt: 'Scene one' },
      { order: 2, narration: makeWords('two', 16), visualPrompt: 'Scene two' },
      { order: 3, narration: makeWords('three', 16), visualPrompt: 'Scene three' },
    ],
  }
  const parsed = parseThreeParagraphShortInput(EXAMPLE_INPUT, { durationSeconds: 24 })
  const env = { OPENAI_API_KEY: 'mock-openai-key' }
  const callWithContent = (content, finishReason = 'stop') => generateThreeParagraphShortRewrite(
    { paragraphs: parsed.paragraphs, durationSeconds: 24, perSceneSeconds: 8, languageKind: 'hinglish' },
    {
      env,
      fetchImpl: async () => new Response(JSON.stringify({
        model: 'gemini-2.5-flash',
        choices: [{ finish_reason: finishReason, message: { content } }],
      }), { status: 200, headers: { 'Content-Type': 'application/json' } }),
    },
  )

  // 1. Prose wrapping a fenced JSON block
  const fenced = await callWithContent(`Here is your script:\n\`\`\`json\n${JSON.stringify(validPayload)}\n\`\`\`\nHope this helps!`)
  assert.equal(fenced.output.paragraphs.length, 3)

  // 2. Prose wrapping a raw JSON object with a trailing comma
  const withTrailingComma = JSON.stringify(validPayload).replace('"Scene three"}', '"Scene three",}')
  const proseWrapped = await callWithContent(`Sure, here is the JSON: ${withTrailingComma} Let me know!`)
  assert.equal(proseWrapped.output.paragraphs.length, 3)

  // 3. Array content parts
  const arrayParts = await callWithContent([{ type: 'text', text: JSON.stringify(validPayload) }])
  assert.equal(arrayParts.output.paragraphs.length, 3)

  // 4. Truncated response (finish_reason: 'length') gives actionable message
  await assert.rejects(
    () => callWithContent('{"title":"Cut off","paragraphs":[{"order":1,"narration":"abc', 'length'),
    (err) => err?.code === 'invalid_provider_output' && /truncated/i.test(err.message),
  )

  // 5. Genuinely malformed non-JSON still fails cleanly
  await assert.rejects(
    () => callWithContent('not valid json at all'),
    (err) => err?.code === 'invalid_provider_output' && /invalid JSON/i.test(err.message),
  )
})

test('create accepts Gemini Hinglish (hi-Latn) via Hindi voice fallback and still rejects invalid voice/provider combinations', async () => {
  const originalFetch = global.fetch
  global.fetch = async () => new Response(JSON.stringify({
    user: { id: 'admin-1', email: 'admin@aheadterra.com', role: 'useradmin' },
  }), { status: 200, headers: { 'Content-Type': 'application/json' } })

  try {
    let createdDoc = null
    const payload = {
      async find() { return { docs: [] } },
      async create({ data }) {
        createdDoc = { id: '507f1f77bcf86cd799439998', _id: '507f1f77bcf86cd799439998', ...data }
        return createdDoc
      },
    }
    const env = {
      GEMINI_FREE_TTS_API_KEY: 'mock-gemini-free-key',
      SARVAM_API_KEY: 'mock-sarvam-key',
    }
    const postCreate = (body) => handleAiVideoRequest(
      new Request('https://cms.test/api/cms-auth/ai-blog-video', {
        method: 'POST',
        headers: { Authorization: 'Bearer tok', 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'create',
          topic: EXAMPLE_INPUT,
          videoFormat: 'short',
          videoMode: 'face-free-scenes',
          durationSeconds: 60,
          ...body,
        }),
      }),
      { getPayload: async () => payload, env },
    )

    // 1. Gemini + Achernar + hi-Latn (Hinglish) succeeds via Hindi voice fallback
    const okHinglish = await postCreate({
      voiceProvider: 'gemini',
      voiceModel: 'gemini-3.8-flash-lite-tts',
      voiceId: 'Achernar',
      languageKind: 'hi-Latn',
    })
    assert.equal(okHinglish.status, 201)
    const okBody = await okHinglish.json()
    assert.equal(okBody.ok, true)
    assert.equal(createdDoc?.voiceConfig?.provider, 'gemini')
    assert.equal(createdDoc?.voiceConfig?.model, 'gemini-3.8-flash-lite-tts')
    assert.equal(createdDoc?.voiceConfig?.voiceId, 'Achernar')

    // 2. Gemini + Hindi and English continue to work
    const okHindi = await postCreate({
      voiceProvider: 'gemini',
      voiceModel: 'gemini-3.8-flash-lite-tts',
      voiceId: 'Achernar',
      languageKind: 'hi-IN',
    })
    assert.equal(okHindi.status, 201)

    const okEnglish = await postCreate({
      voiceProvider: 'gemini',
      voiceModel: 'gemini-3.8-flash-lite-tts',
      voiceId: 'Achernar',
      languageKind: 'en-IN',
    })
    assert.equal(okEnglish.status, 201)

    // 3. Invalid voiceId for Gemini + Hinglish is still rejected
    const badVoice = await postCreate({
      voiceProvider: 'gemini',
      voiceModel: 'gemini-3.8-flash-lite-tts',
      voiceId: 'NonExistentVoice',
      languageKind: 'hi-Latn',
    })
    assert.equal(badVoice.status, 400)
    assert.equal((await badVoice.json()).reason, 'invalid_voice_selection')

    // 4. Unsupported model for Gemini + Hinglish is still rejected
    const badModel = await postCreate({
      voiceProvider: 'gemini',
      voiceModel: 'non-existent-model',
      voiceId: 'Achernar',
      languageKind: 'hinglish',
    })
    assert.equal(badModel.status, 400)
    assert.equal((await badModel.json()).reason, 'invalid_voice_selection')
  } finally {
    global.fetch = originalFetch
  }
})

test('Hinglish (hi-Latn) retries once when Devanagari is detected and rejects if Devanagari persists', async () => {
  const { generateThreeParagraphShortRewrite } = await import('../lib/aiBlog.js')
  const makeWords = (prefix, count) => Array.from({ length: count }, (_, idx) => `${prefix}${idx + 1}`).join(' ')
  const romanParagraphs = [
    { order: 1, narration: `Aaj career mein growth ke achhe chances ban rahe hain ${makeWords('step', 7)}`, visualPrompt: 'Scene one' },
    { order: 2, narration: `Financial decisions soch samajhkar lena aapke liye best rahega ${makeWords('plan', 8)}`, visualPrompt: 'Scene two' },
    { order: 3, narration: `Family support se ghar mein sukoon aur stability bani rahegi ${makeWords('home', 7)}`, visualPrompt: 'Scene three' },
  ]
  const devanagariParagraphs = [
    { order: 1, narration: `आज आपके करियर में नए अवसर बन रहे हैं ${makeWords('step', 8)}`, visualPrompt: 'Scene one' },
    { order: 2, narration: `वित्तीय निर्णय सोच समझकर लेना बहुत जरूरी रहेगा ${makeWords('plan', 8)}`, visualPrompt: 'Scene two' },
    { order: 3, narration: `परिवार का सहयोग आपके लिए शांति और स्थिरता लाएगा ${makeWords('home', 8)}`, visualPrompt: 'Scene three' },
  ]
  const parsed = parseThreeParagraphShortInput(EXAMPLE_INPUT, { durationSeconds: 24 })
  const env = { OPENAI_API_KEY: 'mock-openai-key' }

  // 1. First response has Devanagari -> retries once with CRITICAL RETRY -> second response is Roman Hinglish -> succeeds
  const calls = []
  const retryOk = await generateThreeParagraphShortRewrite(
    { paragraphs: parsed.paragraphs, durationSeconds: 24, perSceneSeconds: 8, languageKind: 'hi-Latn' },
    {
      env,
      fetchImpl: async (_url, init) => {
        const body = JSON.parse(init.body)
        calls.push(body)
        const paragraphs = calls.length === 1 ? devanagariParagraphs : romanParagraphs
        return new Response(JSON.stringify({
          model: 'gpt-4o-mini',
          choices: [{ message: { content: JSON.stringify({ title: 'T', description: 'D', paragraphs }) } }],
        }), { status: 200, headers: { 'Content-Type': 'application/json' } })
      },
    },
  )
  assert.equal(calls.length, 2, 'Must retry exactly once when Devanagari is returned for Hinglish')
  assert.match(calls[1].messages[0].content, /CRITICAL RETRY.*Devanagari/i)
  assert.match(calls[0].messages[0].content, /do NOT translate formal Hindi word-for-word/i)
  for (const p of retryOk.output.paragraphs) {
    assert.equal(/[\u0900-\u097F]/.test(p.narration), false)
  }
  assert.deepEqual(
    retryOk.output.paragraphs.map((p) => p.overlayText),
    ['NEW OPPORTUNITIES', 'FINANCIAL GROWTH', 'FAMILY HAPPINESS'],
  )

  // 2. If Devanagari persists after retry -> rejects with hinglish_devanagari_detected
  let persistCalls = 0
  await assert.rejects(
    () => generateThreeParagraphShortRewrite(
      { paragraphs: parsed.paragraphs, durationSeconds: 24, perSceneSeconds: 8, languageKind: 'hinglish' },
      {
        env,
        fetchImpl: async () => {
          persistCalls += 1
          return new Response(JSON.stringify({
            model: 'gpt-4o-mini',
            choices: [{ message: { content: JSON.stringify({ title: 'T', description: 'D', paragraphs: devanagariParagraphs }) } }],
          }), { status: 200, headers: { 'Content-Type': 'application/json' } })
        },
      },
    ),
    (err) => err?.code === 'hinglish_devanagari_detected' && /Devanagari/i.test(err.message),
  )
  assert.equal(persistCalls, 2, 'Must stop after 1 retry (2 attempts total)')

  // 3. Hindi mode continues to allow Devanagari normally
  const hindiOk = await generateThreeParagraphShortRewrite(
    { paragraphs: parsed.paragraphs, durationSeconds: 24, perSceneSeconds: 8, languageKind: 'hi-IN' },
    {
      env,
      fetchImpl: async () => new Response(JSON.stringify({
        model: 'gpt-4o-mini',
        choices: [{ message: { content: JSON.stringify({ title: 'T', description: 'D', paragraphs: devanagariParagraphs }) } }],
      }), { status: 200, headers: { 'Content-Type': 'application/json' } }),
    },
  )
  assert.equal(hindiOk.output.paragraphs.length, 3)
  assert.equal(/[\u0900-\u097F]/.test(hindiOk.output.paragraphs[0].narration), true)
})

test('requestAiProvider reports clear safe errors for empty responses and MAX_TOKENS truncation', async () => {
  const { generateThreeParagraphShortRewrite } = await import('../lib/aiBlog.js')
  const parsed = parseThreeParagraphShortInput(EXAMPLE_INPUT, { durationSeconds: 24 })
  const env = { OPENAI_API_KEY: 'mock-openai-key' }

  // 1. Empty content with finish_reason: 'safety' -> clear safe empty-response error (not invalid JSON)
  await assert.rejects(
    () => generateThreeParagraphShortRewrite(
      { paragraphs: parsed.paragraphs, durationSeconds: 24, perSceneSeconds: 8, languageKind: 'hinglish' },
      {
        env,
        fetchImpl: async () => new Response(JSON.stringify({
          model: 'gemini-2.5-flash',
          choices: [{ finish_reason: 'safety', message: { content: '' } }],
        }), { status: 200, headers: { 'Content-Type': 'application/json' } }),
      },
    ),
    (err) => err?.code === 'invalid_provider_output' && /empty response/i.test(err.message) && /safety/i.test(err.message),
  )

  // 2. Empty content with finish_reason: 'length' -> clear truncation error
  await assert.rejects(
    () => generateThreeParagraphShortRewrite(
      { paragraphs: parsed.paragraphs, durationSeconds: 24, perSceneSeconds: 8, languageKind: 'hinglish' },
      {
        env,
        fetchImpl: async () => new Response(JSON.stringify({
          model: 'gemini-2.5-flash',
          choices: [{ finish_reason: 'length', message: { content: '' } }],
        }), { status: 200, headers: { 'Content-Type': 'application/json' } }),
      },
    ),
    (err) => err?.code === 'invalid_provider_output' && /truncated/i.test(err.message),
  )
})

test('3-paragraph image generation normalizes 33, 32, and 28-word Llama responses after retry to exact 35-word scene prompts and preserves 9:16 portrait FLUX output', async () => {
  const originalFetch = global.fetch
  global.fetch = async () => new Response(JSON.stringify({
    user: { id: 'admin-1', email: 'admin@aheadterra.com', role: 'useradmin' },
  }), { status: 200, headers: { 'Content-Type': 'application/json' } })

  try {
    const JOB_ID = '507f1f77bcf86cd799439997'
    const jobsMap = new Map([
      [JOB_ID, {
        id: JOB_ID,
        _id: JOB_ID,
        title: 'Short Word Count Fix Test',
        videoFormat: 'short',
        videoMode: 'face-free-scenes',
        durationSeconds: 60,
        status: 'script-ready',
        approved: false,
        scenes: [
          { order: 1, heading: 'P1', narration: 'Aaj (Career Growth) ka time hai.', overlayText: 'Career Growth', sceneMode: 'face-free', status: 'pending' },
          { order: 2, heading: 'P2', narration: 'Aaj (Smart Money) focus karein.', overlayText: 'Smart Money', sceneMode: 'face-free', status: 'pending' },
          { order: 3, heading: 'P3', narration: 'Aaj (Family Peace) milegi.', overlayText: 'Family Peace', sceneMode: 'face-free', status: 'pending' },
        ],
      }],
    ])
    const mediaMap = new Map()
    let seq = 1
    const payload = {
      async findByID({ collection, id }) {
        if (collection === 'ai-video-jobs') return jobsMap.get(String(id)) || null
        if (collection === 'public-media') return mediaMap.get(String(id)) || null
        return null
      },
      async find() { return { docs: [] } },
      async create({ collection, data }) {
        if (collection === 'public-media') {
          const id = `norm-media-${seq++}`
          const doc = { id, _id: id, ...data, url: `https://media.test/${id}.png` }
          mediaMap.set(id, doc)
          return doc
        }
        return { id: 'rec', ...data }
      },
      async update({ id, data }) {
        const next = { ...jobsMap.get(String(id)), ...data }
        jobsMap.set(String(id), next)
        return next
      },
    }

    const words = (prefix, n) => Array.from({ length: n }, (_, i) => `${prefix}${i + 1}`).join(' ')
    const llamaResponsesByScene = [
      words('sceneA', 33),
      words('sceneB', 32),
      words('sceneC', 28),
    ]
    const llamaCalls = []
    const fluxCalls = []
    const portraitPng = await sharp({
      create: { width: 576, height: 1024, channels: 4, background: { r: 230, g: 240, b: 250, alpha: 1 } },
    }).png().toBuffer()

    const services = {
      reserveCloudflareImageSlot: async () => ({ release: async () => {} }),
      fetchImpl: async (input, init) => {
        const url = typeof input === 'string' ? input : input.url
        if (url.includes('@cf/meta/llama-3.1-8b-instruct')) {
          llamaCalls.push(JSON.parse(init.body))
          const sceneIdx = Math.floor((llamaCalls.length - 1) / 2)
          return new Response(JSON.stringify({ result: { response: llamaResponsesByScene[sceneIdx] } }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          })
        }
        if (url.includes('@cf/black-forest-labs/flux-2-klein-4b')) {
          const form = await input.formData()
          fluxCalls.push({
            prompt: form.get('prompt'),
            width: form.get('width'),
            height: form.get('height'),
          })
          return new Response(portraitPng, { status: 200, headers: { 'Content-Type': 'image/png' } })
        }
        throw new Error(`Unexpected URL: ${url}`)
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
        body: JSON.stringify({ action: 'generate-scene-images', jobId: JOB_ID, replaceExisting: true, bypassCache: true }),
      }),
      {
        getPayload: async () => payload,
        env: {
          CLOUDFLARE_SCENE_IMAGES_ENABLED: 'true',
          CLOUDFLARE_ACCOUNT_ID: 'mock-acct',
          CLOUDFLARE_API_TOKEN: 'mock-tok',
          R2_BUCKET: 'aheadterra-media',
        },
        services,
      },
    )

    assert.equal(res.status, 200)
    const body = await res.json()
    assert.equal(body.ok, true)
    assert.equal(body.generatedCount, 3, 'All 3 scenes (33, 32, 28 words after retry) must succeed')
    assert.equal(llamaCalls.length, 6, 'Each scene still attempts retry once before deterministic normalization')
    assert.equal(fluxCalls.length, 3)

    const countWords = (s) => String(s || '').trim().split(/\s+/).filter(Boolean).length
    for (let i = 0; i < 3; i += 1) {
      assert.equal(fluxCalls[i].width, '576')
      assert.equal(fluxCalls[i].height, '1024')
      assert.equal(countWords(body.sceneDiagnostics[i].scenePrompt35), 35, `Scene ${i + 1} scenePrompt35 must be exactly 35 words`)
      assert.equal(fluxCalls[i].prompt, body.sceneDiagnostics[i].scenePrompt35, 'Clean 35-word scene prompt sent to FLUX without AI typography instructions')
      assert.equal(body.sceneDiagnostics[i].overlayMode, 'composited-thumbnail')
    }
  } finally {
    global.fetch = originalFetch
  }
})

test('composeThumbnailTextOverlay renders exact (Kark Rashi) and Devanagari text pixels at 576x1024 and avoids busy regions', async () => {
  const { composeThumbnailTextOverlay } = await import('../lib/shortThreeParagraph.js')
  const basePng = await sharp({
    create: { width: 576, height: 1024, channels: 4, background: { r: 225, g: 235, b: 248, alpha: 1 } },
  }).png().toBuffer()

  const cleanResult = await composeThumbnailTextOverlay({
    imageBuffer: basePng,
    text: '',
    width: 576,
    height: 1024,
  })
  assert.equal(cleanResult.width, 576)
  assert.equal(cleanResult.height, 1024)
  assert.equal(cleanResult.overlayText, '')
  assert.equal(cleanResult.placement, 'none')

  const karkResult = await composeThumbnailTextOverlay({
    imageBuffer: basePng,
    text: 'Kark Rashi',
    width: 576,
    height: 1024,
  })
  assert.equal(karkResult.width, 576)
  assert.equal(karkResult.height, 1024)
  assert.equal(karkResult.overlayText, 'Kark Rashi')
  assert.equal(karkResult.language, 'en')
  assert.equal(karkResult.placement, 'middle')
  const karkMeta = await sharp(karkResult.buffer).metadata()
  assert.equal(karkMeta.width, 576)
  assert.equal(karkMeta.height, 1024)

  // Verify actual text pixels were drawn (buffer differs significantly from clean image)
  const cleanRaw = await sharp(cleanResult.buffer).raw().toBuffer()
  const karkRaw = await sharp(karkResult.buffer).raw().toBuffer()
  let changedPixels = 0
  for (let idx = 0; idx < cleanRaw.length; idx += 3) {
    const diff = Math.abs(cleanRaw[idx] - karkRaw[idx])
      + Math.abs(cleanRaw[idx + 1] - karkRaw[idx + 1])
      + Math.abs(cleanRaw[idx + 2] - karkRaw[idx + 2])
    if (diff > 60) changedPixels += 1
  }
  assert.ok(changedPixels > 1500, `Expected visible rendered thumbnail text pixels, got ${changedPixels}`)

  // Devanagari text preserved verbatim without transliteration
  const hiResult = await composeThumbnailTextOverlay({
    imageBuffer: basePng,
    text: 'मिथुन राशि',
    width: 576,
    height: 1024,
  })
  assert.equal(hiResult.overlayText, 'मिथुन राशि')
  assert.equal(hiResult.language, 'hi')
  assert.equal(hiResult.width, 576)
  assert.equal(hiResult.height, 1024)
  const hiRaw = await sharp(hiResult.buffer).raw().toBuffer()
  let hiChangedPixels = 0
  for (let idx = 0; idx < cleanRaw.length; idx += 3) {
    const diff = Math.abs(cleanRaw[idx] - hiRaw[idx])
      + Math.abs(cleanRaw[idx + 1] - hiRaw[idx + 1])
      + Math.abs(cleanRaw[idx + 2] - hiRaw[idx + 2])
    if (diff > 60) hiChangedPixels += 1
  }
  assert.ok(hiChangedPixels > 1500, `Expected visible Devanagari thumbnail text pixels, got ${hiChangedPixels}`)
})

test('single-scene Update Image with customPrompt skips Llama, keeps (Kark Rashi) overlay and 576x1024, invalidates approval, and preserves other scenes and failed versions', async () => {
  const originalFetch = global.fetch
  global.fetch = async () => new Response(JSON.stringify({
    user: { id: 'admin-1', email: 'admin@aheadterra.com', role: 'useradmin' },
  }), { status: 200, headers: { 'Content-Type': 'application/json' } })

  try {
    const JOB_ID = '507f1f77bcf86cd799439990'
    const jobsMap = new Map([
      [JOB_ID, {
        id: JOB_ID,
        _id: JOB_ID,
        title: 'Kark Rashi Short',
        videoFormat: 'short',
        videoMode: 'face-free-scenes',
        durationSeconds: 60,
        status: 'script-ready',
        approved: false,
        visualTimelineApproved: true,
        visualTimelineApprovalSignature: 'old-sig',
        scenes: [
          { order: 1, heading: 'P1', narration: 'Aaj (Kark Rashi) ke liye achha samay hai.', overlayText: 'Kark Rashi', visualPrompt: 'Original scene 1 prompt', visualMedia: 'orig-1', visualApproved: true, sceneMode: 'face-free', status: 'pending' },
          { order: 2, heading: 'P2', narration: 'Aaj (Career Growth) milegi.', overlayText: 'Career Growth', visualPrompt: 'Original scene 2 prompt', visualMedia: 'orig-2', visualApproved: true, sceneMode: 'face-free', status: 'pending' },
          { order: 3, heading: 'P3', narration: 'Aaj (Family Peace) rahegi.', overlayText: 'Family Peace', visualPrompt: 'Original scene 3 prompt', visualMedia: 'orig-3', visualApproved: true, sceneMode: 'face-free', status: 'pending' },
        ],
      }],
    ])
    const mediaMap = new Map()
    let seq = 1
    const payload = {
      async findByID({ collection, id }) {
        if (collection === 'ai-video-jobs') return jobsMap.get(String(id)) || null
        if (collection === 'public-media') return mediaMap.get(String(id)) || null
        return null
      },
      async find() { return { docs: [] } },
      async create({ collection, data }) {
        if (collection === 'public-media') {
          const id = `upd-media-${seq++}`
          const doc = { id, _id: id, ...data, url: `https://media.test/${id}.jpg` }
          mediaMap.set(id, doc)
          return doc
        }
        return { id: 'rec', ...data }
      },
      async update({ id, data }) {
        const next = { ...jobsMap.get(String(id)), ...data }
        jobsMap.set(String(id), next)
        return next
      },
    }

    const portraitPng = await sharp({
      create: { width: 576, height: 1024, channels: 4, background: { r: 225, g: 238, b: 252, alpha: 1 } },
    }).png().toBuffer()
    const landscapePng = await sharp({
      create: { width: 1024, height: 576, channels: 4, background: { r: 225, g: 238, b: 252, alpha: 1 } },
    }).png().toBuffer()
    let llamaCalls = 0
    const fluxCalls = []
    let returnLandscape = false

    const services = {
      reserveCloudflareImageSlot: async () => ({ release: async () => {} }),
      fetchImpl: async (input) => {
        const url = typeof input === 'string' ? input : input.url
        if (url.includes('@cf/meta/llama-3.1-8b-instruct')) {
          llamaCalls += 1
          throw new Error('Llama must NOT be called when customPrompt is provided')
        }
        const form = await input.formData()
        fluxCalls.push({ prompt: form.get('prompt'), width: form.get('width'), height: form.get('height') })
        return new Response(returnLandscape ? landscapePng : portraitPng, {
          status: 200,
          headers: { 'Content-Type': 'image/png' },
        })
      },
      uploadPublicMediaR2Object: async (_buf, mime, filename) => ({
        objectKey: `aheadterra/media/public/${filename}`,
        bucket: 'aheadterra-media',
        r2UploadStatus: 'ok',
        mimeType: mime,
      }),
      headR2Object: async () => ({ ok: true, contentLength: portraitPng.length }),
    }
    const env = {
      CLOUDFLARE_SCENE_IMAGES_ENABLED: 'true',
      CLOUDFLARE_ACCOUNT_ID: 'mock-acct',
      CLOUDFLARE_API_TOKEN: 'mock-tok',
      R2_BUCKET: 'aheadterra-media',
    }
    const post = (body) => handleAiVideoRequest(
      new Request('https://cms.test/api/cms-auth/ai-blog-video', {
        method: 'POST',
        headers: { Authorization: 'Bearer tok', 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      }),
      { getPayload: async () => payload, env, services },
    )

    // 1. Failure (landscape 16:9 returned) preserves Scene 1 image, prompt, and approval
    returnLandscape = true
    const failRes = await post({
      action: 'generate-scene-images',
      jobId: JOB_ID,
      sceneIndex: 0,
      replaceExisting: true,
      bypassCache: true,
      customPrompt: 'Edited sunlit coastal balcony overlooking calm sea',
    })
    const failBody = await failRes.json()
    assert.equal(failBody.generatedCount, 0)
    assert.equal(failBody.sceneErrors[0]?.reason, 'invalid_scene_aspect_ratio')
    const afterFail = jobsMap.get(JOB_ID)
    assert.equal(afterFail.scenes[0].visualMedia, 'orig-1')
    assert.equal(afterFail.scenes[0].visualPrompt, 'Original scene 1 prompt')
    assert.equal(afterFail.scenes[0].visualApproved, true)
    assert.equal(afterFail.visualTimelineApproved, true)

    // 2. Success updates ONLY Scene 1, skips Llama, keeps (Kark Rashi) overlay & 576x1024, invalidates approval
    returnLandscape = false
    const editedPrompt = 'Edited sunlit European riverside promenade with calm golden hour light'
    const okRes = await post({
      action: 'generate-scene-images',
      jobId: JOB_ID,
      sceneIndex: 0,
      replaceExisting: true,
      bypassCache: true,
      customPrompt: editedPrompt,
    })
    assert.equal(okRes.status, 200)
    const okBody = await okRes.json()
    assert.equal(okBody.generatedCount, 1)
    assert.equal(llamaCalls, 0, 'Must skip Llama when customPrompt is provided')
    assert.equal(fluxCalls[1].prompt, editedPrompt)
    assert.equal(fluxCalls[1].width, '576')
    assert.equal(fluxCalls[1].height, '1024')
    assert.equal(okBody.sceneDiagnostics[0].overlayText, 'Kark Rashi')
    assert.equal(okBody.sceneDiagnostics[0].overlayMode, 'composited-thumbnail')
    assert.equal(okBody.sceneDiagnostics[0].promptModel, 'custom-edited')

    const afterOk = jobsMap.get(JOB_ID)
    assert.notEqual(afterOk.scenes[0].visualMedia, 'orig-1')
    assert.equal(afterOk.scenes[0].visualPrompt, editedPrompt)
    assert.equal(afterOk.scenes[0].visualApproved, false)
    assert.equal(afterOk.visualTimelineApproved, false)
    // Other 2 scenes remain untouched
    assert.equal(afterOk.scenes[1].visualMedia, 'orig-2')
    assert.equal(afterOk.scenes[1].visualPrompt, 'Original scene 2 prompt')
    assert.equal(afterOk.scenes[1].visualApproved, true)
    assert.equal(afterOk.scenes[2].visualMedia, 'orig-3')
    assert.equal(afterOk.scenes[2].visualPrompt, 'Original scene 3 prompt')
    assert.equal(afterOk.scenes[2].visualApproved, true)
  } finally {
    global.fetch = originalFetch
  }
})

test('Hinglish Short rewrite repairs raw control chars/BOM in JSON strings and retries once on transient malformed JSON', async () => {
  const { generateThreeParagraphShortRewrite } = await import('../lib/aiBlog.js')
  const makeParagraph = (word) => Array.from({ length: 16 }, () => word).join(' ') + '.'
  const env = {
    AI_BLOG_API_KEY: 'test-key',
    AI_BLOG_API_URL: 'https://api.example.test/v1/chat/completions',
    AI_BLOG_MODEL: 'gpt-4o-mini',
  }
  const input = {
    durationSeconds: 24,
    perSceneSeconds: 8,
    languageKind: 'hinglish',
    tone: 'Conversational',
    paragraphs: [
      { order: 1, heading: 'Scene 1', narration: 'Mithun Rashi career growth.', overlayText: 'Mithun Rashi' },
      { order: 2, heading: 'Scene 2', narration: 'Dhan labh aur business growth.', overlayText: 'Dhan Labh' },
      { order: 3, heading: 'Scene 3', narration: 'Family harmony and peace.', overlayText: 'Family Peace' },
    ],
  }

  // 1. Raw unescaped newline + BOM inside JSON string value
  const rawWithControlChars = `\uFEFF{"title":"Mithun Guide","description":"Line one\nLine two","paragraphs":[{"order":1,"narration":"${makeParagraph('aaj')}\n","visualPrompt":"bright daylight office"},{"order":2,"narration":"${makeParagraph('paisa')}\t","visualPrompt":"modern bank interior"},{"order":3,"narration":"${makeParagraph('parivar')}","visualPrompt":"happy family living room"}]}`
  const repairedRes = await generateThreeParagraphShortRewrite(input, {
    env,
    fetchImpl: async () => new Response(JSON.stringify({
      model: 'gemini-2.5-flash',
      choices: [{ message: { content: rawWithControlChars } }],
    }), { status: 200, headers: { 'Content-Type': 'application/json' } }),
  })
  assert.equal(repairedRes.output.paragraphs.length, 3)

  // 2. Transient malformed JSON triggers one safe retry and succeeds
  let retryCalls = 0
  const retryRes = await generateThreeParagraphShortRewrite(input, {
    env,
    fetchImpl: async () => {
      retryCalls += 1
      const content = retryCalls === 1
        ? '{"title":"Broken", not valid json'
        : JSON.stringify({
          title: 'Mithun Retry Guide',
          description: 'Clean Hinglish retry.',
          paragraphs: [
            { order: 1, narration: makeParagraph('career'), visualPrompt: 'bright office' },
            { order: 2, narration: makeParagraph('business'), visualPrompt: 'modern shop' },
            { order: 3, narration: makeParagraph('family'), visualPrompt: 'warm home' },
          ],
        })
      return new Response(JSON.stringify({
        model: 'gemini-2.5-flash',
        choices: [{ message: { content } }],
      }), { status: 200, headers: { 'Content-Type': 'application/json' } })
    },
  })
  assert.equal(retryCalls, 2)
  assert.equal(retryRes.output.paragraphs.length, 3)

  // 3. Persistent malformed JSON fails cleanly after one retry
  let failCalls = 0
  await assert.rejects(
    () => generateThreeParagraphShortRewrite(input, {
      env,
      fetchImpl: async () => {
        failCalls += 1
        return new Response(JSON.stringify({
          model: 'gemini-2.5-flash',
          choices: [{ message: { content: 'totally not json' } }],
        }), { status: 200, headers: { 'Content-Type': 'application/json' } })
      },
    }),
    /invalid JSON/i,
  )
  assert.equal(failCalls, 2)
})

test('Hinglish Short rewrite enforces Roman script across title, description, and all 3 scenes with one controlled retry', async () => {
  const { generateThreeParagraphShortRewrite } = await import('../lib/aiBlog.js')
  const env = {
    AI_BLOG_API_KEY: 'test-key',
    AI_BLOG_API_URL: 'https://api.example.test/v1/chat/completions',
    AI_BLOG_MODEL: 'gpt-4o-mini',
  }
  const input = {
    durationSeconds: 24,
    perSceneSeconds: 8,
    languageKind: 'hinglish',
    tone: 'Conversational',
    paragraphs: [
      { order: 1, heading: 'Scene 1', narration: 'सिंह राशि के साल 2027 का राशिफल।', overlayText: 'Singh Rashi' },
      { order: 2, heading: 'Scene 2', narration: 'करियर में नए अवसर मिल सकते हैं।', overlayText: 'Career Growth' },
      { order: 3, heading: 'Scene 3', narration: 'परिवार का साथ सुख और शांति देगा।', overlayText: 'Family Peace' },
    ],
  }
  const validRoman = {
    title: 'Singh Rashi 2027 Special Horoscope',
    description: 'Singh Rashi ke saal 2027 ka simple Hinglish horoscope guide.',
    paragraphs: [
      { order: 1, narration: 'Namaste, Singh Rashi ke saal 2027 ke is special horoscope mein aap sabhi ka swagat hai.', visualPrompt: 'bright sunrise lion statue city' },
      { order: 2, narration: 'Career ke front par aapko naye opportunities mil sakte hain, bas decisions calmly aur smartly lein.', visualPrompt: 'modern daylight office desk' },
      { order: 3, narration: 'Family ka full support aapko ghar mein sukh, peace aur positive stability feel karayega is saal.', visualPrompt: 'warm sunlit family living room' },
    ],
  }

  // 1. Direct Roman Hinglish succeeds with exact example style
  const sentBodies = []
  const ok = await generateThreeParagraphShortRewrite(input, {
    env,
    fetchImpl: async (_url, init = {}) => {
      sentBodies.push(String(init.body || ''))
      return new Response(JSON.stringify({
        model: 'gemini-2.5-flash',
        choices: [{ message: { content: JSON.stringify(validRoman) } }],
      }), { status: 200, headers: { 'Content-Type': 'application/json' } })
    },
  })
  assert.equal(ok.output.paragraphs.length, 3)
  assert.match(sentBodies[0], /Namaste, Singh Rashi ke saal 2027/)
  assert.equal(/[\u0900-\u097f]/.test(ok.output.script), false)

  // 2. Devanagari in title triggers one controlled retry with criticalCorrection
  let titleRetryCalls = 0
  const retryBodies = []
  const retried = await generateThreeParagraphShortRewrite(input, {
    env,
    fetchImpl: async (_url, init = {}) => {
      titleRetryCalls += 1
      retryBodies.push(String(init.body || ''))
      const payload = titleRetryCalls === 1
        ? { ...validRoman, title: 'सिंह राशि 2027 राशिफल' }
        : validRoman
      return new Response(JSON.stringify({
        model: 'gemini-2.5-flash',
        choices: [{ message: { content: JSON.stringify(payload) } }],
      }), { status: 200, headers: { 'Content-Type': 'application/json' } })
    },
  })
  assert.equal(titleRetryCalls, 2)
  assert.match(retryBodies[1], /criticalCorrection/)
  assert.equal(/[\u0900-\u097f]/.test(retried.output.title), false)

  // 3. Persistent Devanagari across retry is rejected cleanly
  let devCalls = 0
  await assert.rejects(
    () => generateThreeParagraphShortRewrite(input, {
      env,
      fetchImpl: async () => {
        devCalls += 1
        return new Response(JSON.stringify({
          model: 'gemini-2.5-flash',
          choices: [{
            message: {
              content: JSON.stringify({
                title: 'सिंह राशि 2027',
                description: 'राशिफल विवरण',
                paragraphs: [
                  { order: 1, narration: 'नमस्ते सिंह राशि के साल 2027 के इस विशेष राशिफल में आप सभी का स्वागत है आज।', visualPrompt: 'sunrise' },
                  { order: 2, narration: 'करियर के क्षेत्र में आपको नए अवसर मिल सकते हैं इसलिए सोच समझकर अच्छे निर्णय लें आज।', visualPrompt: 'office' },
                  { order: 3, narration: 'परिवार का पूरा सहयोग आपको घर में सुख शांति और सकारात्मक स्थिरता का अनुभव देगा आज।', visualPrompt: 'home' },
                ],
              }),
            },
          }],
        }), { status: 200, headers: { 'Content-Type': 'application/json' } })
      },
    }),
    (error) => error?.code === 'hinglish_devanagari_detected',
  )
  assert.equal(devCalls, 2)
})
