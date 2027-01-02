import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { mkdtemp, readFile, rm, stat, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import test from 'node:test'
import sharp from 'sharp'
import { getFfmpegPath, probeMediaDuration } from '../lib/aiVideo.js'
import { isSafePublicHttpsMediaUrl, loadBrandingPhotoDocument, publicJob, resolveBrandingPhotoBuffer } from '../lib/aiVideoHttp.js'
import {
  DEFAULT_BRANDING_CTA_TEXT,
  DEFAULT_SPOKEN_CTA_TEXT,
  appendBrandedOutroAndCta,
  appendSpokenCtaOnce,
  checkOutroDurationImpact,
  clampOutroDurationSeconds,
  createBrandedOutroPng,
  createOnScreenCtaCardPng,
  normalizeBrandingCtaSettings,
  probeHasAudioStream,
  resolveSocialCtaLine,
} from '../lib/brandingOutro.js'

test('resolveSocialCtaLine returns platform-specific Like/Share/Subscribe/Follow text', () => {
  assert.equal(resolveSocialCtaLine(['youtube']), 'Like, Share & Subscribe!')
  assert.equal(resolveSocialCtaLine(['instagram-reels']), 'Like, Share & Follow!')
  assert.equal(resolveSocialCtaLine(['facebook-page', 'threads']), 'Like, Share & Follow!')
  assert.equal(resolveSocialCtaLine(['youtube', 'instagram-reels']), 'Like, Share & Subscribe / Follow!')
  assert.equal(resolveSocialCtaLine([]), 'Like, Share & Subscribe / Follow!')
})

test('normalizeBrandingCtaSettings never falls back to personalAvatar and clamps outro duration', () => {
  const s = normalizeBrandingCtaSettings({
    personalAvatar: { id: 'abc', url: 'https://media.aheadterra.com/avatar.jpg' },
    outroDurationSeconds: 15,
    defaultCtaText: '',
  })
  assert.equal(s.brandingPhotoId, '')
  assert.equal(s.brandingPhotoUrl, '')
  assert.equal(s.outroDurationSeconds, 8)
  assert.equal(s.defaultCtaText, DEFAULT_BRANDING_CTA_TEXT)
  assert.equal(s.spokenCtaText, DEFAULT_SPOKEN_CTA_TEXT)
  assert.equal(clampOutroDurationSeconds(1), 3)
  assert.equal(clampOutroDurationSeconds(4.4), 4)
})

test('appendSpokenCtaOnce prevents duplicate CTA insertion', () => {
  const first = appendSpokenCtaOnce('Namaste dosto, aaj ka rashifal.', {
    publishTargets: ['youtube'],
  })
  assert.equal(first.appended, true)
  assert.match(first.text, /9336254564/)
  assert.match(first.text, /AheadTerra\.com/i)
  assert.match(first.text, /Subscribe/)

  const second = appendSpokenCtaOnce(first.text, {
    publishTargets: ['youtube'],
    alreadyAppended: false,
  })
  assert.equal(second.appended, false)
  assert.equal(second.text, first.text)

  const flagged = appendSpokenCtaOnce('Short script.', { alreadyAppended: true })
  assert.equal(flagged.appended, false)
  assert.equal(flagged.text, 'Short script.')
})

test('checkOutroDurationImpact flags platforms exceeding max duration after adding outro', () => {
  const threadsOver = checkOutroDurationImpact({
    mainDurationSec: 300,
    outroDurationSec: 4,
    outroEnabled: true,
    publishTargets: ['threads', 'youtube', 'linkedin'],
  })
  assert.equal(threadsOver.totalDurationSec, 304)
  assert.equal(threadsOver.hasExceedingTarget, true)
  assert.equal(threadsOver.exceedingTargets.length, 1)
  assert.equal(threadsOver.exceedingTargets[0].target, 'threads')

  const noOutro = checkOutroDurationImpact({
    mainDurationSec: 300,
    outroDurationSec: 4,
    outroEnabled: false,
    publishTargets: ['threads'],
  })
  assert.equal(noOutro.hasExceedingTarget, false)
  assert.equal(noOutro.totalDurationSec, 300)
})

test('createBrandedOutroPng and createOnScreenCtaCardPng render valid 9:16 and 16:9 PNGs without cropping synthetic photo', async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'aheadterra-outro-test-'))
  try {
    // Wide 800x400 synthetic photo (proves fit:'contain' never stretches or crashes)
    const photoBuffer = await sharp({
      create: { width: 800, height: 400, channels: 4, background: { r: 217, g: 119, b: 6, alpha: 1 } },
    }).png().toBuffer()

    const shortOutro = path.join(dir, 'outro-9x16.png')
    const shortRes = await createBrandedOutroPng(shortOutro, {
      spec: { width: 1080, height: 1920 },
      publishTargets: ['youtube', 'instagram-reels'],
      photoBuffer,
    })
    assert.equal(shortRes.hasPhoto, true)
    const shortMeta = await sharp(shortOutro).metadata()
    assert.equal(shortMeta.width, 1080)
    assert.equal(shortMeta.height, 1920)
    assert.ok((await stat(shortOutro)).size > 20_000)

    const longOutro = path.join(dir, 'outro-16x9.png')
    const longRes = await createBrandedOutroPng(longOutro, {
      spec: { width: 1920, height: 1080 },
      publishTargets: ['youtube'],
      photoBuffer,
    })
    assert.equal(longRes.hasPhoto, true)
    const longMeta = await sharp(longOutro).metadata()
    assert.equal(longMeta.width, 1920)
    assert.equal(longMeta.height, 1080)
    assert.ok((await stat(longOutro)).size > 20_000)

    const cardPath = path.join(dir, 'cta-card-9x16.png')
    const card = await createOnScreenCtaCardPng(cardPath, {
      spec: { width: 1080, height: 1920 },
      publishTargets: ['instagram-reels'],
    })
    assert.ok(card.width > 500)
    assert.ok(card.height > 100)
    assert.ok((await stat(cardPath)).size > 5_000)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test('appendBrandedOutroAndCta handles silent input video with no audio track and preserves A/V sync', async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'aheadterra-silent-outro-'))
  try {
    const silentMp4 = path.join(dir, 'silent.mp4')
    const outMp4 = path.join(dir, 'output.mp4')
    // Create a 2s 1080x1920 video with NO audio stream (-an)
    await new Promise((resolve, reject) => {
      const child = spawn(getFfmpegPath(), [
        '-y',
        '-f', 'lavfi',
        '-i', 'color=c=0x1e293b:s=1080x1920:d=2:r=24',
        '-c:v', 'libx264',
        '-preset', 'ultrafast',
        '-pix_fmt', 'yuv420p',
        '-an',
        silentMp4,
      ], { stdio: ['ignore', 'ignore', 'pipe'] })
      child.on('error', reject)
      child.on('close', (code) => (code === 0 ? resolve() : reject(new Error(`ffmpeg exited ${code}`))))
    })
    assert.equal(await probeHasAudioStream(silentMp4), false)

    const result = await appendBrandedOutroAndCta({
      inputPath: silentMp4,
      outputPath: outMp4,
      spec: { width: 1080, height: 1920 },
      mainDurationSec: 2,
      onScreenCtaEnabled: true,
      outroEnabled: true,
      outroDurationSec: 3,
      publishTargets: ['youtube', 'threads'],
    })
    assert.equal(result.applied, true)
    assert.equal(result.addedSilentAudio, true)
    assert.equal(result.outroDurationSec, 3)
    assert.equal(await probeHasAudioStream(outMp4), true)
    const dur = await probeMediaDuration(outMp4)
    assert.ok(dur >= 4.5 && dur <= 5.8, `Expected ~5s merged duration, got ${dur}s`)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test('finalize duration overrun warning calculation reports actual post-outro duration breaches', () => {
  const res = checkOutroDurationImpact({
    mainDurationSec: 304.2,
    outroDurationSec: 0,
    outroEnabled: false,
    publishTargets: ['threads', 'instagram-reels', 'youtube'],
  })
  assert.equal(res.totalDurationSec, 304.2)
  assert.equal(res.exceedingTargets.length, 1)
  assert.equal(res.exceedingTargets[0].target, 'threads')
  assert.equal(res.exceedingTargets[0].overBySeconds, 4.2)
})

test('resolveBrandingPhotoBuffer falls back to publicMediaAssetUrl when downloadAvatarMedia fails and logs errors explicitly', async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'aheadterra-bphoto-'))
  try {
    const outPath = path.join(dir, 'branding-photo.bin')
    const sampleBytes = await sharp({
      create: { width: 120, height: 80, channels: 4, background: { r: 30, g: 64, b: 175, alpha: 1 } },
    }).png().toBuffer()

    const doc = {
      id: '6b38dcfb29ce2a49f97d9412',
      _objectKey: 'd52e3da2-2b89-4002-a601-accae18ae27b',
      filename: 'branding.png',
      url: '', // intentionally empty to prove fallback works even without doc.url
    }

    const warnings = []
    const errors = []
    const mockLogger = {
      warn: (...args) => warnings.push(args),
      error: (...args) => errors.push(args),
    }

    let fallbackUrlSeen = ''
    const buf = await resolveBrandingPhotoBuffer({
      bPhotoDoc: doc,
      bPhotoId: doc.id,
      jobId: 'job-1',
      outputPath: outPath,
      services: {
        downloadAvatarMedia: async () => {
          throw new Error('R2 head failed')
        },
        downloadUrl: async (url, target) => {
          fallbackUrlSeen = url
          await writeFile(target, sampleBytes)
        },
      },
      logger: mockLogger,
    })

    assert.equal(fallbackUrlSeen, 'https://media.aheadterra.com/aheadterra/media/public/d52e3da2-2b89-4002-a601-accae18ae27b/branding.png')
    assert.ok(Buffer.isBuffer(buf) && buf.equals(sampleBytes))
    assert.equal(warnings.length, 1)
    assert.equal(errors.length, 0)

    // Missing photo / both paths failing logs error and returns null (no avatar/stock substitution)
    const missingWarnings = []
    const missingErrors = []
    const failedBuf = await resolveBrandingPhotoBuffer({
      bPhotoDoc: doc,
      bPhotoId: doc.id,
      jobId: 'job-2',
      outputPath: path.join(dir, 'branding-fail.bin'),
      services: {
        downloadAvatarMedia: async () => { throw new Error('R2 unavailable') },
        downloadUrl: async () => { throw new Error('HTTP 404') },
      },
      logger: {
        warn: (...args) => missingWarnings.push(args),
        error: (...args) => missingErrors.push(args),
      },
    })
    assert.equal(failedBuf, null)
    assert.equal(missingWarnings.length, 1)
    assert.equal(missingErrors.length, 1)

    // publicJob exposes outputDurationSec safely
    const pub = publicJob({
      id: 'job-3',
      title: 'Test',
      videoFormat: 'short',
      videoMode: 'face-free-scenes',
      durationSeconds: 22,
      outputDurationSec: 26.13,
      scenes: [],
    })
    assert.equal(pub.outputDurationSec, 26.13)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test('isSafePublicHttpsMediaUrl enforces HTTPS and blocks localhost, private IPv4/IPv6, credentials, and malformed URLs', () => {
  // Valid public HTTPS
  assert.equal(isSafePublicHttpsMediaUrl('https://media.aheadterra.com/aheadterra/media/public/abc/photo.png'), true)
  assert.equal(isSafePublicHttpsMediaUrl('https://cdn.example.org/img.jpg'), true)

  // Reject HTTP & non-HTTPS protocols
  assert.equal(isSafePublicHttpsMediaUrl('http://media.aheadterra.com/photo.png'), false)
  assert.equal(isSafePublicHttpsMediaUrl('file:///etc/passwd'), false)
  assert.equal(isSafePublicHttpsMediaUrl('data:image/png;base64,AAAA'), false)

  // Reject localhost & .local / .internal
  assert.equal(isSafePublicHttpsMediaUrl('https://localhost/photo.png'), false)
  assert.equal(isSafePublicHttpsMediaUrl('https://sub.localhost/photo.png'), false)
  assert.equal(isSafePublicHttpsMediaUrl('https://printer.local/photo.png'), false)
  assert.equal(isSafePublicHttpsMediaUrl('https://metadata.internal/photo.png'), false)

  // Reject private/reserved IPv4
  for (const ip of ['127.0.0.1', '10.0.0.1', '172.16.0.1', '172.31.255.254', '192.168.1.10', '169.254.169.254', '0.0.0.0', '100.64.0.1', '224.0.0.1']) {
    assert.equal(isSafePublicHttpsMediaUrl(`https://${ip}/photo.png`), false, `Expected ${ip} rejected`)
  }

  // Reject private/loopback/IPv4-mapped IPv6
  for (const ip6 of ['[::1]', '[::]', '[fc00::1]', '[fd12::1]', '[fe80::1]', '[ff02::1]', '[::ffff:127.0.0.1]', '[::ffff:10.0.0.1]', '[::ffff:192.168.1.1]', '[::ffff:169.254.169.254]', '[::ffff:7f00:1]']) {
    assert.equal(isSafePublicHttpsMediaUrl(`https://${ip6}/photo.png`), false, `Expected ${ip6} rejected`)
  }

  // Reject credentials, private R2, and malformed URLs
  assert.equal(isSafePublicHttpsMediaUrl('https://user:pass@media.aheadterra.com/photo.png'), false)
  assert.equal(isSafePublicHttpsMediaUrl('https://account.r2.cloudflarestorage.com/bucket/key'), false)
  assert.equal(isSafePublicHttpsMediaUrl('not-a-url'), false)
  assert.equal(isSafePublicHttpsMediaUrl(''), false)
})

test('partial brandingPhoto relationship fetches full public-media doc and renders into branded outro; outputDurationSec exists in schema', async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'aheadterra-partial-bphoto-'))
  try {
    const sampleBytes = await sharp({
      create: { width: 320, height: 240, channels: 4, background: { r: 217, g: 119, b: 6, alpha: 1 } },
    }).png().toBuffer()

    const fullDoc = {
      id: '6b38dcfb29ce2a49f97d9412',
      _objectKey: 'd52e3da2-2b89-4002-a601-accae18ae27b',
      filename: 'real-branding.png',
      url: 'https://media.aheadterra.com/aheadterra/media/public/d52e3da2-2b89-4002-a601-accae18ae27b/real-branding.png',
    }

    let findByIdCalls = 0
    const mockPayload = {
      findByID: async ({ collection, id }) => {
        findByIdCalls += 1
        assert.equal(collection, 'public-media')
        assert.equal(id, fullDoc.id)
        return fullDoc
      },
    }

    // Partial stub object (missing _objectKey, filename, url) MUST trigger payload.findByID
    const loaded = await loadBrandingPhotoDocument({
      payload: mockPayload,
      brandingPhoto: { id: fullDoc.id },
      bPhotoId: fullDoc.id,
      jobId: 'job-partial',
    })
    assert.equal(findByIdCalls, 1)
    assert.equal(loaded.filename, 'real-branding.png')

    const buf = await resolveBrandingPhotoBuffer({
      bPhotoDoc: loaded,
      bPhotoId: fullDoc.id,
      jobId: 'job-partial',
      outputPath: path.join(dir, 'photo.bin'),
      services: {
        downloadAvatarMedia: async () => { throw new Error('force fallback') },
        downloadUrl: async (_url, target) => { await writeFile(target, sampleBytes) },
      },
      logger: { warn: () => {}, error: () => {} },
    })
    assert.ok(Buffer.isBuffer(buf) && buf.length > 0)

    const outroPath = path.join(dir, 'outro-with-photo.png')
    const outroRes = await createBrandedOutroPng(outroPath, {
      spec: { width: 1080, height: 1920 },
      publishTargets: ['download-mp4'],
      photoBuffer: buf,
    })
    assert.equal(outroRes.hasPhoto, true)

    // Schema check: outputDurationSec is defined as read-only number (min 0) in AiVideoJobs.ts
    const schemaSrc = await readFile(new URL('../collections/AiVideoJobs.ts', import.meta.url), 'utf8')
    assert.match(schemaSrc, /\{\s*name:\s*'outputDurationSec',\s*type:\s*'number',\s*min:\s*0,\s*admin:\s*\{\s*readOnly:\s*true\s*\}\s*\}/)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test('createBrandedOutroPng covers 9:16 (1080x1920) and 16:9 (1280x720) edge-to-edge for portrait and landscape photos without stretching', async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'aheadterra-fullscreen-outro-'))
  try {
    // Distinct bright orange portrait (400x600) and emerald landscape (900x400) synthetic photos
    const portraitPhoto = await sharp({
      create: { width: 400, height: 600, channels: 4, background: { r: 220, g: 110, b: 20, alpha: 1 } },
    }).png().toBuffer()
    const landscapePhoto = await sharp({
      create: { width: 900, height: 400, channels: 4, background: { r: 20, g: 165, b: 105, alpha: 1 } },
    }).png().toBuffer()

    // 1. Portrait photo in 9:16 (1080x1920): top-left edge pixel MUST be orange photo (not dark navy)
    const pShort = path.join(dir, 'portrait-9x16.png')
    const pShortRes = await createBrandedOutroPng(pShort, {
      spec: { width: 1080, height: 1920 },
      publishTargets: ['youtube', 'instagram-reels'],
      photoBuffer: portraitPhoto,
    })
    assert.equal(pShortRes.hasPhoto, true)
    assert.equal(pShortRes.fitMode, 'cover')
    const pShortMeta = await sharp(pShort).metadata()
    assert.equal(pShortMeta.width, 1080)
    assert.equal(pShortMeta.height, 1920)
    const pShortCorner = await sharp(pShort).extract({ left: 10, top: 10, width: 1, height: 1 }).raw().toBuffer()
    assert.ok(pShortCorner[0] > 180 && pShortCorner[2] < 60, `Expected orange edge pixel, got RGB(${pShortCorner[0]},${pShortCorner[1]},${pShortCorner[2]})`)

    // 2. Portrait photo in 16:9 (1280x720): blurred edge-to-edge photo bg + uncropped portrait on left
    const pLong = path.join(dir, 'portrait-16x9.png')
    const pLongRes = await createBrandedOutroPng(pLong, {
      spec: { width: 1280, height: 720 },
      publishTargets: ['youtube'],
      photoBuffer: portraitPhoto,
    })
    assert.equal(pLongRes.fitMode, 'cover')
    assert.equal(pLongRes.layout, 'cover-blur-portrait')
    const pLongMeta = await sharp(pLong).metadata()
    assert.equal(pLongMeta.width, 1280)
    assert.equal(pLongMeta.height, 720)
    const pLongCorner = await sharp(pLong).extract({ left: 10, top: 10, width: 1, height: 1 }).raw().toBuffer()
    assert.ok(pLongCorner[0] > 80 && pLongCorner[2] < 40, `Expected darkened orange edge pixel in 16:9, got RGB(${pLongCorner[0]},${pLongCorner[1]},${pLongCorner[2]})`)

    // 3. Landscape photo in 9:16 (1080x1920) & 16:9 (1280x720): edge pixel MUST be emerald photo
    const lShort = path.join(dir, 'landscape-9x16.png')
    await createBrandedOutroPng(lShort, {
      spec: { width: 1080, height: 1920 },
      publishTargets: ['instagram-reels'],
      photoBuffer: landscapePhoto,
    })
    const lShortCorner = await sharp(lShort).extract({ left: 10, top: 10, width: 1, height: 1 }).raw().toBuffer()
    assert.ok(lShortCorner[1] > 130 && lShortCorner[0] < 60, `Expected green edge pixel in 9:16, got RGB(${lShortCorner[0]},${lShortCorner[1]},${lShortCorner[2]})`)

    const lLong = path.join(dir, 'landscape-16x9.png')
    await createBrandedOutroPng(lLong, {
      spec: { width: 1280, height: 720 },
      publishTargets: ['youtube'],
      photoBuffer: landscapePhoto,
    })
    const lLongCorner = await sharp(lLong).extract({ left: 10, top: 10, width: 1, height: 1 }).raw().toBuffer()
    assert.ok(lLongCorner[1] > 60 && lLongCorner[0] < 40, `Expected darkened green edge pixel in 16:9, got RGB(${lLongCorner[0]},${lLongCorner[1]},${lLongCorner[2]})`)

    // 4. Fallback without photo uses clean gradient (no personalAvatar/stock substitution)
    const noPhoto = path.join(dir, 'no-photo.png')
    const noPhotoRes = await createBrandedOutroPng(noPhoto, {
      spec: { width: 1280, height: 720 },
      publishTargets: ['youtube'],
    })
    assert.equal(noPhotoRes.hasPhoto, false)
    assert.equal(noPhotoRes.fitMode, 'fallback')
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test('Long 16:9 uses dedicated landscape photo edge-to-edge when provided, and falls back to blurred bg + uncropped portrait when absent', async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'aheadterra-landscape-bphoto-'))
  try {
    const portraitPhoto = await sharp({
      create: { width: 400, height: 600, channels: 4, background: { r: 220, g: 110, b: 20, alpha: 1 } },
    }).png().toBuffer()
    const landscapePhoto = await sharp({
      create: { width: 1280, height: 720, channels: 4, background: { r: 20, g: 120, b: 210, alpha: 1 } },
    }).png().toBuffer()

    // Dedicated landscape photo provided -> full-cover using landscapePhotoBuffer
    const withLandscape = path.join(dir, 'long-with-landscape.png')
    const r1 = await createBrandedOutroPng(withLandscape, {
      spec: { width: 1280, height: 720 },
      publishTargets: ['youtube'],
      photoBuffer: portraitPhoto,
      landscapePhotoBuffer: landscapePhoto,
    })
    assert.equal(r1.hasPhoto, true)
    assert.equal(r1.photoSourceUsed, 'landscape')
    assert.equal(r1.layout, 'full-cover')
    const topLeftBlue = await sharp(withLandscape).extract({ left: 10, top: 10, width: 1, height: 1 }).raw().toBuffer()
    assert.ok(topLeftBlue[2] > 180 && topLeftBlue[0] < 60, `Expected blue landscape photo edge, got RGB(${topLeftBlue[0]},${topLeftBlue[1]},${topLeftBlue[2]})`)

    // Landscape photo absent -> blurred bg + uncropped portrait fallback
    const withoutLandscape = path.join(dir, 'long-fallback-portrait.png')
    const r2 = await createBrandedOutroPng(withoutLandscape, {
      spec: { width: 1280, height: 720 },
      publishTargets: ['youtube'],
      photoBuffer: portraitPhoto,
      landscapePhotoBuffer: null,
    })
    assert.equal(r2.hasPhoto, true)
    assert.equal(r2.photoSourceUsed, 'portrait')
    assert.equal(r2.layout, 'cover-blur-portrait')

    // Short 9:16 ALWAYS uses portrait photo even if landscape photo is also present
    const shortRes = await createBrandedOutroPng(path.join(dir, 'short-prefers-portrait.png'), {
      spec: { width: 1080, height: 1920 },
      publishTargets: ['instagram-reels'],
      photoBuffer: portraitPhoto,
      landscapePhotoBuffer: landscapePhoto,
    })
    assert.equal(shortRes.photoSourceUsed, 'portrait')
    assert.equal(shortRes.layout, 'full-cover')

    // normalizeBrandingCtaSettings exposes both photo IDs independently without personalAvatar fallback
    const norm = normalizeBrandingCtaSettings({
      personalAvatar: { id: 'avatar-99', url: 'https://media.aheadterra.com/avatar.jpg' },
      brandingPhoto: { id: 'portrait-1', url: 'https://media.aheadterra.com/p.png' },
      brandingPhotoLandscape: { id: 'landscape-1', url: 'https://media.aheadterra.com/l.png' },
    })
    assert.equal(norm.brandingPhotoId, 'portrait-1')
    assert.equal(norm.brandingPhotoLandscapeId, 'landscape-1')
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})
