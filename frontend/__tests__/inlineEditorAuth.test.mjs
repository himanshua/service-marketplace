import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { watchEditorAuth, watchEditorSession } from '../lib/editorAuth.js'

function read(relativePath) {
  return fs.readFileSync(new URL(relativePath, import.meta.url), 'utf8')
}

test('login dispatches same-tab auth change after storing the JWT', () => {
  const source = read('../app/login/LoginClient.jsx')
  assert.match(source, /storeBrowserAheadTerraJwt\(window, data\.token\)/)
})

test('Google session sync dispatches auth change after storing the JWT', () => {
  const source = read('../app/SessionSyncProvider.js')
  assert.match(source, /storeBrowserAheadTerraJwt\(window, data\.token\)/)
})

test('logout paths notify the editors after clearing the session', () => {
  for (const file of ['../app/components/NavBar.js', '../app/profile/ProfileClient.jsx', '../app/PageClient.jsx']) {
    assert.match(read(file), /clearBrowserAheadTerraAuth\(window\)/)
  }
})

test('transient auth failures preserve the JWT and definitive failures invalidate it', () => {
  for (const file of ['../app/PageClient.jsx', '../app/profile/ProfileClient.jsx']) {
    const source = read(file)
    assert.match(source, /isDefinitiveAuthFailure/)
  }
  assert.doesNotMatch(read('../app/PageClient.jsx'), /localStorage\.removeItem\("token"\)/)
})

test('generic and Print editors subscribe to auth changes with their existing role boundaries', () => {
  assert.match(read('../app/components/UniversalInlineEditor.jsx'), /watchEditorSession\(window, \(session\) =>/)
  assert.match(read('../app/print/PrintInlineEditor.jsx'), /watchEditorAuth\(window, setAuthorized\)/)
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
  assert.match(read('../lib/editorAuth.js'), /session\?\.role === 'useradmin'/)
  assert.match(source, />Edit Page<\/button>/)
  assert.match(source, /if \(!authorized\) return null/)
})

test('generic WebsiteContent editor accepts experts for private drafts and rejects them for Print product publishing', async () => {
  const browser = new EventTarget()
  let token = 'expert-token'
  browser.localStorage = { getItem: () => token }
  const states = []
  const stop = watchEditorSession(browser, (session) => states.push(session), async () => ({
    ok: true,
    status: 200,
    json: async () => ({ authenticated: true, role: 'userexpert', user: { id: 'expert-1', email: 'expert@example.test' } }),
  }))
  await new Promise(setImmediate)
  assert.equal(states.at(-1).role, 'userexpert')
  assert.equal(states.at(-1).user.id, 'expert-1')
  token = ''
  browser.dispatchEvent(new Event('aheadterra:auth-changed'))
  assert.equal(states.at(-1), null)
  stop()
  const generic = read('../app/components/UniversalInlineEditor.jsx')
  assert.match(generic, /\/api\/website-content\/drafts/)
  assert.match(generic, /editorSession\?\.role !== "useradmin"/)
  assert.doesNotMatch(generic, /method: id \? "PATCH" : "POST"/)
})
