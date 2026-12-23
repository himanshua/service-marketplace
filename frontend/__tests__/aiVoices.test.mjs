import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { authorizeBlogAdmin } from '../lib/blogAdminServer.js'
import { handleAdminVoiceAudioGet, handleAdminVoicesPost } from '../lib/blogVoicesProxy.js'
import { filterCatalogVoices, normalizePreferredVoices, resolveSelectedVoice } from '../lib/blogVoiceStudioState.js'
import {
  formatJobTtsEstimate,
  formatSceneTtsEstimate,
  mapSceneTtsErrorReason,
  needsSceneTtsApproval,
  resolveSceneTtsApprovalToken,
} from '../lib/blogVideoSceneTts.js'

test('voice capability relay is admin-only and cannot request provider actions', () => {
  const route = fs.readFileSync(new URL('../app/api/admin/blog/voices/route.js', import.meta.url), 'utf8')
  const proxy = fs.readFileSync(new URL('../lib/blogVoicesProxy.js', import.meta.url), 'utf8')
  assert.match(route, /handleAdminVoicesPost/)
  assert.match(proxy, /authorizeBlogAdmin/)
  assert.match(proxy, /useradmin_required/)
  assert.match(proxy, /\/api\/cms-auth\/ai-voices/)
  assert.doesNotMatch(proxy, /NEXT_PUBLIC_.*KEY/)
})

test('phase-two-a CMS voice files enforce private R2, disabled-by-default provider calls, and no fallback', () => {
  const catalog = fs.readFileSync(new URL('../../cms/lib/aiVoiceCatalog.js', import.meta.url), 'utf8')
  const http = fs.readFileSync(new URL('../../cms/lib/aiVoicesHttp.js', import.meta.url), 'utf8')
  const audition = fs.readFileSync(new URL('../../cms/lib/aiVoiceAudition.js', import.meta.url), 'utf8')
  const providers = fs.readFileSync(new URL('../../cms/lib/aiVoiceProviders.js', import.meta.url), 'utf8')
  const cmsFiles = [catalog, http, audition, providers].join('\n')

  // Provider calls remain disabled unless AI_VOICE_AUDITIONS_ENABLED / AI_VIDEO_SCENE_TTS_ENABLED === 'true'
  assert.match(providers, /AI_VOICE_AUDITIONS_ENABLED/)
  assert.match(providers, /AI_VIDEO_SCENE_TTS_ENABLED/)
  assert.match(providers, /provider_calls_disabled/)
  assert.match(http, /isVoiceAuditionsEnabled\(env\)/)
  assert.match(http, /provider_calls_disabled/)

  // Private audio requires R2_PRIVATE_BUCKET and refuses public R2_BUCKET
  assert.match(audition, /R2_PRIVATE_BUCKET/)
  assert.match(audition, /private_audition_bucket_not_configured/)
  assert.match(audition, /private_audition_bucket_not_distinct/)
  assert.match(audition, /private_audition_bucket_violation/)

  // No public R2/CDN audio URL is exposed; audio streams privately via authenticated CMS route
  assert.doesNotMatch(cmsFiles, /media\.aheadterra\.com|r2\.dev/)
  assert.match(http, /\/api\/cms-auth\/ai-voices\/audio\//)
  assert.match(http, /'Cache-Control': 'private, no-store'/)

  // No automatic provider fallback or Edge TTS exists
  assert.match(http, /edgeFallbackEnabled: false/)
  assert.doesNotMatch(cmsFiles, /EdgeTTS|node-edge-tts|ttsPromise/)
})

test('authorizeBlogAdmin supports Bearer and aheadterra_editor_jwt cookie while rejecting missing, invalid, and non-admin tokens', async () => {
  const seenAuth = []
  const adminFetch = async (_url, init) => {
    seenAuth.push(init?.headers?.Authorization || '')
    return new Response(JSON.stringify({
      ok: true,
      user: { id: 'admin-1', email: 'admin@example.test', role: 'useradmin' },
    }), { status: 200, headers: { 'Content-Type': 'application/json' } })
  }

  // 1. Bearer header preserved
  const bearerResult = await authorizeBlogAdmin(
    new Request('https://aheadterra.com/api/admin/blog/voices', {
      headers: { Authorization: 'Bearer header-jwt-1' },
    }),
    { fetchImpl: adminFetch },
  )
  assert.equal(bearerResult, 'Bearer header-jwt-1')

  // 2. Cookie fallback (aheadterra_editor_jwt) when Bearer is absent
  const cookieResult = await authorizeBlogAdmin(
    new Request('https://aheadterra.com/api/admin/blog/voices', {
      headers: { Cookie: `other=1; aheadterra_editor_jwt=${encodeURIComponent('cookie-jwt-2')}` },
    }),
    { fetchImpl: adminFetch },
  )
  assert.equal(cookieResult, 'Bearer cookie-jwt-2')
  assert.deepEqual(seenAuth, ['Bearer header-jwt-1', 'Bearer cookie-jwt-2'])

  // 3. Missing Bearer and missing cookie -> null without calling CMS
  let fetchCalled = false
  const missingResult = await authorizeBlogAdmin(
    new Request('https://aheadterra.com/api/admin/blog/voices'),
    {
      fetchImpl: async () => {
        fetchCalled = true
        return new Response('{}', { status: 200 })
      },
    },
  )
  assert.equal(missingResult, null)
  assert.equal(fetchCalled, false)

  // 4. Invalid / expired token -> null
  const invalidResult = await authorizeBlogAdmin(
    new Request('https://aheadterra.com/api/admin/blog/voices', {
      headers: { Cookie: 'aheadterra_editor_jwt=expired-jwt' },
    }),
    {
      fetchImpl: async () => new Response(JSON.stringify({ ok: false, reason: 'invalid_or_expired' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' },
      }),
    },
  )
  assert.equal(invalidResult, null)

  // 5. Non-admin role (userexpert / usernormal) -> null
  for (const role of ['userexpert', 'usernormal']) {
    const nonAdminResult = await authorizeBlogAdmin(
      new Request('https://aheadterra.com/api/admin/blog/voices', {
        headers: { Cookie: 'aheadterra_editor_jwt=expert-jwt' },
      }),
      {
        fetchImpl: async () => new Response(JSON.stringify({
          ok: true,
          user: { id: 'user-2', email: 'expert@example.test', role },
        }), { status: 200, headers: { 'Content-Type': 'application/json' } }),
      },
    )
    assert.equal(nonAdminResult, null)
  }
})

test('frontend voice relay and audio proxy enforce useradmin, rewrite audioUrl, and stream with no-store', async () => {
  const unauthPost = await handleAdminVoicesPost(
    new Request('https://aheadterra.com/api/admin/blog/voices', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'get-preferences' }),
    }),
    { authorize: async () => null },
  )
  assert.equal(unauthPost.status, 403)

  const invalidAction = await handleAdminVoicesPost(
    new Request('https://aheadterra.com/api/admin/blog/voices', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'unknown-action' }),
    }),
    { authorize: async () => 'Bearer admin-tok' },
  )
  assert.equal(invalidAction.status, 400)

  const auditionRelay = await handleAdminVoicesPost(
    new Request('https://aheadterra.com/api/admin/blog/voices', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'audition' }),
    }),
    {
      authorize: async () => 'Bearer admin-tok',
      fetchImpl: async () => new Response(JSON.stringify({
        ok: true,
        cached: true,
        audition: { id: 'aud-99', audioUrl: '/api/cms-auth/ai-voices/audio/aud-99' },
      }), { status: 200, headers: { 'Content-Type': 'application/json' } }),
    },
  )
  assert.equal(auditionRelay.status, 200)
  const auditionBody = await auditionRelay.json()
  assert.equal(auditionBody.audition.audioUrl, '/api/admin/blog/voices/audio/aud-99')

  const unauthAudio = await handleAdminVoiceAudioGet(
    new Request('https://aheadterra.com/api/admin/blog/voices/audio/aud-99'),
    { params: { id: 'aud-99' } },
    { authorize: async () => null },
  )
  assert.equal(unauthAudio.status, 403)

  const audioRes = await handleAdminVoiceAudioGet(
    new Request('https://aheadterra.com/api/admin/blog/voices/audio/aud-99'),
    { params: { id: 'aud-99' } },
    {
      authorize: async () => 'Bearer admin-tok',
      fetchImpl: async () => new Response(Buffer.from('RIFFdemo'), {
        status: 200,
        headers: { 'Content-Type': 'audio/wav' },
      }),
    },
  )
  assert.equal(audioRes.status, 200)
  assert.equal(audioRes.headers.get('Cache-Control'), 'private, no-store')
  assert.equal(audioRes.headers.get('Content-Type'), 'audio/wav')
  assert.equal(Buffer.from(await audioRes.arrayBuffer()).toString(), 'RIFFdemo')
})

test('BlogVoiceStudio UI exposes Hindi/English/Hinglish, gender filter, cost approval, and no auto-fallback', () => {
  const studio = fs.readFileSync(new URL('../app/admin/blog/BlogVoiceStudio.jsx', import.meta.url), 'utf8')
  const manager = fs.readFileSync(new URL('../app/admin/blog/BlogVideoManager.jsx', import.meta.url), 'utf8')
  assert.match(manager, /<BlogVoiceStudio\s*\/>/)
  assert.match(manager, /voiceLanguageKind/)
  assert.match(manager, /active\.voiceConfig\?\.provider/)
  assert.match(studio, /hindi.*english.*hinglish/is)
  assert.match(studio, /male.*female/is)
  assert.match(studio, /request-approval/)
  assert.match(studio, /save-preference/)
  assert.match(studio, /providerCallsEnabled/)
  assert.match(studio, /No automatic provider switching or Edge TTS fallback/)
  assert.doesNotMatch(studio, /EdgeTTS|media\.aheadterra\.com/)
  assert.doesNotMatch(studio, /\b(?:saved|selectedVoice|audition|voice)\s*\.provider\b/)
})

test('Voice Studio handles null preferences, first-time selection across languages, and reload persistence safely', () => {
  assert.deepEqual(normalizePreferredVoices(null), { hindi: null, english: null, hinglish: null })
  assert.deepEqual(normalizePreferredVoices({ hindi: null, english: {}, hinglish: { provider: null } }), {
    hindi: null,
    english: null,
    hinglish: null,
  })

  const catalog = {
    providers: [
      null,
      {
        id: 'gemini',
        displayName: 'Google Gemini TTS',
        configured: true,
        voices: [
          null,
          { provider: 'gemini', model: 'gemini-2.5-flash-tts', voiceId: 'Charon', displayName: 'Charon', languageKind: 'english', gender: 'male' },
        ],
      },
      {
        id: 'sarvam',
        displayName: 'Sarvam Bulbul V4',
        configured: true,
        voices: [
          { provider: 'sarvam', model: 'bulbul:v4-flash', voiceId: 'roopa_hi_narration', displayName: 'Roopa', languageKind: 'hindi', gender: 'female' },
          { provider: 'sarvam', model: 'bulbul:v4-flash', voiceId: 'simran_enhi_customer', displayName: 'Simran', languageKind: 'hinglish', gender: 'female' },
        ],
      },
    ],
  }

  for (const kind of ['hindi', 'english', 'hinglish']) {
    const voices = filterCatalogVoices(catalog, { languageKind: kind })
    assert.ok(voices.length >= 1)
    const firstTimeSelected = resolveSelectedVoice(voices, '', null)
    assert.ok(firstTimeSelected?.provider)
  }

  // Reload selects saved preference when present
  const reloadedPrefs = normalizePreferredVoices({
    hindi: { provider: 'sarvam', model: 'bulbul:v4-flash', voiceId: 'roopa_hi_narration', languageKind: 'hindi', gender: 'female' },
    english: null,
    hinglish: null,
  })
  const hindiVoices = filterCatalogVoices(catalog, { languageKind: 'hindi' })
  const restored = resolveSelectedVoice(hindiVoices, '', reloadedPrefs.hindi)
  assert.equal(restored?.voiceId, 'roopa_hi_narration')
  assert.equal(restored?.provider, 'sarvam')
  assert.equal(restored?.gender, 'female')
})

test('BlogVideoManager and blogVideoSceneTts enforce explicit approval, per-scene/per-job estimates, token expiry, and retry cache bypass', () => {
  const manager = fs.readFileSync(new URL('../app/admin/blog/BlogVideoManager.jsx', import.meta.url), 'utf8')
  assert.match(manager, /request-scene-tts-approval/)
  assert.match(manager, /sceneTtsApprovalToken/)
  assert.match(manager, /formatSceneTtsEstimate/)
  assert.match(manager, /formatJobTtsEstimate/)
  assert.match(manager, /approval_already_consumed/)
  assert.match(manager, /approval_token_expired/)

  const lockedJob = {
    voiceConfig: { provider: 'sarvam', model: 'bulbul:v4-flash', voiceId: 'simran_enhi_customer' },
    scenes: [
      { narration: 'Scene 1', audioKey: '', subtitleKey: '', ttsCacheKey: '' },
      { narration: 'Scene 2', audioKey: 'a.mp3', subtitleKey: 's.srt', ttsCacheKey: 'hash-2' },
    ],
  }
  const legacyJob = { voiceConfig: null, scenes: [{ narration: 'Legacy' }] }

  assert.equal(needsSceneTtsApproval(lockedJob, 0), true)
  assert.equal(needsSceneTtsApproval(lockedJob, 1), false)
  assert.equal(needsSceneTtsApproval(legacyJob, 0), false)

  // Unconfirmed approval blocks submission
  const now = 1_700_000_000_000
  const unconfirmed = resolveSceneTtsApprovalToken({
    job: lockedJob,
    sceneIndex: 0,
    actionKind: 'render-scene',
    pendingApproval: { sceneIndex: 0, actionKind: 'render-scene', confirmed: false, approval: { token: 't1', expiresAt: new Date(now + 60_000).toISOString() } },
    now,
  })
  assert.deepEqual(unconfirmed, { ready: false, reason: 'confirmation_required' })

  // Expired token rejected before submission
  const expired = resolveSceneTtsApprovalToken({
    job: lockedJob,
    sceneIndex: 0,
    actionKind: 'render-scene',
    pendingApproval: { sceneIndex: 0, actionKind: 'render-scene', confirmed: true, approval: { token: 't1', expiresAt: new Date(now - 1000).toISOString() } },
    now,
  })
  assert.deepEqual(expired, { ready: false, reason: 'approval_token_expired' })

  // Confirmed valid token passes
  const valid = resolveSceneTtsApprovalToken({
    job: lockedJob,
    sceneIndex: 0,
    actionKind: 'render-scene',
    pendingApproval: { sceneIndex: 0, actionKind: 'render-scene', confirmed: true, approval: { token: 't1', expiresAt: new Date(now + 60_000).toISOString() } },
    now,
  })
  assert.deepEqual(valid, { ready: true, cached: false, token: 't1' })

  // Cached retry skips approval token
  const cachedRetry = resolveSceneTtsApprovalToken({
    job: lockedJob,
    sceneIndex: 1,
    actionKind: 'render-scene',
    pendingApproval: null,
    now,
  })
  assert.deepEqual(cachedRetry, { ready: true, cached: true, token: '' })

  assert.match(formatSceneTtsEstimate({ provider: 'sarvam', model: 'bulbul:v4-flash', characterCount: 91, currency: 'INR', estimatedChargeInr: 2 }), /INR 2\.00/)
  assert.match(formatJobTtsEstimate({ provider: 'sarvam', sceneCount: 2, totalCharacters: 180, totalEstimatedInr: 4 }), /2 scenes.*INR 4\.00/)
  assert.match(mapSceneTtsErrorReason('approval_already_consumed'), /already consumed/i)
  assert.match(mapSceneTtsErrorReason('approval_token_expired'), /expired/i)
  assert.match(mapSceneTtsErrorReason('scene_tts_spend_ceiling_exceeded'), /spending ceiling/i)
})
