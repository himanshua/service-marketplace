import assert from 'node:assert/strict'
import { writeFile } from 'node:fs/promises'
import test from 'node:test'
import {
  TELEGRAM_CAPTION_LIMIT,
  TELEGRAM_MULTIPART_MAX_BYTES,
  TELEGRAM_URL_UPLOAD_MAX_BYTES,
  buildTelegramVideoCaption,
  checkTelegramStatus,
  publishVideoToTelegram,
  sanitizeTelegramErrorMessage,
} from '../lib/telegramPublish.js'
import { handleAiVideoRequest } from '../lib/aiVideoHttp.js'

const TEST_ENV = {
  TELEGRAM_BOT_TOKEN: '123456:SECRET_BOT_TOKEN_XYZ',
  TELEGRAM_CHANNEL_ID: '@aheadterra_channel',
}

const ADMIN = { id: 'admin-1', email: 'admin@aheadterra.com', role: 'useradmin' }

function makeJob(overrides = {}) {
  return {
    id: '6b33a95314f5d804ef3de080',
    post: '6b32cdefa5a772166feec23b',
    title: 'Singh Rashi 2027 Horoscope',
    videoFormat: 'short',
    videoMode: 'face-free',
    durationSeconds: 60,
    status: 'approved',
    approved: true,
    outputKey: 'aheadterra/videos/job-1.mp4',
    approvedOutputKey: 'aheadterra/videos/job-1.mp4',
    outputUrl: 'https://media.aheadterra.com/aheadterra/videos/job-1.mp4',
    youtubeVideoId: 'yt-existing-123',
    facebookVideoId: '2095139574798243',
    instagramMediaId: 'ig-existing-999',
    pinterestPinId: 'pin-existing-777',
    sitePublishedVideoId: 'site-vid-1',
    showContactBranding: true,
    telegramMessageId: '',
    telegramPostUrl: '',
    telegramChatId: '',
    telegramPublishStatus: '',
    telegramLastError: '',
    ...overrides,
  }
}

function makePayload({ job, allowClaim = true }) {
  const state = {
    job: { ...job },
    post: {
      id: '6b32cdefa5a772166feec23b',
      slug: 'singh-rashi-2027',
      title: 'Singh Rashi 2027 Horoscope',
      seo: { youtubeDescription: 'Detailed Singh Rashi 2027 predictions.' },
    },
  }
  return {
    state,
    db: {
      collections: {
        'ai-video-jobs': {
          findOneAndUpdate: async () => {
            if (!allowClaim) return null
            if (state.job.telegramMessageId || ['publishing', 'uncertain'].includes(state.job.telegramPublishStatus)) return null
            state.job.telegramPublishStatus = 'publishing'
            state.job.telegramLastError = ''
            return { ...state.job }
          },
        },
      },
    },
    findByID: async ({ collection, id }) => {
      if (collection === 'ai-video-jobs' && String(id) === String(state.job.id)) return { ...state.job }
      if (collection === 'posts' && String(id) === String(state.post.id)) return { ...state.post }
      return null
    },
    update: async ({ collection, data }) => {
      if (collection === 'ai-video-jobs') {
        state.job = { ...state.job, ...data }
        return { ...state.job }
      }
      return data
    },
  }
}

function makeRequest(body) {
  return new Request('https://cms.aheadterra.com/api/cms-auth/ai-blog-video', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer mock-jwt' },
    body: JSON.stringify(body),
  })
}

test('buildTelegramVideoCaption caps at 1024 chars and preserves blog link and contact details even with long descriptions', () => {
  const longDesc = 'Jyotish prediction '.repeat(120)
  const caption = buildTelegramVideoCaption(
    { showContactBranding: true },
    { slug: 'singh-rashi-2027', seo: { youtubeDescription: longDesc } },
  )
  assert.ok(caption.length <= TELEGRAM_CAPTION_LIMIT)
  assert.match(caption, /https:\/\/aheadterra\.com\/blog\/singh-rashi-2027/)
  assert.match(caption, /📞 Call: \+91 9336254564/)
  assert.match(caption, /💬 WhatsApp: https:\/\/wa\.me\/919336254564/)
  assert.match(caption, /🌐 Website: https:\/\/aheadterra\.com/)
})

test('sanitizeTelegramErrorMessage redacts bot token and /bot<TOKEN>/ URL segments', () => {
  const raw = 'Failed request to https://api.telegram.org/bot123456:SECRET_BOT_TOKEN_XYZ/sendVideo (123456:SECRET_BOT_TOKEN_XYZ)'
  const clean = sanitizeTelegramErrorMessage(raw, '123456:SECRET_BOT_TOKEN_XYZ')
  assert.doesNotMatch(clean, /SECRET_BOT_TOKEN_XYZ/)
  assert.match(clean, /\/bot\[redacted\]\//)
})

test('checkTelegramStatus verifies bot admin post permission and never exposes bot token', async () => {
  const unconfigured = await checkTelegramStatus({ env: {} })
  assert.equal(unconfigured.configured, false)
  assert.equal(unconfigured.verified, false)

  const okStatus = await checkTelegramStatus({
    env: TEST_ENV,
    fetchImpl: async (url) => {
      const u = String(url)
      if (u.endsWith('/getMe')) return new Response(JSON.stringify({ ok: true, result: { id: 99, username: 'aheadterrabot' } }), { status: 200 })
      if (u.includes('/getChat?')) return new Response(JSON.stringify({ ok: true, result: { id: -100123456, title: 'AheadTerra Official', username: 'aheadterra_channel' } }), { status: 200 })
      if (u.includes('/getChatMember?')) return new Response(JSON.stringify({ ok: true, result: { status: 'administrator', can_post_messages: true } }), { status: 200 })
      throw new Error(`Unexpected URL: ${u}`)
    },
  })
  assert.equal(okStatus.verified, true)
  assert.equal(okStatus.canPostMessages, true)
  assert.equal(okStatus.channelTitle, 'AheadTerra Official')
  assert.doesNotMatch(JSON.stringify(okStatus), /SECRET_BOT_TOKEN_XYZ/)

  const noPerm = await checkTelegramStatus({
    env: TEST_ENV,
    fetchImpl: async (url) => {
      const u = String(url)
      if (u.endsWith('/getMe')) return new Response(JSON.stringify({ ok: true, result: { id: 99, username: 'aheadterrabot' } }), { status: 200 })
      if (u.includes('/getChat?')) return new Response(JSON.stringify({ ok: true, result: { id: -100123456, title: 'AheadTerra Official', username: 'aheadterra_channel' } }), { status: 200 })
      return new Response(JSON.stringify({ ok: true, result: { status: 'administrator', can_post_messages: false } }), { status: 200 })
    },
  })
  assert.equal(noPerm.verified, false)
  assert.equal(noPerm.canPostMessages, false)
})

test('publishVideoToTelegram uses URL for <=20MB, multipart for 20-50MB, rejects >50MB, handles timeout & token redaction', async () => {
  // 1. URL mode (<= 20 MB)
  const urlRes = await publishVideoToTelegram({
    videoUrl: 'https://media.aheadterra.com/short.mp4',
    videoSizeBytes: TELEGRAM_URL_UPLOAD_MAX_BYTES,
    caption: 'Hello Telegram',
    durationSeconds: 60,
    env: TEST_ENV,
    fetchImpl: async (url, init) => {
      assert.match(String(url), /\/sendVideo$/)
      const parsed = JSON.parse(init.body)
      assert.equal(parsed.chat_id, '@aheadterra_channel')
      assert.equal(parsed.video, 'https://media.aheadterra.com/short.mp4')
      return new Response(JSON.stringify({
        ok: true,
        result: { message_id: 42, chat: { id: -100123456, username: 'aheadterra_channel' } },
      }), { status: 200 })
    },
  })
  assert.equal(urlRes.uploadMode, 'url')
  assert.equal(urlRes.messageId, '42')
  assert.equal(urlRes.postUrl, 'https://t.me/aheadterra_channel/42')

  // 2. Multipart mode (20-50 MB)
  const mp4Buf = Buffer.from('binary-mp4-data')
  const mpRes = await publishVideoToTelegram({
    videoUrl: 'https://media.aheadterra.com/large.mp4',
    videoSizeBytes: TELEGRAM_URL_UPLOAD_MAX_BYTES + 1,
    videoBuffer: mp4Buf,
    caption: 'Large video',
    durationSeconds: 180,
    env: TEST_ENV,
    fetchImpl: async (_url, init) => {
      assert.ok(init.body instanceof FormData)
      assert.equal(init.body.get('chat_id'), '@aheadterra_channel')
      assert.ok(init.body.get('video'))
      return new Response(JSON.stringify({
        ok: true,
        result: { message_id: 43, chat: { id: -100123456, username: 'aheadterra_channel' } },
      }), { status: 200 })
    },
  })
  assert.equal(mpRes.uploadMode, 'multipart')
  assert.equal(mpRes.messageId, '43')

  // 3. Rejects > 50 MB
  await assert.rejects(
    () => publishVideoToTelegram({
      videoUrl: 'https://media.aheadterra.com/huge.mp4',
      videoSizeBytes: TELEGRAM_MULTIPART_MAX_BYTES + 1,
      env: TEST_ENV,
    }),
    (err) => err.code === 'telegram_file_too_large' && !err.uncertain,
  )

  // 4. Rejects non-HTTPS URL
  await assert.rejects(
    () => publishVideoToTelegram({
      videoUrl: 'http://media.aheadterra.com/insecure.mp4',
      videoSizeBytes: 1000,
      env: TEST_ENV,
    }),
    (err) => err.code === 'telegram_invalid_video_url' && !err.uncertain,
  )

  // 5. Timeout -> uncertain, zero auto-retry, no token leak
  let calls = 0
  await assert.rejects(
    () => publishVideoToTelegram({
      videoUrl: 'https://media.aheadterra.com/short.mp4',
      videoSizeBytes: 1000,
      env: TEST_ENV,
      fetchImpl: async () => {
        calls += 1
        const abortErr = new Error('aborted')
        abortErr.name = 'AbortError'
        throw abortErr
      },
    }),
    (err) => err.code === 'telegram_publish_uncertain' && err.uncertain === true && !err.message.includes('SECRET_BOT_TOKEN_XYZ'),
  )
  assert.equal(calls, 1)
})

test('telegram-status and telegram-publish actions enforce guards, block uncertain retries, use multipart >20MB, and preserve other platforms', async () => {
  const verifiedStatus = {
    configured: true,
    connected: true,
    verified: true,
    canPostMessages: true,
    botUsername: 'aheadterrabot',
    channelTitle: 'AheadTerra Official',
    channelUsername: 'aheadterra_channel',
    channelId: '-100123456',
    lastError: '',
  }
  const baseDeps = (payload, extraServices = {}) => ({
    env: TEST_ENV,
    getPayload: async () => payload,
    services: {
      checkTelegramStatus: async () => verifiedStatus,
      headR2Object: async () => ({ contentLength: 10_000_000 }),
      publishVideoToTelegram: async (args) => {
        assert.equal(args.videoUrl, 'https://media.aheadterra.com/aheadterra/videos/job-1.mp4')
        return { messageId: '9001', chatId: '-100123456', postUrl: 'https://t.me/aheadterra_channel/9001', uploadMode: 'url' }
      },
      ...extraServices,
    },
  })

  const origFetch = globalThis.fetch
  globalThis.fetch = async () => new Response(JSON.stringify({ user: ADMIN }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  })
  try {
    // 1. telegram-status works without jobId
    const statusRes = await handleAiVideoRequest(
      makeRequest({ action: 'telegram-status' }),
      baseDeps(makePayload({ job: makeJob() })),
    )
    assert.equal(statusRes.status, 200)
    assert.equal((await statusRes.json()).connection.verified, true)

    // 2. Success preserves YT / FB / IG / Pinterest / Blog fields
    const okRes = await handleAiVideoRequest(
      makeRequest({ action: 'telegram-publish', postId: '6b32cdefa5a772166feec23b', jobId: '6b33a95314f5d804ef3de080' }),
      baseDeps(makePayload({ job: makeJob() })),
    )
    assert.equal(okRes.status, 200)
    const okJson = await okRes.json()
    assert.equal(okJson.job.telegramMessageId, '9001')
    assert.equal(okJson.job.telegramPostUrl, 'https://t.me/aheadterra_channel/9001')
    assert.equal(okJson.job.telegramPublishStatus, 'published')
    assert.equal(okJson.job.youtubeVideoId, 'yt-existing-123')
    assert.equal(okJson.job.facebookVideoId, '2095139574798243')
    assert.equal(okJson.job.instagramMediaId, 'ig-existing-999')
    assert.equal(okJson.job.pinterestPinId, 'pin-existing-777')
    assert.equal(okJson.job.sitePublishedVideoId, 'site-vid-1')
    assert.equal(okJson.job.status, 'approved')

    // 3. >20 MB uses downloadR2Object + multipart buffer
    let downloadCalled = false
    const mpRes = await handleAiVideoRequest(
      makeRequest({ action: 'telegram-publish', postId: '6b32cdefa5a772166feec23b', jobId: '6b33a95314f5d804ef3de080' }),
      baseDeps(makePayload({ job: makeJob() }), {
        headR2Object: async () => ({ contentLength: TELEGRAM_URL_UPLOAD_MAX_BYTES + 1024 }),
        downloadR2Object: async (key, outputPath) => {
          downloadCalled = true
          assert.equal(key, 'aheadterra/videos/job-1.mp4')
          await writeFile(outputPath, Buffer.from('r2-mp4-25mb-mock'))
        },
        publishVideoToTelegram: async (args) => {
          assert.ok(Buffer.isBuffer(args.videoBuffer))
          return { messageId: '9002', chatId: '-100123456', postUrl: 'https://t.me/aheadterra_channel/9002', uploadMode: 'multipart' }
        },
      }),
    )
    assert.equal(mpRes.status, 200)
    assert.equal(downloadCalled, true)

    // 4. Duplicate blocked
    const dupRes = await handleAiVideoRequest(
      makeRequest({ action: 'telegram-publish', postId: '6b32cdefa5a772166feec23b', jobId: '6b33a95314f5d804ef3de080' }),
      baseDeps(makePayload({ job: makeJob({ telegramMessageId: '9001', telegramPublishStatus: 'published' }) })),
    )
    assert.equal(dupRes.status, 409)
    assert.equal((await dupRes.json()).reason, 'telegram_already_published')

    // 5. Concurrent claim blocked
    const concRes = await handleAiVideoRequest(
      makeRequest({ action: 'telegram-publish', postId: '6b32cdefa5a772166feec23b', jobId: '6b33a95314f5d804ef3de080' }),
      baseDeps(makePayload({ job: makeJob(), allowClaim: false })),
    )
    assert.equal(concRes.status, 409)
    assert.equal((await concRes.json()).reason, 'telegram_publish_in_progress')

    // 6. Unapproved blocked
    const unappRes = await handleAiVideoRequest(
      makeRequest({ action: 'telegram-publish', postId: '6b32cdefa5a772166feec23b', jobId: '6b33a95314f5d804ef3de080' }),
      baseDeps(makePayload({ job: makeJob({ approved: false, status: 'draft' }) })),
    )
    assert.equal(unappRes.status, 409)
    assert.equal((await unappRes.json()).reason, 'approval_required')

    // 7. Unconfigured blocked (503)
    const uncfgRes = await handleAiVideoRequest(
      makeRequest({ action: 'telegram-publish', postId: '6b32cdefa5a772166feec23b', jobId: '6b33a95314f5d804ef3de080' }),
      baseDeps(makePayload({ job: makeJob() }), {
        checkTelegramStatus: async () => ({ configured: false, verified: false, canPostMessages: false }),
      }),
    )
    assert.equal(uncfgRes.status, 503)
    assert.equal((await uncfgRes.json()).reason, 'telegram_not_configured')

    // 8. Uncertain outcome sets status 'uncertain', redacts token, and blocks subsequent retry
    const uncPayload = makePayload({ job: makeJob() })
    const uncRes = await handleAiVideoRequest(
      makeRequest({ action: 'telegram-publish', postId: '6b32cdefa5a772166feec23b', jobId: '6b33a95314f5d804ef3de080' }),
      baseDeps(uncPayload, {
        publishVideoToTelegram: async () => {
          throw Object.assign(new Error('Timeout at /bot123456:SECRET_BOT_TOKEN_XYZ/sendVideo'), {
            code: 'telegram_publish_uncertain',
            uncertain: true,
          })
        },
      }),
    )
    assert.equal(uncRes.status, 409)
    const uncJson = await uncRes.json()
    assert.equal(uncJson.job.telegramPublishStatus, 'uncertain')
    assert.equal(uncJson.job.actions.publishToTelegram, false)
    assert.doesNotMatch(uncJson.message, /SECRET_BOT_TOKEN_XYZ/)

    const retryBlocked = await handleAiVideoRequest(
      makeRequest({ action: 'telegram-publish', postId: '6b32cdefa5a772166feec23b', jobId: '6b33a95314f5d804ef3de080' }),
      baseDeps(uncPayload),
    )
    assert.equal(retryBlocked.status, 409)
    assert.equal((await retryBlocked.json()).reason, 'telegram_publish_uncertain')

    // 9. Definite failure sets status 'failed' and remains retryable
    const defRes = await handleAiVideoRequest(
      makeRequest({ action: 'telegram-publish', postId: '6b32cdefa5a772166feec23b', jobId: '6b33a95314f5d804ef3de080' }),
      baseDeps(makePayload({ job: makeJob() }), {
        publishVideoToTelegram: async () => {
          throw Object.assign(new Error('Bad Request: chat not found'), {
            code: 'telegram_publish_failed',
            uncertain: false,
          })
        },
      }),
    )
    assert.equal(defRes.status, 502)
    const defJson = await defRes.json()
    assert.equal(defJson.job.telegramPublishStatus, 'failed')
    assert.equal(defJson.job.actions.publishToTelegram, true)

    // 10. R2 HEAD failure stops before calling sendVideo and stays retryable ('failed')
    let sendVideoCalledOnHeadErr = false
    const headErrRes = await handleAiVideoRequest(
      makeRequest({ action: 'telegram-publish', postId: '6b32cdefa5a772166feec23b', jobId: '6b33a95314f5d804ef3de080' }),
      baseDeps(makePayload({ job: makeJob() }), {
        headR2Object: async () => { throw new Error('R2 network error') },
        publishVideoToTelegram: async () => {
          sendVideoCalledOnHeadErr = true
          throw new Error('should not be called')
        },
      }),
    )
    assert.equal(headErrRes.status, 502)
    const headErrJson = await headErrRes.json()
    assert.equal(headErrJson.reason, 'telegram_r2_head_failed')
    assert.equal(headErrJson.uncertain, false)
    assert.equal(headErrJson.job.telegramPublishStatus, 'failed')
    assert.equal(headErrJson.job.actions.publishToTelegram, true)
    assert.equal(sendVideoCalledOnHeadErr, false)

    // 11. R2 HEAD missing/zero size stops before calling sendVideo and stays retryable ('failed')
    let sendVideoCalledOnMissingSize = false
    const missingSizeRes = await handleAiVideoRequest(
      makeRequest({ action: 'telegram-publish', postId: '6b32cdefa5a772166feec23b', jobId: '6b33a95314f5d804ef3de080' }),
      baseDeps(makePayload({ job: makeJob() }), {
        headR2Object: async () => ({ contentLength: 0 }),
        publishVideoToTelegram: async () => {
          sendVideoCalledOnMissingSize = true
          throw new Error('should not be called')
        },
      }),
    )
    assert.equal(missingSizeRes.status, 502)
    const missingSizeJson = await missingSizeRes.json()
    assert.equal(missingSizeJson.reason, 'telegram_r2_size_missing')
    assert.equal(missingSizeJson.uncertain, false)
    assert.equal(missingSizeJson.job.telegramPublishStatus, 'failed')
    assert.equal(missingSizeJson.job.actions.publishToTelegram, true)
    assert.equal(sendVideoCalledOnMissingSize, false)
  } finally {
    globalThis.fetch = origFetch
  }
})
