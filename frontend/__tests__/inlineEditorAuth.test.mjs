import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { watchEditorAuth } from '../lib/editorAuth.js'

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

test('logout paths notify the editors after clearing the session', () => {
  for (const file of ['../app/components/NavBar.js', '../app/profile/ProfileClient.jsx', '../app/PageClient.jsx']) {
    assert.match(read(file), /localStorage\.clear\(\);[\s\S]*?dispatchEvent\(new Event\("aheadterra:auth-changed"\)\)/)
  }
})

test('both inline editors subscribe to auth changes', () => {
  for (const file of ['../app/components/UniversalInlineEditor.jsx', '../app/print/PrintInlineEditor.jsx']) {
    assert.match(read(file), /watchEditorAuth\(window, setAuthorized\)/)
  }
})

test('editors recheck after login, require useradmin and respond to logout', async () => {
  const browser = new EventTarget()
  let token = ''
  browser.localStorage = { getItem: () => token }
  const states = []
  const calls = []
  let role = 'useradmin'
  const stop = watchEditorAuth(browser, (authorized) => states.push(authorized), async (url, options) => {
    calls.push({ url, options })
    return { ok: true, status: 200, json: async () => ({ authenticated: true, role }) }
  })
  assert.deepEqual(states, [false])
  token = 'jwt'
  browser.dispatchEvent(new Event('aheadterra:auth-changed'))
  await new Promise(setImmediate)
  assert.equal(calls[0].url, '/api/website-content/session')
  assert.equal(calls[0].options.headers.Authorization, 'Bearer jwt')
  assert.equal(states.at(-1), true)
  role = 'usernormal'
  browser.dispatchEvent(new Event('focus'))
  await new Promise(setImmediate)
  assert.equal(states.at(-1), false)
  token = ''
  browser.dispatchEvent(new Event('aheadterra:auth-changed'))
  assert.equal(states.at(-1), false)
  stop()
})

test('stale failed session checks cannot hide a newer authenticated session', async () => {
  const browser = new EventTarget()
  let token = 'old'
  browser.localStorage = { getItem: () => token }
  let resolveOld
  const states = []
  const stop = watchEditorAuth(browser, (authorized) => states.push(authorized), (_url, options) => {
    if (options.headers.Authorization === 'Bearer old') return new Promise((resolve) => { resolveOld = resolve })
    return Promise.resolve({ ok: true, status: 200, json: async () => ({ authenticated: true, role: 'useradmin' }) })
  })
  token = 'new'
  browser.dispatchEvent(new Event('aheadterra:auth-changed'))
  await new Promise(setImmediate)
  resolveOld({ ok: false, status: 401, json: async () => ({ authenticated: false }) })
  await new Promise(setImmediate)
  assert.deepEqual(states, [true])
  stop()
})

test('a failed CMS session check does not delete the login token', async () => {
  const browser = new EventTarget()
  const token = 'jwt'
  browser.localStorage = { getItem: () => token }
  const states = []
  const stop = watchEditorAuth(browser, (authorized) => states.push(authorized), async () => ({
    ok: false, status: 401, json: async () => ({ authenticated: false, reason: 'cms_auth_failed' }),
  }))
  await new Promise(setImmediate)
  assert.deepEqual(states, [false])
  assert.equal(browser.localStorage.getItem('token'), token)
  stop()
})

test('Print Store uses the universal editor without a duplicate Print launcher', () => {
  const source = read('../app/print/page.js')
  assert.match(source, /<PrintStoreClient[^>]*\/?>/) 
  assert.doesNotMatch(source, /<PrintInlineEditor\b/)
  assert.match(read('../app/layout.js'), /<UniversalInlineEditor \/>/)
})

test('PrintInlineEditor only exposes Edit Page to authenticated useradmin users', () => {
  const source = read('../app/print/PrintInlineEditor.jsx')
  assert.match(read('../lib/editorAuth.js'), /payload\?\.authenticated === true && payload\?\.role === 'useradmin'/)
  assert.match(source, />Edit Page<\/button>/)
  assert.match(source, /if \(!authorized\) return null/)
})
