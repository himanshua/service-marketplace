import test from 'node:test'
import assert from 'node:assert/strict'
import {
  authenticateAheadTerraJwt,
  getAheadTerraToken,
  parseCookieHeader,
  canAccessAdmin,
  canCreateDraft,
  canPublish,
  canApprove,
  canUpdateContent,
  canDeleteContent,
  AHEADTERRA_ROLES,
} from '../lib/aheadterraAuth.js'

function mockResponse(status, body) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  }
}

test('extracts Bearer JWT from Authorization header', () => {
  const headers = new Headers({ Authorization: 'Bearer valid.jwt.token' })
  assert.equal(getAheadTerraToken(headers), 'valid.jwt.token')
})

test('extracts JWT from AheadTerra CMS cookie', () => {
  const cookies = parseCookieHeader('aheadterra_cms_session=cookie.jwt.token; other=value')
  assert.equal(cookies.get('aheadterra_cms_session'), 'cookie.jwt.token')
})

test('valid administrator JWT maps and authenticates', async () => {
  const result = await authenticateAheadTerraJwt({
    token: 'valid',
    apiUrl: 'https://service-marketplace-backend.onrender.com',
    fetchImpl: async () => mockResponse(200, { user: { id: '1', email: 'admin@example.com', name: 'Admin', role: 'useradmin' } }),
  })
  assert.equal(result.ok, true)
  assert.equal(result.user.role, AHEADTERRA_ROLES.ADMIN)
  assert.equal(canAccessAdmin(result.user.role), true)
})

test('valid expert JWT maps and authenticates', async () => {
  const result = await authenticateAheadTerraJwt({
    token: 'valid',
    apiUrl: 'https://service-marketplace-backend.onrender.com',
    fetchImpl: async () => mockResponse(200, { user: { id: '2', email: 'expert@example.com', name: 'Expert', role: 'userexpert' } }),
  })
  assert.equal(result.ok, true)
  assert.equal(canAccessAdmin(result.user.role), true)
  assert.equal(canCreateDraft(result.user.role), true)
  assert.equal(canPublish(result.user.role), false)
  assert.equal(canApprove(result.user.role), false)
})

test('usernormal cannot access CMS editing', async () => {
  const result = await authenticateAheadTerraJwt({
    token: 'valid',
    apiUrl: 'https://service-marketplace-backend.onrender.com',
    fetchImpl: async () => mockResponse(200, { user: { id: '3', email: 'user@example.com', name: 'User', role: 'usernormal' } }),
  })
  assert.equal(result.ok, true)
  assert.equal(canAccessAdmin(result.user.role), false)
  assert.equal(canCreateDraft(result.user.role), false)
  assert.equal(canPublish(result.user.role), false)
})

test('missing, invalid and unauthorized tokens fail', async () => {
  const missing = await authenticateAheadTerraJwt({ token: '', apiUrl: 'https://example.com' })
  assert.equal(missing.reason, 'missing_token')

  const invalid = await authenticateAheadTerraJwt({
    token: 'invalid',
    apiUrl: 'https://example.com',
    fetchImpl: async () => mockResponse(401, { message: 'Unauthorized' }),
  })
  assert.equal(invalid.ok, false)
  assert.equal(invalid.reason, 'invalid_or_expired')

  const forbidden = await authenticateAheadTerraJwt({
    token: 'expired',
    apiUrl: 'https://example.com',
    fetchImpl: async () => mockResponse(403, { message: 'Forbidden' }),
  })
  assert.equal(forbidden.ok, false)
  assert.equal(forbidden.reason, 'invalid_or_expired')
})

test('configured API target failure falls back to production auth validation', async () => {
  const calls = []
  const result = await authenticateAheadTerraJwt({
    token: 'valid',
    apiUrl: 'https://wrong.example/api',
    fetchImpl: async (url) => {
      calls.push(url)
      if (url.startsWith('https://wrong.example')) return mockResponse(503, {})
      return mockResponse(200, { user: { id: '1', email: 'admin@example.com', name: 'Admin', role: 'useradmin' } })
    },
  })
  assert.equal(result.ok, true)
  assert.equal(result.user.role, AHEADTERRA_ROLES.ADMIN)
  assert.equal(calls[0], 'https://wrong.example/api/auth/me')
  assert.equal(calls[1], 'https://service-marketplace-backend.onrender.com/api/auth/me')
})

test('experts cannot update or delete published content', () => {
  assert.equal(canUpdateContent(AHEADTERRA_ROLES.EXPERT, 'draft'), true)
  assert.equal(canUpdateContent(AHEADTERRA_ROLES.EXPERT, 'published'), false)
  assert.equal(canDeleteContent(AHEADTERRA_ROLES.EXPERT, 'draft'), true)
  assert.equal(canDeleteContent(AHEADTERRA_ROLES.EXPERT, 'published'), false)
  assert.equal(canUpdateContent(AHEADTERRA_ROLES.ADMIN, 'published'), true)
  assert.equal(canDeleteContent(AHEADTERRA_ROLES.ADMIN, 'published'), true)
})

test('API unavailable and malformed identity fail safely', async () => {
  const unavailable = await authenticateAheadTerraJwt({
    token: 'valid',
    apiUrl: 'https://example.com',
    fetchImpl: async () => mockResponse(503, {}),
  })
  assert.equal(unavailable.ok, false)
  assert.equal(unavailable.reason, 'auth_unavailable')

  const malformed = await authenticateAheadTerraJwt({
    token: 'valid',
    apiUrl: 'https://example.com',
    fetchImpl: async () => mockResponse(200, { user: { email: 'missing-id@example.com', role: 'useradmin' } }),
  })
  assert.equal(malformed.ok, false)
  assert.equal(malformed.reason, 'invalid_identity')
})
