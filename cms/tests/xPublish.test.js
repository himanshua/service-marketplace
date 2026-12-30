import assert from 'node:assert/strict'
import test from 'node:test'
import {
  X_MAX_POST_LENGTH,
  X_MAX_VIDEO_DURATION_SECONDS,
  appendXMediaChunks,
  buildXPostText,
  buildXPostUrl,
  createXVideoPost,
  finalizeXMediaUpload,
  publishVideoToX,
  resolveEffectiveXDurationSeconds,
  resolveStoredXDurationSeconds,
} from '../lib/xPublish.js'

test('buildXPostText preserves blog link and caps at 280 chars', () => {
  const text = buildXPostText({ title: 'T'.repeat(320) }, { slug: 'singh-rashi-2027' })
  assert.ok(text.length <= X_MAX_POST_LENGTH)
  assert.ok(text.includes('https://aheadterra.com/blog/singh-rashi-2027'))
})

test('publishVideoToX accepts 180s video and rejects over 1200s without auto-trimming', async () => {
  let called = false
  await assert.rejects(
    () => publishVideoToX({
      accessToken: 'tok',
      videoBuffer: Buffer.from('abc'),
      text: 'Hello',
      durationSeconds: X_MAX_VIDEO_DURATION_SECONDS + 1,
      fetchImpl: async () => {
        called = true
        return new Response('{}', { status: 200 })
      },
    }),
    (err) => err?.code === 'x_video_too_long' && err?.uncertain === false,
  )
  assert.equal(X_MAX_VIDEO_DURATION_SECONDS, 1200)
  assert.equal(called, false)

  // 180s regular Post video (tweet_video) is accepted
  const accepted = await publishVideoToX({
    accessToken: 'tok',
    videoBuffer: Buffer.from('abc'),
    text: 'Three-minute Short',
    username: 'aheadterra',
    durationSeconds: 180,
    fetchImpl: async (url, init = {}) => {
      const u = String(url)
      if (u.endsWith('/2/media/upload/initialize')) {
        assert.equal(JSON.parse(init.body).media_category, 'tweet_video')
        return new Response(JSON.stringify({ data: { id: 'm-180' } }), { status: 200 })
      }
      if (u.includes('/append')) return new Response(null, { status: 204 })
      if (u.includes('/finalize')) return new Response(JSON.stringify({ data: { processing_info: { state: 'succeeded' } } }), { status: 200 })
      if (u.endsWith('/2/tweets')) return new Response(JSON.stringify({ data: { id: 'tweet-180' } }), { status: 201 })
      throw new Error(`Unexpected URL: ${u}`)
    },
  })
  assert.equal(accepted.mediaId, 'm-180')
  assert.equal(accepted.postId, 'tweet-180')
})

test('publishVideoToX runs INIT -> APPEND chunks -> FINALIZE -> STATUS -> POST', async () => {
  const steps = []
  let polls = 0
  const videoBuffer = Buffer.alloc(1024 * 6, 7)
  const fetchImpl = async (url, init = {}) => {
    const u = String(url)
    steps.push(u)
    if (u.endsWith('/2/media/upload/initialize')) {
      const body = JSON.parse(init.body)
      assert.equal(body.media_type, 'video/mp4')
      assert.equal(body.media_category, 'tweet_video')
      assert.equal(body.total_bytes, videoBuffer.length)
      return new Response(JSON.stringify({ data: { id: 'media-999' } }), { status: 200 })
    }
    if (u.includes('/2/media/upload/media-999/append')) {
      return new Response(null, { status: 204 })
    }
    if (u.includes('/2/media/upload/media-999/finalize')) {
      return new Response(JSON.stringify({
        data: { processing_info: { state: 'pending', check_after_secs: 1 } },
      }), { status: 200 })
    }
    if (u.includes('command=STATUS&media_id=media-999')) {
      polls += 1
      return new Response(JSON.stringify({
        data: { processing_info: { state: polls >= 2 ? 'succeeded' : 'in_progress', check_after_secs: 1 } },
      }), { status: 200 })
    }
    if (u.endsWith('/2/tweets')) {
      const body = JSON.parse(init.body)
      assert.equal(body.text, 'AheadTerra Short')
      assert.deepEqual(body.media.media_ids, ['media-999'])
      return new Response(JSON.stringify({ data: { id: '189999000111' } }), { status: 201 })
    }
    throw new Error(`Unexpected URL: ${u}`)
  }

  const result = await publishVideoToX({
    accessToken: 'x-tok',
    videoBuffer,
    text: 'AheadTerra Short',
    username: 'aheadterra',
    durationSeconds: 120,
    fetchImpl,
    sleepImpl: async () => {},
    maxPollAttempts: 3,
  })
  assert.equal(result.mediaId, 'media-999')
  assert.equal(result.postId, '189999000111')
  assert.equal(result.postUrl, buildXPostUrl('aheadterra', '189999000111'))
  assert.equal(polls, 2)
  assert.ok(steps.some((u) => u.endsWith('/append')))
})

test('createXVideoPost marks timeout, network error, 5xx, and missing id as uncertain', async () => {
  await assert.rejects(
    () => createXVideoPost({
      accessToken: 'tok',
      mediaId: 'm1',
      text: 'Hi',
      fetchImpl: async () => new Response('err', { status: 503 }),
    }),
    (err) => err?.uncertain === true && err?.code === 'x_publish_uncertain' && err?.mediaId === 'm1',
  )
  await assert.rejects(
    () => createXVideoPost({
      accessToken: 'tok',
      mediaId: 'm1',
      text: 'Hi',
      fetchImpl: async () => { throw new Error('socket hang up') },
    }),
    (err) => err?.uncertain === true && err?.code === 'x_publish_uncertain' && err?.mediaId === 'm1',
  )
  await assert.rejects(
    () => createXVideoPost({
      accessToken: 'tok',
      mediaId: 'm1',
      text: 'Hi',
      fetchImpl: async () => new Response('{}', { status: 201 }),
    }),
    (err) => err?.uncertain === true && err?.code === 'x_publish_uncertain' && err?.mediaId === 'm1',
  )
})

test('append/finalize preserve mediaId on error and 401 redacts token', async () => {
  const secretTok = 'secret-x-bearer-777'
  await assert.rejects(
    () => appendXMediaChunks({
      accessToken: secretTok,
      mediaId: 'm-keep-1',
      videoBuffer: Buffer.alloc(2048, 1),
      fetchImpl: async () => new Response(JSON.stringify({ detail: `bad ${secretTok}` }), { status: 401 }),
    }),
    (err) => err?.code === 'x_token_expired' && err?.mediaId === 'm-keep-1' && !err.message.includes(secretTok),
  )

  await assert.rejects(
    () => finalizeXMediaUpload({
      accessToken: secretTok,
      mediaId: 'm-keep-2',
      fetchImpl: async () => new Response(JSON.stringify({ detail: `err ${secretTok}` }), { status: 500 }),
    }),
    (err) => err?.code === 'x_media_finalize_failed' && err?.mediaId === 'm-keep-2' && !err.message.includes(secretTok),
  )
})

test('resolveStoredXDurationSeconds and resolveEffectiveXDurationSeconds align fallback order and probe MP4 when needed', async () => {
  assert.equal(resolveStoredXDurationSeconds({ outputDurationSec: 124, combinedAudioDurationSec: 150, durationSeconds: 180 }), 124)
  assert.equal(resolveStoredXDurationSeconds({ combinedAudioDurationSec: 150, durationSeconds: 180 }), 150)
  assert.equal(resolveStoredXDurationSeconds({ durationSeconds: 180 }), 180)
  assert.equal(resolveStoredXDurationSeconds({}), 0)

  // Probes MP4 when outputDurationSec is missing
  assert.equal(
    await resolveEffectiveXDurationSeconds({
      job: { durationSeconds: 120 },
      videoPath: '/tmp/video.mp4',
      probeDurationImpl: async () => 1245.4,
    }),
    1245.4,
  )

  // Falls back safely when probe fails but stored fallback exists
  assert.equal(
    await resolveEffectiveXDurationSeconds({
      job: { combinedAudioDurationSec: 132, durationSeconds: 180 },
      videoPath: '/tmp/video.mp4',
      probeDurationImpl: async () => { throw new Error('ffmpeg unavailable') },
    }),
    132,
  )

  // Fails closed when both metadata and probe are unavailable
  await assert.rejects(
    () => resolveEffectiveXDurationSeconds({
      job: {},
      videoPath: '/tmp/video.mp4',
      probeDurationImpl: async () => NaN,
    }),
    (err) => err?.code === 'x_duration_unknown' && err?.uncertain === false,
  )
})
