import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

test('AI blog provider proxy is authenticated, bounded and server-only', () => {
  const route = fs.readFileSync(new URL('../app/api/internal/ai-blog/route.js', import.meta.url), 'utf8')
  assert.match(route, /AI_INTERNAL_PROXY_SECRET/)
  assert.match(route, /GEMINI_API_KEY/)
  assert.match(route, /messages\.length > 3/)
  assert.match(route, /generativelanguage\.googleapis\.com/)
  assert.doesNotMatch(route, /process\.env\.GEMINI_API_KEY[^\n]*JSON/)
})
