import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

test('AI blog provider proxy is authenticated, bounded and server-only', () => {
  const route = fs.readFileSync(new URL('../app/api/internal/ai-blog/route.js', import.meta.url), 'utf8')
  assert.match(route, /AI_INTERNAL_PROXY_SECRET/)
  assert.match(route, /x-aheadterra-ai-secret/)
  assert.match(route, /GEMINI_API_KEY/)
  assert.match(route, /messages\.length > 3/)
  assert.match(route, /GoogleGenAI/)
  assert.match(route, /responseMimeType:\s*'application\/json'/)
  assert.match(route, /supportedActions/)
  assert.match(route, /generateContent/)
  assert.match(route, /authentication rejected/)
  assert.doesNotMatch(route, /process\.env\.GEMINI_API_KEY[^\n]*JSON/)
})
