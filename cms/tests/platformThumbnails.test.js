import test from 'node:test'
import assert from 'node:assert/strict'
import sharp from 'sharp'
import { publishReelToInstagram } from '../lib/instagramPublish.js'
import {
  TELEGRAM_THUMBNAIL_MAX_BYTES,
  TELEGRAM_THUMBNAIL_MAX_DIM,
  prepareTelegramThumbnail,
  publishVideoToTelegram,
} from '../lib/telegramPublish.js'
import { publishVideoToLinkedIn } from '../lib/linkedinPublish.js'
import { publishVideoPinToPinterest } from '../lib/pinterestPublish.js'

function jsonRes(body, status = 200, headers = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', ...headers },
  })
}

test('Instagram Reels sends cover_url and falls back safely on Meta 2207052 rejection', async () => {
  // Success with cover_url
  const sentBodies = []
  const okRes = await publishReelToInstagram({
    igUserId: 'ig-123',
    pageAccessToken: 'tok-ig',
    videoUrl: 'https://media.aheadterra.com/v.mp4',
    coverUrl: 'https://media.aheadterra.com/thumb.jpg',
    caption: 'Test',
    sleepImpl: async () => {},
    fetchImpl: async (url, init = {}) => {
      if (String(url).endsWith('/ig-123/media')) {
        sentBodies.push(String(init.body || ''))
        return jsonRes({ id: 'cont-1' })
      }
      if (String(url).includes('fields=status_code')) {
        return jsonRes({ status_code: 'FINISHED' })
      }
      if (String(url).endsWith('/media_publish')) {
        return jsonRes({ id: 'media-1' })
      }
      return jsonRes({ permalink: 'https://www.instagram.com/reel/abc/' })
    },
  })
  assert.equal(okRes.thumbnailStatus, 'applied')
  assert.equal(okRes.thumbnailWarning, '')
  assert.match(sentBodies[0], /cover_url=https%3A%2F%2Fmedia\.aheadterra\.com%2Fthumb\.jpg/)

  // Fallback on 400 / 2207052
  const retryBodies = []
  let createAttempt = 0
  const fallbackRes = await publishReelToInstagram({
    igUserId: 'ig-123',
    pageAccessToken: 'tok-ig',
    videoUrl: 'https://media.aheadterra.com/v.mp4',
    coverUrl: 'https://media.aheadterra.com/bad-thumb.jpg',
    caption: 'Test',
    sleepImpl: async () => {},
    fetchImpl: async (url, init = {}) => {
      if (String(url).endsWith('/ig-123/media')) {
        createAttempt += 1
        retryBodies.push(String(init.body || ''))
        if (createAttempt === 1) {
          return jsonRes({ error: { error_subcode: 2207052, message: 'Media download failed for cover_url' } }, 400)
        }
        return jsonRes({ id: 'cont-2' })
      }
      if (String(url).includes('fields=status_code')) return jsonRes({ status_code: 'FINISHED' })
      if (String(url).endsWith('/media_publish')) return jsonRes({ id: 'media-2' })
      return jsonRes({ permalink: 'https://www.instagram.com/reel/def/' })
    },
  })
  assert.equal(createAttempt, 2)
  assert.match(retryBodies[0], /cover_url=/)
  assert.doesNotMatch(retryBodies[1], /cover_url=/)
  assert.equal(fallbackRes.thumbnailStatus, 'failed')
  assert.match(fallbackRes.thumbnailWarning, /cover_url/i)

  // 500 must NOT retry (uncertain outcome)
  let serverCalls = 0
  await assert.rejects(
    () => publishReelToInstagram({
      igUserId: 'ig-123',
      pageAccessToken: 'tok-ig',
      videoUrl: 'https://media.aheadterra.com/v.mp4',
      coverUrl: 'https://media.aheadterra.com/thumb.jpg',
      fetchImpl: async () => {
        serverCalls += 1
        return jsonRes({ error: { error_subcode: 2207052, message: 'server error' } }, 500)
      },
    }),
    (err) => err.uncertain === true,
  )
  assert.equal(serverCalls, 1)
})

test('Telegram resizes thumbnail within 320x320 and 200 KB and attaches via multipart sendVideo', async () => {
  const bigJpeg = await sharp({
    create: { width: 1080, height: 1920, channels: 3, background: { r: 20, g: 60, b: 120 } },
  }).jpeg({ quality: 92 }).toBuffer()

  const prepared = await prepareTelegramThumbnail(bigJpeg)
  assert.ok(prepared.width <= TELEGRAM_THUMBNAIL_MAX_DIM)
  assert.ok(prepared.height <= TELEGRAM_THUMBNAIL_MAX_DIM)
  assert.ok(prepared.buffer.length <= TELEGRAM_THUMBNAIL_MAX_BYTES)
  assert.equal(prepared.mimeType, 'image/jpeg')

  const env = { TELEGRAM_BOT_TOKEN: '123:TESTTOKEN', TELEGRAM_CHANNEL_ID: '@aheadterra' }
  let capturedFormData = null
  const res = await publishVideoToTelegram({
    videoUrl: 'https://media.aheadterra.com/short.mp4',
    videoSizeBytes: 1024,
    videoBuffer: Buffer.alloc(1024, 1),
    thumbnailBuffer: prepared.buffer,
    caption: 'Short',
    env,
    fetchImpl: async (_url, init = {}) => {
      capturedFormData = init.body
      return jsonRes({ ok: true, result: { message_id: 99, chat: { id: -1001, username: 'aheadterra' } } })
    },
  })
  assert.equal(res.uploadMode, 'multipart')
  assert.equal(res.thumbnailStatus, 'applied')
  assert.equal(res.thumbnailWarning, '')
  assert.ok(capturedFormData instanceof FormData)
  assert.ok(capturedFormData.get('thumbnail'))

  // URL send with thumbnail warns and still publishes
  const urlRes = await publishVideoToTelegram({
    videoUrl: 'https://media.aheadterra.com/short.mp4',
    videoSizeBytes: 1024,
    thumbnailBuffer: prepared.buffer,
    caption: 'Short',
    env,
    fetchImpl: async () => jsonRes({ ok: true, result: { message_id: 100, chat: { id: -1001, username: 'aheadterra' } } }),
  })
  assert.equal(urlRes.uploadMode, 'url')
  assert.equal(urlRes.thumbnailStatus, 'failed')
  assert.match(urlRes.thumbnailWarning, /multipart/i)

  // Oversized thumbnail warns and still publishes
  const overRes = await publishVideoToTelegram({
    videoUrl: 'https://media.aheadterra.com/short.mp4',
    videoSizeBytes: 1024,
    videoBuffer: Buffer.alloc(1024, 1),
    thumbnailBuffer: Buffer.alloc(TELEGRAM_THUMBNAIL_MAX_BYTES + 10, 2),
    caption: 'Short',
    env,
    fetchImpl: async () => jsonRes({ ok: true, result: { message_id: 101, chat: { id: -1001, username: 'aheadterra' } } }),
  })
  assert.equal(overRes.thumbnailStatus, 'failed')
  assert.match(overRes.thumbnailWarning, /200 KB/i)
})

test('LinkedIn uploads custom thumbnail via thumbnailUploadUrl and continues on failure', async () => {
  const thumbCalls = []
  let initPayload = null
  const okRes = await publishVideoToLinkedIn({
    accessToken: 'li-tok',
    authorUrn: 'urn:li:person:abc',
    videoBuffer: Buffer.alloc(10, 1),
    thumbnailBuffer: Buffer.alloc(16, 2),
    thumbnailMimeType: 'image/jpeg',
    commentary: 'Hello LinkedIn',
    sleepImpl: async () => {},
    fetchImpl: async (url, init = {}) => {
      const u = String(url)
      if (u.includes('action=initializeUpload')) {
        initPayload = JSON.parse(String(init.body || '{}'))
        return jsonRes({
          value: {
            video: 'urn:li:video:v1',
            uploadToken: 'ut-1',
            thumbnailUploadUrl: 'https://upload.linkedin.com/thumb/1',
            uploadInstructions: [{ uploadUrl: 'https://upload.linkedin.com/part/1', firstByte: 0, lastByte: 9 }],
          },
        })
      }
      if (u.includes('/thumb/1')) {
        thumbCalls.push({ method: init.method, contentType: init.headers['Content-Type'] })
        return new Response('', { status: 201 })
      }
      if (u.includes('/part/1')) {
        return new Response('', { status: 200, headers: { ETag: '"etag-1"' } })
      }
      if (u.includes('action=finalizeUpload')) return jsonRes({})
      if (u.includes('/videos/urn%3Ali%3Avideo%3Av1')) return jsonRes({ status: 'AVAILABLE' })
      return jsonRes({ id: 'urn:li:share:1' }, 201, { 'x-restli-id': 'urn:li:share:1' })
    },
  })
  assert.equal(initPayload.initializeUploadRequest.uploadThumbnail, true)
  assert.equal(thumbCalls.length, 1)
  assert.equal(thumbCalls[0].method, 'PUT')
  assert.equal(thumbCalls[0].contentType, 'image/jpeg')
  assert.equal(okRes.thumbnailStatus, 'applied')
  assert.equal(okRes.thumbnailWarning, '')

  // Thumbnail PUT HTTP 500 must NOT abort video publish
  const warnRes = await publishVideoToLinkedIn({
    accessToken: 'li-tok',
    authorUrn: 'urn:li:person:abc',
    videoBuffer: Buffer.alloc(10, 1),
    thumbnailBuffer: Buffer.alloc(16, 2),
    commentary: 'Hello LinkedIn',
    sleepImpl: async () => {},
    fetchImpl: async (url) => {
      const u = String(url)
      if (u.includes('action=initializeUpload')) {
        return jsonRes({
          value: {
            video: 'urn:li:video:v2',
            uploadToken: 'ut-2',
            thumbnailUploadUrl: 'https://upload.linkedin.com/thumb/2',
            uploadInstructions: [{ uploadUrl: 'https://upload.linkedin.com/part/2', firstByte: 0, lastByte: 9 }],
          },
        })
      }
      if (u.includes('/thumb/2')) return new Response('', { status: 500 })
      if (u.includes('/part/2')) return new Response('', { status: 200, headers: { ETag: '"etag-2"' } })
      if (u.includes('action=finalizeUpload')) return jsonRes({})
      if (u.includes('/videos/urn%3Ali%3Avideo%3Av2')) return jsonRes({ status: 'AVAILABLE' })
      return jsonRes({ id: 'urn:li:share:2' }, 201, { 'x-restli-id': 'urn:li:share:2' })
    },
  })
  assert.equal(warnRes.postUrn, 'urn:li:share:2')
  assert.equal(warnRes.thumbnailStatus, 'failed')
  assert.match(warnRes.thumbnailWarning, /HTTP 500/)

  // Fallback when initializeUpload rejects uploadThumbnail=true with HTTP 400
  const initFlags = []
  const fallbackRes = await publishVideoToLinkedIn({
    accessToken: 'li-tok',
    authorUrn: 'urn:li:person:abc',
    videoBuffer: Buffer.alloc(10, 1),
    thumbnailBuffer: Buffer.alloc(16, 2),
    commentary: 'Hello LinkedIn',
    sleepImpl: async () => {},
    fetchImpl: async (url, init = {}) => {
      const u = String(url)
      if (u.includes('action=initializeUpload')) {
        const body = JSON.parse(String(init.body || '{}'))
        initFlags.push(body.initializeUploadRequest.uploadThumbnail)
        if (body.initializeUploadRequest.uploadThumbnail) {
          return jsonRes({ message: 'uploadThumbnail not supported' }, 400)
        }
        return jsonRes({
          value: {
            video: 'urn:li:video:v3',
            uploadToken: 'ut-3',
            uploadInstructions: [{ uploadUrl: 'https://upload.linkedin.com/part/3', firstByte: 0, lastByte: 9 }],
          },
        })
      }
      if (u.includes('/part/3')) return new Response('', { status: 200, headers: { ETag: '"etag-3"' } })
      if (u.includes('action=finalizeUpload')) return jsonRes({})
      if (u.includes('/videos/urn%3Ali%3Avideo%3Av3')) return jsonRes({ status: 'AVAILABLE' })
      return jsonRes({ id: 'urn:li:share:3' }, 201, { 'x-restli-id': 'urn:li:share:3' })
    },
  })
  assert.deepEqual(initFlags, [true, false])
  assert.equal(fallbackRes.postUrn, 'urn:li:share:3')
  assert.equal(fallbackRes.thumbnailStatus, 'failed')
  assert.match(fallbackRes.thumbnailWarning, /uploadThumbnail/i)
})

test('Pinterest sends cover_image_url in media_source and falls back safely on HTTP 400 cover rejection', async () => {
  const pinPayloads = []
  const okRes = await publishVideoPinToPinterest({
    accessToken: 'pin-tok',
    boardId: 'board-1',
    videoBuffer: Buffer.alloc(12, 1),
    title: 'Pin Title',
    description: 'Pin Desc',
    coverImageUrl: 'https://media.aheadterra.com/thumb.jpg',
    initialPollDelayMs: 0,
    pollIntervalMs: 0,
    sleepImpl: async () => {},
    fetchImpl: async (url, init = {}) => {
      const u = String(url)
      if (u.endsWith('/media')) {
        return jsonRes({ media_id: 'm1', upload_url: 'https://s3.pinterest.example/upload', upload_parameters: {} })
      }
      if (u.includes('s3.pinterest.example')) return new Response(null, { status: 204 })
      if (u.endsWith('/media/m1')) return jsonRes({ status: 'succeeded' })
      if (u.endsWith('/pins')) {
        pinPayloads.push(JSON.parse(String(init.body || '{}')))
        return jsonRes({ id: 'pin-1' })
      }
      return jsonRes({}, 404)
    },
  })
  assert.equal(pinPayloads[0].media_source.cover_image_url, 'https://media.aheadterra.com/thumb.jpg')
  assert.equal(okRes.thumbnailStatus, 'applied')
  assert.equal(okRes.thumbnailWarning, '')

  // Fallback on HTTP 400 cover_image rejection
  const retryPayloads = []
  let pinAttempts = 0
  const fallbackRes = await publishVideoPinToPinterest({
    accessToken: 'pin-tok',
    boardId: 'board-1',
    videoBuffer: Buffer.alloc(12, 1),
    title: 'Pin Title',
    description: 'Pin Desc',
    coverImageUrl: 'https://media.aheadterra.com/bad-thumb.jpg',
    initialPollDelayMs: 0,
    pollIntervalMs: 0,
    sleepImpl: async () => {},
    fetchImpl: async (url, init = {}) => {
      const u = String(url)
      if (u.endsWith('/media')) {
        return jsonRes({ media_id: 'm2', upload_url: 'https://s3.pinterest.example/upload', upload_parameters: {} })
      }
      if (u.includes('s3.pinterest.example')) return new Response(null, { status: 204 })
      if (u.endsWith('/media/m2')) return jsonRes({ status: 'succeeded' })
      if (u.endsWith('/pins')) {
        pinAttempts += 1
        retryPayloads.push(JSON.parse(String(init.body || '{}')))
        if (pinAttempts === 1) {
          return jsonRes({ message: 'Invalid cover_image_url provided' }, 400)
        }
        return jsonRes({ id: 'pin-2' })
      }
      return jsonRes({}, 404)
    },
  })
  assert.equal(pinAttempts, 2)
  assert.equal(retryPayloads[0].media_source.cover_image_url, 'https://media.aheadterra.com/bad-thumb.jpg')
  assert.equal(retryPayloads[1].media_source.cover_image_url, undefined)
  assert.equal(fallbackRes.thumbnailStatus, 'failed')
  assert.match(fallbackRes.thumbnailWarning, /cover_image_url/i)

  // Invalid non-HTTPS coverImageUrl is omitted with warning
  const httpPayloads = []
  const httpRes = await publishVideoPinToPinterest({
    accessToken: 'pin-tok',
    boardId: 'board-1',
    videoBuffer: Buffer.alloc(12, 1),
    title: 'Pin Title',
    coverImageUrl: 'http://insecure.example/thumb.jpg',
    initialPollDelayMs: 0,
    pollIntervalMs: 0,
    sleepImpl: async () => {},
    fetchImpl: async (url, init = {}) => {
      const u = String(url)
      if (u.endsWith('/media')) {
        return jsonRes({ media_id: 'm3', upload_url: 'https://s3.pinterest.example/upload', upload_parameters: {} })
      }
      if (u.includes('s3.pinterest.example')) return new Response(null, { status: 204 })
      if (u.endsWith('/media/m3')) return jsonRes({ status: 'succeeded' })
      if (u.endsWith('/pins')) {
        httpPayloads.push(JSON.parse(String(init.body || '{}')))
        return jsonRes({ id: 'pin-3' })
      }
      return jsonRes({}, 404)
    },
  })
  assert.equal(httpPayloads[0].media_source.cover_image_url, undefined)
  assert.equal(httpRes.thumbnailStatus, 'failed')
  assert.match(httpRes.thumbnailWarning, /HTTPS/i)
})
