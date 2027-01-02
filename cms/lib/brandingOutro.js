import { existsSync } from 'node:fs'
import { mkdir, rm, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { spawn } from 'node:child_process'
import sharp from 'sharp'
import {
  PERMANENT_FOOTER_CALL,
  PERMANENT_FOOTER_SITE,
  PERMANENT_FOOTER_WHATSAPP,
  getFfmpegPath,
  renderBundledTextPng,
} from './aiVideo.js'

export const DEFAULT_BRANDING_CTA_TEXT =
  'Apni Kundali consultation aur apne jeevan ke sawalon ke personalized jawab ke liye aaj hi sampark karein.'

export const DEFAULT_SPOKEN_CTA_TEXT =
  'Agar aap apni Kundali ka personalized analysis chahte hain aur jeevan ke kisi bhi sawal ka sateek jawab paana chahte hain, toh abhi Call ya WhatsApp karein +91 9336254564 par, ya visit karein AheadTerra.com.'

export const PLATFORM_MAX_DURATION_SEC = Object.freeze({
  'threads': 300,
  'instagram-reels': 900,
  'pinterest-video-pin': 900,
  'linkedin': 900,
  'facebook-page': 1200,
  'x': 1200,
})

const SOCIAL_NON_YT_TARGETS = new Set([
  'facebook-page',
  'instagram-reels',
  'threads',
  'linkedin',
  'x',
  'pinterest-video-pin',
  'telegram-channel',
])

export function resolveSocialCtaLine(publishTargets = []) {
  const list = Array.isArray(publishTargets)
    ? publishTargets.map((item) => String(item || '').trim().toLowerCase()).filter(Boolean)
    : []
  const hasYouTube = list.includes('youtube')
  const hasSocial = list.some((t) => SOCIAL_NON_YT_TARGETS.has(t))
  if (hasYouTube && !hasSocial) return 'Like, Share & Subscribe!'
  if (!hasYouTube && hasSocial) return 'Like, Share & Follow!'
  return 'Like, Share & Subscribe / Follow!'
}

export function clampOutroDurationSeconds(value, fallback = 4) {
  const num = Number(value)
  if (!Number.isFinite(num) || num <= 0) return fallback
  return Math.max(3, Math.min(8, Math.round(num)))
}

export function normalizeBrandingCtaSettings(raw = {}) {
  const src = raw && typeof raw === 'object' ? raw : {}
  const defaultCtaText = String(src.defaultCtaText ?? '').trim().slice(0, 600) || DEFAULT_BRANDING_CTA_TEXT
  const spokenCtaText = String(src.spokenCtaText ?? '').trim().slice(0, 500) || DEFAULT_SPOKEN_CTA_TEXT
  const photoRel = src.brandingPhoto && typeof src.brandingPhoto === 'object'
    ? src.brandingPhoto
    : null
  const brandingPhotoId = String(photoRel?.id || (typeof src.brandingPhoto === 'string' ? src.brandingPhoto : '') || '').trim()
  const brandingPhotoUrl = String(photoRel?.url || src.brandingPhotoUrl || '').trim()
  const landscapeRel = src.brandingPhotoLandscape && typeof src.brandingPhotoLandscape === 'object'
    ? src.brandingPhotoLandscape
    : null
  const brandingPhotoLandscapeId = String(landscapeRel?.id || (typeof src.brandingPhotoLandscape === 'string' ? src.brandingPhotoLandscape : '') || '').trim()
  const brandingPhotoLandscapeUrl = String(landscapeRel?.url || src.brandingPhotoLandscapeUrl || '').trim()
  return {
    enabled: src.enabled !== false,
    includeSpokenCta: src.includeSpokenCta !== false,
    includeOnScreenCta: src.includeOnScreenCta !== false,
    includeBrandedOutro: src.includeBrandedOutro !== false,
    outroDurationSeconds: clampOutroDurationSeconds(src.outroDurationSeconds, 4),
    defaultCtaText,
    spokenCtaText,
    brandingPhotoId,
    brandingPhotoUrl,
    brandingPhotoLandscapeId,
    brandingPhotoLandscapeUrl,
  }
}

export function appendSpokenCtaOnce(narration, {
  spokenCtaText = DEFAULT_SPOKEN_CTA_TEXT,
  publishTargets = [],
  alreadyAppended = false,
} = {}) {
  const base = String(narration || '').trim()
  if (alreadyAppended) return { text: base, appended: false }
  const normalizedBase = base.toLowerCase()
  const hasContactAlready = normalizedBase.includes('9336254564') && normalizedBase.includes('aheadterra.com')
  if (hasContactAlready) return { text: base, appended: false }
  const cleanCta = String(spokenCtaText || DEFAULT_SPOKEN_CTA_TEXT).trim()
  const socialLine = resolveSocialCtaLine(publishTargets)
  const ctaBlock = `${cleanCta} ${socialLine}`.trim()
  if (!ctaBlock) return { text: base, appended: false }
  const next = base ? `${base}\n\n${ctaBlock}` : ctaBlock
  return { text: next, appended: true }
}

export function checkOutroDurationImpact({
  mainDurationSec = 0,
  outroDurationSec = 4,
  outroEnabled = true,
  publishTargets = [],
} = {}) {
  const main = Math.max(0, Number(mainDurationSec || 0))
  const outro = outroEnabled ? clampOutroDurationSeconds(outroDurationSec, 4) : 0
  const totalDurationSec = Number((main + outro).toFixed(2))
  const list = Array.isArray(publishTargets)
    ? publishTargets.map((item) => String(item || '').trim().toLowerCase()).filter(Boolean)
    : []
  const exceedingTargets = []
  for (const target of list) {
    const limit = PLATFORM_MAX_DURATION_SEC[target]
    if (limit && totalDurationSec > limit) {
      exceedingTargets.push({ target, limitSeconds: limit, totalDurationSec, overBySeconds: Number((totalDurationSec - limit).toFixed(2)) })
    }
  }
  return {
    mainDurationSec: main,
    outroDurationSec: outro,
    totalDurationSec,
    exceedingTargets,
    hasExceedingTarget: exceedingTargets.length > 0,
  }
}

export async function createOnScreenCtaCardPng(outputPath, {
  spec = {},
  ctaText = DEFAULT_BRANDING_CTA_TEXT,
  publishTargets = [],
} = {}) {
  const width = Number(spec?.width || 1080)
  const height = Number(spec?.height || 1920)
  const isShort = height > width
  const cardWidth = isShort ? Math.round(width * 0.88) : Math.round(width * 0.62)
  const padX = isShort ? 36 : 32
  const padY = isShort ? 26 : 20
  const maxTextW = Math.max(180, cardWidth - padX * 2)
  const socialLine = resolveSocialCtaLine(publishTargets)
  const titlePng = await renderBundledTextPng({
    text: String(ctaText || DEFAULT_BRANDING_CTA_TEXT).trim().slice(0, 180),
    color: '#FFFFFF',
    fontSize: isShort ? 28 : 22,
    maxWidth: maxTextW,
    align: 'center',
  })
  const contactPng = await renderBundledTextPng({
    text: `Call / WhatsApp: +91 9336254564  |  AheadTerra.com`,
    color: '#FDE68A',
    fontSize: isShort ? 24 : 20,
    maxWidth: maxTextW,
    align: 'center',
  })
  const socialPng = await renderBundledTextPng({
    text: socialLine,
    color: '#93C5FD',
    fontSize: isShort ? 23 : 19,
    maxWidth: maxTextW,
    align: 'center',
  })
  const cardHeight = padY * 2 + titlePng.height + 12 + contactPng.height + 10 + socialPng.height
  const radius = 24
  const bgSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="${cardWidth}" height="${cardHeight}" viewBox="0 0 ${cardWidth} ${cardHeight}">
  <rect x="0" y="0" width="${cardWidth}" height="${cardHeight}" rx="${radius}" ry="${radius}" fill="rgba(10,18,38,0.88)" stroke="rgba(253,230,138,0.65)" stroke-width="3"/>
</svg>`
  let top = padY
  const composites = [
    { input: titlePng.buffer, left: Math.max(0, Math.round((cardWidth - titlePng.width) / 2)), top },
  ]
  top += titlePng.height + 12
  composites.push({ input: contactPng.buffer, left: Math.max(0, Math.round((cardWidth - contactPng.width) / 2)), top })
  top += contactPng.height + 10
  composites.push({ input: socialPng.buffer, left: Math.max(0, Math.round((cardWidth - socialPng.width) / 2)), top })

  await mkdir(path.dirname(outputPath), { recursive: true })
  await sharp(Buffer.from(bgSvg)).composite(composites).png().toFile(outputPath)
  const x = Math.round((width - cardWidth) / 2)
  // Place in upper-middle safe area above captions and below top badge
  const y = isShort ? Math.round(height * 0.22) : Math.round(height * 0.14)
  return { outputPath, width: cardWidth, height: cardHeight, x, y }
}

/**
 * Generates a full-screen 9:16 (e.g. 1080x1920) or 16:9 (e.g. 1280x720 / 1920x1080)
 * branded outro PNG. When photoBuffer is provided, it covers the entire frame
 * edge-to-edge using fit: 'cover' with sharp.strategy.attention (never stretching)
 * and places legible CTA text over a smooth dark bottom scrim.
 */
export async function createBrandedOutroPng(outputPath, {
  spec = {},
  ctaText = DEFAULT_BRANDING_CTA_TEXT,
  publishTargets = [],
  photoBuffer = null,
  landscapePhotoBuffer = null,
} = {}) {
  const width = Math.max(320, Math.round(Number(spec?.width || 1080)))
  const height = Math.max(240, Math.round(Number(spec?.height || 1920)))
  const isShort = height > width
  const socialLine = resolveSocialCtaLine(publishTargets)

  // Scale typography cleanly across 1080x1920, 1280x720, and 1920x1080
  const scale = isShort ? width / 1080 : height / 720

  const fallbackBgSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#0B132B"/>
      <stop offset="55%" stop-color="#1C2541"/>
      <stop offset="100%" stop-color="#0F172A"/>
    </linearGradient>
  </defs>
  <rect width="${width}" height="${height}" fill="url(#bg)"/>
  <rect x="${Math.round(28 * scale)}" y="${Math.round(28 * scale)}" width="${width - Math.round(56 * scale)}" height="${height - Math.round(56 * scale)}" rx="${Math.round(28 * scale)}" fill="none" stroke="rgba(253,230,138,0.42)" stroke-width="${Math.max(2, Math.round(3 * scale))}"/>
</svg>`

  let baseBuffer = Buffer.from(fallbackBgSvg)
  let hasPhoto = false
  let useSideBySide = false
  let photoSourceUsed = 'none'
  const hasLandscape = Boolean(landscapePhotoBuffer && landscapePhotoBuffer.length > 0)
  const hasPortrait = Boolean(photoBuffer && photoBuffer.length > 0)

  if (!isShort && hasLandscape) {
    // Long 16:9 with dedicated landscape photo: full edge-to-edge cover, preserving aspect ratio.
    try {
      baseBuffer = await sharp(landscapePhotoBuffer)
        .rotate()
        .resize({ width, height, fit: 'cover', position: sharp.strategy.attention })
        .png()
        .toBuffer()
      hasPhoto = true
      useSideBySide = false
      photoSourceUsed = 'landscape'
    } catch {
      baseBuffer = Buffer.from(fallbackBgSvg)
      hasPhoto = false
    }
  }

  if (!hasPhoto && hasPortrait) {
    try {
      if (!isShort) {
        // Long 16:9 without landscape photo: blurred/darkened portrait edge-to-edge bg +
        // FULL uncropped portrait (fit:'inside') on the left + readable CTA on the right.
        useSideBySide = true
        const blurredBg = await sharp(photoBuffer)
          .rotate()
          .resize({ width, height, fit: 'cover', position: sharp.strategy.attention })
          .blur(32)
          .modulate({ brightness: 0.48, saturation: 0.9 })
          .png()
          .toBuffer()
        const fgMaxH = Math.round(height * 0.88)
        const fgMaxW = Math.round(width * 0.40)
        const fgPortrait = await sharp(photoBuffer)
          .rotate()
          .resize({ width: fgMaxW, height: fgMaxH, fit: 'inside' })
          .png()
          .toBuffer()
        const fgMeta = await sharp(fgPortrait).metadata()
        const fgW = Number(fgMeta.width || fgMaxW)
        const fgH = Number(fgMeta.height || fgMaxH)
        const fgLeft = Math.round((width * 0.44 - fgW) / 2)
        const fgTop = Math.round((height - fgH) / 2)
        const framePad = 6
        const frameSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <rect x="${fgLeft - framePad}" y="${fgTop - framePad}" width="${fgW + framePad * 2}" height="${fgH + framePad * 2}" rx="18" fill="rgba(8,14,32,0.5)" stroke="rgba(253,230,138,0.75)" stroke-width="3"/>
</svg>`
        baseBuffer = await sharp(blurredBg)
          .composite([
            { input: Buffer.from(frameSvg), left: 0, top: 0 },
            { input: fgPortrait, left: fgLeft, top: fgTop },
          ])
          .png()
          .toBuffer()
      } else {
        // Short 9:16: portrait photo full-screen edge-to-edge cover.
        baseBuffer = await sharp(photoBuffer)
          .rotate()
          .resize({
            width,
            height,
            fit: 'cover',
            position: sharp.strategy.attention,
          })
          .png()
          .toBuffer()
      }
      hasPhoto = true
      photoSourceUsed = 'portrait'
    } catch {
      baseBuffer = Buffer.from(fallbackBgSvg)
      hasPhoto = false
      useSideBySide = false
      photoSourceUsed = 'none'
    }
  }

  const composites = []

  // Smooth dark gradient scrim over full-screen photo for crisp legibility.
  if (hasPhoto && !useSideBySide) {
    const scrimStart = isShort ? '40%' : '26%'
    const scrimMid = isShort ? '62%' : '54%'
    const scrimSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <defs>
    <linearGradient id="scrim" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="rgba(8,14,32,0.0)"/>
      <stop offset="${scrimStart}" stop-color="rgba(8,14,32,0.08)"/>
      <stop offset="${scrimMid}" stop-color="rgba(8,14,32,0.72)"/>
      <stop offset="100%" stop-color="rgba(8,14,32,0.92)"/>
    </linearGradient>
  </defs>
  <rect width="${width}" height="${height}" fill="url(#scrim)"/>
</svg>`
    composites.push({ input: Buffer.from(scrimSvg), left: 0, top: 0 })
  }

  const textAreaLeft = useSideBySide ? Math.round(width * 0.45) : Math.round((isShort ? 80 : 72) * scale)
  const textAreaWidth = useSideBySide
    ? Math.max(240, width - textAreaLeft - Math.round(64 * scale))
    : Math.max(240, width - textAreaLeft * 2)

  const brandPng = await renderBundledTextPng({
    text: 'AHEADTERRA',
    color: '#FDE68A',
    fontSize: Math.round((isShort ? 50 : (useSideBySide ? 40 : 34)) * scale),
    maxWidth: textAreaWidth,
    align: 'center',
  })
  const headlinePng = await renderBundledTextPng({
    text: 'Personalized Kundali Consultation',
    color: '#FFFFFF',
    fontSize: Math.round((isShort ? 40 : (useSideBySide ? 32 : 28)) * scale),
    maxWidth: textAreaWidth,
    align: 'center',
  })
  const bodyPng = await renderBundledTextPng({
    text: String(ctaText || DEFAULT_BRANDING_CTA_TEXT).trim().slice(0, 320),
    color: '#F1F5F9',
    fontSize: Math.round((isShort ? 30 : (useSideBySide ? 23 : 20)) * scale),
    maxWidth: textAreaWidth,
    align: 'center',
  })
  const callPng = await renderBundledTextPng({
    text: `${PERMANENT_FOOTER_CALL}  |  ${PERMANENT_FOOTER_WHATSAPP}`,
    color: '#FFFFFF',
    fontSize: Math.round((isShort ? 28 : (useSideBySide ? 20 : 19)) * scale),
    maxWidth: textAreaWidth,
    align: 'center',
  })
  const sitePng = await renderBundledTextPng({
    text: PERMANENT_FOOTER_SITE,
    color: '#FDE68A',
    fontSize: Math.round((isShort ? 30 : (useSideBySide ? 23 : 21)) * scale),
    maxWidth: textAreaWidth,
    align: 'center',
  })
  const socialPng = await renderBundledTextPng({
    text: socialLine,
    color: '#93C5FD',
    fontSize: Math.round((isShort ? 32 : (useSideBySide ? 22 : 20)) * scale),
    maxWidth: textAreaWidth,
    align: 'center',
  })

  const pillPadX = Math.round((isShort ? 32 : 26) * scale)
  const pillPadY = Math.round((isShort ? 20 : 14) * scale)
  const pillGap = Math.round((isShort ? 10 : 8) * scale)
  const pillW = Math.min(textAreaWidth, Math.max(callPng.width, sitePng.width) + pillPadX * 2)
  const pillH = pillPadY * 2 + callPng.height + pillGap + sitePng.height
  const pillSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="${pillW}" height="${pillH}" viewBox="0 0 ${pillW} ${pillH}">
  <rect x="0" y="0" width="${pillW}" height="${pillH}" rx="${Math.round(18 * scale)}" fill="rgba(10,18,38,0.78)" stroke="rgba(253,230,138,0.75)" stroke-width="2"/>
</svg>`
  const pillBuf = await sharp(Buffer.from(pillSvg))
    .composite([
      { input: callPng.buffer, left: Math.max(0, Math.round((pillW - callPng.width) / 2)), top: pillPadY },
      { input: sitePng.buffer, left: Math.max(0, Math.round((pillW - sitePng.width) / 2)), top: pillPadY + callPng.height + pillGap },
    ])
    .png()
    .toBuffer()

  const gap1 = Math.round((isShort ? 20 : 16) * scale)
  const gap2 = Math.round((isShort ? 22 : 18) * scale)
  const gap3 = Math.round((isShort ? 34 : 26) * scale)
  const gap4 = Math.round((isShort ? 32 : 24) * scale)
  const totalBlockHeight = brandPng.height + gap1 + headlinePng.height + gap2 + bodyPng.height + gap3 + pillH + gap4 + socialPng.height

  const bottomMargin = Math.round((isShort ? 110 : 38) * scale)
  let cursorY = (hasPhoto && !useSideBySide)
    ? Math.max(Math.round(height * (isShort ? 0.45 : 0.30)), height - bottomMargin - totalBlockHeight)
    : Math.max(Math.round(24 * scale), Math.round((height - totalBlockHeight) / 2))

  composites.push({ input: brandPng.buffer, left: textAreaLeft + Math.max(0, Math.round((textAreaWidth - brandPng.width) / 2)), top: cursorY })
  cursorY += brandPng.height + gap1
  composites.push({ input: headlinePng.buffer, left: textAreaLeft + Math.max(0, Math.round((textAreaWidth - headlinePng.width) / 2)), top: cursorY })
  cursorY += headlinePng.height + gap2
  composites.push({ input: bodyPng.buffer, left: textAreaLeft + Math.max(0, Math.round((textAreaWidth - bodyPng.width) / 2)), top: cursorY })
  cursorY += bodyPng.height + gap3
  composites.push({ input: pillBuf, left: textAreaLeft + Math.max(0, Math.round((textAreaWidth - pillW) / 2)), top: cursorY })
  cursorY += pillH + gap4
  composites.push({ input: socialPng.buffer, left: textAreaLeft + Math.max(0, Math.round((textAreaWidth - socialPng.width) / 2)), top: Math.min(height - socialPng.height - Math.round(12 * scale), cursorY) })

  await mkdir(path.dirname(outputPath), { recursive: true })
  await sharp(baseBuffer).composite(composites).png().toFile(outputPath)
  return { outputPath, width, height, isShort, hasPhoto, photoSourceUsed, fitMode: hasPhoto ? 'cover' : 'fallback', layout: useSideBySide ? 'cover-blur-portrait' : (hasPhoto ? 'full-cover' : 'fallback') }
}

function runFfmpeg(args) {
  return new Promise((resolve, reject) => {
    const child = spawn(getFfmpegPath(), args, { stdio: ['ignore', 'ignore', 'pipe'] })
    let stderr = ''
    child.stderr.on('data', (chunk) => { stderr = (stderr + chunk.toString()).slice(-6000) })
    child.on('error', reject)
    child.on('close', (code) => {
      if (code === 0) resolve({ stderr })
      else reject(Object.assign(new Error(`FFmpeg branding outro step failed (code ${code}): ${stderr.slice(-400)}`), { code: 'outro_render_failed', stderr, status: 500 }))
    })
  })
}

export function probeHasAudioStream(filePath) {
  return new Promise((resolve) => {
    const child = spawn(getFfmpegPath(), ['-i', filePath, '-hide_banner'], { stdio: ['ignore', 'ignore', 'pipe'] })
    let stderr = ''
    child.stderr.on('data', (chunk) => { stderr = (stderr + chunk.toString()).slice(-8000) })
    child.on('error', () => resolve(false))
    child.on('close', () => {
      resolve(/Stream\s+#\d+:\d+[^:]*:\s*Audio:/i.test(stderr))
    })
  })
}

export async function appendBrandedOutroAndCta({
  inputPath,
  outputPath,
  spec = {},
  mainDurationSec = 0,
  onScreenCtaEnabled = false,
  outroEnabled = false,
  outroDurationSec = 4,
  ctaText = DEFAULT_BRANDING_CTA_TEXT,
  publishTargets = [],
  photoBuffer = null,
  landscapePhotoBuffer = null,
}) {
  if (!onScreenCtaEnabled && !outroEnabled) {
    return { applied: false, outroDurationSec: 0 }
  }
  const width = Number(spec?.width || 1080)
  const height = Number(spec?.height || 1920)
  const dir = path.dirname(outputPath)
  let mainWithCtaPath = inputPath
  const hasInputAudio = await probeHasAudioStream(inputPath)

  if (onScreenCtaEnabled) {
    const cardPath = path.join(dir, 'branding-cta-card.png')
    const card = await createOnScreenCtaCardPng(cardPath, { spec, ctaText, publishTargets })
    const startSec = Math.max(0, Number(mainDurationSec || 0) - 6).toFixed(2)
    const endSec = Math.max(Number(startSec) + 2, Number(mainDurationSec || 6)).toFixed(2)
    const overlaidPath = path.join(dir, 'main-with-cta-card.mp4')
    const overlayArgs = [
      '-y',
      '-i', inputPath,
      '-i', cardPath,
      ...(hasInputAudio ? [] : ['-f', 'lavfi', '-i', 'anullsrc=channel_layout=stereo:sample_rate=44100']),
      '-filter_complex', `[0:v][1:v]overlay=${card.x}:${card.y}:enable='between(t,${startSec},${endSec})'[vout]`,
      '-map', '[vout]',
      '-map', hasInputAudio ? '0:a:0' : '2:a:0',
      '-c:v', 'libx264',
      '-preset', 'ultrafast',
      '-crf', '22',
      '-pix_fmt', 'yuv420p',
      '-r', '24',
      '-c:a', 'aac',
      '-ar', '44100',
      '-ac', '2',
      '-b:a', '128k',
      ...(hasInputAudio ? [] : ['-shortest']),
      '-movflags', '+faststart',
      overlaidPath,
    ]
    await runFfmpeg(overlayArgs)
    mainWithCtaPath = overlaidPath
  }

  if (!outroEnabled) {
    if (mainWithCtaPath !== outputPath) {
      await runFfmpeg(['-y', '-i', mainWithCtaPath, '-c', 'copy', '-movflags', '+faststart', outputPath])
    }
    return { applied: true, onScreenCtaEnabled: true, outroEnabled: false, outroDurationSec: 0, addedSilentAudio: !hasInputAudio }
  }

  // Ensure main segment has a compatible 44.1kHz stereo AAC audio track before concat
  if (!onScreenCtaEnabled && !hasInputAudio) {
    const withAudioPath = path.join(dir, 'main-with-silent-audio.mp4')
    await runFfmpeg([
      '-y',
      '-i', mainWithCtaPath,
      '-f', 'lavfi',
      '-i', 'anullsrc=channel_layout=stereo:sample_rate=44100',
      '-map', '0:v:0',
      '-map', '1:a:0',
      '-c:v', 'copy',
      '-c:a', 'aac',
      '-ar', '44100',
      '-ac', '2',
      '-b:a', '128k',
      '-shortest',
      '-movflags', '+faststart',
      withAudioPath,
    ])
    mainWithCtaPath = withAudioPath
  }

  const safeOutroDur = clampOutroDurationSeconds(outroDurationSec, 4)
  const outroPngPath = path.join(dir, 'branded-outro.png')
  await createBrandedOutroPng(outroPngPath, { spec, ctaText, publishTargets, photoBuffer, landscapePhotoBuffer })

  const outroMp4Path = path.join(dir, 'branded-outro.mp4')
  await runFfmpeg([
    '-y',
    '-loop', '1',
    '-i', outroPngPath,
    '-f', 'lavfi',
    '-i', 'anullsrc=channel_layout=stereo:sample_rate=44100',
    '-t', String(safeOutroDur),
    '-vf', `scale=${width}:${height},format=yuv420p`,
    '-c:v', 'libx264',
    '-preset', 'ultrafast',
    '-crf', '22',
    '-pix_fmt', 'yuv420p',
    '-r', '24',
    '-c:a', 'aac',
    '-ar', '44100',
    '-ac', '2',
    '-b:a', '128k',
    '-shortest',
    '-movflags', '+faststart',
    outroMp4Path,
  ])

  const concatListPath = path.join(dir, 'outro-concat.txt')
  const escapeListPath = (p) => String(p).replace(/\\/g, '/').replace(/'/g, "'\\''")
  await writeFile(
    concatListPath,
    `file '${escapeListPath(mainWithCtaPath)}'\nfile '${escapeListPath(outroMp4Path)}'\n`,
    'utf8',
  )
  const mergedPath = path.join(dir, 'final-with-outro.mp4')
  await runFfmpeg([
    '-y',
    '-f', 'concat',
    '-safe', '0',
    '-i', concatListPath,
    '-c:v', 'libx264',
    '-preset', 'ultrafast',
    '-crf', '22',
    '-pix_fmt', 'yuv420p',
    '-r', '24',
    '-c:a', 'aac',
    '-ar', '44100',
    '-ac', '2',
    '-b:a', '128k',
    '-movflags', '+faststart',
    mergedPath,
  ])
  await rm(outputPath, { force: true }).catch(() => {})
  await runFfmpeg(['-y', '-i', mergedPath, '-c', 'copy', '-movflags', '+faststart', outputPath])
  return { applied: true, onScreenCtaEnabled, outroEnabled: true, outroDurationSec: safeOutroDur, addedSilentAudio: !hasInputAudio }
}
