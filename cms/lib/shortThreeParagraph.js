import { randomUUID } from 'node:crypto'
import { existsSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const MAX_OVERLAY_LENGTH = 80
const DEVANAGARI_RE = /[\u0900-\u097F]/

export function resolveLatinFontPath(overridePath = '') {
  if (overridePath) return path.resolve(overridePath)
  const here = path.dirname(fileURLToPath(import.meta.url))
  const candidates = [
    path.resolve(here, '../assets/fonts/NotoSans-Bold.ttf'),
    path.resolve(process.cwd(), 'assets/fonts/NotoSans-Bold.ttf'),
    path.resolve(process.cwd(), 'cms/assets/fonts/NotoSans-Bold.ttf'),
  ]
  return candidates.find((p) => existsSync(p)) || candidates[0]
}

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
  const accentWidth = Math.max(8, Math.round(12 * scale))
  const padX = Math.round(26 * scale)
  const padY = Math.round(28 * scale)
  const innerTextWidth = Math.max(120, boxWidth - accentWidth - padX * 2)
  const bottomOffset = Math.round((isPortrait ? 110 : 70) * scale)

  const resolvedFontPath = useBundledFont
    ? fontPath
    : resolveLatinFontPath(fontPath)
  if (!resolvedFontPath || !existsSync(resolvedFontPath)) {
    throw Object.assign(new Error(`Bundled overlay font file is missing: ${resolvedFontPath}`), {
      code: 'overlay_font_missing',
      status: 500,
    })
  }

  const fontSize = Math.round(
    (useBundledFont
      ? (text.length > 36 ? 34 : text.length > 22 ? 40 : 46)
      : (text.length > 36 ? 36 : text.length > 22 ? 42 : 48)) * scale,
  )
  const fontDescriptor = useBundledFont
    ? `Noto Sans Devanagari Bold ${fontSize}`
    : `Noto Sans Bold ${fontSize}`
  const markup = `<span foreground="#FFFFFF">${xmlEscape(text)}</span>`
  const textLayerBuffer = await sharp({
    text: {
      text: markup,
      font: fontDescriptor,
      fontfile: resolvedFontPath,
      rgba: true,
      width: innerTextWidth,
      align: 'centre',
      dpi: 72,
    },
  }).png().toBuffer()

  const textMeta = await sharp(textLayerBuffer).metadata()
  const textLayerWidth = Number(textMeta.width || 0)
  const textLayerHeight = Number(textMeta.height || 0)
  if (textLayerWidth <= 0 || textLayerHeight <= 0) {
    throw Object.assign(new Error('Overlay text rendering produced an empty image layer.'), {
      code: 'overlay_text_layer_empty',
      status: 500,
    })
  }
  const textStats = await sharp(textLayerBuffer).stats()
  const alphaMax = Number(textStats?.channels?.[3]?.max ?? 0)
  if (alphaMax <= 0) {
    throw Object.assign(new Error('Overlay text layer contains no visible pixels.'), {
      code: 'overlay_text_layer_empty',
      status: 500,
    })
  }

  const boxHeight = textLayerHeight + padY * 2
  const boxTop = Math.max(Math.round(40 * scale), targetHeight - bottomOffset - boxHeight)
  const contentLeft = boxMarginX + accentWidth + padX
  const textLeft = contentLeft + Math.max(0, Math.round((innerTextWidth - textLayerWidth) / 2))
  const textTop = boxTop + Math.round((boxHeight - textLayerHeight) / 2)

  const backdropSvg = Buffer.from(`
    <svg width="${targetWidth}" height="${targetHeight}" viewBox="0 0 ${targetWidth} ${targetHeight}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="bottomShade" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#000000" stop-opacity="0"/>
          <stop offset="0.58" stop-color="#000000" stop-opacity="0.16"/>
          <stop offset="1" stop-color="#000000" stop-opacity="0.88"/>
        </linearGradient>
      </defs>
      <rect width="${targetWidth}" height="${targetHeight}" fill="url(#bottomShade)"/>
      <rect x="${boxMarginX}" y="${boxTop}" width="${boxWidth}" height="${boxHeight}" rx="${Math.round(18 * scale)}" fill="#061526" fill-opacity="0.84"/>
      <rect x="${boxMarginX}" y="${boxTop}" width="${accentWidth}" height="${boxHeight}" rx="${Math.round(5 * scale)}" fill="#facc15"/>
    </svg>
  `)

  return sharp(imageBuffer)
    .resize(targetWidth, targetHeight, { fit: 'cover' })
    .composite([
      { input: backdropSvg, top: 0, left: 0 },
      { input: textLayerBuffer, top: textTop, left: textLeft },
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

async function selectSafeThumbnailBandTop(imageBuffer, targetWidth, targetHeight, layerHeight) {
  const candidates = [
    { name: 'middle', top: Math.round((targetHeight - layerHeight) * 0.5), bias: 0.92 },
    { name: 'lower-middle', top: Math.round((targetHeight - layerHeight) * 0.68), bias: 1.0 },
    { name: 'upper-middle', top: Math.round((targetHeight - layerHeight) * 0.28), bias: 1.05 },
  ]
  const sampleW = 36
  const sampleH = 64
  try {
    const raw = await sharp(imageBuffer)
      .resize(sampleW, sampleH, { fit: 'cover' })
      .greyscale()
      .raw()
      .toBuffer()
    let best = candidates[0]
    let bestScore = Infinity
    for (const candidate of candidates) {
      const yStart = Math.max(0, Math.min(sampleH - 2, Math.floor((candidate.top / targetHeight) * sampleH)))
      const yEnd = Math.max(yStart + 1, Math.min(sampleH - 1, Math.ceil(((candidate.top + layerHeight) / targetHeight) * sampleH)))
      let edgeEnergy = 0
      let count = 0
      for (let y = yStart; y <= yEnd; y += 1) {
        for (let x = 2; x < sampleW - 2; x += 1) {
          const idx = y * sampleW + x
          edgeEnergy += Math.abs(raw[idx] - raw[idx - 1]) + Math.abs(raw[idx] - raw[idx - sampleW])
          count += 1
        }
      }
      const score = (count > 0 ? edgeEnergy / count : 0) * candidate.bias
      if (score < bestScore) {
        bestScore = score
        best = candidate
      }
    }
    return best
  } catch {
    return candidates[0]
  }
}

export async function composeThumbnailTextOverlay({
  imageBuffer,
  text,
  width = 576,
  height = 1024,
  fontPath = '',
}) {
  const exactText = normalizeSpaces(String(text || '')).slice(0, MAX_OVERLAY_LENGTH)
  const metadata = await sharp(imageBuffer).metadata()
  const targetWidth = Number(width) || Number(metadata.width) || 576
  const targetHeight = Number(height) || Number(metadata.height) || 1024
  if (!exactText) {
    const cleanBuffer = await sharp(imageBuffer)
      .resize(targetWidth, targetHeight, { fit: 'cover' })
      .jpeg({ quality: 92, chromaSubsampling: '4:4:4' })
      .toBuffer()
    return {
      buffer: cleanBuffer,
      mimeType: 'image/jpeg',
      filename: `scene-thumb-clean-${Date.now()}-${randomUUID().slice(0, 6)}.jpg`,
      width: targetWidth,
      height: targetHeight,
      overlayText: '',
      placement: 'none',
      language: 'none',
    }
  }

  const hasDevanagari = DEVANAGARI_RE.test(exactText)
  const resolvedFontPath = hasDevanagari
    ? resolveDevanagariFontPath(fontPath)
    : resolveLatinFontPath(fontPath)
  if (!resolvedFontPath || !existsSync(resolvedFontPath)) {
    throw Object.assign(new Error(`Bundled thumbnail overlay font file is missing: ${resolvedFontPath}`), {
      code: 'overlay_font_missing',
      status: 500,
    })
  }

  const scale = targetWidth / 576
  const padX = Math.round(32 * scale)
  const innerTextWidth = Math.max(160, targetWidth - padX * 2)
  const fontSize = Math.round(
    (exactText.length > 36 ? 40 : exactText.length > 22 ? 48 : 58) * scale,
  )
  const fontDescriptor = hasDevanagari
    ? `Noto Sans Devanagari Bold ${fontSize}`
    : `Noto Sans Bold ${fontSize}`

  const escaped = xmlEscape(exactText)
  const mainLayer = await sharp({
    text: {
      text: `<span foreground="#FFD84D">${escaped}</span>`,
      font: fontDescriptor,
      fontfile: resolvedFontPath,
      rgba: true,
      width: innerTextWidth,
      align: 'centre',
      dpi: 72,
    },
  }).png().toBuffer()

  const textMeta = await sharp(mainLayer).metadata()
  const textW = Number(textMeta.width || 0)
  const textH = Number(textMeta.height || 0)
  if (textW <= 0 || textH <= 0) {
    throw Object.assign(new Error('Thumbnail overlay text rendering produced an empty image layer.'), {
      code: 'overlay_text_layer_empty',
      status: 500,
    })
  }
  const textStats = await sharp(mainLayer).stats()
  if (Number(textStats?.channels?.[3]?.max ?? 0) <= 0) {
    throw Object.assign(new Error('Thumbnail overlay text layer contains no visible pixels.'), {
      code: 'overlay_text_layer_empty',
      status: 500,
    })
  }

  const outlineLayer = await sharp({
    text: {
      text: `<span foreground="#080C14">${escaped}</span>`,
      font: fontDescriptor,
      fontfile: resolvedFontPath,
      rgba: true,
      width: innerTextWidth,
      align: 'centre',
      dpi: 72,
    },
  }).png().toBuffer()

  const shadowLayer = await sharp({
    text: {
      text: `<span foreground="#000000">${escaped}</span>`,
      font: fontDescriptor,
      fontfile: resolvedFontPath,
      rgba: true,
      width: innerTextWidth,
      align: 'centre',
      dpi: 72,
    },
  }).blur(Math.max(1.5, 4 * scale)).png().toBuffer()

  const outlineOffset = Math.max(2, Math.round(3 * scale))
  const padBand = Math.round(28 * scale)
  const bandHeight = textH + padBand * 2
  const chosenBand = await selectSafeThumbnailBandTop(imageBuffer, targetWidth, targetHeight, bandHeight)
  const bandTop = Math.max(0, Math.min(targetHeight - bandHeight, chosenBand.top))
  const textLeft = Math.max(0, Math.round((targetWidth - textW) / 2))
  const textTop = bandTop + Math.round((bandHeight - textH) / 2)

  const softBandSvg = Buffer.from(`
    <svg width="${targetWidth}" height="${targetHeight}" viewBox="0 0 ${targetWidth} ${targetHeight}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="thumbBand" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#000000" stop-opacity="0"/>
          <stop offset="0.22" stop-color="#000000" stop-opacity="0.34"/>
          <stop offset="0.5" stop-color="#000000" stop-opacity="0.46"/>
          <stop offset="0.78" stop-color="#000000" stop-opacity="0.34"/>
          <stop offset="1" stop-color="#000000" stop-opacity="0"/>
        </linearGradient>
      </defs>
      <rect x="0" y="${Math.max(0, bandTop - Math.round(20 * scale))}" width="${targetWidth}" height="${Math.min(targetHeight, bandHeight + Math.round(40 * scale))}" fill="url(#thumbBand)"/>
    </svg>
  `)

  const outlineOffsets = [
    [-outlineOffset, 0],
    [outlineOffset, 0],
    [0, -outlineOffset],
    [0, outlineOffset],
    [-outlineOffset, -outlineOffset],
    [outlineOffset, -outlineOffset],
    [-outlineOffset, outlineOffset],
    [outlineOffset, outlineOffset],
  ]

  const composites = [
    { input: softBandSvg, top: 0, left: 0 },
    { input: shadowLayer, top: textTop + Math.round(5 * scale), left: textLeft + Math.round(2 * scale) },
    ...outlineOffsets.map(([dx, dy]) => ({
      input: outlineLayer,
      top: textTop + dy,
      left: textLeft + dx,
    })),
    { input: mainLayer, top: textTop, left: textLeft },
  ]

  const buffer = await sharp(imageBuffer)
    .resize(targetWidth, targetHeight, { fit: 'cover' })
    .composite(composites)
    .jpeg({ quality: 92, chromaSubsampling: '4:4:4' })
    .toBuffer()

  return {
    buffer,
    mimeType: 'image/jpeg',
    filename: `scene-thumb-${Date.now()}-${randomUUID().slice(0, 6)}.jpg`,
    width: targetWidth,
    height: targetHeight,
    overlayText: exactText,
    placement: chosenBand.name,
    language: hasDevanagari ? 'hi' : 'en',
  }
}
