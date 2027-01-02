import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { mkdtemp, rm, stat } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import test from 'node:test'
import sharp from 'sharp'
import { getFfmpegPath, probeMediaDuration } from '../lib/aiVideo.js'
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
