import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import sharp from 'sharp'
import { PublicMedia } from '../collections/PublicMedia.ts'
import { PrivateMedia } from '../collections/PrivateMedia.ts'
import { MediaUploadReceipts } from '../collections/MediaUploadReceipts.ts'
import { s3Storage } from '@payloadcms/storage-s3'

test('storage-s3 is pinned exactly to Payload 3.96.0', () => {
  const packageJson = JSON.parse(fs.readFileSync(path.resolve('package.json'), 'utf8'))
  assert.equal(packageJson.dependencies['@payloadcms/storage-s3'], '3.96.0')
})

test('public and private native media collections use upload and fixed metadata fields', () => {
  for (const collection of [PublicMedia, PrivateMedia]) {
    assert.equal(collection.upload.mimeTypes.includes('image/jpeg'), true)
    assert.equal(collection.upload.mimeTypes.includes('application/pdf'), true)
    assert.ok(collection.fields.find((field) => field.name === 'altText'))
    assert.ok(collection.fields.find((field) => field.name === 'uploadedById'))
    assert.ok(collection.fields.find((field) => field.name === 'siteKey'))
  }
})

test('private media denies normal users and limits expert ownership while public media is readable', () => {
  assert.equal(PublicMedia.access.read({}, {}), true)
  assert.equal(PrivateMedia.access.read({ req: { user: { role: 'usernormal', id: '1' } } }, {}), false)

  const privateExpertRead = PrivateMedia.access.read({ req: { user: { role: 'userexpert', id: 'expert-1' } } }, {})
  assert.deepEqual(privateExpertRead, { uploadedById: { equals: 'expert-1' } })

  const publicExpertUpdate = PublicMedia.access.update({ req: { user: { role: 'userexpert', id: 'expert-1' } } }, {})
  assert.deepEqual(publicExpertUpdate, { uploadedById: { equals: 'expert-1' } })
})

test('shared S3 adapter disables direct uploads and preserves fixed public/private prefixes', () => {
  const config = fs.readFileSync(path.resolve('payload.config.ts'), 'utf8')
  assert.match(config, /clientUploads:\s*false/)
  assert.match(config, /prefix:\s*'aheadterra\/media\/public'/)
  assert.match(config, /prefix:\s*'aheadterra\/media\/private'/)
})

test('public and private upload lifecycle hooks reject invalid server-mediated files', async () => {
  const validImage = await sharp({
    create: { width: 40, height: 30, channels: 3, background: '#ffffff' },
  }).jpeg().toBuffer()

  const tempDir = await fs.promises.mkdtemp(path.join(os.tmpdir(), 'aheadterra-media-'))
  const corruptPath = path.join(tempDir, 'corrupt.jpg')
  await fs.promises.writeFile(corruptPath, Buffer.from('not an image'))
  const validPath = path.join(tempDir, 'valid.jpg')
  await fs.promises.writeFile(validPath, validImage)

  try {
    for (const collection of [PublicMedia, PrivateMedia]) {
      const hook = collection.hooks.beforeOperation[0]

      await assert.doesNotReject(() => hook({
        operation: 'create',
        req: { file: { name: 'valid.jpg', mimetype: 'image/jpeg', tempFilePath: validPath, size: validImage.length } },
      }))

      await assert.rejects(() => hook({
        operation: 'create',
        req: { file: { name: 'corrupt.jpg', mimetype: 'image/jpeg', tempFilePath: corruptPath, size: 14 } },
      }), /corrupted|decoded/i)

      await assert.rejects(() => hook({
        operation: 'create',
        req: { file: { name: 'photo.png', mimetype: 'image/png', data: validImage, size: validImage.length } },
      }), /MIME type|decoded image contents/i)

      await assert.rejects(() => hook({
        operation: 'create',
        req: { file: { name: 'script.txt', mimetype: 'text/javascript', data: Buffer.from('alert(1)'), size: 9 } },
      }), /Unsupported file type/i)

      await assert.rejects(() => hook({
        operation: 'create',
        req: { file: { name: 'oversized.jpg', mimetype: 'image/jpeg', data: Buffer.alloc(25 * 1024 * 1024 + 1), size: 25 * 1024 * 1024 + 1 } },
      }), /size limit/i)

      await assert.rejects(() => hook({
        operation: 'create',
        req: { file: { name: 'fake.pdf', mimetype: 'application/pdf', data: Buffer.from('<html>not pdf</html>'), size: 24 } },
      }), /PDF/i)

      await assert.rejects(() => hook({
        operation: 'create',
        req: { file: { name: 'document.jpg', mimetype: 'application/pdf', data: Buffer.from('%PDF-1.7\n'), size: 10 } },
      }), /MIME type and file extension/i)

      await assert.rejects(() => hook({
        operation: 'create',
        req: { file: { name: 'oversized.pdf', mimetype: 'application/pdf', data: Buffer.alloc(25 * 1024 * 1024 + 1, 0), size: 25 * 1024 * 1024 + 1 } },
      }), /size limit/i)
    }
  } finally {
    await fs.promises.rm(tempDir, { recursive: true, force: true })
  }
})

test('hidden receipt collection and media lifecycle hooks are registered', () => {
  assert.equal(MediaUploadReceipts.slug, 'media-upload-receipts')
  assert.equal(MediaUploadReceipts.admin.hidden, true)
  assert.equal(MediaUploadReceipts.access.read({ req: { user: { role: 'useradmin' } } }, {}), true)
  assert.equal(MediaUploadReceipts.access.read({ req: { user: { role: 'userexpert' } } }, {}), false)

  for (const collection of [PublicMedia, PrivateMedia]) {
    assert.ok(collection.hooks.beforeOperation?.length)
    assert.ok(collection.hooks.afterOperation?.length)
    assert.ok(collection.hooks.afterError?.length)
  }
})

test('PublicMedia generates _objectKey only for new file uploads', () => {
  const publicMedia = PublicMedia
  const beforeChange = publicMedia.hooks.beforeChange[0]
  const created = { filename: 'diwali1.png', prefix: '' }
  beforeChange({ data: created, req: { file: { name: 'diwali1.png' } }, operation: 'create' })
  assert.equal(typeof created._objectKey, 'string')
  assert.ok(created._objectKey.length > 0)

  const existing = { filename: 'diwali1.png', prefix: '', _objectKey: 'existing-key' }
  beforeChange({ data: existing, req: { file: null }, operation: 'update' })
  assert.equal(existing._objectKey, 'existing-key')
})

test('public-media registers the S3 static handler with server-mediated uploads', () => {
  const configText = fs.readFileSync(path.resolve('payload.config.ts'), 'utf8')
  assert.match(configText, /'public-media':\s*\{\s*prefix:\s*'aheadterra\/media\/public',\s*disablePayloadAccessControl:\s*true\s*,?\s*\}/)
  assert.doesNotMatch(configText, /generateFileURL|R2_PUBLIC_URL/)

  const incomingConfig = {
    admin: {},
    collections: [PublicMedia],
    endpoints: [],
  }
  const pluginConfig = s3Storage({
    enabled: true,
    bucket: 'aheadterra-media-test',
    clientUploads: false,
    useCompositePrefixes: true,
    config: { region: 'auto' },
    collections: {
      'public-media': {
        prefix: 'aheadterra/media/public',
        disablePayloadAccessControl: false,
      },
    },
  })(incomingConfig)

  const publicMedia = pluginConfig.collections.find((collection) => collection.slug === 'public-media')
  assert.ok(publicMedia.upload.handlers?.length)
  assert.equal(publicMedia.upload.disableLocalStorage, true)
  assert.equal(PublicMedia.access.read({}, {}), true)
  assert.equal(PrivateMedia.access.read({ req: { user: { role: 'usernormal', id: '1' } } }, {}), false)
  assert.equal(configText.includes("signedDownloads: { expiresIn: 300 }"), true)
})
