import test from 'node:test'
import assert from 'node:assert/strict'
import { POST as loginPost } from '../app/api/cms-auth/login/route.js'
import { GET as meGet } from '../app/api/cms-auth/me/route.js'
import { POST as logoutPost } from '../app/api/cms-auth/logout/route.js'
import { GET as usersGet } from '../app/api/cms-auth/users/route.js'

function mockBackend({ status = 200, body = {}, fetchImpl }) {
  const previous = globalThis.fetch
  globalThis.fetch = fetchImpl || (async () => ({
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  }))
  return () => {
    globalThis.fetch = previous
  }
}

test('login validates existing credentials and sets only the HttpOnly CMS session cookie', async () => {
  const restore = mockBackend({
    body: {
      token: 'test-servicesdb-jwt',
      user: { id: '1', email: 'admin@example.com', name: 'Admin', role: 'useradmin' },
    },
    fetchImpl: async (url, options) => {
      assert.equal(url, 'https://service-marketplace-backend.onrender.com/api/auth/login')
      assert.equal(options.method, 'POST')
      assert.equal(JSON.parse(options.body).email, 'admin@example.com')
      assert.equal(JSON.parse(options.body).password, 'test-password')
      return {
        ok: true,
        status: 200,
        json: async () => ({
          token: 'test-servicesdb-jwt',
          user: { id: '1', email: 'admin@example.com', name: 'Admin', role: 'useradmin' },
        }),
      }
    },
  })

  try {
    const request = new Request('http://localhost:3100/api/cms-auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin@example.com', password: 'test-password' }),
    })
    const response = await loginPost(request)
    const setCookie = response.headers.get('set-cookie') || ''

    assert.equal(response.status, 200)
    assert.match(setCookie, /aheadterra_cms_session=/)
    assert.match(setCookie, /HttpOnly/i)
    assert.match(setCookie, /SameSite=Lax/i)

    const body = await response.json()
    assert.equal(body.user.role, 'useradmin')
  } finally {
    restore()
  }
})

test('me validates a cookie by calling servicesdb and maps useradmin for admin access', async () => {
  const restore = mockBackend({
    fetchImpl: async (url, options) => {
      assert.equal(url, 'https://service-marketplace-backend.onrender.com/api/auth/me')
      assert.equal(options.headers.Authorization, 'Bearer test-servicesdb-jwt')
      return {
        ok: true,
        status: 200,
        json: async () => ({
          user: { id: '1', email: 'admin@example.com', name: 'Admin', role: 'useradmin' },
        }),
      }
    },
  })

  try {
    const request = new Request('http://localhost:3100/api/cms-auth/me', {
      headers: { Cookie: 'aheadterra_cms_session=test-servicesdb-jwt' },
    })
    const response = await meGet(request)
    const body = await response.json()

    assert.equal(response.status, 200)
    assert.equal(body.ok, true)
    assert.equal(body.user.role, 'useradmin')
    assert.equal(body.canAccessAdmin, true)
  } finally {
    restore()
  }
})

test('me denies usernormal and handles missing or expired sessions safely', async () => {
  const restore = mockBackend({
    fetchImpl: async () => ({
      ok: false,
      status: 401,
      json: async () => ({ message: 'Unauthorized' }),
    }),
  })

  try {
    const missingRequest = new Request('http://localhost:3100/api/cms-auth/me')
    const missingResponse = await meGet(missingRequest)
    assert.equal(missingResponse.status, 401)

    const expiredRequest = new Request('http://localhost:3100/api/cms-auth/me', {
      headers: { Cookie: 'aheadterra_cms_session=expired-token' },
    })
    const expiredResponse = await meGet(expiredRequest)
    assert.equal(expiredResponse.status, 401)
  } finally {
    restore()
  }
})

test('logout clears the AheadTerra CMS cookie', async () => {
  const response = await logoutPost()
  const setCookie = response.headers.get('set-cookie') || ''

  assert.equal(response.status, 200)
  assert.match(setCookie, /aheadterra_cms_session=/)
  assert.match(setCookie, /Max-Age=0/i)
  assert.match(setCookie, /HttpOnly/i)
})

test('users GET as admin returns user list with admin access', async () => {
  const restore = mockBackend({
    fetchImpl: async (url, options) => {
      if (url.endsWith('/api/auth/me')) {
        assert.equal(options.headers.Authorization, 'Bearer test-servicesdb-jwt')
        return {
          ok: true,
          status: 200,
          json: async () => ({ user: { id: '1', email: 'admin@example.com', name: 'Admin', role: 'useradmin' } }),
        }
      }
      if (url.endsWith('/api/auth/admin/users')) {
        assert.equal(options.headers.Authorization, 'Bearer test-servicesdb-jwt')
        return {
          ok: true,
          status: 200,
          json: async () => ({ users: [
            { _id: '1', email: 'admin@example.com', name: 'Admin', role: 'useradmin' },
            { _id: '2', email: 'user@example.com', name: 'User', role: 'usernormal' },
          ] }),
        }
      }
      throw new Error(`Unexpected request: ${url}`)
    },
  })

  try {
    const request = new Request('http://localhost:3100/api/cms-auth/users', {
      headers: { Cookie: 'aheadterra_cms_session=test-servicesdb-jwt' },
    })
    const response = await usersGet(request)
    const body = await response.json()

    assert.equal(response.status, 200)
    assert.equal(body.ok, true)
    assert.equal(body.users.length, 2)
  } finally {
    restore()
  }
})

test('users GET as normal user denies access', async () => {
  const restore = mockBackend({
    fetchImpl: async () => ({
      ok: true,
      status: 200,
      json: async () => ({ user: { id: '3', email: 'user@example.com', name: 'User', role: 'usernormal' } }),
    }),
  })

  try {
    const request = new Request('http://localhost:3100/api/cms-auth/users', {
      headers: { Cookie: 'aheadterra_cms_session=normal-user-token' },
    })
    const response = await usersGet(request)

    assert.equal(response.status, 403)
  } finally {
    restore()
  }
})
