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

test('Print Store mounts the PrintInlineEditor beside PrintStoreClient', () => {
  const source = read('../app/print/page.js')
  assert.match(source, /import PrintInlineEditor from "\.\/PrintInlineEditor"/)
  assert.match(source, /<PrintStoreClient[^>]*\/?>/) 
  assert.match(source, /<PrintInlineEditor \/>/)
})

test('PrintInlineEditor only exposes Edit Page to authenticated useradmin users', () => {
  const source = read('../app/print/PrintInlineEditor.jsx')
  assert.match(source, /payload\?\.authenticated === true && payload\?\.role === 'useradmin'/)
  assert.match(source, />Edit Page<\/button>/)
  assert.match(source, /if \(!authorized\) return null/)
})
