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
 * Generates a full-screen 9:16 (1080x1920) or 16:9 (1920x1080) branded outro PNG.
 * Uses fit: 'contain' so the uploaded photo is NEVER stretched or cropped.
 */
export async function createBrandedOutroPng(outputPath, {
  spec = {},
  ctaText = DEFAULT_BRANDING_CTA_TEXT,
  publishTargets = [],
  photoBuffer = null,
} = {}) {
  const width = Number(spec?.width || 1080)
  const height = Number(spec?.height || 1920)
  const isShort = height > width
  const socialLine = resolveSocialCtaLine(publishTargets)

  const bgSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#0B132B"/>
      <stop offset="55%" stop-color="#1C2541"/>
      <stop offset="100%" stop-color="#0F172A"/>
    </linearGradient>
  </defs>
  <rect width="${width}" height="${height}" fill="url(#bg)"/>
  <rect x="28" y="28" width="${width - 56}" height="${height - 56}" rx="32" fill="none" stroke="rgba(253,230,138,0.42)" stroke-width="3"/>
</svg>`

  const composites = []

  // Prepare photo box with strict fit:'contain' (zero stretch, zero unintended cropping)
  const photoBoxW = isShort ? 620 : 540
  const photoBoxH = isShort ? 620 : 620
  const photoBoxLeft = isShort ? Math.round((width - photoBoxW) / 2) : 110
  const photoBoxTop = isShort ? 210 : Math.round((height - photoBoxH) / 2)

  let hasPhoto = false
  if (photoBuffer && photoBuffer.length > 0) {
    try {
      const innerPad = 16
      const fitted = await sharp(photoBuffer)
        .rotate()
        .resize({
          width: photoBoxW - innerPad * 2,
          height: photoBoxH - innerPad * 2,
          fit: 'contain',
          background: { r: 15, g: 23, b: 42, alpha: 1 },
        })
        .png()
        .toBuffer()
      const frameSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="${photoBoxW}" height="${photoBoxH}" viewBox="0 0 ${photoBoxW} ${photoBoxH}">
  <rect x="0" y="0" width="${photoBoxW}" height="${photoBoxH}" rx="28" fill="#0F172A" stroke="rgba(253,230,138,0.75)" stroke-width="4"/>
</svg>`
      const framed = await sharp(Buffer.from(frameSvg))
        .composite([{ input: fitted, left: innerPad, top: innerPad }])
        .png()
        .toBuffer()
      composites.push({ input: framed, left: photoBoxLeft, top: photoBoxTop })
      hasPhoto = true
    } catch {
      hasPhoto = false
    }
  }

  // Right / bottom text column
  const textAreaLeft = (!isShort && hasPhoto) ? photoBoxLeft + photoBoxW + 80 : 90
  const textAreaWidth = (!isShort && hasPhoto) ? width - textAreaLeft - 90 : width - 180
  let cursorY = isShort
    ? (hasPhoto ? photoBoxTop + photoBoxH + 64 : 420)
    : 220

  const brandPng = await renderBundledTextPng({
    text: 'AHEADTERRA',
    color: '#FDE68A',
    fontSize: isShort ? 50 : 48,
    maxWidth: textAreaWidth,
    align: 'center',
  })
  composites.push({
    input: brandPng.buffer,
    left: textAreaLeft + Math.max(0, Math.round((textAreaWidth - brandPng.width) / 2)),
    top: cursorY,
  })
  cursorY += brandPng.height + (isShort ? 26 : 22)

  const headlinePng = await renderBundledTextPng({
    text: 'Personalized Kundali Consultation',
    color: '#FFFFFF',
    fontSize: isShort ? 40 : 38,
    maxWidth: textAreaWidth,
    align: 'center',
  })
  composites.push({
    input: headlinePng.buffer,
    left: textAreaLeft + Math.max(0, Math.round((textAreaWidth - headlinePng.width) / 2)),
    top: cursorY,
  })
  cursorY += headlinePng.height + (isShort ? 28 : 24)

  const bodyPng = await renderBundledTextPng({
    text: String(ctaText || DEFAULT_BRANDING_CTA_TEXT).trim().slice(0, 320),
    color: '#E2E8F0',
    fontSize: isShort ? 30 : 27,
    maxWidth: textAreaWidth,
    align: 'center',
  })
  composites.push({
    input: bodyPng.buffer,
    left: textAreaLeft + Math.max(0, Math.round((textAreaWidth - bodyPng.width) / 2)),
    top: cursorY,
  })
  cursorY += bodyPng.height + (isShort ? 46 : 38)

  const callPng = await renderBundledTextPng({
    text: `${PERMANENT_FOOTER_CALL}  |  ${PERMANENT_FOOTER_WHATSAPP}`,
    color: '#FFFFFF',
    fontSize: isShort ? 28 : 25,
    maxWidth: textAreaWidth,
    align: 'center',
  })
  const sitePng = await renderBundledTextPng({
    text: PERMANENT_FOOTER_SITE,
    color: '#FDE68A',
    fontSize: isShort ? 30 : 27,
    maxWidth: textAreaWidth,
    align: 'center',
  })
  const pillPadX = 32
  const pillPadY = 22
  const pillW = Math.min(textAreaWidth, Math.max(callPng.width, sitePng.width) + pillPadX * 2)
  const pillH = pillPadY * 2 + callPng.height + 12 + sitePng.height
  const pillSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="${pillW}" height="${pillH}" viewBox="0 0 ${pillW} ${pillH}">
  <rect x="0" y="0" width="${pillW}" height="${pillH}" rx="20" fill="rgba(255,255,255,0.08)" stroke="rgba(253,230,138,0.55)" stroke-width="2"/>
</svg>`
  const pillBuf = await sharp(Buffer.from(pillSvg))
    .composite([
      { input: callPng.buffer, left: Math.max(0, Math.round((pillW - callPng.width) / 2)), top: pillPadY },
      { input: sitePng.buffer, left: Math.max(0, Math.round((pillW - sitePng.width) / 2)), top: pillPadY + callPng.height + 12 },
    ])
    .png()
    .toBuffer()
  composites.push({
    input: pillBuf,
    left: textAreaLeft + Math.max(0, Math.round((textAreaWidth - pillW) / 2)),
    top: cursorY,
  })
  cursorY += pillH + (isShort ? 44 : 34)

  const socialPng = await renderBundledTextPng({
    text: socialLine,
    color: '#93C5FD',
    fontSize: isShort ? 32 : 28,
    maxWidth: textAreaWidth,
    align: 'center',
  })
  composites.push({
    input: socialPng.buffer,
    left: textAreaLeft + Math.max(0, Math.round((textAreaWidth - socialPng.width) / 2)),
    top: Math.min(height - 100, cursorY),
  })

  await mkdir(path.dirname(outputPath), { recursive: true })
  await sharp(Buffer.from(bgSvg)).composite(composites).png().toFile(outputPath)
  return { outputPath, width, height, isShort, hasPhoto }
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
  await createBrandedOutroPng(outroPngPath, { spec, ctaText, publishTargets, photoBuffer })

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
