import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import sharp from 'sharp'
import {
  DIRECT_MEDIA_MAX_BYTES,
  getDirectMediaObjectKey,
  getDirectMediaPublicUrl,
  getDirectMediaSizeFilename,
  sanitizeDirectMediaFilename,
  createDirectMediaFilename,
  validateDirectMediaMetadata,
  canConfirmDirectMediaReceipt,
  isExactDirectMediaMimeType,
  claimDirectMediaReceipt,
  deleteDirectMediaKeys,
} from '../lib/directMediaUpload.js'

test('direct upload keys are server-owned and composite-prefix safe', () => {
  assert.equal(
    getDirectMediaObjectKey({ objectKey: 'object-123', filename: 'photo 1.png' }),
    'aheadterra/media/public/object-123/photo_1.png',
  )
  assert.equal(sanitizeDirectMediaFilename('../photo.png'), 'photo.png')
})

test('consecutive uploads of the same filename have distinct Payload filenames and intact size keys', () => {
  const first = createDirectMediaFilename('diwali1.png', '11111111-1111-4111-8111-111111111111')
  const second = createDirectMediaFilename('diwali1.png', '22222222-2222-4222-8222-222222222222')
  assert.notEqual(first, second)
  assert.match(first, /diwali1\.png$/)
  const longName = createDirectMediaFilename(`${'a'.repeat(170)}.png`, '11111111-1111-4111-8111-111111111111')
  const sizeFilename = getDirectMediaSizeFilename(longName, 12000, 12000)
  assert.ok(sizeFilename.length <= 180)
  assert.equal(sanitizeDirectMediaFilename(sizeFilename), sizeFilename)
  assert.ok(sizeFilename.endsWith('.png'))
})

test('direct upload supports the 25 MB limit and rejects oversized files', () => {
  const valid = validateDirectMediaMetadata({ filename: 'photo.png', mimeType: 'image/png', filesize: DIRECT_MEDIA_MAX_BYTES })
  const oversized = validateDirectMediaMetadata({ filename: 'photo.png', mimeType: 'image/png', filesize: DIRECT_MEDIA_MAX_BYTES + 1 })
  assert.equal(valid.ok, true)
  assert.equal(oversized.ok, false)
})

test('Sharp processes a near-25 MB image and creates a thumbnail locally', async () => {
  const width = 4200
  const height = 4200
  const raw = Buffer.allocUnsafe(width * height * 3)
  for (let index = 0; index < raw.length; index += 1) raw[index] = Math.floor(Math.random() * 256)
  const source = await sharp(raw, { raw: { width, height, channels: 3 } }).jpeg({ quality: 95, chromaSubsampling: '4:4:4' }).toBuffer()
  assert.ok(source.length > 5 * 1024 * 1024)
  const thumbnail = await sharp(source).rotate().resize({ width: 400, height: 300, fit: 'cover' }).jpeg({ quality: 88 }).toBuffer()
  assert.ok(thumbnail.length > 0)
})

test('receipt confirmation rejects a different user and permits its owner', () => {
  const receipt = { uploadedById: 'admin-1', uploadedByEmail: 'admin@example.com' }
  assert.equal(canConfirmDirectMediaReceipt(receipt, 'admin-1'), true)
  assert.equal(canConfirmDirectMediaReceipt(receipt, 'admin-2'), false)
  assert.equal(canConfirmDirectMediaReceipt({ uploadedById: '' }, 'admin-1'), false)
})

test('HeadObject MIME verification requires exact present ContentType', () => {
  assert.equal(isExactDirectMediaMimeType('image/png', 'image/png'), true)
  assert.equal(isExactDirectMediaMimeType(undefined, 'image/png'), false)
  assert.equal(isExactDirectMediaMimeType('image/jpeg', 'image/png'), false)
})

test('only one concurrent confirmation can atomically claim a receipt', async () => {
  let claimed = false
  const model = {
    findOneAndUpdate: async () => {
      if (claimed) return null
      claimed = true
      return { id: 'receipt-1', status: 'processing' }
    },
  }
  const payload = { db: { collections: { 'media-upload-receipts': model } } }
  assert.ok(await claimDirectMediaReceipt({ payload, receipt: { id: 'receipt-1' }, ownerId: 'confirm-1' }))
  assert.equal(await claimDirectMediaReceipt({ payload, receipt: { id: 'receipt-1' }, ownerId: 'confirm-2' }), null)
})

test('failed cleanup deletes only exact receipt keys', async () => {
  const deleted = []
  const r2 = { bucket: 'aheadterra-media', client: { send: async (command) => deleted.push(command.input?.Key) } }
  await deleteDirectMediaKeys({ r2, keys: ['aheadterra/media/public/object/photo.png', 'aheadterra/media/public/object/photo-400x300.png', 'other/prefix/keep.png'] })
  assert.deepEqual(deleted, ['aheadterra/media/public/object/photo.png', 'aheadterra/media/public/object/photo-400x300.png'])
})

test('presigned PUT includes exact size and MIME signing', () => {
  const source = readFileSync(new URL('../app/api/cms-auth/public-media-upload/authorize/route.js', import.meta.url), 'utf8')
  assert.match(source, /ContentLength:\s*body\.filesize/)
  assert.match(source, /signableHeaders: new Set\(\['content-type', 'content-length'\]\)/)
})

test('PublicMedia metadata-only confirmation skips cloud re-upload', () => {
  const collectionSource = readFileSync(new URL('../collections/PublicMedia.ts', import.meta.url), 'utf8')
  const confirmSource = readFileSync(new URL('../app/api/cms-auth/public-media-upload/confirm/route.js', import.meta.url), 'utf8')
  assert.match(collectionSource, /filesRequiredOnCreate:\s*false/)
  assert.match(confirmSource, /context:\s*\{ skipCloudStorage:\s*true \}/)
})

test('confirmation logs safe payload create stage diagnostics', () => {
  const source = readFileSync(new URL('../app/api/cms-auth/public-media-upload/confirm/route.js', import.meta.url), 'utf8')
  assert.match(source, /stage:\s*'payload_create'/)
  assert.match(source, /exceptionName:/)
  assert.match(source, /exceptionMessage:/)
  assert.match(source, /uploadId,/)
  assert.match(source, /receiptId:/)
  assert.match(source, /collection:\s*'public-media'/)
  assert.doesNotMatch(source, /console\.error\([^\n]*(?:authorization|token|signed|secret|credential)/i)
})

test('confirmation uses Payload create hooks instead of raw database creation', () => {
  const source = readFileSync(new URL('../app/api/cms-auth/public-media-upload/confirm/route.js', import.meta.url), 'utf8')
  assert.match(source, /payload\.create\(/)
  assert.doesNotMatch(source, /payload\.db\.create\(/)
})

test('PublicMedia direct upload ID uniqueness prevents duplicate confirmation records', () => {
  const source = readFileSync(new URL('../collections/PublicMedia.ts', import.meta.url), 'utf8')
  assert.match(source, /name: 'directUploadId'.*unique: true/s)
})

test('unsupported direct upload types are rejected', () => {
  assert.equal(validateDirectMediaMetadata({ filename: 'file.pdf', mimeType: 'application/pdf', filesize: 100 }).ok, false)
  assert.equal(validateDirectMediaMetadata({ filename: 'photo.jpg', mimeType: 'image/jpeg', filesize: 100 }).ok, true)
})

test('public URLs use the R2 custom domain with the existing object-key prefix', () => {
  assert.equal(
    getDirectMediaPublicUrl({ objectKey: 'object-123', filename: 'photo 1.png' }),
    'https://media.aheadterra.com/aheadterra/media/public/object-123/photo_1.png',
  )
  assert.equal(
    getDirectMediaPublicUrl({ objectKey: 'object-123', filename: 'photo_1-400x300.png' }),
    'https://media.aheadterra.com/aheadterra/media/public/object-123/photo_1-400x300.png',
  )
  assert.equal(
    getDirectMediaPublicUrl({ filename: 'legacy.png' }),
    'https://media.aheadterra.com/aheadterra/media/public/legacy.png',
  )
})

test('generated size filenames remain exact and deterministic', () => {
  assert.equal(getDirectMediaSizeFilename('photo.png', 400, 300), 'photo-400x300.png')
  assert.equal(getDirectMediaSizeFilename('holiday.webp', 1024, 765), 'holiday-1024x765.webp')
})
