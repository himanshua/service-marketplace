import test from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { MongoMemoryServer } from 'mongodb-memory-server'
import { mongooseAdapter } from '@payloadcms/db-mongodb'
import { buildConfig, getPayload } from 'payload'
import sharp from 'sharp'
import { PublicMedia } from '../collections/PublicMedia.ts'
import { createDirectMediaFilename } from '../lib/directMediaUpload.js'

test('Payload accepts consecutive direct-upload records even when the original filenames collide', async () => {
  const mongo = await MongoMemoryServer.create()
  let payload
  try {
    const config = await buildConfig({
      secret: 'isolated-direct-media-regression-secret',
      db: mongooseAdapter({ url: mongo.getUri() }),
      sharp,
      collections: [PublicMedia],
    })
    payload = await getPayload({ config })
    await payload.db.collections['public-media'].createIndexes()
    const createMedia = (filename, directUploadId) => payload.create({
      collection: 'public-media',
      context: { skipCloudStorage: true },
      data: {
        filename,
        directUploadId,
        altText: 'Upload regression image',
        uploadedById: 'regression-user',
        mimeType: 'image/png',
        filesize: 100,
      },
      overrideAccess: true,
    })

    await createMedia('diwali1.png', randomUUID())
    await assert.rejects(() => createMedia('diwali1.png', randomUUID()), /filename/i)
    const firstId = randomUUID()
    const secondId = randomUUID()
    const first = await createMedia(createDirectMediaFilename('diwali1.png', firstId), firstId)
    const second = await createMedia(createDirectMediaFilename('diwali1.png', secondId), secondId)
    assert.notEqual(first.filename, second.filename)
    assert.notEqual(first.id, second.id)
    const records = await payload.find({ collection: 'public-media', limit: 10, overrideAccess: true })
    assert.equal(records.totalDocs, 3)
  } finally {
    if (payload) await payload.destroy()
    await mongo.stop()
  }
})
