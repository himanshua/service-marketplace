import assert from 'node:assert/strict'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import test from 'node:test'
import {
  addVideoToYouTubePlaylist,
  buildTimedHindiSrtFromJob,
  inferRequiresSyntheticMediaDisclosure,
  listYouTubePlaylists,
  uploadToYouTube,
  uploadYouTubeCaptions,
  youtubeMetadata,
} from '../lib/aiVideo.js'
import { handleAiVideoRequest, syncYouTubeVideoToPost } from '../lib/aiVideoHttp.js'
import { YOUTUBE_SCOPES, encryptYouTubeToken } from '../lib/youtubeOAuth.js'

const TEST_ENV = {
  AHEADTERRA_API_URL: 'https://api.example.test',
  YOUTUBE_GOOGLE_CLIENT_ID: 'client-id',
  YOUTUBE_GOOGLE_CLIENT_SECRET: 'client-secret',
  YOUTUBE_REFRESH_TOKEN: 'refresh-token',
  YOUTUBE_EXPECTED_CHANNEL_HANDLE: '@himanshutiwari8855',
  YOUTUBE_TOKEN_ENCRYPTION_KEY: '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef',
}

test('YOUTUBE_SCOPES includes youtube.force-ssl for captions and playlist insert', () => {
  assert.ok(YOUTUBE_SCOPES.includes('https://www.googleapis.com/auth/youtube.force-ssl'))
})

test('youtubeMetadata defaults privacyStatus to public and honors overrides', () => {
  const defaultMeta = youtubeMetadata({
    videoFormat: 'short',
    title: 'मिथुन राशि आज का राशिफल',
    description: 'आज का राशिफल',
    tags: [{ tag: 'Mithun Rashi' }],
  }, {})
  assert.equal(defaultMeta.privacyStatus, 'public')
  assert.equal(defaultMeta.madeForKids, false)
  assert.equal(defaultMeta.alteredContent, false)

  const overrideMeta = youtubeMetadata({
    videoFormat: 'short',
    title: 'Test',
    youtubePrivacyStatus: 'unlisted',
    youtubeMadeForKids: true,
    youtubeAlteredContent: true,
    youtubePlaylistId: 'PL12345',
  }, { YOUTUBE_DEFAULT_PRIVACY: 'private' })
  assert.equal(overrideMeta.privacyStatus, 'unlisted')
  assert.equal(overrideMeta.madeForKids, true)
  assert.equal(overrideMeta.alteredContent, true)
  assert.equal(overrideMeta.playlistId, 'PL12345')

  assert.equal(inferRequiresSyntheticMediaDisclosure({ videoMode: 'face-free-scenes', scenes: [] }), false)
  assert.equal(inferRequiresSyntheticMediaDisclosure({ videoMode: 'intro-outro-anime', scenes: [] }), false)
  assert.equal(inferRequiresSyntheticMediaDisclosure({ videoMode: 'full-face-lipsync', scenes: [] }), true)
  assert.equal(inferRequiresSyntheticMediaDisclosure({ videoMode: 'hybrid-face-scenes', scenes: [] }), true)
  assert.equal(inferRequiresSyntheticMediaDisclosure({ videoMode: 'face-free-scenes', scenes: [{ sceneMode: 'avatar-lipsync' }] }), true)
  assert.equal(inferRequiresSyntheticMediaDisclosure({ videoMode: 'face-free-scenes', scenes: [{ provider: 'sync-labs' }] }), true)

  const lipSyncAuto = youtubeMetadata({ videoFormat: 'short', videoMode: 'full-face-lipsync', title: 'Avatar Test' }, {})
  assert.equal(lipSyncAuto.madeForKids, false)
  assert.equal(lipSyncAuto.alteredContent, true)

  const lipSyncManualOverride = youtubeMetadata({
    videoFormat: 'short',
    videoMode: 'full-face-lipsync',
    title: 'Avatar Override',
    youtubeAlteredContent: false,
  }, {})
  assert.equal(lipSyncManualOverride.alteredContent, false)
})

test('buildTimedHindiSrtFromJob creates valid timed Hindi SRT cues across scenes', () => {
  const srt = buildTimedHindiSrtFromJob({
    scenes: [
      { narration: 'मिथुन राशि वालों के लिए आज का दिन बहुत शुभ रहेगा।', audioDurationSec: 4 },
      { narration: 'व्यापार में नए अवसर मिल सकते हैं और आर्थिक स्थिति मजबूत होगी।', audioDurationSec: 5 },
    ],
  })
  assert.match(srt, /^1\n00:00:00,000 --> 00:00:04,000\nमिथुन राशि/)
  assert.match(srt, /2\n00:00:04,000 --> 00:00:09,000\nव्यापार में/)
})

test('uploadToYouTube uploads as Public, sets audience/synthetic disclosure, verifies privacy, uploads Hindi SRT, and adds to playlist', async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'yt-upload-test-'))
  const videoPath = path.join(dir, 'video.mp4')
  await writeFile(videoPath, Buffer.from('fake-mp4-bytes'))
  const calls = []
  const fetchImpl = async (url, init = {}) => {
    calls.push({ url: String(url), method: init.method || 'GET', headers: init.headers || {}, body: init.body })
    if (String(url).includes('/upload/youtube/v3/videos?uploadType=resumable')) {
      return new Response(null, { status: 200, headers: { location: 'https://upload.example.test/session-1' } })
    }
    if (String(url) === 'https://upload.example.test/session-1') {
      if (init.headers?.['Content-Length'] === '0') {
        return new Response(null, { status: 308 })
      }
      return new Response(JSON.stringify({ id: 'ytVid123' }), { status: 200, headers: { 'Content-Type': 'application/json' } })
    }
    if (String(url).includes('/youtube/v3/videos?part=status&id=ytVid123')) {
      return new Response(JSON.stringify({ items: [{ status: { privacyStatus: 'public' } }] }), { status: 200 })
    }
    if (String(url).includes('/upload/youtube/v3/captions?uploadType=multipart')) {
      return new Response(JSON.stringify({ id: 'cap123' }), { status: 200 })
    }
    if (String(url).includes('/youtube/v3/playlistItems?part=snippet')) {
      return new Response(JSON.stringify({ id: 'pli123' }), { status: 200 })
    }
    return new Response('{}', { status: 404 })
  }
  try {
    const result = await uploadToYouTube({
      approved: true,
      outputKey: 'k/video.mp4',
      approvedOutputKey: 'k/video.mp4',
      videoFormat: 'short',
      title: 'Mithun Rashi Short',
      description: 'Daily forecast',
      language: 'hi',
      youtubePrivacyStatus: 'public',
      youtubeMadeForKids: false,
      youtubeAlteredContent: true,
      youtubePlaylistId: 'PL_HOROSCOPE',
      scenes: [{ narration: 'आज का दिन शुभ है।', audioDurationSec: 3 }],
      accessTokenOverride: 'mock-access-token',
      fetchImpl,
    }, videoPath, TEST_ENV)

    assert.equal(result.videoId, 'ytVid123')
    assert.equal(result.privacyStatusRequested, 'public')
    assert.equal(result.privacyStatusVerified, 'public')
    assert.equal(result.captionStatus, 'uploaded')
    assert.equal(result.playlistStatus, 'added')
    assert.equal(result.studioEditUrl, 'https://studio.youtube.com/video/ytVid123/edit')

    const sessionCall = calls.find((c) => c.url.includes('uploadType=resumable'))
    const sessionBody = JSON.parse(sessionCall.body)
    assert.equal(sessionBody.status.privacyStatus, 'public')
    assert.equal(sessionBody.status.selfDeclaredMadeForKids, false)
    assert.equal(sessionBody.status.containsSyntheticMedia, true)
    assert.equal(sessionBody.snippet.defaultLanguage, 'hi')

    const captionCall = calls.find((c) => c.url.includes('/captions?uploadType=multipart'))
    assert.ok(captionCall)
    assert.match(Buffer.from(captionCall.body).toString('utf8'), /"language":"hi"/)
    assert.match(Buffer.from(captionCall.body).toString('utf8'), /आज का दिन शुभ है।/)

    const playlistCall = calls.find((c) => c.url.includes('/playlistItems?part=snippet'))
    assert.deepEqual(JSON.parse(playlistCall.body), {
      snippet: {
        playlistId: 'PL_HOROSCOPE',
        resourceId: { kind: 'youtube#video', videoId: 'ytVid123' },
      },
    })
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test('caption and playlist failures do not lose the uploaded video ID', async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'yt-partial-test-'))
  const videoPath = path.join(dir, 'video.mp4')
  await writeFile(videoPath, Buffer.from('fake-mp4-bytes'))
  const fetchImpl = async (url, init = {}) => {
    if (String(url).includes('uploadType=resumable')) {
      return new Response(null, { status: 200, headers: { location: 'https://upload.example.test/s2' } })
    }
    if (String(url) === 'https://upload.example.test/s2') {
      if (init.headers?.['Content-Length'] === '0') return new Response(null, { status: 308 })
      return new Response(JSON.stringify({ id: 'ytVid999' }), { status: 200 })
    }
    if (String(url).includes('/videos?part=status')) {
      return new Response(JSON.stringify({ items: [{ status: { privacyStatus: 'public' } }] }), { status: 200 })
    }
    if (String(url).includes('/captions')) return new Response('insufficient scope', { status: 403 })
    if (String(url).includes('/playlistItems')) return new Response('insufficient scope', { status: 403 })
    return new Response('{}', { status: 404 })
  }
  try {
    const result = await uploadToYouTube({
      approved: true,
      outputKey: 'k/video.mp4',
      approvedOutputKey: 'k/video.mp4',
      videoFormat: 'short',
      title: 'Test',
      youtubePlaylistId: 'PL_FAIL',
      scenes: [{ narration: 'नमस्ते', audioDurationSec: 2 }],
      accessTokenOverride: 'mock-token',
      fetchImpl,
    }, videoPath, TEST_ENV)
    assert.equal(result.videoId, 'ytVid999')
    assert.equal(result.captionStatus, 'failed')
    assert.equal(result.playlistStatus, 'failed')
    assert.match(result.captionError, /403/)
    assert.match(result.playlistError, /403/)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test('listYouTubePlaylists, uploadYouTubeCaptions, and addVideoToYouTubePlaylist work as expected', async () => {
  const playlists = await listYouTubePlaylists({
    accessToken: 'tok',
    fetchImpl: async () => new Response(JSON.stringify({
      items: [{ id: 'PL1', snippet: { title: 'Daily Rashifal' }, contentDetails: { itemCount: 12 } }],
    }), { status: 200 }),
  })
  assert.deepEqual(playlists, [{ id: 'PL1', title: 'Daily Rashifal', itemCount: 12 }])

  const cap = await uploadYouTubeCaptions({
    videoId: 'v1',
    srtContent: '1\n00:00:00,000 --> 00:00:02,000\nनमस्ते\n',
    accessToken: 'tok',
    fetchImpl: async () => new Response(JSON.stringify({ id: 'c1' }), { status: 200 }),
  })
  assert.equal(cap.status, 'uploaded')

  const pl = await addVideoToYouTubePlaylist({
    videoId: 'v1',
    playlistId: 'PL1',
    accessToken: 'tok',
    fetchImpl: async () => new Response(JSON.stringify({ id: 'pi1' }), { status: 200 }),
  })
  assert.equal(pl.status, 'added')
})

test('handleAiVideoRequest youtube-playlists and upload endpoints pass settings and return manual Related Video note', async () => {
  const encrypted = encryptYouTubeToken('stored-refresh-token', TEST_ENV)
  const connectionDoc = {
    id: 'conn1',
    ownerId: 'admin-1',
    status: 'connected',
    channelId: 'UC123',
    channelHandle: '@himanshutiwari8855',
    verifiedAt: new Date().toISOString(),
    refreshTokenCiphertext: encrypted.ciphertext,
    refreshTokenIv: encrypted.iv,
    refreshTokenTag: encrypted.tag,
  }
  const jobDoc = {
    id: '507f1f77bcf86cd799439988',
    title: 'Mithun Short',
    videoFormat: 'short',
    videoMode: 'face-free-scenes',
    durationSeconds: 60,
    language: 'hi',
    status: 'approved',
    approved: true,
    outputKey: 'out/video.mp4',
    outputUrl: 'https://media.aheadterra.com/out/video.mp4',
    approvedOutputKey: 'out/video.mp4',
    scenes: [{ order: 0, heading: 'Scene 1', narration: 'मिथुन राशि के लिए शुभ समाचार।', audioDurationSec: 4 }],
    youtubeVideoId: '',
  }
  let capturedUploadInput = null
  const mockPayload = {
    db: {
      collections: {
        'ai-video-jobs': {
          findOneAndUpdate: async () => ({ ...jobDoc, status: 'uploading' }),
        },
      },
    },
    find: async ({ collection }) => collection === 'youtube-connections' ? { docs: [connectionDoc] } : { docs: [] },
    findByID: async ({ collection }) => collection === 'ai-video-jobs' ? { ...jobDoc } : null,
    update: async ({ data }) => Object.assign(jobDoc, data),
  }

  const origFetch = globalThis.fetch
  globalThis.fetch = async () => new Response(JSON.stringify({
    user: { id: 'admin-1', email: 'admin@test.com', role: 'useradmin' },
  }), { status: 200, headers: { 'Content-Type': 'application/json' } })
  try {
    const plRes = await handleAiVideoRequest(
      new Request('https://cms.aheadterra.com/api/cms-auth/ai-blog-video', {
        method: 'POST',
        headers: { Authorization: 'Bearer fake', 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'youtube-playlists' }),
      }),
      {
        getPayload: async () => mockPayload,
        env: TEST_ENV,
        services: {
          getYouTubeAccessToken: async () => 'mock-token',
          listYouTubePlaylists: async () => [{ id: 'PL_A', title: 'Shorts 2027', itemCount: 5 }],
        },
      },
    )
    const plJson = await plRes.json()
    assert.equal(plRes.status, 200)
    assert.equal(plJson.ok, true)
    assert.deepEqual(plJson.playlists, [{ id: 'PL_A', title: 'Shorts 2027', itemCount: 5 }])

    const uploadRes = await handleAiVideoRequest(
      new Request('https://cms.aheadterra.com/api/cms-auth/ai-blog-video', {
        method: 'POST',
        headers: { Authorization: 'Bearer fake', 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'upload',
          jobId: jobDoc.id,
          privacyStatus: 'public',
          madeForKids: false,
          alteredContent: true,
          playlistId: 'PL_A',
          playlistTitle: 'Shorts 2027',
        }),
      }),
      {
        getPayload: async () => mockPayload,
        env: TEST_ENV,
        services: {
          downloadR2Object: async (_key, outPath) => writeFile(outPath, Buffer.from('mp4')),
          uploadToYouTube: async (input) => {
            capturedUploadInput = input
            return {
              videoId: 'ytMock42',
              url: 'https://youtu.be/ytMock42',
              studioEditUrl: 'https://studio.youtube.com/video/ytMock42/edit',
              privacyStatusRequested: 'public',
              privacyStatusVerified: 'public',
              captionStatus: 'uploaded',
              playlistStatus: 'added',
            }
          },
        },
      },
    )
    const uploadJson = await uploadRes.json()
    assert.equal(uploadRes.status, 200)
    assert.equal(uploadJson.ok, true)
    assert.equal(capturedUploadInput.youtubePrivacyStatus, 'public')
    assert.equal(capturedUploadInput.youtubeMadeForKids, false)
    assert.equal(capturedUploadInput.youtubeAlteredContent, true)
    assert.equal(capturedUploadInput.youtubePlaylistId, 'PL_A')
    assert.match(capturedUploadInput.subtitleContent, /मिथुन राशि के लिए शुभ समाचार/)
    assert.equal(uploadJson.uploadSummary.privacyStatusVerified, 'public')
    assert.equal(uploadJson.uploadSummary.captionStatus, 'uploaded')
    assert.equal(uploadJson.uploadSummary.playlistStatus, 'added')
    assert.match(uploadJson.uploadSummary.relatedVideoNote, /YouTube Studio/)
  } finally {
    globalThis.fetch = origFetch
  }
})

test('syncYouTubeVideoToPost updates existing entry preserving R2 URL, is idempotent, and handles unpublished posts safely', async () => {
  const postDoc = {
    _id: '507f1f77bcf86cd799430001',
    id: '507f1f77bcf86cd799430001',
    siteKey: 'aheadterra',
    status: 'published',
    publishedAt: new Date(Date.now() - 60_000).toISOString(),
    videos: [{
      videoId: 'vid-1',
      jobId: '507f1f77bcf86cd799430002',
      title: 'Mithun Short',
      url: 'https://media.aheadterra.com/master/video.mp4',
    }],
  }
  let patchCount = 0
  const mockPayload = {
    findByID: async ({ collection }) => collection === 'posts' ? postDoc : null,
    db: {
      collections: {
        posts: {
          findOneAndUpdate: async (_query, update) => {
            patchCount += 1
            if (update?.$set) {
              postDoc.videos[0].youtubeVideoId = update.$set['videos.$.youtubeVideoId']
              postDoc.videos[0].youtubeUrl = update.$set['videos.$.youtubeUrl']
            }
            return postDoc
          },
        },
      },
    },
  }
  const job = {
    id: '507f1f77bcf86cd799430002',
    post: postDoc.id,
    youtubeVideoId: 'ytSync123',
    youtubeUrl: 'https://youtu.be/ytSync123',
    outputUrl: 'https://media.aheadterra.com/master/video.mp4',
    outputKey: 'master/video.mp4',
    approved: true,
    approvedOutputKey: 'master/video.mp4',
  }
  const first = await syncYouTubeVideoToPost(mockPayload, job, { id: 'admin-1' })
  assert.equal(first.synced, true)
  assert.equal(first.updatedExisting, true)
  assert.equal(postDoc.videos[0].url, 'https://media.aheadterra.com/master/video.mp4')
  assert.equal(postDoc.videos[0].youtubeVideoId, 'ytSync123')
  assert.equal(patchCount, 1)

  // Retry is idempotent
  const second = await syncYouTubeVideoToPost(mockPayload, job, { id: 'admin-1' })
  assert.equal(second.synced, true)
  assert.equal(second.alreadySynced, true)
  assert.equal(patchCount, 1)

  // Unpublished post skips safely without throwing
  const draftRes = await syncYouTubeVideoToPost({
    findByID: async () => ({
      id: 'draft-1',
      siteKey: 'aheadterra',
      status: 'draft',
      videos: [],
    }),
  }, { ...job, post: 'draft-1' }, { id: 'admin-1' })
  assert.equal(draftRes.synced, false)
  assert.equal(draftRes.reason, 'blog_post_not_published')
})
