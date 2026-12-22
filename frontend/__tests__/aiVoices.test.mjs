import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

test('voice capability relay is admin-only and cannot request provider actions', () => {
  const route = fs.readFileSync(new URL('../app/api/admin/blog/voices/route.js', import.meta.url), 'utf8')
  assert.match(route, /authorizeBlogAdmin/)
  assert.match(route, /useradmin_required/)
  assert.match(route, /body\.action !== 'capabilities'/)
  assert.match(route, /\/api\/cms-auth\/ai-voices/)
  assert.doesNotMatch(route, /gemini|sarvam/i)
  assert.doesNotMatch(route, /NEXT_PUBLIC_.*KEY/)
})

test('phase-one files do not implement provider audio generation', () => {
  const cmsFiles = [
    fs.readFileSync(new URL('../../cms/lib/aiVoiceCatalog.js', import.meta.url), 'utf8'),
    fs.readFileSync(new URL('../../cms/lib/aiVoicesHttp.js', import.meta.url), 'utf8'),
    fs.readFileSync(new URL('../../cms/lib/aiVoiceAudition.js', import.meta.url), 'utf8'),
  ].join('\n')
  assert.doesNotMatch(cmsFiles, /fetch\s*\(/)
  assert.doesNotMatch(cmsFiles, /PutObjectCommand|writeFile|ttsPromise/)
  assert.match(cmsFiles, /providerCallsEnabled: false/)
  assert.match(cmsFiles, /audioGenerationEnabled: false/)
  assert.match(cmsFiles, /edgeFallbackEnabled: false/)
})
