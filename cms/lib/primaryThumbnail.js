import { randomUUID } from 'node:crypto'
import { existsSync } from 'node:fs'
import sharp from 'sharp'
import { resolveDevanagariFontPath, resolveLatinFontPath } from './shortThreeParagraph.js'

const MAX_HEADLINE_LENGTH = 80
export const MAX_VISUAL_PROMPT_LENGTH = 1600
const YOUTUBE_THUMBNAIL_MAX_BYTES = 2 * 1024 * 1024
const DEVANAGARI_RE = /[\u0900-\u097F]/

export function primaryThumbnailDimensions(videoFormat = 'short') {
  return videoFormat === 'long'
    ? { width: 1280, height: 720, aspect: '16:9' }
    : { width: 576, height: 1024, aspect: '9:16' }
}

function clampVisualPrompt(prompt) {
  return String(prompt || '').replace(/\s+/g, ' ').trim().slice(0, MAX_VISUAL_PROMPT_LENGTH)
}

function normalizeText(value) {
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

function meaningfulHeadline(title, fallback) {
  const cleaned = normalizeText(title)
    .replace(/\s*#Shorts\b/gi, '')
    .replace(/[|:—–-]\s*Short(?: video)?$/i, '')
    .trim()
  return (cleaned || fallback).slice(0, MAX_HEADLINE_LENGTH)
}

export function buildPrimaryThumbnailConcepts({
  title = '',
  postTitle = '',
  postContent = '',
  description = '',
  script = '',
  scenes = [],
  tags = [],
  videoFormat = 'long',
} = {}) {
  const isShort = videoFormat === 'short'
  const aspectLabel = isShort ? 'vertical 9:16 portrait' : 'modern 16:9'
  const subject = meaningfulHeadline(postTitle || title, 'AHEADTERRA VIDEO')
  const tagText = (tags || []).map((tag) => tag?.name || tag?.tag || tag).filter(Boolean).slice(0, 4).join(', ')
  const sceneSummary = (Array.isArray(scenes) ? scenes : [])
    .slice(0, 3)
    .map((s) => normalizeText(s?.overlayText || s?.heading || ''))
    .filter(Boolean)
    .join(', ')
  const evidence = normalizeText(`${sceneSummary} ${postContent} ${description} ${script}`).slice(0, 1400)
  const base = normalizeText(`${subject}. ${tagText}. ${sceneSummary ? `Key themes: ${sceneSummary}. ` : ''}${evidence}`).slice(0, 1200)
  return [
    {
      candidateId: randomUUID(),
      headline: subject,
      visualPrompt: clampVisualPrompt(`Premium editorial YouTube thumbnail background about: ${base}. Strong central focal point, clear subject, dramatic professional composition, ${aspectLabel} design, high contrast, clean negative space for typography, cinematic lighting, no text, no letters, no watermark.`),
      designVariant: 'editorial',
    },
    {
      candidateId: randomUUID(),
      headline: `${subject} — क्या आगे बढ़ेगा?`.slice(0, MAX_HEADLINE_LENGTH),
      visualPrompt: clampVisualPrompt(`Premium benefit-focused YouTube thumbnail background about: ${base}. Show the concrete achievement, opportunity or central question from the script, sophisticated ${aspectLabel} composition, crisp subject, dynamic lighting, readable overlay area, no text, no letters, no watermark.`),
      designVariant: 'outcome',
    },
    {
      candidateId: randomUUID(),
      headline: `${subject} — पूरी जानकारी`.slice(0, MAX_HEADLINE_LENGTH),
      visualPrompt: clampVisualPrompt(`Premium documentary-style YouTube thumbnail background about: ${base}. Show the most relevant real environment, objects or subject from the script, cinematic depth, restrained palette, professional ${aspectLabel} framing, clean typography zone, no text, no letters, no watermark.`),
      designVariant: 'documentary',
    },
  ]
}

export function buildPrimaryThumbnailConcept({
  title = '',
  postTitle = '',
  postContent = '',
  description = '',
  script = '',
  scenes = [],
  tags = [],
  videoFormat = 'short',
  headline = '',
  customPrompt = '',
} = {}) {
  const defaultConcept = buildPrimaryThumbnailConcepts({
    title,
    postTitle,
    postContent,
    description,
    script,
    scenes,
    tags,
    videoFormat,
  })[0]
  const cleanCustomPrompt = clampVisualPrompt(customPrompt)
  const cleanHeadline = normalizeText(headline).slice(0, MAX_HEADLINE_LENGTH)
  return {
    ...defaultConcept,
    headline: cleanHeadline || defaultConcept.headline,
    visualPrompt: cleanCustomPrompt || defaultConcept.visualPrompt,
  }
}

async function renderThumbnailAtSize({ backgroundBuffer, cleanHeadline, cleanBrand, hasDevanagari, headlineFontPath, brandFontPath, width, height }) {
  const isPortrait = height > width
  const scale = isPortrait ? (width / 1080) : 1
  const fontSize = isPortrait
    ? Math.round((cleanHeadline.length > 42 ? 68 : cleanHeadline.length > 26 ? 78 : 88) * scale)
    : (cleanHeadline.length > 42 ? 56 : cleanHeadline.length > 26 ? 66 : 74)
  const fontDescriptor = hasDevanagari
    ? `Noto Sans Devanagari Bold ${fontSize}`
    : `Noto Sans Bold ${fontSize}`
  const padSide = Math.round((isPortrait ? 56 : 44) * scale)
  const barW = Math.round(12 * scale)
  const innerWidth = width - padSide * 2 - Math.round((isPortrait ? 72 : 112) * scale)

  const headlineLayer = await sharp({
    text: {
      text: `<span foreground="#FFFFFF">${xmlEscape(cleanHeadline)}</span>`,
      font: fontDescriptor,
      fontfile: headlineFontPath,
      rgba: true,
      width: innerWidth,
      align: isPortrait ? 'center' : 'left',
      dpi: 72,
    },
  }).png().toBuffer()

  const headlineMeta = await sharp(headlineLayer).metadata()
  const headlineW = Number(headlineMeta.width || 0)
  const headlineH = Number(headlineMeta.height || 0)
  const headlineStats = await sharp(headlineLayer).stats()
  if (headlineW <= 0 || headlineH <= 0 || Number(headlineStats?.channels?.[3]?.max ?? 0) <= 0) {
    throw Object.assign(new Error('Primary thumbnail headline layer rendered empty.'), {
      code: 'thumbnail_text_layer_empty',
      status: 500,
    })
  }

  const shadowLayer = await sharp({
    text: {
      text: `<span foreground="#000000">${xmlEscape(cleanHeadline)}</span>`,
      font: fontDescriptor,
      fontfile: headlineFontPath,
      rgba: true,
      width: innerWidth,
      align: isPortrait ? 'center' : 'left',
      dpi: 72,
    },
  }).blur(4).png().toBuffer()

  const brandFontSize = Math.round((isPortrait ? 30 : 24) * scale)
  const brandLayer = await sharp({
    text: {
      text: `<span foreground="#061526">${xmlEscape(cleanBrand)}</span>`,
      font: `Noto Sans Bold ${brandFontSize}`,
      fontfile: brandFontPath,
      rgba: true,
      dpi: 72,
    },
  }).png().toBuffer()
  const brandMeta = await sharp(brandLayer).metadata()
  const brandW = Number(brandMeta.width || 0)
  const brandH = Number(brandMeta.height || 0)
  const brandPadX = Math.round((isPortrait ? 24 : 20) * scale)
  const brandPadY = Math.round((isPortrait ? 12 : 10) * scale)
  const brandBoxW = brandW + brandPadX * 2
  const brandBoxH = brandH + brandPadY * 2
  const brandTop = Math.round((isPortrait ? 56 : 34) * scale)
  const brandLeft = padSide

  const cardPadY = Math.round((isPortrait ? 34 : 28) * scale)
  const cardHeight = headlineH + cardPadY * 2
  const bottomMargin = Math.round((isPortrait ? 140 : 52) * scale)
  const cardTop = Math.max(Math.round(height * 0.2), height - bottomMargin - cardHeight)
  const cardWidth = isPortrait ? (width - padSide * 2) : 1176
  const textLeft = isPortrait ? Math.round((width - headlineW) / 2) : 84
  const textTop = cardTop + Math.round((cardHeight - headlineH) / 2)

  const overlaySvg = Buffer.from(`
    <svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="shade" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#000000" stop-opacity="0.18"/>
          <stop offset="0.48" stop-color="#000000" stop-opacity="0.06"/>
          <stop offset="1" stop-color="#000000" stop-opacity="0.92"/>
        </linearGradient>
      </defs>
      <rect width="${width}" height="${height}" fill="url(#shade)"/>
      <rect x="${brandLeft}" y="${brandTop}" width="${brandBoxW}" height="${brandBoxH}" rx="${Math.round(10 * scale)}" fill="#facc15"/>
      <rect x="${padSide}" y="${cardTop}" width="${cardWidth}" height="${cardHeight}" rx="${Math.round(20 * scale)}" fill="#061526" fill-opacity="0.72"/>
      <rect x="${padSide}" y="${cardTop}" width="${barW}" height="${cardHeight}" rx="${Math.max(2, Math.round(6 * scale))}" fill="#facc15"/>
    </svg>
  `)

  const buffer = await sharp(backgroundBuffer)
    .resize(width, height, { fit: 'cover', kernel: sharp.kernel.lanczos3 })
    .composite([
      { input: overlaySvg, top: 0, left: 0 },
      { input: brandLayer, top: brandTop + brandPadY, left: brandLeft + brandPadX },
      { input: shadowLayer, top: textTop + Math.max(2, Math.round(4 * scale)), left: textLeft + Math.max(1, Math.round(2 * scale)) },
      { input: headlineLayer, top: textTop, left: textLeft },
    ])
    .jpeg({ quality: 90, chromaSubsampling: '4:4:4' })
    .toBuffer()

  return { buffer, width, height }
}

export async function composePrimaryThumbnail({ backgroundBuffer, headline, brandLabel = 'AHEADTERRA', videoFormat = 'long' }) {
  const cleanHeadline = normalizeText(headline).slice(0, MAX_HEADLINE_LENGTH)
  if (!cleanHeadline) {
    throw Object.assign(new Error('Thumbnail headline is required.'), { code: 'thumbnail_headline_required' })
  }
  const hasDevanagari = DEVANAGARI_RE.test(cleanHeadline)
  const headlineFontPath = hasDevanagari ? resolveDevanagariFontPath() : resolveLatinFontPath()
  const brandFontPath = resolveLatinFontPath()
  if (!headlineFontPath || !existsSync(headlineFontPath)) {
    throw Object.assign(new Error(`Bundled thumbnail font is missing: ${headlineFontPath}`), {
      code: 'thumbnail_font_missing',
      status: 500,
    })
  }
  if (!brandFontPath || !existsSync(brandFontPath)) {
    throw Object.assign(new Error(`Bundled branding font is missing: ${brandFontPath}`), {
      code: 'thumbnail_font_missing',
      status: 500,
    })
  }
  const cleanBrand = normalizeText(brandLabel).toUpperCase().slice(0, 24) || 'AHEADTERRA'
  const isShort = videoFormat === 'short'
  let rendered
  if (isShort) {
    // Upscale cleanly to 1080x1920 for sharp Shorts cover typography; fall back to 576x1024 if over YouTube's 2 MB limit.
    rendered = await renderThumbnailAtSize({
      backgroundBuffer,
      cleanHeadline,
      cleanBrand,
      hasDevanagari,
      headlineFontPath,
      brandFontPath,
      width: 1080,
      height: 1920,
    })
    if (rendered.buffer.length > YOUTUBE_THUMBNAIL_MAX_BYTES) {
      rendered = await renderThumbnailAtSize({
        backgroundBuffer,
        cleanHeadline,
        cleanBrand,
        hasDevanagari,
        headlineFontPath,
        brandFontPath,
        width: 576,
        height: 1024,
      })
    }
  } else {
    rendered = await renderThumbnailAtSize({
      backgroundBuffer,
      cleanHeadline,
      cleanBrand,
      hasDevanagari,
      headlineFontPath,
      brandFontPath,
      width: 1280,
      height: 720,
    })
  }
  return {
    buffer: rendered.buffer,
    mimeType: 'image/jpeg',
    filename: `primary-thumbnail-${Date.now()}-${randomUUID().slice(0, 6)}.jpg`,
    width: rendered.width,
    height: rendered.height,
    brandLabel: cleanBrand,
    fontLanguage: hasDevanagari ? 'hi' : 'en',
  }
}
