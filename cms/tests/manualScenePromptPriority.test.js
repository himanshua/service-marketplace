import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { buildSceneVisualPrompt } from '../lib/cloudflareSceneImages.js'

test('buildSceneVisualPrompt prioritizes manual prompt first, keeps narration secondary, preserves 9:16 and no text/watermark', () => {
  const manual = 'Use Magic and day light'
  const built = buildSceneVisualPrompt({
    heading: 'Kanya Rashi 2027 Scene 3',
    narration: 'Kanya Rashi ke liye night reflection aur shant man ki zarurat hai.',
    videoFormat: 'short',
    existingPrompt: manual,
  })
  assert.ok(built.startsWith(`Primary visual instruction (follow strictly): ${manual}`))
  assert.match(built, /Secondary context only \(do not override primary visual instruction\)/)
  assert.doesNotMatch(built, /Prioritize the actual action, people, objects, environment and outcome in the narration/)
  assert.match(built, /vertical 9:16 portrait composition/)
  assert.match(built, /no text/)
  assert.match(built, /no watermark/)
})

test('buildSceneVisualPrompt does not truncate a 700-char manual prompt', () => {
  const longManual = 'Use Magic and day light. '.repeat(28).trim()
  assert.ok(longManual.length > 600 && longManual.length <= 1000)
  const built = buildSceneVisualPrompt({
    heading: 'Scene 3',
    narration: 'Narration text',
    videoFormat: 'short',
    existingPrompt: longManual,
  })
  assert.ok(built.includes(longManual), 'full manual prompt must be preserved without 400-char truncation')
})

test('buildSceneVisualPrompt uses automatic narration-first format only when manual prompt is empty', () => {
  const built = buildSceneVisualPrompt({
    heading: 'Scene 3',
    narration: 'A calm morning desk setup with notebook and sunlight.',
    videoFormat: 'short',
    existingPrompt: '',
  })
  assert.doesNotMatch(built, /Primary visual instruction/)
  assert.match(built, /Scene subject: Scene 3/)
  assert.match(built, /Narration to depict:/)
  assert.match(built, /vertical 9:16 portrait composition/)
  assert.match(built, /no text, no watermark/)
})

test('aiVideoHttp preserves manual prompt on bypassCache, candidates, and portrait thumbnail path with 9:16 constraints', async () => {
  const source = await readFile(new URL('../lib/aiVideoHttp.js', import.meta.url), 'utf8')
  assert.match(source, /const effectiveExistingPrompt = manualPromptForScene \|\| String\(sc\.visualPrompt \|\| ''\)\.trim\(\)/)
  assert.match(source, /existingPrompt: parsedManualPrompt\.visualPrompt/)
  assert.doesNotMatch(source, /existingPrompt: bypassCache \? '' : sc\.visualPrompt/)
  assert.match(source, /const rawManualForCandidate = String\(body\?\.customPrompt \|\| scene\.visualPrompt \|\| ''\)\.trim\(\)/)
  assert.match(source, /constraints\.push\('vertical 9:16 portrait'\)/)
  assert.match(source, /constraints\.push\('no text'\)/)
  assert.match(source, /constraints\.push\('no watermark'\)/)
})

test('aiVideoHttp portrait batch generation uses saved scene.visualPrompt when body.customPrompt is absent', async () => {
  const source = await readFile(new URL('../lib/aiVideoHttp.js', import.meta.url), 'utf8')
  assert.match(source, /const effectiveManualPrompt = rawCustomPrompt \|\| String\(sc\?\.visualPrompt \|\| ''\)\.trim\(\)/)
  assert.match(source, /if \(parsedPortraitManual\.visualPrompt\) \{/)
  assert.match(source, /diag\.promptModel = rawCustomPrompt \? 'custom-edited' : \(effectiveManualPrompt \? 'saved-manual' : THREE_PARAGRAPH_PROMPT_MODEL\)/)
})
