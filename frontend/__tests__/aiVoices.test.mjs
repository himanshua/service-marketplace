import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { authorizeBlogAdmin } from '../lib/blogAdminServer.js'

test('voice capability relay is admin-only and cannot request provider actions', () => {
  const route = fs.readFileSync(new URL('../app/api/admin/blog/voices/route.js', import.meta.url), 'utf8')
  assert.match(route, /authorizeBlogAdmin/)
  assert.match(route, /useradmin_required/)
  assert.match(route, /body\.action !== 'capabilities'/)
  assert.match(route, /\/api\/cms-auth\/ai-voices/)
  assert.doesNotMatch(route, /gemini|sarvam/i)
  assert.doesNotMatch(route, /NEXT_PUBLIC_.*KEY/)
})

test('phase-two-a CMS voice files enforce private R2, disabled-by-default provider calls, and no fallback', () => {
  const catalog = fs.readFileSync(new URL('../../cms/lib/aiVoiceCatalog.js', import.meta.url), 'utf8')
  const http = fs.readFileSync(new URL('../../cms/lib/aiVoicesHttp.js', import.meta.url), 'utf8')
  const audition = fs.readFileSync(new URL('../../cms/lib/aiVoiceAudition.js', import.meta.url), 'utf8')
  const providers = fs.readFileSync(new URL('../../cms/lib/aiVoiceProviders.js', import.meta.url), 'utf8')
  const cmsFiles = [catalog, http, audition, providers].join('\n')

  // Provider calls remain disabled unless AI_VOICE_PROVIDER_CALLS_ENABLED === 'true'
  assert.match(providers, /AI_VOICE_PROVIDER_CALLS_ENABLED/)
  assert.match(providers, /provider_calls_disabled/)
  assert.match(http, /isVoiceProviderCallsEnabled\(env\)/)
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
