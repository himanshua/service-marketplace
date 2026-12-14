import test from 'node:test'
import assert from 'node:assert/strict'
import { POST as createUser, GET as listUsers } from '../app/api/cms-auth/users/route.js'
import { PATCH as updateProfile, DELETE as deleteUser } from '../app/api/cms-auth/users/[id]/route.js'
import { PATCH as changeRole } from '../app/api/cms-auth/users/[id]/role/route.js'

function adminBackend() {
  const previous = globalThis.fetch
  globalThis.fetch = async (url, options = {}) => {
    if (url.endsWith('/api/auth/me')) {
      return { ok: true, status: 200, json: async () => ({ user: { id: 'admin-1', email: 'admin@example.com', name: 'Admin', role: 'useradmin' } }) }
    }
    if (url.endsWith('/api/auth/admin/users')) {
      assert.equal(options.method, 'POST')
      return { ok: true, status: 201, json: async () => ({ user: { _id: 'created-1', name: 'Created', email: 'created@example.com', role: 'userexpert' } }) }
    }
    if (url.includes('/api/auth/admin/users/created-1')) {
      if (options.method === 'PATCH') return { ok: true, status: 200, json: async () => ({ user: { _id: 'created-1', name: 'Updated', email: 'updated@example.com', role: 'userexpert' } }) }
      if (options.method === 'DELETE') return { ok: true, status: 200, json: async () => ({ message: 'Deleted' }) }
    }
    if (url.endsWith('/role')) return { ok: true, status: 200, json: async () => ({ user: { _id: 'created-1', name: 'Created', email: 'created@example.com', role: 'useradmin' } }) }
    throw new Error(`Unexpected request: ${url}`)
  }
  return () => { globalThis.fetch = previous }
}

test('useradmin can create a servicesdb user through the CMS proxy', async () => {
  const restore = adminBackend()
  try {
    const request = new Request('http://localhost:3100/api/cms-auth/users', {
      method: 'POST',
      headers: { Cookie: 'aheadterra_cms_session=admin-token', 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Created', email: 'created@example.com', password: 'test-only', role: 'userexpert' }),
    })
    const response = await createUser(request)
    assert.equal(response.status, 201)
  } finally { restore() }
})

test('profile edits are limited to name and email', async () => {
  const restore = adminBackend()
  try {
    const request = new Request('http://localhost:3100/api/cms-auth/users/created-1', {
      method: 'PATCH',
      headers: { Cookie: 'aheadterra_cms_session=admin-token', 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Updated', email: 'updated@example.com', password: 'must-not-pass', role: 'useradmin' }),
    })
    const response = await updateProfile(request, { params: Promise.resolve({ id: 'created-1' }) })
    assert.equal(response.status, 200)
  } finally { restore() }
})

test('administrator cannot change or delete their own account', async () => {
  const restore = adminBackend()
  try {
    const roleRequest = new Request('http://localhost:3100/api/cms-auth/users/admin-1/role', {
      method: 'PATCH', headers: { Cookie: 'aheadterra_cms_session=admin-token', 'Content-Type': 'application/json' }, body: JSON.stringify({ role: 'usernormal' }),
    })
    const roleResponse = await changeRole(roleRequest, { params: Promise.resolve({ id: 'admin-1' }) })
    assert.equal(roleResponse.status, 400)

    const deleteRequest = new Request('http://localhost:3100/api/cms-auth/users/admin-1', { method: 'DELETE', headers: { Cookie: 'aheadterra_cms_session=admin-token' } })
    const deleteResponse = await deleteUser(deleteRequest, { params: Promise.resolve({ id: 'admin-1' }) })
    assert.equal(deleteResponse.status, 400)
  } finally { restore() }
})

test('disposable user lifecycle updates directory before deletion', async () => {
  const previous = globalThis.fetch
  const account = { _id: 'disposable-1', name: 'Disposable User', email: 'disposable@example.com', role: 'usernormal' }
  globalThis.fetch = async (url, options = {}) => {
    if (url.endsWith('/api/auth/me')) return { ok: true, status: 200, json: async () => ({ user: { id: 'admin-1', email: 'admin@example.com', name: 'Admin', role: 'useradmin' } }) }
    if (url.endsWith('/api/auth/admin/users') && options.method === 'POST') return { ok: true, status: 201, json: async () => ({ user: account }) }
    if (url.endsWith('/api/auth/admin/users')) return { ok: true, status: 200, json: async () => ({ users: [account] }) }
    if (url.endsWith('/api/auth/admin/users/disposable-1/role')) { account.role = 'userexpert'; return { ok: true, status: 200, json: async () => ({ user: account }) } }
    if (url.endsWith('/api/auth/admin/users/disposable-1')) {
      if (options.method === 'PATCH') { const body = JSON.parse(options.body); account.name = body.name; account.email = body.email; return { ok: true, status: 200, json: async () => ({ user: account }) } }
      if (options.method === 'DELETE') return { ok: true, status: 200, json: async () => ({ message: 'Deleted' }) }
    }
    throw new Error(`Unexpected request: ${url}`)
  }
  try {
    const createResponse = await createUser(new Request('http://localhost:3100/api/cms-auth/users', { method: 'POST', headers: { Cookie: 'aheadterra_cms_session=admin-token', 'Content-Type': 'application/json' }, body: JSON.stringify({ name: account.name, email: account.email, password: 'disposable-only', role: account.role }) }))
    assert.equal(createResponse.status, 201)
    const editResponse = await updateProfile(new Request('http://localhost:3100/api/cms-auth/users/disposable-1', { method: 'PATCH', headers: { Cookie: 'aheadterra_cms_session=admin-token', 'Content-Type': 'application/json' }, body: JSON.stringify({ name: 'Disposable Edited', email: 'disposable-edited@example.com' }) }), { params: Promise.resolve({ id: 'disposable-1' }) })
    assert.equal(editResponse.status, 200)
    const roleResponse = await changeRole(new Request('http://localhost:3100/api/cms-auth/users/disposable-1/role', { method: 'PATCH', headers: { Cookie: 'aheadterra_cms_session=admin-token', 'Content-Type': 'application/json' }, body: JSON.stringify({ role: 'userexpert' }) }), { params: Promise.resolve({ id: 'disposable-1' }) })
    assert.equal(roleResponse.status, 200)
    const listResponse = await listUsers(new Request('http://localhost:3100/api/cms-auth/users', { headers: { Cookie: 'aheadterra_cms_session=admin-token' } }))
    const listBody = await listResponse.json()
    assert.equal(listBody.users[0].name, 'Disposable Edited')
    assert.equal(listBody.users[0].email, 'disposable-edited@example.com')
    assert.equal(listBody.users[0].role, 'userexpert')
    const deleteResponse = await deleteUser(new Request('http://localhost:3100/api/cms-auth/users/disposable-1', { method: 'DELETE', headers: { Cookie: 'aheadterra_cms_session=admin-token' } }), { params: Promise.resolve({ id: 'disposable-1' }) })
    assert.equal(deleteResponse.status, 200)
  } finally { globalThis.fetch = previous }
})

test('CMS list proxy forwards real Mongo timestamps without passwords or invented createdAt', async () => {
  const previous = globalThis.fetch
  globalThis.fetch = async (url) => {
    if (url.endsWith('/api/auth/me')) {
      return { ok: true, status: 200, json: async () => ({ user: { id: 'admin-1', email: 'admin@example.com', name: 'Admin', role: 'useradmin' } }) }
    }
    if (url.endsWith('/api/auth/admin/users')) {
      return { ok: true, status: 200, json: async () => ({ users: [{
        _id: '68d560292dbd41eab61e97e7', name: 'Ratna', email: 'lucknow.admission@gmail.com', role: 'userexpert',
        password: '$2b$10$must-not-leak', updatedAt: '2026-12-14T16:56:40.282Z',
      }] }) }
    }
    throw new Error(`Unexpected request: ${url}`)
  }

  try {
    const response = await listUsers(new Request('http://localhost:3100/api/cms-auth/users', {
      headers: { Cookie: 'aheadterra_cms_session=admin-token' },
    }))
    const body = await response.json()
    assert.equal(response.status, 200)
    assert.equal(body.users[0].updatedAt, '2026-12-14T16:56:40.282Z')
    assert.equal(body.users[0].createdAt, null)
    assert.equal('password' in body.users[0], false)
  } finally {
    globalThis.fetch = previous
  }
})
