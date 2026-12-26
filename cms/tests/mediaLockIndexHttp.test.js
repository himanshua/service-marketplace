import test from 'node:test'
import assert from 'node:assert/strict'
import { handleMediaLockIndexRequest } from '../lib/mediaLockIndexHttp.js'

const USERADMIN = { id: 'admin-1', email: 'admin@aheadterra.com', role: 'useradmin', name: 'Admin' }
const NOW = Date.parse('2026-12-26T12:00:00.000Z')

function authFetch(user = USERADMIN) {
  return async () => new Response(JSON.stringify(user ? { user } : {}), {
    status: user ? 200 : 401,
    headers: { 'Content-Type': 'application/json' },
  })
}

function createFixture({
  duplicateGroups = [],
  initialIndex = null,
  createIndexImpl,
  executeDelay,
} = {}) {
  const records = new Map()
  let indexList = initialIndex
    ? [{ ...initialIndex }]
    : [{ name: '_id_', key: { _id: 1 }, unique: true }]
  let indexCreates = 0
  let indexVisible = Boolean(initialIndex)
  const collection = {
    aggregate: () => ({
      toArray: async () => duplicateGroups.length ? [{ count: duplicateGroups.length }] : [],
    }),
    indexes: async () => indexList,
    createIndex: async (key, options) => {
      indexCreates += 1
      if (executeDelay) await executeDelay()
      if (createIndexImpl) return createIndexImpl({ collection, key, options })
      indexList = [...indexList, { name: options.name, key, unique: options.unique }]
      indexVisible = true
      return options.name
    },
    insertOne: async (record) => {
      if (records.has(String(record._id))) {
        throw Object.assign(new Error('E11000 duplicate key'), { code: 11000 })
      }
      records.set(String(record._id), { ...record })
      return { insertedId: record._id }
    },
    findOne: async (query) => {
      const id = String(query?._id || '')
      const value = records.get(id)
      return value ? { ...value } : null
    },
    findOneAndUpdate: async (query, update) => {
      const record = records.get(String(query?._id || ''))
      if (!record) return null
      const expiredAt = query?.expiresAt?.$lte
      if (expiredAt && new Date(record.expiresAt).getTime() > expiredAt.getTime()) return null
      if (query?.state && record.state !== query.state) return null
      Object.assign(record, update.$set || {})
      return { ...record }
    },
    updateOne: async (query, update) => {
      const record = records.get(String(query?._id || ''))
      if (!record) return { matchedCount: 0 }
      if (query?.state && record.state !== query.state) return { matchedCount: 0 }
      Object.assign(record, update.$set || {})
      return { matchedCount: 1 }
    },
    deleteOne: async (query) => {
      const record = records.get(String(query?._id || ''))
      if (!record) return { deletedCount: 0 }
      if (query?.ownerId && record.ownerId !== query.ownerId) return { deletedCount: 0 }
      records.delete(String(query._id))
      return { deletedCount: 1 }
    },
  }
  const payload = {
    db: {
      collections: {
        'media-reconciliation-locks': { collection },
      },
    },
  }
  return {
    collection,
    payload,
    records,
    get indexCreates() { return indexCreates },
    get indexVisible() { return indexVisible },
    setIndex(index) {
      indexList = [indexList[0], index]
      indexVisible = true
    },
  }
}

function request(body) {
  return new Request('https://cms.test/api/cms-auth/media-lock-index', {
    method: 'POST',
    headers: { Authorization: 'Bearer token', 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
}

async function invoke(fixture, body, options = {}) {
  return handleMediaLockIndexRequest(request(body), {
    getPayload: async () => fixture.payload,
    env: { ...options.env, PAYLOAD_SECRET: 'test-secret' },
    now: options.now ?? NOW,
  })
}

async function preview(fixture) {
  const response = await invoke(fixture, { action: 'preview' })
  return { response, body: await response.json() }
}

test('media lock index preview requires authentication and useradmin', async () => {
  const originalFetch = global.fetch
  try {
    const fixture = createFixture()
    global.fetch = authFetch(null)
    const unauth = await invoke(fixture, { action: 'preview' })
    assert.equal(unauth.status, 403)

    global.fetch = authFetch({ ...USERADMIN, role: 'userexpert' })
    const expert = await invoke(fixture, { action: 'preview' })
    assert.equal(expert.status, 403)
  } finally {
    global.fetch = originalFetch
  }
})

test('preview is sanitized, detects duplicates, and only issues approval when execution is possible', async () => {
  const originalFetch = global.fetch
  global.fetch = authFetch()
  try {
    const fixture = createFixture({ duplicateGroups: [{ duplicate: true }] })
    const { response, body } = await preview(fixture)
    assert.equal(response.status, 409)
    assert.equal(body.reason, 'duplicate_lock_keys_detected')
    assert.equal(body.preview.duplicateGroupCount, 1)
    assert.equal(body.approval, undefined)
    assert.equal(JSON.stringify(body).includes('mongodb://'), false)
    assert.equal(JSON.stringify(body).includes('_id'), false)
  } finally {
    global.fetch = originalFetch
  }
})

test('approval token rejects invalid and expired values', async () => {
  const originalFetch = global.fetch
  global.fetch = authFetch()
  try {
    const fixture = createFixture()
    const approved = await preview(fixture)
    assert.equal(approved.response.status, 200)
    const invalid = await invoke(fixture, {
      action: 'execute',
      confirmed: true,
      confirmationText: 'CREATE UNIQUE lockKey_1',
      approvalToken: 'invalid',
    })
    assert.equal(invalid.status, 403)
    const expired = await invoke(fixture, {
      action: 'execute',
      confirmed: true,
      confirmationText: 'CREATE UNIQUE lockKey_1',
      approvalToken: approved.body.approval.token,
    }, { now: NOW + 5 * 60 * 1000 + 1 })
    assert.equal(expired.status, 409)
    assert.equal((await expired.json()).reason, 'approval_expired')
  } finally {
    global.fetch = originalFetch
  }
})

test('one-time token replay is blocked after successful execution', async () => {
  const originalFetch = global.fetch
  global.fetch = authFetch()
  try {
    const fixture = createFixture()
    const approved = await preview(fixture)
    const execute = {
      action: 'execute',
      confirmed: true,
      confirmationText: 'CREATE UNIQUE lockKey_1',
      approvalToken: approved.body.approval.token,
    }
    const first = await invoke(fixture, execute)
    assert.equal(first.status, 200)
    assert.equal((await first.json()).created, true)
    const replay = await invoke(fixture, execute)
    assert.equal(replay.status, 200)
    assert.equal((await replay.json()).reason, 'already_completed')
    assert.equal(fixture.indexCreates, 1)
  } finally {
    global.fetch = originalFetch
  }
})

test('different valid approvals cannot execute concurrently', async () => {
  const originalFetch = global.fetch
  global.fetch = authFetch()
  try {
    let release
    const gate = new Promise((resolve) => { release = resolve })
    const fixture = createFixture({ executeDelay: () => gate })
    const firstApproval = await preview(fixture)
    const secondApproval = await preview(fixture)
    const first = invoke(fixture, {
      action: 'execute',
      confirmed: true,
      confirmationText: 'CREATE UNIQUE lockKey_1',
      approvalToken: firstApproval.body.approval.token,
    })
    await new Promise((resolve) => setTimeout(resolve, 10))
    const second = await invoke(fixture, {
      action: 'execute',
      confirmed: true,
      confirmationText: 'CREATE UNIQUE lockKey_1',
      approvalToken: secondApproval.body.approval.token,
    })
    assert.equal(second.status, 409)
    assert.equal((await second.json()).reason, 'media_lock_operation_in_progress')
    release()
    assert.equal((await first).status, 200)
  } finally {
    global.fetch = originalFetch
  }
})

test('execution rechecks fingerprint and refuses changed duplicate/index state', async () => {
  const originalFetch = global.fetch
  global.fetch = authFetch()
  try {
    let calls = 0
    const fixture = createFixture()
    const originalAggregate = fixture.collection.aggregate
    fixture.collection.aggregate = () => ({
      toArray: async () => (++calls > 1 ? [{ count: 1 }] : originalAggregate().toArray()),
    })
    const approved = await preview(fixture)
    const response = await invoke(fixture, {
      action: 'execute',
      confirmed: true,
      confirmationText: 'CREATE UNIQUE lockKey_1',
      approvalToken: approved.body.approval.token,
    })
    assert.equal(response.status, 409)
    assert.equal((await response.json()).reason, 'approval_mismatch')
    assert.equal(fixture.indexCreates, 0)
  } finally {
    global.fetch = originalFetch
  }
})

test('stale execution receipt and global lock are atomically reclaimed', async () => {
  const originalFetch = global.fetch
  global.fetch = authFetch()
  try {
    const fixture = createFixture()
    const approved = await preview(fixture)
    const firstExecute = {
      action: 'execute',
      confirmed: true,
      confirmationText: 'CREATE UNIQUE lockKey_1',
      approvalToken: approved.body.approval.token,
    }
    let release
    const gate = new Promise((resolve) => { release = resolve })
    const originalCreate = fixture.collection.createIndex
    fixture.collection.createIndex = async (key, options) => {
      await gate
      return originalCreate(key, options)
    }
    const pending = invoke(fixture, firstExecute)
    await new Promise((resolve) => setTimeout(resolve, 5))
    for (const record of fixture.records.values()) {
      if (record.state === 'running') record.expiresAt = new Date(NOW - 1)
    }
    release()
    assert.equal((await pending).status, 200)

    const retry = await invoke(fixture, firstExecute, { now: NOW + 1 })
    assert.equal(retry.status, 200)
    assert.equal(fixture.indexCreates, 1)
  } finally {
    global.fetch = originalFetch
  }
})

test('uncertain createIndex success reconciles the receipt without repeating migration', async () => {
  const originalFetch = global.fetch
  global.fetch = authFetch()
  try {
    let indexes = [{ name: '_id_', key: { _id: 1 }, unique: true }]
    const fixture = createFixture({
      createIndexImpl: async ({ key, options }) => {
        indexes = [...indexes, { name: options.name, key, unique: options.unique }]
        fixture.collection.indexes = async () => indexes
        throw new Error('simulated connection loss after index creation')
      },
    })
    const approved = await preview(fixture)
    const body = {
      action: 'execute',
      confirmed: true,
      confirmationText: 'CREATE UNIQUE lockKey_1',
      approvalToken: approved.body.approval.token,
    }
    const first = await invoke(fixture, body)
    assert.equal(first.status, 200)
    assert.equal((await first.json()).reconciled, true)
    const retry = await invoke(fixture, body)
    assert.equal(retry.status, 200)
    assert.equal(fixture.indexCreates, 1)
  } finally {
    global.fetch = originalFetch
  }
})

test('post-create verification requires exact lockKey_1 unique index', async () => {
  const originalFetch = global.fetch
  global.fetch = authFetch()
  try {
    const fixture = createFixture({
      createIndexImpl: async ({ collection }) => {
        collection.indexes = async () => [
          { name: '_id_', key: { _id: 1 }, unique: true },
          { name: 'lockKey_1', key: { lockKey: 1 }, unique: false },
        ]
        return 'lockKey_1'
      },
    })
    const approved = await preview(fixture)
    const response = await invoke(fixture, {
      action: 'execute',
      confirmed: true,
      confirmationText: 'CREATE UNIQUE lockKey_1',
      approvalToken: approved.body.approval.token,
    })
    assert.equal(response.status, 500)
    assert.equal((await response.json()).reason, 'media_lock_index_not_unique')
    assert.equal(fixture.indexCreates, 1)
  } finally {
    global.fetch = originalFetch
  }
})
