import test from 'node:test'
import assert from 'node:assert/strict'
import path from 'node:path'
import { writeFile } from 'node:fs/promises'
import sharp from 'sharp'
import { MongoMemoryServer } from 'mongodb-memory-server'
import { mongooseAdapter } from '@payloadcms/db-mongodb'
import { buildConfig, getPayload } from 'payload'
import { Posts } from '../collections/Posts.ts'
import { PublicMedia } from '../collections/PublicMedia.ts'
import { VideoAssets } from '../collections/VideoAssets.ts'
import { AiVlogSettings } from '../collections/AiVlogSettings.ts'
import { AiVideoJobs } from '../collections/AiVideoJobs.ts'
import { AiVoiceAuditionReceipts } from '../collections/AiVoiceAuditionReceipts.ts'
import { MediaReconciliationLocks } from '../collections/MediaReconciliationLocks.ts'
import { handleAiVideoRequest } from '../lib/aiVideoHttp.js'
import { claimCloudflareImageRequest, cloudflareImageRequestHash } from '../lib/cloudflareSceneImages.js'

test('real Payload + MongoMemoryServer render-scene normalizes BSON ObjectId visualMedia from lean findOneAndUpdate', { timeout: 60_000 }, async () => {
  const originalFetch = global.fetch
  const mongod = await MongoMemoryServer.create()
  const prevR2Bucket = process.env.R2_BUCKET
  delete process.env.R2_BUCKET
  let payload = null
  try {
    global.fetch = async () => new Response(JSON.stringify({
      user: { id: 'admin-bson', email: 'admin@example.test', role: 'useradmin' },
    }), { status: 200, headers: { 'Content-Type': 'application/json' } })

    const TestPublicMedia = {
      ...PublicMedia,
      fields: [
        { name: 'altText', type: 'text' },
        { name: 'siteKey', type: 'text' },
        { name: 'mimeType', type: 'text' },
        { name: 'filename', type: 'text' },
        { name: 'filesize', type: 'number' },
        { name: 'r2Key', type: 'text' },
        { name: 'url', type: 'text' },
      ],
      upload: false,
      hooks: {},
    }

    const config = await buildConfig({
      secret: 'test-secret',
      collections: [Posts, TestPublicMedia, VideoAssets, AiVlogSettings, AiVideoJobs, AiVoiceAuditionReceipts, MediaReconciliationLocks],
      db: mongooseAdapter({ url: mongod.getUri() }),
      sharp,
    })
    payload = await getPayload({ config })
    await payload.db.collections['media-reconciliation-locks'].createIndexes()
    const lockIndexes = await payload.db.collections['media-reconciliation-locks'].collection.indexes()
    assert.ok(lockIndexes.some((index) => index?.name === 'lockKey_1' && index?.unique === true))
    const requestHash = cloudflareImageRequestHash({
      jobId: 'concurrent-job',
      entityType: 'scene-image',
      entityId: '0',
      prompt: 'career visual',
    })
    const claims = await Promise.all([
      claimCloudflareImageRequest(payload, {
        jobId: 'concurrent-job',
        entityType: 'scene-image',
        entityId: '0',
        requestHash,
      }),
      claimCloudflareImageRequest(payload, {
        jobId: 'concurrent-job',
        entityType: 'scene-image',
        entityId: '0',
        requestHash,
      }),
    ])
    assert.equal(claims.filter((claim) => claim.duplicate === false).length, 1)
    assert.equal(claims.filter((claim) => claim.duplicate === true).length, 1)

    const legacyId = '507f1f77bcf86cd799439077'
    await payload.db.collections['ai-video-jobs'].collection.insertOne({
      _id: new (await import('mongoose')).Types.ObjectId(legacyId),
      title: 'Legacy no-version job',
      videoFormat: 'short',
      videoMode: 'face-free-scenes',
      durationSeconds: 60,
      language: 'hi',
      status: 'preview-ready',
      scenes: [],
      visualTimeline: [],
      createdAt: new Date('2026-12-24T12:00:00.000Z'),
      updatedAt: new Date('2026-12-24T12:00:00.000Z'),
    })
    const hydratedLegacy = await payload.findByID({
      collection: 'ai-video-jobs',
      id: legacyId,
      depth: 0,
      overrideAccess: true,
    })
    assert.equal(hydratedLegacy.visualTimelineWorkflowVersion, undefined)
    const legacyFinalize = await handleAiVideoRequest(new Request('https://cms.test/api/cms-auth/ai-blog-video', {
      method: 'POST',
      headers: { Authorization: 'Bearer tok', 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'finalize',
        jobId: legacyId,
        videoFormat: 'short',
        videoMode: 'face-free-scenes',
        durationSeconds: 60,
      }),
    }), { getPayload: async () => payload, env: {} })
    assert.equal(legacyFinalize.status, 409)
    assert.equal((await legacyFinalize.json()).reason, 'visual_timeline_approval_required')

    const mediaDoc = await payload.create({
      collection: 'public-media',
      overrideAccess: true,
      data: {
        altText: 'NASA Mars',
        siteKey: 'blog-ai-scene',
        filename: 'nasa-mars.jpg',
        mimeType: 'image/jpeg',
        filesize: 1024,
        r2Key: 'nasa-mars.jpg',
        url: 'https://media.aheadterra.com/nasa-mars.jpg',
      },
    })
    const postDoc = await payload.create({
      collection: 'posts',
      overrideAccess: true,
      data: {
        title: 'Aries 2027 Test Post',
        slug: 'aries-2027-test-post',
        excerpt: 'Test excerpt for Aries 2027 BSON ObjectId regression test.',
        author: { displayName: 'AheadTerra Admin' },
        featuredImage: mediaDoc.id,
        status: 'published',
        content: {
          root: {
            type: 'root',
            format: '',
            indent: 0,
            version: 1,
            direction: 'ltr',
            children: [
              {
                type: 'paragraph',
                format: '',
                indent: 0,
                version: 1,
                direction: 'ltr',
                children: [{ type: 'text', text: 'मेष राशि 2027 का राशिफल।', version: 1 }],
              },
            ],
          },
        },
      },
    })

    const jobDoc = await payload.create({
      collection: 'ai-video-jobs',
      overrideAccess: true,
      data: {
        title: 'Aries 2027 BSON Test',
        post: String(postDoc.id),
        videoFormat: 'short',
        videoMode: 'face-free-scenes',
        durationSeconds: 60,
        status: 'script-ready',
        ownerId: 'admin-bson',
        scenes: [{
          order: 1,
          heading: 'Scene 1',
          narration: 'मेष राशि 2027 का राशिफल।',
          estimatedDuration: 54,
          visualMedia: String(mediaDoc.id),
          visualApproved: true,
          scriptApproved: true,
          audioApproved: true,
          status: 'pending',
        }],
      },
    })

    const res = await handleAiVideoRequest(new Request('https://cms.test/api/cms-auth/ai-blog-video', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer tok' },
      body: JSON.stringify({
        action: 'render-scene',
        jobId: String(jobDoc.id),
        sceneIndex: 0,
      }),
    }), {
      getPayload: async () => payload,
      env: { PAYLOAD_SECRET: 'test-secret' },
      services: {
        downloadAvatarMedia: async (_mediaObj, destPath) => {
          const png = await sharp({ create: { width: 64, height: 64, channels: 3, background: '#112233' } }).png().toBuffer()
          await writeFile(destPath, png)
        },
        synthesizeHindiAudio: async (_text, outPath) => {
          await writeFile(outPath, Buffer.from('RIFFwav'))
          return { audioPath: outPath, cues: [{ part: 'मेष', start: 0, end: 1000 }], timingMode: 'approximate' }
        },
        probeMediaDuration: async () => 54,
        renderFaceFreeScene: async ({ outputPath }) => {
          await writeFile(outputPath, Buffer.from('mp4'))
          return { path: outputPath, bytes: 3 }
        },
        uploadVideoArtifact: async (filePath, contentType) => ({
          key: `aheadterra/video/public/test/${path.basename(filePath)}`,
          url: `https://media.aheadterra.com/aheadterra/video/public/test/${path.basename(filePath)}`,
          contentType,
        }),
      },
    })

    const body = await res.json()
    assert.equal(res.status, 200, JSON.stringify(body))
    assert.equal(body.ok, true)
    assert.equal(body.job.status, 'preview-ready')
    assert.equal(body.job.scenes[0].status, 'rendered')
    assert.equal(body.job.scenes[0].visualMediaId, String(mediaDoc.id))
  } finally {
    global.fetch = originalFetch
    if (prevR2Bucket !== undefined) process.env.R2_BUCKET = prevR2Bucket
    await payload?.destroy?.().catch(() => {})
    await mongod.stop()
  }
})
