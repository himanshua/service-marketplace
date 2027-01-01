import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import sharp from 'sharp'
import {
  composeTopSceneOverlay,
  extractTrailingParentheticalOverlay,
} from '../lib/manualPromptOverlay.js'

test('extractTrailingParentheticalOverlay extracts exact text, removes trailing brackets only, and preserves spelling/case', () => {
  const result = extractTrailingParentheticalOverlay('Use Magic and day light (Magical success)')
  assert.equal(result.hasOverlay, true)
  assert.equal(result.visualPrompt, 'Use Magic and day light')
  assert.equal(result.overlayText, 'Magical success')
  assert.ok(!result.overlayText.includes('(') && !result.overlayText.includes(')'))
  assert.ok(!result.visualPrompt.includes('Magical success'))

  // Preserves exact Roman Hinglish capitalization and spacing
  const hinglish = extractTrailingParentheticalOverlay('Bright office desk (Kanya Rashi 2027 Bada Mod)')
  assert.equal(hinglish.hasOverlay, true)
  assert.equal(hinglish.visualPrompt, 'Bright office desk')
  assert.equal(hinglish.overlayText, 'Kanya Rashi 2027 Bada Mod')

  // Earlier parentheses inside visual prompt are preserved; only trailing pair is extracted
  const nested = extractTrailingParentheticalOverlay('Modern office (daylight view) with flowers (New Hope)')
  assert.equal(nested.hasOverlay, true)
  assert.equal(nested.visualPrompt, 'Modern office (daylight view) with flowers')
  assert.equal(nested.overlayText, 'New Hope')

  // No trailing parenthetical -> no overlay
  const plain = extractTrailingParentheticalOverlay('Use Magic and day light')
  assert.equal(plain.hasOverlay, false)
  assert.equal(plain.visualPrompt, 'Use Magic and day light')
  assert.equal(plain.overlayText, '')

  // Empty brackets -> no overlay
  const empty = extractTrailingParentheticalOverlay('Use Magic and day light ()')
  assert.equal(empty.hasOverlay, false)
  assert.equal(empty.overlayText, '')
})

test('composeTopSceneOverlay permanently renders exact text near TOP for both 9:16 portrait and 16:9 landscape', async () => {
  // 9:16 portrait (576x1024)
  const portraitBase = await sharp({
    create: { width: 576, height: 1024, channels: 3, background: { r: 220, g: 225, b: 235 } },
  }).jpeg({ quality: 90 }).toBuffer()

  const portraitOut = await composeTopSceneOverlay({
    imageBuffer: portraitBase,
    overlayText: 'Magical success',
    width: 576,
    height: 1024,
  })
  assert.equal(portraitOut.width, 576)
  assert.equal(portraitOut.height, 1024)
  assert.equal(portraitOut.mimeType, 'image/jpeg')
  assert.equal(portraitOut.overlayText, 'Magical success')
  assert.equal(portraitOut.placement, 'top')
  assert.ok(portraitOut.buffer.length > 0)

  // Verify dark translucent pill + white text actually rendered near TOP only (bottom untouched)
  const topCrop = await sharp(portraitOut.buffer).extract({ left: 100, top: 40, width: 376, height: 100 }).toBuffer()
  const bottomCrop = await sharp(portraitOut.buffer).extract({ left: 100, top: 880, width: 376, height: 100 }).toBuffer()
  const topRegion = await sharp(topCrop).stats()
  const bottomRegion = await sharp(bottomCrop).stats()
  assert.ok(topRegion.channels[0].mean < bottomRegion.channels[0].mean - 15, `expected TOP mean (${topRegion.channels[0].mean}) < BOTTOM (${bottomRegion.channels[0].mean})`)
  assert.ok(topRegion.channels[0].min < 120, `expected dark backdrop pixels near TOP, got min=${topRegion.channels[0].min}`)
  assert.ok(bottomRegion.channels[0].min > 200, `expected untouched light pixels at BOTTOM, got min=${bottomRegion.channels[0].min}`)

  // 16:9 landscape (1280x720)
  const landscapeBase = await sharp({
    create: { width: 1280, height: 720, channels: 3, background: { r: 220, g: 225, b: 235 } },
  }).jpeg({ quality: 90 }).toBuffer()

  const landscapeOut = await composeTopSceneOverlay({
    imageBuffer: landscapeBase,
    overlayText: 'Kanya Rashi 2027',
    width: 1280,
    height: 720,
  })
  assert.equal(landscapeOut.width, 1280)
  assert.equal(landscapeOut.height, 720)
  assert.equal(landscapeOut.overlayText, 'Kanya Rashi 2027')
  assert.equal(landscapeOut.placement, 'top')

  const lTopCrop = await sharp(landscapeOut.buffer).extract({ left: 300, top: 30, width: 680, height: 90 }).toBuffer()
  const lBottomCrop = await sharp(landscapeOut.buffer).extract({ left: 300, top: 600, width: 680, height: 90 }).toBuffer()
  const lTop = await sharp(lTopCrop).stats()
  const lBottom = await sharp(lBottomCrop).stats()
  assert.ok(lTop.channels[0].mean < lBottom.channels[0].mean - 15, `expected landscape TOP mean (${lTop.channels[0].mean}) < BOTTOM (${lBottom.channels[0].mean})`)
  assert.ok(lTop.channels[0].min < 120, `expected dark backdrop pixels near landscape TOP, got min=${lTop.channels[0].min}`)
  assert.ok(lBottom.channels[0].min > 200, `expected untouched light pixels at landscape BOTTOM, got min=${lBottom.channels[0].min}`)
})

test('aiVideoHttp strips trailing brackets from Cloudflare prompt and composites top overlay on both paths', async () => {
  const source = await readFile(new URL('../lib/aiVideoHttp.js', import.meta.url), 'utf8')
  assert.match(source, /import \{ composeTopSceneOverlay, extractTrailingParentheticalOverlay \} from '\.\/manualPromptOverlay\.js'/)
  assert.match(source, /const parsedManualPrompt = extractTrailingParentheticalOverlay\(effectiveExistingPrompt\)/)
  assert.match(source, /existingPrompt: parsedManualPrompt\.visualPrompt/)
  assert.match(source, /const parsedPortraitManual = extractTrailingParentheticalOverlay\(effectiveManualPrompt\)/)
  assert.match(source, /diag\.overlayMode = 'composited-manual-top'/)
  assert.match(source, /diag\.overlayPlacement = 'top'/)
})
