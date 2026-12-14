import test from 'node:test'
import assert from 'node:assert/strict'
import {
  APPROVED_MEDIA_PREFIXES,
  canDeleteMediaObject,
  getFailedUploadCandidateKeys,
  getValidMediaKeys,
  reconcileOrphanMedia,
  acquireReconciliationLock,
  releaseReconciliationLock,
  renewReconciliationLock,
  getActivePendingUploadKeys,
} from '../lib/mediaCleanup.js'

test('failed-save cleanup only targets absent approved-prefix objects', () => {
  const validKeys = new Set(['aheadterra/media/public/photo.jpg'])
  const receipt = { storageKeys: ['aheadterra/media/public/photo.jpg', 'aheadterra/media/private/failed.pdf'] }

  assert.deepEqual(getFailedUploadCandidateKeys({
    receipt,
    pendingKey: 'another/outside.txt',
    validKeys,
  }), ['aheadterra/media/private/failed.pdf'])

  assert.deepEqual(getFailedUploadCandidateKeys({
    receipt: { storageKeys: ['aheadterra/media/public/photo.jpg'] },
    pendingKey: null,
    validKeys,
  }), [])
})

test('valid public and private document objects are protected', () => {
  const validKeys = getValidMediaKeys({
    'public-media': [{ filename: 'hero.jpg', prefix: 'travel', sizes: { thumbnail: { filename: 'hero-thumbnail.jpg' } } }],
    'private-media': [{ filename: 'invoice.pdf', _objectKey: 'abc', prefix: 'documents', sizes: {} }],
  })

  assert.equal(validKeys.has('aheadterra/media/public/travel/hero.jpg'), true)
  assert.equal(validKeys.has('aheadterra/media/public/travel/hero-thumbnail.jpg'), true)
  assert.equal(validKeys.has('aheadterra/media/private/documents/abc/invoice.pdf'), true)
  assert.equal(canDeleteMediaObject({ storageKey: 'aheadterra/media/public/travel/hero.jpg', validKeys }), false)
  assert.equal(canDeleteMediaObject({ storageKey: 'aheadterra/media/public/travel/orphan.jpg', validKeys }), true)
})

test('abandoned uploads are detected but never automatically deleted in dry-run mode', async () => {
  const validKeys = new Set(['aheadterra/media/public/valid.jpg'])
  const payload = {
    find: async ({ collection }) => {
      if (collection === 'public-media') return { docs: [{ filename: 'valid.jpg', prefix: '' }] }
      if (collection === 'private-media') return { docs: [] }
      if (collection === 'media-upload-receipts') return { docs: [{
        uploadId: 'old-upload',
        status: 'pending',
        expiresAt: '2020-01-01T00:00:00.000Z',
        storageKeys: ['aheadterra/media/public/abandoned.jpg'],
      }] }
      return { docs: [] }
    },
  }
  const deletedKeys = []
  const r2Client = {
    send: async (command) => {
      if (command.constructor?.name === 'ListObjectsV2Command') {
        return { Contents: [
          { Key: 'aheadterra/media/public/valid.jpg' },
          { Key: 'aheadterra/media/public/abandoned.jpg' },
          { Key: 'another-bucket/private.txt' },
        ], IsTruncated: false }
      }
      deletedKeys.push(command.input?.Key)
      return {}
    },
  }

  const report = await reconcileOrphanMedia({
    payload,
    r2Client,
    bucket: 'aheadterra-media',
    dryRun: true,
    now: new Date('2026-12-15T00:00:00.000Z'),
  })

  assert.deepEqual(deletedKeys, [])
  assert.equal(report.deleted, 0)
  assert.equal(report.orphanCandidates.includes('aheadterra/media/public/abandoned.jpg'), true)
  assert.equal(report.orphanCandidates.includes('another-bucket/private.txt'), false)
  assert.ok(APPROVED_MEDIA_PREFIXES.includes('aheadterra/media/public/'))
  assert.ok(APPROVED_MEDIA_PREFIXES.includes('aheadterra/media/private/'))
})

test('execute reconciliation deletes only expired pending approved-prefix keys', async () => {
  let locked = false
  const model = {
    findOneAndUpdate: async (filter) => filter.ownerId ? { ownerId: filter.ownerId } : null,
  }
  const payload = {
    db: { collections: { 'media-reconciliation-locks': model } },
    create: async () => {
      if (locked) throw new Error('duplicate')
      locked = true
      return { id: 'lock' }
    },
    find: async ({ collection }) => {
      if (collection === 'public-media') return { docs: [{ filename: 'valid.jpg', prefix: '' }] }
      if (collection === 'private-media') return { docs: [] }
      if (collection === 'media-upload-receipts') return { docs: [{
        status: 'failed',
        expiresAt: '2020-01-01T00:00:00.000Z',
        storageKeys: ['aheadterra/media/private/abandoned.pdf', 'other/prefix/file.pdf'],
      }] }
      return { docs: [] }
    },
  }
  const deletedKeys = []
  const r2Client = {
    send: async (command) => {
      if ('Prefix' in (command.input || {})) {
        const prefix = command.input.Prefix
        return prefix.includes('/public/')
          ? { Contents: [{ Key: 'aheadterra/media/public/valid.jpg' }], IsTruncated: false }
          : { Contents: [{ Key: 'aheadterra/media/private/abandoned.pdf' }], IsTruncated: false }
      }
      deletedKeys.push(command.input?.Key)
      return {}
    },
  }

  const report = await reconcileOrphanMedia({ payload, r2Client, bucket: 'aheadterra-media', dryRun: false })

  assert.deepEqual(deletedKeys, ['aheadterra/media/private/abandoned.pdf'])
  assert.equal(report.deleted, 1)
})

test('only one execute reconciliation lease can be acquired', async () => {
  let locked = false
  const model = { findOneAndUpdate: async () => null }
  const payload = {
    db: { collections: { 'media-reconciliation-locks': model } },
    create: async () => {
      if (locked) throw Object.assign(new Error('duplicate key'), { code: 11000 })
      locked = true
      return { id: 'lock' }
    },
  }

  const first = await acquireReconciliationLock({ payload, now: new Date('2026-12-15T00:00:00Z') })
  const second = await acquireReconciliationLock({ payload, now: new Date('2026-12-15T00:00:01Z') })

  assert.ok(first?.ownerId)
  assert.equal(second, null)
})

test('expired reconciliation lease is atomically recovered', async () => {
  const model = {
    findOneAndUpdate: async (filter) => {
      assert.equal(filter.lockKey, 'media-r2-reconciliation')
      return { lockKey: 'media-r2-reconciliation', ownerId: 'new-owner' }
    },
  }
  const payload = {
    db: { collections: { 'media-reconciliation-locks': model } },
    create: async () => { throw new Error('duplicate') },
  }

  const lease = await acquireReconciliationLock({ payload, now: new Date('2026-12-15T00:00:00Z') })
  assert.ok(lease?.ownerId)
})

test('active pending uploads protect objects and locks can renew/release', async () => {
  const model = {
    findOneAndUpdate: async (filter) => ({ lockKey: 'media-r2-reconciliation', ownerId: filter.ownerId || 'owner' }),
  }
  const payload = { db: { collections: { 'media-reconciliation-locks': model } } }

  const active = getActivePendingUploadKeys([{
    status: 'pending',
    expiresAt: '2026-12-15T01:00:00Z',
    storageKeys: ['aheadterra/media/public/active.jpg'],
  }], new Date('2026-12-15T00:00:00Z'))

  assert.equal(active.has('aheadterra/media/public/active.jpg'), true)
  assert.equal(await renewReconciliationLock({ payload, ownerId: 'owner', now: new Date('2026-12-15T00:00:00Z') }), true)
  assert.equal(await releaseReconciliationLock({ payload, ownerId: 'owner' }), true)
})

test('Payload is rechecked before deletion and an active race is protected', async () => {
  let publicFindCount = 0
  let locked = false
  const model = {
    findOneAndUpdate: async (filter) => {
      if (filter.ownerId) return { ownerId: filter.ownerId }
      return null
    },
  }
  const payload = {
    db: { collections: { 'media-reconciliation-locks': model } },
    create: async () => {
      if (locked) throw new Error('duplicate')
      locked = true
      return { id: 'lock' }
    },
    find: async ({ collection }) => {
      if (collection === 'public-media') {
        publicFindCount += 1
        return { docs: publicFindCount > 1 ? [{ filename: 'race.jpg', prefix: '' }] : [] }
      }
      if (collection === 'private-media') return { docs: [] }
      if (collection === 'media-upload-receipts') return { docs: [{
        status: 'failed',
        expiresAt: '2020-01-01T00:00:00.000Z',
        storageKeys: ['aheadterra/media/public/race.jpg'],
      }] }
      return { docs: [] }
    },
  }
  const deletedKeys = []
  const r2Client = {
    send: async (command) => {
      if ('Prefix' in (command.input || {})) {
        return { Contents: [{ Key: 'aheadterra/media/public/race.jpg' }], IsTruncated: false }
      }
      deletedKeys.push(command.input?.Key)
      return {}
    },
  }

  const report = await reconcileOrphanMedia({ payload, r2Client, bucket: 'aheadterra-media', dryRun: false })

  assert.equal(publicFindCount >= 2, true)
  assert.deepEqual(deletedKeys, [])
  assert.equal(report.deleted, 0)
})
