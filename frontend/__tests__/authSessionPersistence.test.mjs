import test from 'node:test'
import assert from 'node:assert/strict'
import { clearBrowserAheadTerraAuth, isDefinitiveAuthFailure, persistBrowserAheadTerraJwt, storeBrowserAheadTerraJwt } from '../lib/cmsEndpoints.js'

function authBrowser() {
  const values = new Map()
  let cookie = ''
  const events = []
  return {
    values,
    events,
    localStorage: {
      setItem(key, value) { values.set(key, value) },
      getItem(key) { return values.get(key) || null },
      removeItem(key) { values.delete(key) },
    },
    location: { protocol: 'https:', hostname: 'realty.aheadterra.com' },
    document: {
      get cookie() { return cookie },
      set cookie(value) { cookie = value.split(';')[0] },
    },
    dispatchEvent(event) { events.push(event.type) },
  }
}

test('login persists local and shared JWT and emits same-tab auth change', () => {
  const browser = authBrowser()
  assert.equal(storeBrowserAheadTerraJwt(browser, 'valid-jwt'), 'valid-jwt')
  assert.equal(browser.localStorage.getItem('token'), 'valid-jwt')
  assert.match(browser.document.cookie, /^aheadterra_editor_jwt=valid-jwt/)
  assert.deepEqual(browser.events, ['aheadterra:auth-changed'])
  browser.localStorage.removeItem('token')
  assert.equal(persistBrowserAheadTerraJwt(browser, 'valid-jwt'), 'valid-jwt')
  assert.match(browser.document.cookie, /^aheadterra_editor_jwt=valid-jwt/)
})

test('logout clears only auth keys, shared cookie and not unrelated application state', () => {
  const browser = authBrowser()
  browser.localStorage.setItem('token', 'valid-jwt')
  browser.localStorage.setItem('role', 'useradmin')
  browser.localStorage.setItem('user', '{"id":"admin"}')
  browser.localStorage.setItem('theme', 'dark')
  persistBrowserAheadTerraJwt(browser, 'valid-jwt')
  clearBrowserAheadTerraAuth(browser)
  assert.equal(browser.localStorage.getItem('token'), null)
  assert.equal(browser.localStorage.getItem('role'), null)
  assert.equal(browser.localStorage.getItem('user'), null)
  assert.equal(browser.localStorage.getItem('theme'), 'dark')
  assert.equal(browser.document.cookie, 'aheadterra_editor_jwt=')
  assert.deepEqual(browser.events, ['aheadterra:auth-changed'])
})

test('only definitive invalid-session statuses authorize credential removal', () => {
  for (const status of [401, 403, 404]) assert.equal(isDefinitiveAuthFailure(status), true)
  for (const status of [0, 408, 429, 500, 502, 503]) assert.equal(isDefinitiveAuthFailure(status), false)
})
