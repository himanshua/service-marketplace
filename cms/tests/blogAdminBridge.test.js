import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

test('CMS session bridge is CORS-limited, useradmin-only and writes the existing cookie', () => {
  const source = fs.readFileSync(new URL('../app/api/cms-auth/establish-session/route.js', import.meta.url), 'utf8')
  assert.match(source, /endsWith\('\.aheadterra\.com'\)/)
  assert.match(source, /role !== 'useradmin'/)
  assert.match(source, /CMS_AUTH_COOKIE/)
  assert.match(source, /httpOnly: true/)
  assert.match(source, /Access-Control-Allow-Credentials/)
  assert.doesNotMatch(source, /body\?\.password/)
})
