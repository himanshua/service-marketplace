import test from 'node:test'
import assert from 'node:assert/strict'
import sharp from 'sharp'
import { validateFilename, validateMimeAndExtension, validateIncomingMedia } from '../lib/mediaValidation.js'
import { canDeleteMediaObject } from '../lib/mediaCleanup.js'

test('rejects unsafe filenames and double extensions', () => {
  assert.equal(validateFilename('photo.jpg'), null)
  assert.ok(validateFilename('photo.jpg.exe'))
  assert.ok(validateFilename('../photo.jpg'))
  assert.ok(validateFilename('photo<script>.jpg'))
})

test('validates MIME and extension pairs', () => {
  assert.equal(validateMimeAndExtension({ filename: 'photo.jpg', mimeType: 'image/jpeg' }), null)
  assert.equal(validateMimeAndExtension({ filename: 'document.pdf', mimeType: 'application/pdf' }), null)
  assert.ok(validateMimeAndExtension({ filename: 'photo.png', mimeType: 'image/jpeg' }))
  assert.ok(validateMimeAndExtension({ filename: 'script.js', mimeType: 'text/javascript' }))
})

test('decodes valid images with Sharp and rejects corrupted images', async () => {
  const buffer = await sharp({ create: { width: 40, height: 30, channels: 3, background: '#ffffff' } }).jpeg().toBuffer()
  await assert.doesNotReject(() => validateIncomingMedia({ filename: 'valid.jpg', mimeType: 'image/jpeg', buffer, size: buffer.length }))
  await assert.rejects(() => validateIncomingMedia({ filename: 'bad.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('not an image'), size: 14 }), /corrupted|decoded/i)
})

test('PDF requires a real PDF header', async () => {
  await assert.doesNotReject(() => validateIncomingMedia({ filename: 'document.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.7\n%valid-header'), size: 24 }))
  await assert.rejects(() => validateIncomingMedia({ filename: 'document.pdf', mimeType: 'application/pdf', buffer: Buffer.from('<html>not pdf</html>'), size: 24 }), /PDF|Corrupted/i)
})

test('orphan cleanup never deletes valid referenced media', () => {
  const validKeys = new Set([
    'aheadterra/media/public/key/image.jpg',
    'aheadterra/media/private/key/document.pdf',
  ])
  assert.equal(canDeleteMediaObject({ storageKey: 'aheadterra/media/public/key/image.jpg', validKeys }), false)
  assert.equal(canDeleteMediaObject({ storageKey: 'aheadterra/media/public/orphan.jpg', validKeys }), true)
  assert.equal(canDeleteMediaObject({ storageKey: 'private/outside-key.jpg', validKeys }), false)
})
