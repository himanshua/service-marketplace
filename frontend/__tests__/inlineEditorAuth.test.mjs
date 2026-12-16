import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

function read(relativePath) {
  return fs.readFileSync(new URL(relativePath, import.meta.url), 'utf8')
}

test('login dispatches same-tab auth change after storing the JWT', () => {
  const source = read('../app/login/LoginClient.jsx')
  assert.match(source, /localStorage\.setItem\("token", data\.token\)/)
  assert.match(source, /dispatchEvent\(new Event\("aheadterra:auth-changed"\)\)/)
})

test('Google session sync dispatches auth change after storing the JWT', () => {
  const source = read('../app/SessionSyncProvider.js')
  assert.match(source, /localStorage\.setItem\("token", data\.token\)/)
  assert.match(source, /dispatchEvent\(new Event\("aheadterra:auth-changed"\)\)/)
})

test('inline editor rechecks session on same-tab auth changes', () => {
  const source = read('../app/components/UniversalInlineEditor.jsx')
  assert.match(source, /window\.addEventListener\("aheadterra:auth-changed", onAuthChanged\)/)
  assert.match(source, /fetch\("\/api\/website-content\/session"/)
  assert.match(source, /payload\?\.authenticated === true && payload\?\.role === "useradmin"/)
  assert.match(source, /tokenPresent: false/)
})
