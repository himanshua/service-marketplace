import { randomUUID } from 'node:crypto'
import { existsSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const MAX_OVERLAY_LENGTH = 80
const DEVANAGARI_RE = /[\u0900-\u097F]/

export function resolveDevanagariFontPath(overridePath = '') {
  if (overridePath) return path.resolve(overridePath)
  const here = path.dirname(fileURLToPath(import.meta.url))
  const candidates = [
    path.resolve(here, '../assets/fonts/NotoSansDevanagari-Bold.ttf'),
    path.resolve(process.cwd(), 'assets/fonts/NotoSansDevanagari-Bold.ttf'),
    path.resolve(process.cwd(), 'cms/assets/fonts/NotoSansDevanagari-Bold.ttf'),
  ]
  return candidates.find((p) => existsSync(p)) || candidates[0]
}

const PHRASE_TRANSLITERATION_OVERRIDES = [
  [/^मिथुन\s+राशि$/, 'Mithun Rashi'],
  [/^धनार्जन\s+के\s+नए\s+द्वार$/, 'Dhan Ke Naye Dwar'],
  [/व्यापारिक\s+लेन[-\s]?देन/, 'Vyaparik Lenden'],
]

const DEVA_VOWELS = {
  'अ': 'a', 'आ': 'aa', 'इ': 'i', 'ई': 'ee', 'उ': 'u', 'ऊ': 'oo',
  'ऋ': 'ri', 'ए': 'e', 'ऐ': 'ai', 'ओ': 'o', 'औ': 'au',
}

const DEVA_CONSONANTS = {
  'क': 'k', 'ख': 'kh', 'ग': 'g', 'घ': 'gh', 'ङ': 'ng',
  'च': 'ch', 'छ': 'chh', 'ज': 'j', 'झ': 'jh', 'ञ': 'ny',
  'ट': 't', 'ठ': 'th', 'ड': 'd', 'ढ': 'dh', 'ण': 'n',
  'त': 't', 'थ': 'th', 'द': 'd', 'ध': 'dh', 'न': 'n',
  'प': 'p', 'फ': 'ph', 'ब': 'b', 'भ': 'bh', 'म': 'm',
  'य': 'y', 'र': 'r', 'ल': 'l', 'व': 'v', 'श': 'sh',
  'ष': 'sh', 'स': 's', 'ह': 'h',
  'क़': 'q', 'ख़': 'kh', 'ग़': 'gh', 'ज़': 'z', 'ड़': 'r', 'ढ़': 'rh', 'फ़': 'f',
  'ज्ञ': 'gy', 'क्ष': 'ksh', 'त्र': 'tr',
}

const DEVA_MATRAS = {
  'ा': 'a', 'ि': 'i', 'ी': 'i', 'ु': 'u', 'ू': 'u',
  'ृ': 'ri', 'े': 'e', 'ै': 'ai', 'ो': 'o', 'ौ': 'au',
}

function titleCaseRoman(value) {
  return normalizeSpaces(value)
    .split(' ')
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ')
}

function transliterateDevanagariWord(word) {
  const chars = [...word]
  let out = ''
  for (let i = 0; i < chars.length; i += 1) {
    const ch = chars[i]
    const next = chars[i + 1]
    if (ch === '़') continue
    if (DEVA_VOWELS[ch]) {
      out += DEVA_VOWELS[ch]
      continue
    }
    const pair = next === '़' ? `${ch}${next}` : ch
    const cons = DEVA_CONSONANTS[pair] || DEVA_CONSONANTS[ch]
    if (cons) {
      if (next === '़') i += 1
      const after = chars[i + 1]
      if (after === '्') {
        out += cons
        i += 1
      } else if (after && DEVA_MATRAS[after]) {
        out += cons + DEVA_MATRAS[after]
        i += 1
      } else if (after === 'ं' || after === 'ँ') {
        out += cons + 'an'
        i += 1
      } else if (after === 'ः') {
        out += cons + 'ah'
        i += 1
      } else if (!after) {
        // Drop inherent trailing schwa for natural Roman Hindi (e.g. मिथुन -> Mithun, धन -> Dhan)
        out += cons
      } else {
        out += cons + 'a'
      }
      continue
    }
    if (ch === 'ं' || ch === 'ँ') {
      out += 'n'
      continue
    }
    if (ch === 'ः') {
      out += 'h'
      continue
    }
    if (ch === '्' || ch === '।') continue
    if (DEVA_MATRAS[ch]) {
      out += DEVA_MATRAS[ch]
      continue
    }
    out += ch
  }
  return out
}

export function transliterateHindiToRoman(phrase = '') {
  const clean = normalizeSpaces(
    String(phrase || '')
      .replace(/^[\s(\[{]+|[\s)\]}]+$/g, '')
      .replace(/[.!?।,;]+$/g, ''),
  )
  if (!clean) return ''
  for (const [pattern, roman] of PHRASE_TRANSLITERATION_OVERRIDES) {
    if (pattern.test(clean)) return roman
  }
  if (!DEVANAGARI_RE.test(clean)) {
    return titleCaseRoman(clean).slice(0, MAX_OVERLAY_LENGTH)
  }
  const romanWords = clean
    .split(/\s+/)
    .map((w) => (DEVANAGARI_RE.test(w) ? transliterateDevanagariWord(w) : w))
    .map((w) => w.replace(/[^A-Za-z0-9'-]/g, ''))
    .filter(Boolean)
  return titleCaseRoman(romanWords.join(' ')).slice(0, MAX_OVERLAY_LENGTH)
}

export function extractBracketHeadlineRoman(narration = '', existingOverlay = '') {
  const explicit = normalizeSpaces(existingOverlay)
  if (explicit) {
    return transliterateHindiToRoman(explicit)
  }
  const raw = String(narration || '')
  const bracketMatch = raw.match(/\[([^\]]+)\]/) || raw.match(/\(([^)]+)\)/)
  if (!bracketMatch || !bracketMatch[1]) return ''
  return transliterateHindiToRoman(bracketMatch[1])
}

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

export function deriveSceneHeadlineFromNarration(narration, maxLength = 42) {
  const clean = normalizeSpaces(String(narration || '').replace(/\[[^\]]*\]/g, ' '))
  if (!clean) return ''
  const firstClause = clean.split(/[.!?।,;|]/)[0]?.trim() || clean
  const words = firstClause.split(' ').filter(Boolean)
  let out = ''
  for (const word of words) {
    const candidate = out ? `${out} ${word}` : word
    if (candidate.length > maxLength && out) break
    out = candidate
    if (out.length >= maxLength) break
  }
  return out.slice(0, MAX_OVERLAY_LENGTH).trim()
}

async function compositeOverlayCard({
  imageBuffer,
  text,
  targetWidth,
  targetHeight,
  useBundledFont = false,
  fontPath = '',
}) {
  const isPortrait = targetHeight >= targetWidth
  const scale = targetWidth / (isPortrait ? 576 : 1280)
  const boxMarginX = Math.round(28 * scale)
  const boxWidth = targetWidth - boxMarginX * 2
  const accentWidth = Math.max(6, Math.round(10 * scale))
  const padX = Math.round(26 * scale)
  const padY = Math.round(22 * scale)
  const innerTextWidth = Math.max(120, boxWidth - accentWidth - padX * 2)
  const bottomOffset = Math.round((isPortrait ? 110 : 70) * scale)

  let textLayerBuffer = null
  let textLayerWidth = 0
  let textLayerHeight = 0

  if (useBundledFont) {
    if (!fontPath || !existsSync(fontPath)) {
      throw Object.assign(new Error('Bundled Devanagari font file is missing.'), {
        code: 'devanagari_font_missing',
      })
    }
    const fontSize = Math.round((text.length > 36 ? 34 : text.length > 22 ? 40 : 46) * scale)
    const markup = `<span foreground="#FFFFFF">${xmlEscape(text)}</span>`
    const rendered = sharp({
      text: {
        text: markup,
        font: `Noto Sans Devanagari Bold ${fontSize}`,
        fontfile: fontPath,
        rgba: true,
        width: innerTextWidth,
        align: 'left',
        dpi: 72,
      },
    })
    textLayerBuffer = await rendered.png().toBuffer()
    const textMeta = await sharp(textLayerBuffer).metadata()
    textLayerWidth = Number(textMeta.width || 0)
    textLayerHeight = Number(textMeta.height || 0)
    if (textLayerWidth <= 0 || textLayerHeight <= 0) {
      throw Object.assign(new Error('Hindi text rendering produced an empty image layer.'), {
        code: 'devanagari_render_empty',
      })
    }
  } else {
    const maxLineLength = isPortrait ? 14 : 22
    const lines = wrapOverlayLines(text, maxLineLength)
    const fontSize = Math.round((lines.length >= 3 ? 42 : lines.length === 2 ? 48 : 54) * scale)
    const lineHeight = Math.round(fontSize * 1.14)
    textLayerHeight = lines.length * lineHeight
    const textStartY = fontSize
    const tspans = lines
      .map((line, index) => (
        `<tspan x="0" dy="${index === 0 ? 0 : lineHeight}">${xmlEscape(line)}</tspan>`
      ))
      .join('')
    textLayerWidth = innerTextWidth
    textLayerBuffer = Buffer.from(`
      <svg width="${textLayerWidth}" height="${textLayerHeight + Math.round(12 * scale)}" viewBox="0 0 ${textLayerWidth} ${textLayerHeight + Math.round(12 * scale)}" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <filter id="textShadow" x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow dx="0" dy="3" stdDeviation="4" flood-color="#000000" flood-opacity="0.92"/>
          </filter>
        </defs>
        <text x="0" y="${textStartY}" fill="#ffffff" font-family="DejaVu Sans, Arial, sans-serif" font-size="${fontSize}" font-weight="800" filter="url(#textShadow)">${tspans}</text>
      </svg>
    `)
    textLayerHeight += Math.round(12 * scale)
  }

  const boxHeight = textLayerHeight + padY * 2
  const boxTop = Math.max(Math.round(40 * scale), targetHeight - bottomOffset - boxHeight)
  const textX = boxMarginX + accentWidth + padX
  const textTop = boxTop + padY

  const backdropSvg = Buffer.from(`
    <svg width="${targetWidth}" height="${targetHeight}" viewBox="0 0 ${targetWidth} ${targetHeight}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="bottomShade" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#000000" stop-opacity="0"/>
          <stop offset="0.58" stop-color="#000000" stop-opacity="0.12"/>
          <stop offset="1" stop-color="#000000" stop-opacity="0.88"/>
        </linearGradient>
      </defs>
      <rect width="${targetWidth}" height="${targetHeight}" fill="url(#bottomShade)"/>
      <rect x="${boxMarginX}" y="${boxTop}" width="${boxWidth}" height="${boxHeight}" rx="${Math.round(18 * scale)}" fill="#061526" fill-opacity="0.78"/>
      <rect x="${boxMarginX}" y="${boxTop}" width="${accentWidth}" height="${boxHeight}" rx="${Math.round(5 * scale)}" fill="#facc15"/>
    </svg>
  `)

  return sharp(imageBuffer)
    .resize(targetWidth, targetHeight, { fit: 'cover' })
    .composite([
      { input: backdropSvg, top: 0, left: 0 },
      { input: textLayerBuffer, top: textTop, left: textX },
    ])
    .jpeg({ quality: 92, chromaSubsampling: '4:4:4' })
    .toBuffer()
}

export async function composeSceneTextOverlay({
  imageBuffer,
  overlayText,
  width,
  height,
}) {
  const rawOverlay = normalizeSpaces(overlayText).slice(0, MAX_OVERLAY_LENGTH)
  const hasHindi = DEVANAGARI_RE.test(rawOverlay)
  const cleanOverlay = hasHindi
    ? transliterateHindiToRoman(rawOverlay)
    : rawOverlay
  const metadata = await sharp(imageBuffer).metadata()
  const targetWidth = Number(width) || Number(metadata.width) || 576
  const targetHeight = Number(height) || Number(metadata.height) || 1024
  if (!cleanOverlay) {
    const cleanBuffer = await sharp(imageBuffer)
      .resize(targetWidth, targetHeight, { fit: 'cover' })
      .jpeg({ quality: 92, chromaSubsampling: '4:4:4' })
      .toBuffer()
    return {
      buffer: cleanBuffer,
      mimeType: 'image/jpeg',
      filename: `scene-clean-${Date.now()}-${randomUUID().slice(0, 6)}.jpg`,
      width: targetWidth,
      height: targetHeight,
      overlayText: '',
      language: 'none',
      translatedFromHindi: false,
    }
  }
  if (DEVANAGARI_RE.test(cleanOverlay)) {
    throw Object.assign(new Error('Overlay text could not be transliterated to Roman English.'), {
      code: 'overlay_transliteration_failed',
      status: 400,
    })
  }

  const buffer = await compositeOverlayCard({
    imageBuffer,
    text: cleanOverlay,
    targetWidth,
    targetHeight,
    useBundledFont: false,
  })
  return {
    buffer,
    mimeType: 'image/jpeg',
    filename: `scene-overlay-${Date.now()}-${randomUUID().slice(0, 6)}.jpg`,
    width: targetWidth,
    height: targetHeight,
    overlayText: cleanOverlay,
    language: 'en',
    translatedFromHindi: hasHindi,
  }
}
