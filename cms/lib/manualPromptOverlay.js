import { existsSync } from 'node:fs'
import { randomUUID } from 'node:crypto'
import sharp from 'sharp'
import { resolveLatinFontPath } from './shortThreeParagraph.js'

const TRAILING_PAREN_RE = /\s*\(([^()]+)\)\s*$/

/**
 * Extracts a trailing parenthetical expression from a manual scene image prompt.
 * Example: "Use Magic and day light (Magical success)"
 * -> { visualPrompt: "Use Magic and day light", overlayText: "Magical success", hasOverlay: true }
 *
 * Preserves exact spelling, capitalization, and Roman Hinglish text. Never returns brackets.
 */
export function extractTrailingParentheticalOverlay(rawPrompt) {
  const input = String(rawPrompt || '').trim()
  if (!input) {
    return { visualPrompt: '', overlayText: '', hasOverlay: false }
  }
  const match = input.match(TRAILING_PAREN_RE)
  if (!match) {
    return { visualPrompt: input, overlayText: '', hasOverlay: false }
  }
  const overlayText = String(match[1] || '').trim()
  if (!overlayText) {
    return { visualPrompt: input, overlayText: '', hasOverlay: false }
  }
  const visualPrompt = input.slice(0, match.index).trim()
  return {
    visualPrompt,
    overlayText,
    hasOverlay: true,
  }
}

function escapeXml(value) {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

/**
 * Permanently composites exact user-entered overlayText near the TOP of a scene image
 * using bundled NotoSans-Bold.ttf via sharp (no translation, rewriting, or brackets).
 * Supports both portrait 9:16 and landscape 16:9 images.
 */
export async function composeTopSceneOverlay({
  imageBuffer,
  overlayText,
  width = 0,
  height = 0,
  fontPath = '',
}) {
  const exactText = String(overlayText || '').trim()
  if (!exactText) {
    throw Object.assign(new Error('Overlay text is required.'), { code: 'overlay_text_required', status: 400 })
  }
  const source = Buffer.isBuffer(imageBuffer) ? imageBuffer : Buffer.from(imageBuffer || [])
  if (!source.length) {
    throw Object.assign(new Error('Image buffer is required for overlay compositing.'), { code: 'overlay_image_required', status: 400 })
  }

  const meta = await sharp(source).metadata()
  const imgW = Number(width || meta.width || 0)
  const imgH = Number(height || meta.height || 0)
  if (!imgW || !imgH) {
    throw Object.assign(new Error('Could not determine image dimensions for overlay.'), { code: 'overlay_dimensions_missing', status: 400 })
  }

  const resolvedFont = resolveLatinFontPath(fontPath)
  if (!resolvedFont || !existsSync(resolvedFont)) {
    throw Object.assign(new Error(`Bundled overlay font is missing: ${resolvedFont}`), {
      code: 'overlay_font_missing',
      status: 500,
    })
  }

  const isPortrait = imgH > imgW
  const sideMargin = Math.max(20, Math.round(imgW * (isPortrait ? 0.06 : 0.08)))
  const topMargin = Math.max(20, Math.round(imgH * (isPortrait ? 0.045 : 0.05)))
  const padX = Math.max(18, Math.round(imgW * (isPortrait ? 0.045 : 0.028)))
  const padY = Math.max(10, Math.round(imgH * (isPortrait ? 0.016 : 0.02)))
  const maxTextWidth = Math.max(120, imgW - sideMargin * 2 - padX * 2)
  const baseFontSize = isPortrait
    ? Math.max(22, Math.min(54, Math.round(imgW * 0.062)))
    : Math.max(26, Math.min(56, Math.round(imgH * 0.062)))
  const fontSize = exactText.length > 36
    ? Math.max(18, Math.round(baseFontSize * 0.78))
    : baseFontSize

  const escaped = escapeXml(exactText)
  const pangoText = `<span foreground="#FFFFFF" font_weight="bold" size="${fontSize * 1024}">${escaped}</span>`
  const pangoShadow = `<span foreground="#000000" font_weight="bold" size="${fontSize * 1024}">${escaped}</span>`

  const textPng = await sharp({
    text: {
      text: pangoText,
      font: 'Noto Sans Bold',
      fontfile: resolvedFont,
      width: maxTextWidth,
      align: 'center',
      rgba: true,
    },
  }).png().toBuffer()

  const textMeta = await sharp(textPng).metadata()
  const textW = Math.min(maxTextWidth, Number(textMeta.width || maxTextWidth))
  const textH = Number(textMeta.height || fontSize)

  const shadowPng = await sharp({
    text: {
      text: pangoShadow,
      font: 'Noto Sans Bold',
      fontfile: resolvedFont,
      width: maxTextWidth,
      align: 'center',
      rgba: true,
    },
  }).blur(2.5).png().toBuffer()

  const boxW = Math.min(imgW - sideMargin * 2, textW + padX * 2)
  const boxH = textH + padY * 2
  const boxLeft = Math.round((imgW - boxW) / 2)
  const boxTop = topMargin
  const textLeft = Math.round((imgW - textW) / 2)
  const textTop = boxTop + Math.round((boxH - textH) / 2)
  const radius = Math.max(10, Math.round(Math.min(boxW, boxH) * 0.24))

  const backdropSvg = Buffer.from(
    `<svg width="${imgW}" height="${imgH}" viewBox="0 0 ${imgW} ${imgH}" xmlns="http://www.w3.org/2000/svg">
      <rect x="${boxLeft}" y="${boxTop}" width="${boxW}" height="${boxH}" rx="${radius}" fill="#061526" fill-opacity="0.72" />
    </svg>`,
  )

  const buffer = await sharp(source)
    .resize(imgW, imgH, { fit: 'cover' })
    .composite([
      { input: backdropSvg, top: 0, left: 0 },
      { input: shadowPng, top: textTop + 2, left: textLeft + 2, blend: 'over' },
      { input: textPng, top: textTop, left: textLeft, blend: 'over' },
    ])
    .jpeg({ quality: 90, chromaSubsampling: '4:4:4' })
    .toBuffer()

  return {
    buffer,
    mimeType: 'image/jpeg',
    filename: `scene-overlay-${Date.now()}-${randomUUID().slice(0, 6)}.jpg`,
    width: imgW,
    height: imgH,
    overlayText: exactText,
    placement: 'top',
  }
}
