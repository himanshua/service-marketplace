import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { generateOpeningHook } from '../lib/aiBlog.js'

const MOCK_ENV = {
  GEMINI_API_KEY: 'mock-gemini-key-for-unit-test',
  AI_VIDEO_PROVIDER: 'gemini',
}

function mockAiJsonResponse(payload) {
  return new Response(
    JSON.stringify({
      choices: [
        {
          message: { content: JSON.stringify(payload) },
          finish_reason: 'stop',
        },
      ],
    }),
    { status: 200, headers: { 'Content-Type': 'application/json' } },
  )
}

test('aiVideoHttp passes job.languageKind (never body.languageKind) into generateOpeningHook', async () => {
  const source = await readFile(new URL('../lib/aiVideoHttp.js', import.meta.url), 'utf8')
  assert.match(source, /languageKind:\s*String\(job\.languageKind \|\| job\.voiceConfig\?\.languageKind \|\| 'hindi'\)\.trim\(\)/)
  assert.doesNotMatch(source, /generateOpeningHook\([\s\S]{0,280}body\?\.languageKind/)
})

test('generateOpeningHook Hinglish prompt enforces Roman-only narration and overlayText', async () => {
  let capturedBody = ''
  const res = await generateOpeningHook({
    title: 'Singh Rashi 2027',
    script: 'Namaste, Singh Rashi 2027 ka bada mod aa raha hai.',
    languageKind: 'hi-Latn',
    env: MOCK_ENV,
    fetchImpl: async (_url, init = {}) => {
      capturedBody = String(init.body || '')
      return mockAiJsonResponse({
        narration: 'Kya Singh Rashi ka 2027 badalne wala hai?',
        overlayText: 'SINGH RASHI 2027',
        visualPrompt: 'Golden zodiac lion constellation over dark cosmic sky, photorealistic, no text',
      })
    },
  })
  assert.match(capturedBody, /Roman\/Latin letters/i)
  assert.match(capturedBody, /ZERO Devanagari/i)
  assert.match(capturedBody, /English photorealistic visualPrompt/i)
  assert.equal(res.output.narration, 'Kya Singh Rashi ka 2027 badalne wala hai?')
  assert.equal(res.output.overlayText, 'SINGH RASHI 2027')
})

test('generateOpeningHook retries once on Devanagari in narration and validates retry', async () => {
  let calls = 0
  const ok = await generateOpeningHook({
    title: 'Mithun Rashi 2027',
    script: 'Mithun Rashi ke liye 2027 special hai.',
    languageKind: 'hinglish',
    env: MOCK_ENV,
    fetchImpl: async () => {
      calls += 1
      if (calls === 1) {
        return mockAiJsonResponse({
          narration: 'मिथुन राशि का 2027 कैसा रहेगा?',
          overlayText: 'MITHUN 2027',
          visualPrompt: 'Cosmic twins stars in night sky',
        })
      }
      return mockAiJsonResponse({
        narration: 'Mithun Rashi ka 2027 kaisa rahega?',
        overlayText: 'MITHUN 2027',
        visualPrompt: 'Cosmic twins stars in night sky',
      })
    },
  })
  assert.equal(calls, 2)
  assert.equal(ok.output.narration, 'Mithun Rashi ka 2027 kaisa rahega?')

  // If retry ALSO contains Devanagari, fail clearly
  let failCalls = 0
  await assert.rejects(
    () => generateOpeningHook({
      title: 'Mithun Rashi 2027',
      script: 'Mithun Rashi ke liye 2027 special hai.',
      languageKind: 'hinglish',
      env: MOCK_ENV,
      fetchImpl: async () => {
        failCalls += 1
        return mockAiJsonResponse({
          narration: 'मिथुन राशि का 2027',
          overlayText: 'MITHUN 2027',
          visualPrompt: 'Cosmic twins stars in night sky',
        })
      },
    }),
    (err) => err.code === 'hinglish_devanagari_detected',
  )
  assert.equal(failCalls, 2)
})

test('generateOpeningHook retries once on Devanagari in overlayText', async () => {
  let calls = 0
  const ok = await generateOpeningHook({
    title: 'Kark Rashi 2027',
    script: 'Kark Rashi ke liye naya saal.',
    languageKind: 'hi-Latn',
    env: MOCK_ENV,
    fetchImpl: async () => {
      calls += 1
      if (calls === 1) {
        return mockAiJsonResponse({
          narration: 'Kark Rashi ke liye bada badlav!',
          overlayText: 'कर्क राशि 2027',
          visualPrompt: 'Moonlight over calm ocean',
        })
      }
      return mockAiJsonResponse({
        narration: 'Kark Rashi ke liye bada badlav!',
        overlayText: 'KARK RASHI 2027',
        visualPrompt: 'Moonlight over calm ocean',
      })
    },
  })
  assert.equal(calls, 2)
  assert.equal(ok.output.overlayText, 'KARK RASHI 2027')
})

test('generateOpeningHook preserves Hindi Devanagari behavior and supports English', async () => {
  let hindiBody = ''
  const hindi = await generateOpeningHook({
    title: 'सिंह राशि 2027',
    script: 'सिंह राशि के लिए बड़ा बदलाव।',
    languageKind: 'hindi',
    env: MOCK_ENV,
    fetchImpl: async (_url, init = {}) => {
      hindiBody = String(init.body || '')
      return mockAiJsonResponse({
        narration: 'क्या सिंह राशि की किस्मत बदलेगी?',
        overlayText: 'सिंह राशि 2027',
        visualPrompt: 'Golden zodiac lion sky',
      })
    },
  })
  assert.match(hindiBody, /natural Hindi \(Devanagari\)/i)
  assert.equal(hindi.output.narration, 'क्या सिंह राशि की किस्मत बदलेगी?')

  let enBody = ''
  const en = await generateOpeningHook({
    title: 'Leo 2027 Horoscope',
    script: 'Big shifts ahead for Leo in 2027.',
    languageKind: 'en-IN',
    env: MOCK_ENV,
    fetchImpl: async (_url, init = {}) => {
      enBody = String(init.body || '')
      return mockAiJsonResponse({
        narration: 'Big shifts are coming for Leo in 2027.',
        overlayText: 'LEO 2027',
        visualPrompt: 'Golden lion constellation over night sky',
      })
    },
  })
  assert.match(enBody, /natural spoken English narration/i)
  assert.equal(en.output.overlayText, 'LEO 2027')
})
