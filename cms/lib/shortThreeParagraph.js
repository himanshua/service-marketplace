import { randomUUID } from 'node:crypto'
import sharp from 'sharp'

const MAX_OVERLAY_LENGTH = 80

export const SHORT_DURATION_OPTIONS = [24, 60, 90, 120, 180]
export const SHORT_SCENE_DURATION_MAP = {
  24: 8,
  60: 20,
  90: 30,
  120: 40,
  180: 60,
}

export function validateShortDuration(durationSeconds) {
  const num = Number(durationSeconds)
  if (!Number.isFinite(num) || !SHORT_SCENE_DURATION_MAP[num]) {
    throw Object.assign(
      new Error(`Unsupported Short duration (${durationSeconds}). Choose one of: ${SHORT_DURATION_OPTIONS.join(', ')} seconds.`),
      { code: 'invalid_short_duration', status: 400 },
    )
  }
  return {
    totalDurationSeconds: num,
    perSceneSeconds: SHORT_SCENE_DURATION_MAP[num],
  }
}

function normalizeSpaces(value) {
  return String(value || '').replace(/\s+/g, ' ').trim()
}

function xmlEscape(value) {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

export function extractBracketOverlay(segment) {
  const raw = String(segment || '')
  const matches = [...raw.matchAll(/\[([^\]]+)\]/g)]
  const overlayText = matches
    .map((m) => normalizeSpaces(m[1]))
    .filter(Boolean)
    .join(' ')
    .slice(0, MAX_OVERLAY_LENGTH)
  const cleanText = normalizeSpaces(
    raw
      .replace(/\[[^\]]*\]/g, ' ')
      .replace(/\s+([,.;!?।])/g, '$1'),
  )
  return { cleanText, overlayText }
}

export function splitFullStopSegments(input) {
  const text = String(input || '').trim()
  if (!text) return []
  return text
    .split(/(?<!\d)\.(?!\d)|।/)
    .map((part) => part.trim())
    .filter(Boolean)
}

export function estimateShortSegmentDuration(text) {
  const words = normalizeSpaces(text).split(' ').filter(Boolean).length
  return Math.max(4, Math.min(30, Math.round(words / 2.05) || 4))
}

export function parseThreeParagraphShortInput(input, options = {}) {
  const rawSegments = splitFullStopSegments(input)
  if (rawSegments.length !== 3) {
    throw Object.assign(
      new Error(
        `AI Short Writer requires exactly 3 full-stop-separated sentences/segments (received ${rawSegments.length}).`,
      ),
      { code: 'short_three_segments_required', status: 400 },
    )
  }
  const hasExplicitDuration = options?.durationSeconds !== undefined && options?.durationSeconds !== null && options?.durationSeconds !== ''
  const durationPlan = hasExplicitDuration ? validateShortDuration(options.durationSeconds) : null

  const paragraphs = rawSegments.map((segment, index) => {
    const { cleanText, overlayText } = extractBracketOverlay(segment)
    if (!cleanText) {
      throw Object.assign(
        new Error(`Paragraph ${index + 1} is empty after removing bracket text.`),
        { code: 'short_segment_empty', status: 400 },
      )
    }
    const narration = /[.!?।]$/.test(cleanText) ? cleanText : `${cleanText}.`
    const heading = overlayText
      ? `Paragraph ${index + 1}: ${overlayText}`.slice(0, 180)
      : `Paragraph ${index + 1}`
    return {
      order: index + 1,
      heading,
      narration,
      overlayText,
      estimatedDuration: durationPlan ? durationPlan.perSceneSeconds : estimateShortSegmentDuration(narration),
      sceneMode: 'face-free',
      status: 'pending',
    }
  })

  const script = paragraphs.map((p) => p.narration).join('\n\n')
  return {
    paragraphs,
    script,
    totalDurationSeconds: durationPlan ? durationPlan.totalDurationSeconds : paragraphs.reduce((sum, p) => sum + p.estimatedDuration, 0),
    perSceneSeconds: durationPlan ? durationPlan.perSceneSeconds : null,
  }
}

function wrapOverlayLines(text, maxLineLength = 18) {
  const clean = normalizeSpaces(text).slice(0, MAX_OVERLAY_LENGTH)
  if (!clean) return []
  const words = clean.split(' ')
  const lines = []
  let current = ''
  for (const word of words) {
    if (current && `${current} ${word}`.length > maxLineLength) {
      lines.push(current)
      current = word
    } else {
      current = current ? `${current} ${word}` : word
    }
    if (lines.length === 2) break
  }
  if (current && lines.length < 3) lines.push(current)
  return lines.slice(0, 3)
}

export async function composeSceneTextOverlay({ imageBuffer, overlayText, width, height }) {
  const cleanOverlay = normalizeSpaces(overlayText).slice(0, MAX_OVERLAY_LENGTH)
  if (!cleanOverlay) {
    throw Object.assign(new Error('Overlay text is required.'), { code: 'overlay_text_required', status: 400 })
  }
  const metadata = await sharp(imageBuffer).metadata()
  const targetWidth = Number(width) || Number(metadata.width) || 576
  const targetHeight = Number(height) || Number(metadata.height) || 1024
  const isPortrait = targetHeight >= targetWidth
  const maxLineLength = isPortrait ? 14 : 22
  const lines = wrapOverlayLines(cleanOverlay, maxLineLength)
  const scale = targetWidth / (isPortrait ? 576 : 1280)
  const fontSize = Math.round((lines.length >= 3 ? 42 : lines.length === 2 ? 48 : 54) * scale)
  const lineHeight = Math.round(fontSize * 1.14)
  const textHeight = lines.length * lineHeight
  const padX = Math.round(28 * scale)
  const padY = Math.round(24 * scale)
  const boxMarginX = Math.round(28 * scale)
  const boxWidth = targetWidth - boxMarginX * 2
  const boxHeight = textHeight + padY * 2
  const bottomOffset = Math.round((isPortrait ? 110 : 70) * scale)
  const boxTop = Math.max(Math.round(40 * scale), targetHeight - bottomOffset - boxHeight)
  const accentWidth = Math.max(6, Math.round(10 * scale))
  const textX = boxMarginX + accentWidth + padX
  const textStartY = boxTop + padY + fontSize
  const tspans = lines
    .map((line, index) => (
      `<tspan x="${textX}" dy="${index === 0 ? 0 : lineHeight}">${xmlEscape(line)}</tspan>`
    ))
    .join('')

  const overlaySvg = Buffer.from(`
    <svg width="${targetWidth}" height="${targetHeight}" viewBox="0 0 ${targetWidth} ${targetHeight}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="bottomShade" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#000000" stop-opacity="0"/>
          <stop offset="0.58" stop-color="#000000" stop-opacity="0.12"/>
          <stop offset="1" stop-color="#000000" stop-opacity="0.88"/>
        </linearGradient>
        <filter id="textShadow" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="3" stdDeviation="4" flood-color="#000000" flood-opacity="0.92"/>
        </filter>
      </defs>
      <rect width="${targetWidth}" height="${targetHeight}" fill="url(#bottomShade)"/>
      <rect x="${boxMarginX}" y="${boxTop}" width="${boxWidth}" height="${boxHeight}" rx="${Math.round(18 * scale)}" fill="#061526" fill-opacity="0.72"/>
      <rect x="${boxMarginX}" y="${boxTop}" width="${accentWidth}" height="${boxHeight}" rx="${Math.round(5 * scale)}" fill="#facc15"/>
      <text x="${textX}" y="${textStartY}" fill="#ffffff" font-family="DejaVu Sans, Noto Sans Devanagari, Arial, sans-serif" font-size="${fontSize}" font-weight="800" filter="url(#textShadow)">${tspans}</text>
    </svg>
  `)

  const buffer = await sharp(imageBuffer)
    .resize(targetWidth, targetHeight, { fit: 'cover' })
    .composite([{ input: overlaySvg }])
    .jpeg({ quality: 92, chromaSubsampling: '4:4:4' })
    .toBuffer()

  return {
    buffer,
    mimeType: 'image/jpeg',
    filename: `scene-overlay-${Date.now()}-${randomUUID().slice(0, 6)}.jpg`,
    width: targetWidth,
    height: targetHeight,
  }
}
