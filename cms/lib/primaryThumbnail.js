import { randomUUID } from 'node:crypto'
import sharp from 'sharp'

const MAX_HEADLINE_LENGTH = 80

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

function splitHeadline(value, maxLineLength = 22) {
  const text = normalizeText(value).slice(0, MAX_HEADLINE_LENGTH)
  const words = text.split(' ')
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

function meaningfulHeadline(title, fallback) {
  const cleaned = normalizeText(title)
    .replace(/\s*#Shorts\b/gi, '')
    .replace(/[|:—–-]\s*Short(?: video)?$/i, '')
    .trim()
  return (cleaned || fallback).slice(0, MAX_HEADLINE_LENGTH)
}

export function buildPrimaryThumbnailConcepts({ title = '', description = '', script = '', tags = [] } = {}) {
  const subject = meaningfulHeadline(title, 'AHEADTERRA VIDEO')
  const tagText = (tags || []).map((tag) => tag?.tag || tag).filter(Boolean).slice(0, 4).join(', ')
  const evidence = normalizeText(`${description} ${script}`).slice(0, 1800)
  const base = normalizeText(`${subject}. ${tagText}. ${evidence}`).slice(0, 1500)
  return [
    {
      candidateId: randomUUID(),
      headline: subject.toUpperCase(),
      visualPrompt: `Premium editorial YouTube thumbnail background about: ${base}. Strong central focal point, clear subject, dramatic professional composition, modern 16:9 design, high contrast, clean negative space for typography, cinematic lighting, no text, no letters, no watermark.`,
      designVariant: 'editorial',
    },
    {
      candidateId: randomUUID(),
      headline: `${subject} — क्या आगे बढ़ेगा?`.slice(0, MAX_HEADLINE_LENGTH),
      visualPrompt: `Premium benefit-focused YouTube thumbnail background about: ${base}. Show the concrete achievement, opportunity or central question from the script, sophisticated 16:9 composition, crisp subject, dynamic lighting, readable overlay area, no text, no letters, no watermark.`,
      designVariant: 'outcome',
    },
    {
      candidateId: randomUUID(),
      headline: `${subject} — पूरी जानकारी`.slice(0, MAX_HEADLINE_LENGTH),
      visualPrompt: `Premium documentary-style YouTube thumbnail background about: ${base}. Show the most relevant real environment, objects or subject from the script, cinematic depth, restrained palette, professional 16:9 framing, clean typography zone, no text, no letters, no watermark.`,
      designVariant: 'documentary',
    },
  ]
}

export async function composePrimaryThumbnail({ backgroundBuffer, headline }) {
  const lines = splitHeadline(headline)
  if (!lines.length) throw Object.assign(new Error('Thumbnail headline is required.'), { code: 'thumbnail_headline_required' })
  const fontSize = lines.length >= 3 ? 72 : 84
  const lineHeight = Math.round(fontSize * 1.08)
  const textHeight = lines.length * lineHeight
  const top = 620 - textHeight
  const tspans = lines.map((line, index) => (
    `<tspan x="70" dy="${index === 0 ? 0 : lineHeight}">${xmlEscape(line)}</tspan>`
  )).join('')
  const overlay = Buffer.from(`
    <svg width="1280" height="720" viewBox="0 0 1280 720" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="shade" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#000000" stop-opacity="0"/>
          <stop offset="0.52" stop-color="#000000" stop-opacity="0.08"/>
          <stop offset="1" stop-color="#000000" stop-opacity="0.94"/>
        </linearGradient>
        <filter id="shadow" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="5" stdDeviation="5" flood-color="#000000" flood-opacity="0.9"/>
        </filter>
      </defs>
      <rect width="1280" height="720" fill="url(#shade)"/>
      <rect x="48" y="${top - 30}" width="1120" height="${textHeight + 70}" rx="22" fill="#061526" fill-opacity="0.58"/>
      <rect x="48" y="${top - 30}" width="12" height="${textHeight + 70}" rx="6" fill="#facc15"/>
      <text x="70" y="${top + fontSize}" fill="#ffffff" font-family="DejaVu Sans, Noto Sans Devanagari, Arial, sans-serif" font-size="${fontSize}" font-weight="800" filter="url(#shadow)">${tspans}</text>
    </svg>
  `)
  const buffer = await sharp(backgroundBuffer)
    .resize(1280, 720, { fit: 'cover' })
    .composite([{ input: overlay }])
    .jpeg({ quality: 92, chromaSubsampling: '4:4:4' })
    .toBuffer()
  return {
    buffer,
    mimeType: 'image/jpeg',
    filename: `primary-thumbnail-${Date.now()}-${randomUUID().slice(0, 6)}.jpg`,
    width: 1280,
    height: 720,
  }
}
