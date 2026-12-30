import assert from 'node:assert/strict'
import test from 'node:test'
import {
  LINKEDIN_DEFAULT_API_VERSION,
  LINKEDIN_MAX_COMMENTARY_LENGTH,
  buildLinkedInPostCommentary,
  buildLinkedInPostUrl,
  createLinkedInVideoPost,
  finalizeLinkedInVideoUpload,
  linkedinApiVersion,
  publishVideoToLinkedIn,
  uploadLinkedInVideoParts,
} from '../lib/linkedinPublish.js'

test('linkedinApiVersion defaults to active 202611 and accepts valid YYYYMM override', () => {
  assert.equal(linkedinApiVersion({}), LINKEDIN_DEFAULT_API_VERSION)
  assert.equal(linkedinApiVersion({ LINKEDIN_API_VERSION: '202610' }), '202610')
  assert.equal(linkedinApiVersion({ LINKEDIN_API_VERSION: 'invalid' }), LINKEDIN_DEFAULT_API_VERSION)
})

test('buildLinkedInPostCommentary preserves blog link and respects 3000 char cap', () => {
  const text = buildLinkedInPostCommentary(
    { title: 'Short Title', youtubeDescription: 'A'.repeat(3500), showContactBranding: false },
    { slug: 'singh-rashi-2027' },
  )
  assert.ok(text.length <= LINKEDIN_MAX_COMMENTARY_LENGTH)
  assert.ok(text.includes('https://aheadterra.com/blog/singh-rashi-2027'))
})

test('publishVideoToLinkedIn runs initialize -> chunk PUT -> finalize -> poll -> post with commentary', async () => {
  const calls = []
  let pollCount = 0
  const videoBuffer = Buffer.from('0123456789')
  const fetchImpl = async (url, init = {}) => {
    const u = String(url)
    calls.push({ url: u, method: init.method, headers: init.headers, body: init.body })
    if (u.includes('action=initializeUpload')) {
      return new Response(JSON.stringify({
        value: {
          video: 'urn:li:video:vid-123',
          uploadToken: 'up-tok-1',
          uploadInstructions: [
            { uploadUrl: 'https://upload.linkedin.example/part1', firstByte: 0, lastByte: 4 },
            { uploadUrl: 'https://upload.linkedin.example/part2', firstByte: 5, lastByte: 9 },
          ],
        },
      }), { status: 200 })
    }
    if (u.endsWith('/part1')) {
      return new Response(null, { status: 200, headers: { ETag: 'etag-part-1' } })
    }
    if (u.endsWith('/part2')) {
      return new Response(null, { status: 200, headers: { ETag: 'etag-part-2' } })
    }
    if (u.includes('action=finalizeUpload')) {
      const body = JSON.parse(init.body)
      assert.deepEqual(body.finalizeUploadRequest.uploadedPartIds, ['etag-part-1', 'etag-part-2'])
      assert.equal(body.finalizeUploadRequest.uploadToken, 'up-tok-1')
      return new Response('{}', { status: 200 })
    }
    if (u.includes('/rest/videos/urn%3Ali%3Avideo%3Avid-123')) {
      pollCount += 1
      return new Response(JSON.stringify({ status: pollCount >= 2 ? 'AVAILABLE' : 'PROCESSING' }), { status: 200 })
    }
    if (u.endsWith('/rest/posts')) {
      const body = JSON.parse(init.body)
      assert.equal(body.author, 'urn:li:person:member42')
      assert.equal(body.commentary, 'Hello LinkedIn')
      assert.equal(body.comment, undefined)
      assert.equal(body.content.media.id, 'urn:li:video:vid-123')
      assert.equal(init.headers['X-Restli-Protocol-Version'], '2.0.0')
      assert.equal(init.headers['Linkedin-Version'], '202611')
      return new Response('', { status: 201, headers: { 'x-restli-id': 'urn:li:share:987654' } })
    }
    throw new Error(`Unexpected URL: ${u}`)
  }

  const result = await publishVideoToLinkedIn({
    accessToken: 'li-tok-secret',
    authorUrn: 'urn:li:person:member42',
    videoBuffer,
    commentary: 'Hello LinkedIn',
    altText: 'Test video',
    fetchImpl,
    sleepImpl: async () => {},
    maxPollAttempts: 3,
    pollIntervalMs: 1,
  })
  assert.equal(result.videoUrn, 'urn:li:video:vid-123')
  assert.equal(result.postUrn, 'urn:li:share:987654')
  assert.equal(result.postUrl, buildLinkedInPostUrl('urn:li:share:987654'))
  assert.equal(pollCount, 2)
})

test('createLinkedInVideoPost marks 5xx, network error, and missing URN as uncertain', async () => {
  await assert.rejects(
    () => createLinkedInVideoPost({
      accessToken: 'tok',
      authorUrn: 'urn:li:person:1',
      videoUrn: 'urn:li:video:1',
      commentary: 'Hi',
      fetchImpl: async () => new Response('boom', { status: 503 }),
    }),
    (err) => err?.uncertain === true && err?.code === 'linkedin_publish_uncertain',
  )

  await assert.rejects(
    () => createLinkedInVideoPost({
      accessToken: 'tok',
      authorUrn: 'urn:li:person:1',
      videoUrn: 'urn:li:video:1',
      commentary: 'Hi',
      fetchImpl: async () => { throw new Error('network down') },
    }),
    (err) => err?.uncertain === true && err?.code === 'linkedin_publish_uncertain',
  )

  await assert.rejects(
    () => createLinkedInVideoPost({
      accessToken: 'tok',
      authorUrn: 'urn:li:person:1',
      videoUrn: 'urn:li:video:1',
      commentary: 'Hi',
      fetchImpl: async () => new Response('{}', { status: 201 }),
    }),
    (err) => err?.uncertain === true && err?.code === 'linkedin_publish_uncertain',
  )
})

test('createLinkedInVideoPost marks 401 as non-uncertain linkedin_token_expired and redacts token', async () => {
  const secretToken = 'secret-li-token-999'
  await assert.rejects(
    () => createLinkedInVideoPost({
      accessToken: secretToken,
      authorUrn: 'urn:li:person:1',
      videoUrn: 'urn:li:video:1',
      commentary: 'Hi',
      fetchImpl: async () => new Response(JSON.stringify({ message: `bad ${secretToken}` }), { status: 401 }),
    }),
    (err) => err?.uncertain === false && err?.code === 'linkedin_token_expired' && !err.message.includes(secretToken),
  )
})

test('uploadLinkedInVideoParts enforces HTTPS uploadUrl, valid integer byte ranges, and attaches videoUrn on error', async () => {
  const buf = Buffer.from('0123456789')
  const urn = 'urn:li:video:range-test'
  let fetchCalled = false
  const neverFetch = async () => {
    fetchCalled = true
    return new Response(null, { status: 200, headers: { ETag: 'e1' } })
  }

  for (const badUrl of ['', 'not-a-url', 'http://upload.linkedin.example/part', 'ftp://upload.linkedin.example/part', 'https://', 'https://:443/path']) {
    await assert.rejects(
      () => uploadLinkedInVideoParts({
        videoBuffer: buf,
        videoUrn: urn,
        uploadInstructions: [{ uploadUrl: badUrl, firstByte: 0, lastByte: 4 }],
        fetchImpl: neverFetch,
      }),
      (err) => err?.code === 'linkedin_upload_url_invalid' && err?.videoUrn === urn && err?.uncertain === false,
    )
  }

  for (const badRange of [
    { firstByte: -1, lastByte: 4 },
    { firstByte: 5, lastByte: 4 },
    { firstByte: 0, lastByte: 10 },
    { firstByte: 0.5, lastByte: 4 },
    { firstByte: '0', lastByte: 4 },
    { firstByte: 0 },
  ]) {
    await assert.rejects(
      () => uploadLinkedInVideoParts({
        videoBuffer: buf,
        videoUrn: urn,
        uploadInstructions: [{ uploadUrl: 'https://upload.linkedin.example/part', ...badRange }],
        fetchImpl: neverFetch,
      }),
      (err) => err?.code === 'linkedin_upload_range_invalid' && err?.videoUrn === urn && err?.uncertain === false,
    )
  }
  assert.equal(fetchCalled, false)

  // Valid single-byte and full-buffer boundaries succeed.
  const sentSizes = []
  const okParts = await uploadLinkedInVideoParts({
    videoBuffer: buf,
    videoUrn: urn,
    uploadInstructions: [
      { uploadUrl: 'https://upload.linkedin.example/p1', firstByte: 0, lastByte: 0 },
      { uploadUrl: 'https://upload.linkedin.example/p2', firstByte: 1, lastByte: 9 },
    ],
    fetchImpl: async (_url, init) => {
      sentSizes.push(init.body.length)
      return new Response(null, { status: 200, headers: { ETag: `etag-${sentSizes.length}` } })
    },
  })
  assert.deepEqual(sentSizes, [1, 9])
  assert.deepEqual(okParts, ['etag-1', 'etag-2'])

  // Chunk failure and finalize failure both attach videoUrn.
  await assert.rejects(
    () => uploadLinkedInVideoParts({
      videoBuffer: buf,
      videoUrn: urn,
      uploadInstructions: [{ uploadUrl: 'https://upload.linkedin.example/p1', firstByte: 0, lastByte: 4 }],
      fetchImpl: async () => new Response('fail', { status: 500 }),
    }),
    (err) => err?.code === 'linkedin_upload_chunk_failed' && err?.videoUrn === urn,
  )

  await assert.rejects(
    () => finalizeLinkedInVideoUpload({
      accessToken: 'tok',
      videoUrn: urn,
      uploadToken: 'u1',
      uploadedPartIds: ['etag-1'],
      fetchImpl: async () => new Response(JSON.stringify({ message: 'bad finalize' }), { status: 500 }),
    }),
    (err) => err?.code === 'linkedin_finalize_failed' && err?.videoUrn === urn,
  )
})
