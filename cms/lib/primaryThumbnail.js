import { randomUUID } from 'node:crypto'
import { existsSync } from 'node:fs'
import sharp from 'sharp'
import { resolveDevanagariFontPath, resolveLatinFontPath } from './shortThreeParagraph.js'

const MAX_HEADLINE_LENGTH = 80
export const MAX_VISUAL_PROMPT_LENGTH = 1600
const DEVANAGARI_RE = /[\u0900-\u097F]/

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
  tags = [],
} = {}) {
  const subject = meaningfulHeadline(postTitle || title, 'AHEADTERRA VIDEO')
  const tagText = (tags || []).map((tag) => tag?.name || tag?.tag || tag).filter(Boolean).slice(0, 4).join(', ')
  const evidence = normalizeText(`${postContent} ${description} ${script}`).slice(0, 1400)
  const base = normalizeText(`${subject}. ${tagText}. ${evidence}`).slice(0, 1200)
  return [
    {
      candidateId: randomUUID(),
      headline: subject,
      visualPrompt: clampVisualPrompt(`Premium editorial YouTube thumbnail background about: ${base}. Strong central focal point, clear subject, dramatic professional composition, modern 16:9 design, high contrast, clean negative space for typography, cinematic lighting, no text, no letters, no watermark.`),
      designVariant: 'editorial',
    },
    {
      candidateId: randomUUID(),
      headline: `${subject} — क्या आगे बढ़ेगा?`.slice(0, MAX_HEADLINE_LENGTH),
      visualPrompt: clampVisualPrompt(`Premium benefit-focused YouTube thumbnail background about: ${base}. Show the concrete achievement, opportunity or central question from the script, sophisticated 16:9 composition, crisp subject, dynamic lighting, readable overlay area, no text, no letters, no watermark.`),
      designVariant: 'outcome',
    },
    {
      candidateId: randomUUID(),
      headline: `${subject} — पूरी जानकारी`.slice(0, MAX_HEADLINE_LENGTH),
      visualPrompt: clampVisualPrompt(`Premium documentary-style YouTube thumbnail background about: ${base}. Show the most relevant real environment, objects or subject from the script, cinematic depth, restrained palette, professional 16:9 framing, clean typography zone, no text, no letters, no watermark.`),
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
  tags = [],
  headline = '',
  customPrompt = '',
} = {}) {
  const defaultConcept = buildPrimaryThumbnailConcepts({
    title,
    postTitle,
    postContent,
    description,
    script,
    tags,
  })[0]
  const cleanCustomPrompt = clampVisualPrompt(customPrompt)
  const cleanHeadline = normalizeText(headline).slice(0, MAX_HEADLINE_LENGTH)
  return {
    ...defaultConcept,
    headline: cleanHeadline || defaultConcept.headline,
    visualPrompt: cleanCustomPrompt || defaultConcept.visualPrompt,
  }
}

export async function composePrimaryThumbnail({ backgroundBuffer, headline, brandLabel = 'AHEADTERRA' }) {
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

  const fontSize = cleanHeadline.length > 42 ? 56 : cleanHeadline.length > 26 ? 66 : 74
  const fontDescriptor = hasDevanagari
    ? `Noto Sans Devanagari Bold ${fontSize}`
    : `Noto Sans Bold ${fontSize}`
  const innerWidth = 1080
  const headlineLayer = await sharp({
    text: {
      text: `<span foreground="#FFFFFF">${xmlEscape(cleanHeadline)}</span>`,
      font: fontDescriptor,
      fontfile: headlineFontPath,
      rgba: true,
      width: innerWidth,
      align: 'left',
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
      align: 'left',
      dpi: 72,
    },
  }).blur(4).png().toBuffer()

  const cleanBrand = normalizeText(brandLabel).toUpperCase().slice(0, 24) || 'AHEADTERRA'
  const brandLayer = await sharp({
    text: {
      text: `<span foreground="#061526">${xmlEscape(cleanBrand)}</span>`,
      font: 'Noto Sans Bold 24',
      fontfile: brandFontPath,
      rgba: true,
      dpi: 72,
    },
  }).png().toBuffer()
  const brandMeta = await sharp(brandLayer).metadata()
  const brandW = Number(brandMeta.width || 0)
  const brandH = Number(brandMeta.height || 0)
  const brandPadX = 20
  const brandPadY = 10
  const brandBoxW = brandW + brandPadX * 2
  const brandBoxH = brandH + brandPadY * 2

  const cardPadY = 28
  const cardHeight = headlineH + cardPadY * 2
  const cardTop = Math.max(120, 668 - cardHeight)
  const textLeft = 84
  const textTop = cardTop + Math.round((cardHeight - headlineH) / 2)

  const overlaySvg = Buffer.from(`
    <svg width="1280" height="720" viewBox="0 0 1280 720" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="shade" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#000000" stop-opacity="0.18"/>
          <stop offset="0.48" stop-color="#000000" stop-opacity="0.06"/>
          <stop offset="1" stop-color="#000000" stop-opacity="0.92"/>
        </linearGradient>
      </defs>
      <rect width="1280" height="720" fill="url(#shade)"/>
      <rect x="44" y="34" width="${brandBoxW}" height="${brandBoxH}" rx="10" fill="#facc15"/>
      <rect x="44" y="${cardTop}" width="1176" height="${cardHeight}" rx="20" fill="#061526" fill-opacity="0.72"/>
      <rect x="44" y="${cardTop}" width="12" height="${cardHeight}" rx="6" fill="#facc15"/>
    </svg>
  `)

  const buffer = await sharp(backgroundBuffer)
    .resize(1280, 720, { fit: 'cover' })
    .composite([
      { input: overlaySvg, top: 0, left: 0 },
      { input: brandLayer, top: 34 + brandPadY, left: 44 + brandPadX },
      { input: shadowLayer, top: textTop + 4, left: textLeft + 2 },
      { input: headlineLayer, top: textTop, left: textLeft },
    ])
    .jpeg({ quality: 92, chromaSubsampling: '4:4:4' })
    .toBuffer()
  return {
    buffer,
    mimeType: 'image/jpeg',
    filename: `primary-thumbnail-${Date.now()}-${randomUUID().slice(0, 6)}.jpg`,
    width: 1280,
    height: 720,
    brandLabel: cleanBrand,
    fontLanguage: hasDevanagari ? 'hi' : 'en',
  }
}
