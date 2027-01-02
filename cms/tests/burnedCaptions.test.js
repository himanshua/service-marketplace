import assert from 'node:assert/strict'
import test from 'node:test'
import { existsSync, readFileSync } from 'node:fs'
import {
  PERMANENT_FOOTER_CALL,
  PERMANENT_FOOTER_SITE,
  PERMANENT_FOOTER_WHATSAPP,
  buildBurnedCaptionFilter,
  buildCaptionFfmpegEnv,
  buildSrt,
  computeContactFooterLayout,
  ensureCaptionFontconfig,
  resolveCaptionFontsDir,
  shouldBurnCaptionsForTargets,
} from '../lib/aiVideo.js'

test('buildSrt produces synchronized, monotonic SRT cues for Roman-script Hinglish narration', () => {
  const srt = buildSrt([
    { part: 'Mesh Rashi 2027 mein Guru ka gochar bada badlaav la sakta hai.', start: 0, end: 3200 },
    { part: 'Career aur business mein naye mauke milne ke yog ban rahe hain.', start: 3200, end: 6400 },
  ])
  assert.match(srt, /^1\n00:00:00,000 --> 00:00:03,200\nMesh Rashi 2027 mein Guru ka gochar bada badlaav la sakta hai\.\n/m)
  assert.match(srt, /^2\n00:00:03,200 --> 00:00:06,400\nCareer aur business mein naye mauke milne ke yog ban rahe hain\.\n/m)

  // Offset shifts all timestamps cleanly
  const shifted = buildSrt([{ part: 'Second scene Hinglish line', start: 1000, end: 2500 }], 5)
  assert.match(shifted, /00:00:06,000 --> 00:00:07,500/)
})

test('buildBurnedCaptionFilter always uses Noto Sans Bold, white text, dark outline/shadow, and aspect-specific safe areas', () => {
  const realFontsDir = resolveCaptionFontsDir()
  const shortFilter = buildBurnedCaptionFilter(
    'C:/tmp/captions.srt',
    { videoFormat: 'short', width: 1080, height: 1920 },
    { fontsDir: realFontsDir },
  )
  assert.match(shortFilter, /fontsdir='/)
  assert.match(shortFilter, /FontName=Noto Sans,/)
  assert.doesNotMatch(shortFilter, /Devanagari/)
  assert.match(shortFilter, /Bold=-1/)
  assert.match(shortFilter, /PrimaryColour=&H00FFFFFF/)
  assert.match(shortFilter, /OutlineColour=&H00111111/)
  assert.match(shortFilter, /Shadow=1/)
  assert.match(shortFilter, /Alignment=2/)
  assert.match(shortFilter, /MarginL=28,MarginR=28,MarginV=52/)
  assert.match(shortFilter, /FontSize=15/)

  const longFilter = buildBurnedCaptionFilter(
    'C:/tmp/captions.srt',
    { videoFormat: 'long', width: 1920, height: 1080 },
    { fontsDir: realFontsDir },
  )
  assert.match(longFilter, /FontName=Noto Sans,/)
  assert.doesNotMatch(longFilter, /Devanagari/)
  assert.match(longFilter, /MarginL=36,MarginR=36,MarginV=28/)
  assert.match(longFilter, /FontSize=18/)

  assert.equal(buildBurnedCaptionFilter('', { videoFormat: 'short' }), '')
})

test('shouldBurnCaptionsForTargets separates YouTube-only SRT upload from non-YouTube burned-in captions', () => {
  // YouTube-only avoids duplicate captions (existing SRT upload handles YouTube)
  assert.equal(shouldBurnCaptionsForTargets({ burnSubtitles: true, publishTargets: ['youtube'] }), false)

  // Non-YouTube publishing targets always burn captions when enabled
  for (const target of ['instagram-reels', 'facebook-page', 'threads', 'linkedin', 'x', 'pinterest-video-pin', 'telegram-channel']) {
    assert.equal(shouldBurnCaptionsForTargets({ burnSubtitles: true, publishTargets: [target] }), true, `Expected burn for ${target}`)
  }

  // Mixed YouTube + non-YouTube still burns captions for the non-YouTube platforms
  assert.equal(shouldBurnCaptionsForTargets({ burnSubtitles: true, publishTargets: ['youtube', 'instagram-reels'] }), true)

  // Explicit opt-out is always respected
  assert.equal(shouldBurnCaptionsForTargets({ burnSubtitles: false, publishTargets: ['instagram-reels', 'facebook-page'] }), false)

  // Default (empty publishTargets) preserves existing burnSubtitles !== false behavior
  assert.equal(shouldBurnCaptionsForTargets({ burnSubtitles: true, publishTargets: [] }), true)
  assert.equal(shouldBurnCaptionsForTargets({}), true)
})

test('permanent contact footer stays strictly below Hinglish captions in both 9:16 and 16:9 with exact contact text', () => {
  assert.equal(PERMANENT_FOOTER_CALL, 'Call: +91 9336254564')
  assert.equal(PERMANENT_FOOTER_WHATSAPP, 'WhatsApp: wa.me/9336254564')
  assert.equal(PERMANENT_FOOTER_SITE, 'Visit / Order: aheadterra.com')

  const shortLayout = computeContactFooterLayout({ videoFormat: 'short', width: 1080, height: 1920 })
  assert.equal(shortLayout.footerWidth, 1080)
  assert.equal(shortLayout.y + shortLayout.footerHeight, 1920)
  assert.ok(shortLayout.captionBottomY < shortLayout.y, `Expected 9:16 captions (${shortLayout.captionBottomY}) strictly above footer (${shortLayout.y})`)

  const longLayout = computeContactFooterLayout({ videoFormat: 'long', width: 1920, height: 1080 })
  assert.equal(longLayout.footerWidth, 1920)
  assert.equal(longLayout.y + longLayout.footerHeight, 1080)
  assert.ok(longLayout.captionBottomY < longLayout.y, `Expected 16:9 captions (${longLayout.captionBottomY}) strictly above footer (${longLayout.y})`)
})

test('caption font resolution, fontconfig XML, and fail-safe missing-font error work reliably', () => {
  const dir = resolveCaptionFontsDir()
  assert.ok(existsSync(`${dir}/NotoSans-Bold.ttf`))

  const fc = ensureCaptionFontconfig(dir)
  assert.ok(existsSync(fc.fontconfigPath))
  const xml = readFileSync(fc.fontconfigPath, 'utf8')
  assert.match(xml, /<fontconfig>/)
  assert.match(xml, /<family>Noto Sans<\/family>/)
  assert.doesNotMatch(xml, /Devanagari/)

  const env = buildCaptionFfmpegEnv(dir)
  assert.equal(env.FONTCONFIG_FILE, fc.fontconfigPath)
  assert.equal(env.FONTCONFIG_PATH, fc.configDir)

  assert.throws(
    () => resolveCaptionFontsDir('C:/definitely-missing-fonts-dir-xyz'),
    (err) => err.code === 'caption_font_missing',
  )
  assert.throws(
    () => buildBurnedCaptionFilter('C:/tmp/captions.srt', { videoFormat: 'short' }, { fontsDir: 'C:/definitely-missing-fonts-dir-xyz' }),
    (err) => err.code === 'caption_font_missing',
  )
})
