import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { authorizeBlogAdmin } from '../lib/blogAdminServer.js'
import { handleAdminVoiceAudioGet, handleAdminVoicesPost } from '../lib/blogVoicesProxy.js'
import { filterCatalogModels, filterCatalogVoices, listCatalogProviders, normalizePreferredVoices, resolveSelectedVoice } from '../lib/blogVoiceStudioState.js'
import {
  formatJobTtsEstimate,
  formatSceneTtsEstimate,
  mapSceneTtsErrorReason,
  needsSceneTtsApproval,
  resolveSceneTtsApprovalToken,
} from '../lib/blogVideoSceneTts.js'

test('voice capability relay is admin-only and cannot request provider actions', () => {
  const route = fs.readFileSync(new URL('../app/api/admin/blog/voices/route.js', import.meta.url), 'utf8')
  const proxy = fs.readFileSync(new URL('../lib/blogVoicesProxy.js', import.meta.url), 'utf8')
  assert.match(route, /handleAdminVoicesPost/)
  assert.match(proxy, /authorizeBlogAdmin/)
  assert.match(proxy, /useradmin_required/)
  assert.match(proxy, /\/api\/cms-auth\/ai-voices/)
  assert.doesNotMatch(proxy, /NEXT_PUBLIC_.*KEY/)
})

test('phase-two-a CMS voice files enforce private R2, disabled-by-default provider calls, and no fallback', () => {
  const catalog = fs.readFileSync(new URL('../../cms/lib/aiVoiceCatalog.js', import.meta.url), 'utf8')
  const http = fs.readFileSync(new URL('../../cms/lib/aiVoicesHttp.js', import.meta.url), 'utf8')
  const audition = fs.readFileSync(new URL('../../cms/lib/aiVoiceAudition.js', import.meta.url), 'utf8')
  const providers = fs.readFileSync(new URL('../../cms/lib/aiVoiceProviders.js', import.meta.url), 'utf8')
  const cmsFiles = [catalog, http, audition, providers].join('\n')

  // Provider calls remain disabled unless AI_VOICE_AUDITIONS_ENABLED / AI_VIDEO_SCENE_TTS_ENABLED === 'true'
  assert.match(providers, /AI_VOICE_AUDITIONS_ENABLED/)
  assert.match(providers, /AI_VIDEO_SCENE_TTS_ENABLED/)
  assert.match(providers, /provider_calls_disabled/)
  assert.match(http, /isVoiceAuditionsEnabled\(env\)/)
  assert.match(http, /provider_calls_disabled/)

  // Private audio requires R2_PRIVATE_BUCKET and refuses public R2_BUCKET
  assert.match(audition, /R2_PRIVATE_BUCKET/)
  assert.match(audition, /private_audition_bucket_not_configured/)
  assert.match(audition, /private_audition_bucket_not_distinct/)
  assert.match(audition, /private_audition_bucket_violation/)

  // No public R2/CDN audio URL is exposed; audio streams privately via authenticated CMS route
  assert.doesNotMatch(cmsFiles, /media\.aheadterra\.com|r2\.dev/)
  assert.match(http, /\/api\/cms-auth\/ai-voices\/audio\//)
  assert.match(http, /'Cache-Control': 'private, no-store'/)

  // No automatic provider fallback or Edge TTS exists
  assert.match(http, /edgeFallbackEnabled: false/)
  assert.doesNotMatch(cmsFiles, /EdgeTTS|node-edge-tts|ttsPromise/)
})

test('authorizeBlogAdmin supports Bearer and aheadterra_editor_jwt cookie while rejecting missing, invalid, and non-admin tokens', async () => {
  const seenAuth = []
  const adminFetch = async (_url, init) => {
    seenAuth.push(init?.headers?.Authorization || '')
    return new Response(JSON.stringify({
      ok: true,
      user: { id: 'admin-1', email: 'admin@example.test', role: 'useradmin' },
    }), { status: 200, headers: { 'Content-Type': 'application/json' } })
  }

  // 1. Bearer header preserved
  const bearerResult = await authorizeBlogAdmin(
    new Request('https://aheadterra.com/api/admin/blog/voices', {
      headers: { Authorization: 'Bearer header-jwt-1' },
    }),
    { fetchImpl: adminFetch },
  )
  assert.equal(bearerResult, 'Bearer header-jwt-1')

  // 2. Cookie fallback (aheadterra_editor_jwt) when Bearer is absent
  const cookieResult = await authorizeBlogAdmin(
    new Request('https://aheadterra.com/api/admin/blog/voices', {
      headers: { Cookie: `other=1; aheadterra_editor_jwt=${encodeURIComponent('cookie-jwt-2')}` },
    }),
    { fetchImpl: adminFetch },
  )
  assert.equal(cookieResult, 'Bearer cookie-jwt-2')
  assert.deepEqual(seenAuth, ['Bearer header-jwt-1', 'Bearer cookie-jwt-2'])

  // 3. Missing Bearer and missing cookie -> null without calling CMS
  let fetchCalled = false
  const missingResult = await authorizeBlogAdmin(
    new Request('https://aheadterra.com/api/admin/blog/voices'),
    {
      fetchImpl: async () => {
        fetchCalled = true
        return new Response('{}', { status: 200 })
      },
    },
  )
  assert.equal(missingResult, null)
  assert.equal(fetchCalled, false)

  // 4. Invalid / expired token -> null
  const invalidResult = await authorizeBlogAdmin(
    new Request('https://aheadterra.com/api/admin/blog/voices', {
      headers: { Cookie: 'aheadterra_editor_jwt=expired-jwt' },
    }),
    {
      fetchImpl: async () => new Response(JSON.stringify({ ok: false, reason: 'invalid_or_expired' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' },
      }),
    },
  )
  assert.equal(invalidResult, null)

  // 5. Non-admin role (userexpert / usernormal) -> null
  for (const role of ['userexpert', 'usernormal']) {
    const nonAdminResult = await authorizeBlogAdmin(
      new Request('https://aheadterra.com/api/admin/blog/voices', {
        headers: { Cookie: 'aheadterra_editor_jwt=expert-jwt' },
      }),
      {
        fetchImpl: async () => new Response(JSON.stringify({
          ok: true,
          user: { id: 'user-2', email: 'expert@example.test', role },
        }), { status: 200, headers: { 'Content-Type': 'application/json' } }),
      },
    )
    assert.equal(nonAdminResult, null)
  }
})

test('frontend voice relay and audio proxy enforce useradmin, rewrite audioUrl, and stream with no-store', async () => {
  const unauthPost = await handleAdminVoicesPost(
    new Request('https://aheadterra.com/api/admin/blog/voices', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'get-preferences' }),
    }),
    { authorize: async () => null },
  )
  assert.equal(unauthPost.status, 403)

  const invalidAction = await handleAdminVoicesPost(
    new Request('https://aheadterra.com/api/admin/blog/voices', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'unknown-action' }),
    }),
    { authorize: async () => 'Bearer admin-tok' },
  )
  assert.equal(invalidAction.status, 400)

  const auditionRelay = await handleAdminVoicesPost(
    new Request('https://aheadterra.com/api/admin/blog/voices', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'audition' }),
    }),
    {
      authorize: async () => 'Bearer admin-tok',
      fetchImpl: async () => new Response(JSON.stringify({
        ok: true,
        cached: true,
        audition: { id: 'aud-99', audioUrl: '/api/cms-auth/ai-voices/audio/aud-99' },
      }), { status: 200, headers: { 'Content-Type': 'application/json' } }),
    },
  )
  assert.equal(auditionRelay.status, 200)
  const auditionBody = await auditionRelay.json()
  assert.equal(auditionBody.audition.audioUrl, '/api/admin/blog/voices/audio/aud-99')

  const unauthAudio = await handleAdminVoiceAudioGet(
    new Request('https://aheadterra.com/api/admin/blog/voices/audio/aud-99'),
    { params: { id: 'aud-99' } },
    { authorize: async () => null },
  )
  assert.equal(unauthAudio.status, 403)

  const audioRes = await handleAdminVoiceAudioGet(
    new Request('https://aheadterra.com/api/admin/blog/voices/audio/aud-99'),
    { params: { id: 'aud-99' } },
    {
      authorize: async () => 'Bearer admin-tok',
      fetchImpl: async () => new Response(Buffer.from('RIFFdemo'), {
        status: 200,
        headers: { 'Content-Type': 'audio/wav' },
      }),
    },
  )
  assert.equal(audioRes.status, 200)
  assert.equal(audioRes.headers.get('Cache-Control'), 'private, no-store')
  assert.equal(audioRes.headers.get('Content-Type'), 'audio/wav')
  assert.equal(Buffer.from(await audioRes.arrayBuffer()).toString(), 'RIFFdemo')
})

test('Voice Studio filters providers, models, and voices and marks unconfigured providers disabled', () => {
  const catalog = {
    providers: [
      {
        id: 'gemini',
        displayName: 'Google Gemini TTS',
        configured: true,
        models: [
          { id: 'gemini-3.8-flash-lite-tts', displayName: 'Gemini 3.8 Flash-Lite TTS (Free)' },
          { id: 'gemini-3.8-flash-tts', displayName: 'Gemini 3.8 Flash TTS' },
          { id: 'gemini-2.5-flash-tts', displayName: 'Gemini 2.5 Flash TTS' },
        ],
        voices: [
          { provider: 'gemini', model: 'gemini-3.8-flash-lite-tts', voiceId: 'Achernar', displayName: 'Achernar', languageCode: 'hi-IN', languageKind: 'hindi', gender: 'female' },
          { provider: 'gemini', model: 'gemini-3.8-flash-tts', voiceId: 'Achernar', displayName: 'Achernar', languageCode: 'hi-IN', languageKind: 'hindi', gender: 'female' },
          { provider: 'gemini', model: 'gemini-2.5-flash-tts', voiceId: 'Achernar', displayName: 'Achernar', languageCode: 'hi-IN', languageKind: 'hindi', gender: 'female' },
        ],
      },
      {
        id: 'sarvam',
        displayName: 'Sarvam Bulbul V4',
        configured: false,
        models: [{ id: 'bulbul:v4-flash', displayName: 'Bulbul V4 Flash' }],
        voices: [
          { provider: 'sarvam', model: 'bulbul:v4-flash', voiceId: 'roopa_hi_narration', displayName: 'Roopa', languageCode: 'hi-IN', languageKind: 'hindi', gender: 'female' },
        ],
      },
    ],
  }

  const providers = listCatalogProviders(catalog)
  assert.equal(providers[0].configured, true)
  assert.equal(providers[0].disabledReason, '')
  assert.equal(providers[1].configured, false)
  assert.match(providers[1].disabledReason, /not configured/i)

  const gemModels = filterCatalogModels(catalog, 'gemini')
  assert.deepEqual(gemModels.map((m) => m.id), ['gemini-3.8-flash-lite-tts', 'gemini-3.8-flash-tts', 'gemini-2.5-flash-tts'])

  const filtered = filterCatalogVoices(catalog, {
    providerFilter: 'gemini',
    modelFilter: 'gemini-3.8-flash-lite-tts',
    languageKind: 'hindi',
  })
  assert.equal(filtered.length, 1)
  assert.equal(filtered[0].voiceId, 'Achernar')
  assert.equal(filtered[0].model, 'gemini-3.8-flash-lite-tts')
})

test('BlogVoiceStudio UI exposes Hindi/English/Hinglish, gender filter, cost approval, and no auto-fallback', () => {
  const studio = fs.readFileSync(new URL('../app/admin/blog/BlogVoiceStudio.jsx', import.meta.url), 'utf8')
  const manager = fs.readFileSync(new URL('../app/admin/blog/BlogVideoManager.jsx', import.meta.url), 'utf8')
  assert.match(manager, /<BlogVoiceStudio\s*\/>/)
  assert.match(manager, /voiceLanguageKind/)
  assert.match(manager, /active\.voiceConfig\?\.provider/)
  assert.match(studio, /hindi.*english.*hinglish/is)
  assert.match(studio, /male.*female/is)
  assert.match(studio, /request-approval/)
  assert.match(studio, /save-preference/)
  assert.match(studio, /providerCallsEnabled/)
  assert.match(studio, /No automatic provider switching or Edge TTS fallback/)
  assert.doesNotMatch(studio, /EdgeTTS|media\.aheadterra\.com/)
  assert.doesNotMatch(studio, /\b(?:saved|selectedVoice|audition|voice)\s*\.provider\b/)
})

test('Voice Studio handles null preferences, first-time selection across languages, and reload persistence safely', () => {
  assert.deepEqual(normalizePreferredVoices(null), { hindi: null, english: null, hinglish: null })
  assert.deepEqual(normalizePreferredVoices({ hindi: null, english: {}, hinglish: { provider: null } }), {
    hindi: null,
    english: null,
    hinglish: null,
  })

  const catalog = {
    providers: [
      null,
      {
        id: 'gemini',
        displayName: 'Google Gemini TTS',
        configured: true,
        voices: [
          null,
          { provider: 'gemini', model: 'gemini-2.5-flash-tts', voiceId: 'Charon', displayName: 'Charon', languageKind: 'english', gender: 'male' },
        ],
      },
      {
        id: 'sarvam',
        displayName: 'Sarvam Bulbul V4',
        configured: true,
        voices: [
          { provider: 'sarvam', model: 'bulbul:v4-flash', voiceId: 'roopa_hi_narration', displayName: 'Roopa', languageKind: 'hindi', gender: 'female' },
          { provider: 'sarvam', model: 'bulbul:v4-flash', voiceId: 'simran_enhi_customer', displayName: 'Simran', languageKind: 'hinglish', gender: 'female' },
        ],
      },
    ],
  }

  for (const kind of ['hindi', 'english', 'hinglish']) {
    const voices = filterCatalogVoices(catalog, { languageKind: kind })
    assert.ok(voices.length >= 1)
    const firstTimeSelected = resolveSelectedVoice(voices, '', null)
    assert.ok(firstTimeSelected?.provider)
  }

  // Reload selects saved preference when present
  const reloadedPrefs = normalizePreferredVoices({
    hindi: { provider: 'sarvam', model: 'bulbul:v4-flash', voiceId: 'roopa_hi_narration', languageKind: 'hindi', gender: 'female' },
    english: null,
    hinglish: null,
  })
  const hindiVoices = filterCatalogVoices(catalog, { languageKind: 'hindi' })
  const restored = resolveSelectedVoice(hindiVoices, '', reloadedPrefs.hindi)
  assert.equal(restored?.voiceId, 'roopa_hi_narration')
  assert.equal(restored?.provider, 'sarvam')
  assert.equal(restored?.gender, 'female')
})

test('BlogVideoManager and blogVideoSceneTts enforce explicit approval, per-scene/per-job estimates, token expiry, and retry cache bypass', () => {
  const manager = fs.readFileSync(new URL('../app/admin/blog/BlogVideoManager.jsx', import.meta.url), 'utf8')
  assert.match(manager, /request-scene-tts-approval/)
  assert.match(manager, /sceneTtsApprovalToken/)
  assert.match(manager, /formatSceneTtsEstimate/)
  assert.match(manager, /formatJobTtsEstimate/)
  assert.match(manager, /approval_already_consumed/)
  assert.match(manager, /approval_token_expired/)

  const lockedJob = {
    voiceConfig: { provider: 'sarvam', model: 'bulbul:v4-flash', voiceId: 'simran_enhi_customer' },
    scenes: [
      { narration: 'Scene 1', audioKey: '', subtitleKey: '', ttsCacheKey: '' },
      { narration: 'Scene 2', audioKey: 'a.mp3', subtitleKey: 's.srt', ttsCacheKey: 'hash-2' },
    ],
  }
  const legacyJob = { voiceConfig: null, scenes: [{ narration: 'Legacy' }] }

  assert.equal(needsSceneTtsApproval(lockedJob, 0), true)
  assert.equal(needsSceneTtsApproval(lockedJob, 1), false)
  assert.equal(needsSceneTtsApproval(legacyJob, 0), false)

  // Unconfirmed approval blocks submission
  const now = 1_700_000_000_000
  const unconfirmed = resolveSceneTtsApprovalToken({
    job: lockedJob,
    sceneIndex: 0,
    actionKind: 'render-scene',
    pendingApproval: { sceneIndex: 0, actionKind: 'render-scene', confirmed: false, approval: { token: 't1', expiresAt: new Date(now + 60_000).toISOString() } },
    now,
  })
  assert.deepEqual(unconfirmed, { ready: false, reason: 'confirmation_required' })

  // Expired token rejected before submission
  const expired = resolveSceneTtsApprovalToken({
    job: lockedJob,
    sceneIndex: 0,
    actionKind: 'render-scene',
    pendingApproval: { sceneIndex: 0, actionKind: 'render-scene', confirmed: true, approval: { token: 't1', expiresAt: new Date(now - 1000).toISOString() } },
    now,
  })
  assert.deepEqual(expired, { ready: false, reason: 'approval_token_expired' })

  // Confirmed valid token passes
  const valid = resolveSceneTtsApprovalToken({
    job: lockedJob,
    sceneIndex: 0,
    actionKind: 'render-scene',
    pendingApproval: { sceneIndex: 0, actionKind: 'render-scene', confirmed: true, approval: { token: 't1', expiresAt: new Date(now + 60_000).toISOString() } },
    now,
  })
  assert.deepEqual(valid, { ready: true, cached: false, token: 't1' })

  // Cached retry skips approval token
  const cachedRetry = resolveSceneTtsApprovalToken({
    job: lockedJob,
    sceneIndex: 1,
    actionKind: 'render-scene',
    pendingApproval: null,
    now,
  })
  assert.deepEqual(cachedRetry, { ready: true, cached: true, token: '' })

  assert.match(formatSceneTtsEstimate({ provider: 'sarvam', model: 'bulbul:v4-flash', characterCount: 91, currency: 'INR', estimatedChargeInr: 2 }), /INR 2\.00/)
  assert.match(formatJobTtsEstimate({ provider: 'sarvam', sceneCount: 2, totalCharacters: 180, totalEstimatedInr: 4 }), /2 scenes.*INR 4\.00/)
  assert.match(mapSceneTtsErrorReason('approval_already_consumed'), /already consumed/i)
  assert.match(mapSceneTtsErrorReason('approval_token_expired'), /expired/i)
  assert.match(mapSceneTtsErrorReason('scene_tts_spend_ceiling_exceeded'), /spending ceiling/i)
})

function createMinimalDom() {
  class MiniNode {
    constructor(nodeType, tagName = '') {
      this.nodeType = nodeType
      this.tagName = tagName.toUpperCase()
      this.nodeName = this.tagName
      this.childNodes = []
      this.parentNode = null
      this.attributes = new Map()
      this.listeners = new Map()
      this.style = {}
      this.dataset = {}
      this._text = ''
      this.disabled = false
      this.checked = false
      this.value = ''
      this.type = ''
      this.namespaceURI = 'http://www.w3.org/1999/xhtml'
      this.ownerDocument = null
    }
    get firstChild() { return this.childNodes[0] || null }
    get options() { return this.childNodes.filter((c) => c.tagName === 'OPTION') }
    get nextSibling() {
      if (!this.parentNode) return null
      const idx = this.parentNode.childNodes.indexOf(this)
      return idx >= 0 ? (this.parentNode.childNodes[idx + 1] || null) : null
    }
    get textContent() {
      if (this.nodeType === 3) return this._text
      return this.childNodes.map((c) => c.textContent).join('')
    }
    set textContent(v) {
      if (this.nodeType === 3) { this._text = String(v ?? ''); return }
      this.childNodes = []
      if (v !== '' && v != null) this.appendChild(this.ownerDocument.createTextNode(String(v)))
    }
    set nodeValue(v) { this._text = String(v ?? '') }
    get nodeValue() { return this._text }
    appendChild(child) {
      if (child.parentNode) child.parentNode.removeChild(child)
      child.parentNode = this
      child.ownerDocument = this.ownerDocument
      this.childNodes.push(child)
      return child
    }
    insertBefore(child, ref) {
      if (!ref) return this.appendChild(child)
      if (child.parentNode) child.parentNode.removeChild(child)
      child.parentNode = this
      child.ownerDocument = this.ownerDocument
      const idx = this.childNodes.indexOf(ref)
      if (idx === -1) this.childNodes.push(child)
      else this.childNodes.splice(idx, 0, child)
      return child
    }
    removeChild(child) {
      const idx = this.childNodes.indexOf(child)
      if (idx >= 0) this.childNodes.splice(idx, 1)
      child.parentNode = null
      return child
    }
    setAttribute(k, v) {
      this.attributes.set(k, String(v))
      if (k === 'disabled') this.disabled = true
      if (k === 'type') this.type = String(v)
    }
    getAttribute(k) { return this.attributes.has(k) ? this.attributes.get(k) : null }
    removeAttribute(k) {
      this.attributes.delete(k)
      if (k === 'disabled') this.disabled = false
    }
    addEventListener(type, fn) {
      if (!this.listeners.has(type)) this.listeners.set(type, new Set())
      this.listeners.get(type).add(fn)
    }
    removeEventListener(type, fn) {
      this.listeners.get(type)?.delete(fn)
    }
    dispatchEvent(event) {
      event.target = event.target || this
      event.currentTarget = this
      for (const fn of this.listeners.get(event.type) || []) fn(event)
      if (event.bubbles && this.parentNode) this.parentNode.dispatchEvent(event)
      return true
    }
  }
  const doc = new MiniNode(9, '#document')
  doc.ownerDocument = doc
  doc.createElement = (tag) => { const el = new MiniNode(1, tag); el.ownerDocument = doc; return el }
  doc.createElementNS = (_ns, tag) => doc.createElement(tag)
  doc.createTextNode = (txt) => { const n = new MiniNode(3, ''); n._text = String(txt ?? ''); n.ownerDocument = doc; return n }
  doc.createComment = (txt) => { const n = new MiniNode(8, ''); n._text = String(txt ?? ''); n.ownerDocument = doc; return n }
  doc.body = doc.createElement('body')
  doc.head = doc.createElement('head')
  doc.activeElement = doc.body
  doc.MiniNode = MiniNode
  return doc
}

function findDomNodes(root, predicate, out = []) {
  if (predicate(root)) out.push(root)
  for (const child of root.childNodes || []) findDomNodes(child, predicate, out)
  return out
}

test('BlogVideoManager mounted React DOM test renders cached-audio message on cached:true without triggering approval or provider requests', async () => {
  const { createRequire } = await import('node:module')
  const { pathToFileURL } = await import('node:url')
  const os = await import('node:os')
  const path = await import('node:path')
  const require = createRequire(import.meta.url)
  const { transformSync } = require('next/dist/build/swc')

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'aheadterra-dom-'))
  const outFile = path.join(tmpDir, 'BlogVideoManager.mjs')
  const prevDoc = globalThis.document
  const prevWin = globalThis.window
  const prevEl = globalThis.Element
  const prevHtmlEl = globalThis.HTMLElement
  const prevFetch = globalThis.fetch
  const prevLocalStorage = globalThis.localStorage
  const prevActEnv = globalThis.IS_REACT_ACT_ENVIRONMENT
  const prevNavigatorDesc = Object.getOwnPropertyDescriptor(globalThis, 'navigator')
  try {
    const reactUrl = pathToFileURL(require.resolve('react')).href
    const jsxRuntimeUrl = pathToFileURL(require.resolve('react/jsx-runtime')).href
    const blogDir = path.dirname(new URL('../app/admin/blog/BlogVideoManager.jsx', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'))
    const libDir = path.resolve(blogDir, '../../../lib')
    const source = fs.readFileSync(path.join(blogDir, 'BlogVideoManager.jsx'), 'utf8')
    const transformed = transformSync(source, {
      filename: 'BlogVideoManager.jsx',
      jsc: {
        target: 'es2022',
        parser: { syntax: 'ecmascript', jsx: true },
        transform: { react: { runtime: 'automatic' } },
      },
    })
    const compiledCode = transformed.code
      .replace(/(['"])react\1/g, JSON.stringify(reactUrl))
      .replace(/(['"])react\/jsx-runtime\1/g, JSON.stringify(jsxRuntimeUrl))
      .replace(/(['"])\.\.\/\.\.\/\.\.\/lib\/(cmsEndpoints|mediaUpload|blogVideoSceneTts|blogVoiceStudioState)\1/g, (_m, _q, name) => JSON.stringify(pathToFileURL(path.join(libDir, `${name}.js`)).href))
      .replace(/(['"])\.\/BlogVoiceStudio\1/g, JSON.stringify('./BlogVoiceStudio.mjs'))
      .replace(/(['"])\.\/AiVideoWriterModal\1/g, JSON.stringify('./AiVideoWriterModal.mjs'))
    fs.writeFileSync(path.join(tmpDir, 'package.json'), '{"type":"module"}\n')
    fs.writeFileSync(path.join(tmpDir, 'BlogVoiceStudio.mjs'), 'export default function BlogVoiceStudio() { return null }\n')
    fs.writeFileSync(path.join(tmpDir, 'AiVideoWriterModal.mjs'), 'export default function AiVideoWriterModal() { return null }\n')
    fs.writeFileSync(outFile, compiledCode)

    const doc = createMinimalDom()
    const container = doc.createElement('div')
    doc.body.appendChild(container)
    globalThis.document = doc
    globalThis.Element = doc.MiniNode
    globalThis.HTMLElement = doc.MiniNode
    if (!prevNavigatorDesc) {
      Object.defineProperty(globalThis, 'navigator', {
        value: { userAgent: 'node-test' },
        configurable: true,
        writable: true,
      })
    }
    globalThis.window = {
      document: doc,
      navigator: globalThis.navigator,
      HTMLElement: doc.MiniNode,
      Element: doc.MiniNode,
      HTMLIFrameElement: class HTMLIFrameElement {},
      location: { origin: 'https://aheadterra.test', hostname: 'aheadterra.test' },
      addEventListener() {},
      removeEventListener() {},
    }
    globalThis.localStorage = { getItem: () => 'mock-jwt', setItem() {}, removeItem() {} }
    globalThis.IS_REACT_ACT_ENVIRONMENT = true

    const actionsSeen = []
    globalThis.fetch = async (url, init = {}) => {
      const u = String(url)
      if (init.method === 'POST' && init.body) {
        const parsed = JSON.parse(init.body)
        actionsSeen.push(parsed.action)
        if (parsed.action === 'list') {
          return new Response(JSON.stringify({
            ok: true,
            jobs: [{
              id: 'job-cached-ui-1',
              postId: 'post-1',
              title: 'Cached UI Test Job',
              videoFormat: 'short',
              videoMode: 'intro-outro-anime',
              durationSeconds: 60,
              languageKind: 'hinglish',
              voiceConfig: {
                provider: 'sarvam',
                model: 'bulbul:v4-flash',
                voiceId: 'simran_enhi_customer',
                displayName: 'Simran',
                languageCode: 'hi-IN',
                languageKind: 'hinglish',
                gender: 'female',
                timingMode: 'approximate',
              },
              scenes: [
                { order: 0, heading: 'Scene 1', narration: 'Namaste dosto.', estimatedDuration: 6, status: 'pending' },
              ],
              status: 'script-ready',
              actions: { generateScript: false, generateScenes: false, approve: false, publish: false, saveToLibrary: false, createVideoPost: false, uploadToYouTube: false },
            }],
            syncLabsQuota: { localUsed: 0, localLimit: 3 },
          }), { status: 200, headers: { 'Content-Type': 'application/json' } })
        }
        if (parsed.action === 'request-scene-tts-approval') {
          return new Response(JSON.stringify({
            ok: true,
            cached: true,
            sceneEstimate: { provider: 'sarvam', model: 'bulbul:v4-flash', currency: 'INR', characterCount: 14, estimatedChargeInr: 2 },
            jobEstimate: { provider: 'sarvam', sceneCount: 1, totalCharacters: 14, totalEstimatedInr: 2 },
            approval: null,
          }), { status: 200, headers: { 'Content-Type': 'application/json' } })
        }
        if (parsed.action === 'render-scene') {
          throw new Error('render-scene must not be called automatically on cached approval response')
        }
      }
      if (u.includes('youtube/status')) return new Response(JSON.stringify({ ok: true, connection: { connected: false, verified: false } }), { status: 200 })
      if (u.includes('ai-vlog-settings')) return new Response(JSON.stringify({ ok: true, settings: { personalAvatar: null } }), { status: 200 })
      if (u.includes('public-media')) return new Response(JSON.stringify({ docs: [] }), { status: 200 })
      return new Response(JSON.stringify({ ok: true }), { status: 200 })
    }

    const React = (await import('react')).default
    const { createRoot } = await import('react-dom/client')
    const { act } = await import('react-dom/test-utils')
    const { default: BlogVideoManager } = await import(pathToFileURL(outFile).href)

    let root
    await act(async () => {
      root = createRoot(container)
      root.render(React.createElement(BlogVideoManager, { post: { id: 'post-1', title: 'Post 1' }, onClose: () => {} }))
    })
    await act(async () => { await new Promise((r) => setTimeout(r, 20)) })

    const regenBtn = findDomNodes(container, (n) => n.tagName === 'BUTTON' && n.textContent.trim() === 'Regenerate')[0]
    assert.ok(regenBtn, 'Expected Regenerate button to be mounted in DOM')

    await act(async () => {
      regenBtn.dispatchEvent({ type: 'click', bubbles: true, preventDefault() {} })
      await new Promise((r) => setTimeout(r, 20))
    })

    const statusText = findDomNodes(container, (n) => n.getAttribute?.('role') === 'status').map((n) => n.textContent).join(' | ')
    assert.match(statusText, /Cached TTS audio found for Scene 1 — no new provider charge\./)
    assert.equal(actionsSeen.filter((a) => a === 'request-scene-tts-approval').length, 1)
    assert.equal(actionsSeen.filter((a) => a === 'render-scene').length, 0)

    await act(async () => { root.unmount() })
  } finally {
    globalThis.document = prevDoc
    globalThis.window = prevWin
    globalThis.Element = prevEl
    globalThis.HTMLElement = prevHtmlEl
    globalThis.fetch = prevFetch
    globalThis.localStorage = prevLocalStorage
    globalThis.IS_REACT_ACT_ENVIRONMENT = prevActEnv
    if (!prevNavigatorDesc) {
      delete globalThis.navigator
    }
    fs.rmSync(tmpDir, { recursive: true, force: true })
  }
})

test('BlogVideoManager face-free-scenes UI exposes optional BGM (OFF by default), per-scene visual picker, and sequential resume queue', async () => {
  const { createRequire } = await import('node:module')
  const { pathToFileURL } = await import('node:url')
  const os = await import('node:os')
  const path = await import('node:path')
  const require = createRequire(import.meta.url)
  const { transformSync } = require('next/dist/build/swc')

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'aheadterra-ff-dom-'))
  const outFile = path.join(tmpDir, 'BlogVideoManager.mjs')
  const prevDoc = globalThis.document
  const prevWin = globalThis.window
  const prevEl = globalThis.Element
  const prevHtmlEl = globalThis.HTMLElement
  const prevFetch = globalThis.fetch
  const prevLocalStorage = globalThis.localStorage
  const prevActEnv = globalThis.IS_REACT_ACT_ENVIRONMENT
  const prevNavigatorDesc = Object.getOwnPropertyDescriptor(globalThis, 'navigator')
  try {
    const reactUrl = pathToFileURL(require.resolve('react')).href
    const jsxRuntimeUrl = pathToFileURL(require.resolve('react/jsx-runtime')).href
    const blogDir = path.dirname(new URL('../app/admin/blog/BlogVideoManager.jsx', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'))
    const libDir = path.resolve(blogDir, '../../../lib')
    const source = fs.readFileSync(path.join(blogDir, 'BlogVideoManager.jsx'), 'utf8')
    const transformed = transformSync(source, {
      filename: 'BlogVideoManager.jsx',
      jsc: { target: 'es2022', parser: { syntax: 'ecmascript', jsx: true }, transform: { react: { runtime: 'automatic' } } },
    })
    const compiledCode = transformed.code
      .replace(/(['"])react\1/g, JSON.stringify(reactUrl))
      .replace(/(['"])react\/jsx-runtime\1/g, JSON.stringify(jsxRuntimeUrl))
      .replace(/(['"])\.\.\/\.\.\/\.\.\/lib\/(cmsEndpoints|mediaUpload|blogVideoSceneTts|blogVoiceStudioState)\1/g, (_m, _q, name) => JSON.stringify(pathToFileURL(path.join(libDir, `${name}.js`)).href))
      .replace(/(['"])\.\/BlogVoiceStudio\1/g, JSON.stringify('./BlogVoiceStudio.mjs'))
      .replace(/(['"])\.\/AiVideoWriterModal\1/g, JSON.stringify('./AiVideoWriterModal.mjs'))
    fs.writeFileSync(path.join(tmpDir, 'package.json'), '{"type":"module"}\n')
    fs.writeFileSync(path.join(tmpDir, 'BlogVoiceStudio.mjs'), 'export default function BlogVoiceStudio() { return null }\n')
    fs.writeFileSync(path.join(tmpDir, 'AiVideoWriterModal.mjs'), 'export default function AiVideoWriterModal() { return null }\n')
    fs.writeFileSync(outFile, compiledCode)

    const doc = createMinimalDom()
    const container = doc.createElement('div')
    doc.body.appendChild(container)
    globalThis.document = doc
    globalThis.Element = doc.MiniNode
    globalThis.HTMLElement = doc.MiniNode
    if (!prevNavigatorDesc) {
      Object.defineProperty(globalThis, 'navigator', { value: { userAgent: 'node-test' }, configurable: true, writable: true })
    }
    globalThis.window = {
      document: doc,
      navigator: globalThis.navigator,
      HTMLElement: doc.MiniNode,
      Element: doc.MiniNode,
      HTMLIFrameElement: class HTMLIFrameElement {},
      location: { origin: 'https://aheadterra.test', hostname: 'aheadterra.test' },
      addEventListener() {},
      removeEventListener() {},
    }
    globalThis.localStorage = { getItem: () => 'mock-jwt', setItem() {}, removeItem() {} }
    globalThis.IS_REACT_ACT_ENVIRONMENT = true

    const renderedIndices = []
    let finalized = false
    globalThis.fetch = async (url, init = {}) => {
      const u = String(url)
      if (init.method === 'POST' && init.body) {
        const parsed = JSON.parse(init.body)
        if (parsed.action === 'list') {
          return new Response(JSON.stringify({
            ok: true,
            jobs: [{
              id: 'job-ff-ui-1',
              postId: 'post-1',
              title: 'Face-free Long Job',
              videoFormat: 'long',
              videoMode: 'face-free-scenes',
              burnSubtitles: true,
              backgroundMusicId: '',
              backgroundMusicVolume: 0.1,
              durationSeconds: 300,
              scenes: [
                { order: 0, heading: 'Scene 1', narration: 'Done already.', estimatedDuration: 15, status: 'rendered', videoKey: 'ai-video/s0.mp4', visualMediaId: 'm1', visualApproved: true, scriptApproved: true, audioApproved: true },
                { order: 1, heading: 'Scene 2', narration: 'Pending scene.', estimatedDuration: 15, status: 'pending', visualMediaId: 'm2', visualApproved: true, scriptApproved: true, audioApproved: true },
              ],
              status: 'rendering',
              actions: { generateScript: false, generateScenes: false, approve: false, publish: false, saveToLibrary: false, createVideoPost: false, uploadToYouTube: false },
            }],
            syncLabsQuota: { localUsed: 0, localLimit: 3 },
          }), { status: 200, headers: { 'Content-Type': 'application/json' } })
        }
        if (parsed.action === 'render-scene') {
          renderedIndices.push(parsed.sceneIndex)
          return new Response(JSON.stringify({
            ok: true,
            job: {
              id: 'job-ff-ui-1',
              postId: 'post-1',
              videoFormat: 'long',
              videoMode: 'face-free-scenes',
              scenes: [
                { order: 0, heading: 'Scene 1', narration: 'Done already.', estimatedDuration: 15, status: 'rendered', videoKey: 'ai-video/s0.mp4' },
                { order: 1, heading: 'Scene 2', narration: 'Pending scene.', estimatedDuration: 15, status: 'rendered', videoKey: 'ai-video/s1.mp4' },
              ],
              status: 'preview-ready',
              actions: { generateScript: false, generateScenes: false, approve: true, publish: false, saveToLibrary: false, createVideoPost: false, uploadToYouTube: false },
            },
          }), { status: 200, headers: { 'Content-Type': 'application/json' } })
        }
        if (parsed.action === 'finalize') {
          finalized = true
          return new Response(JSON.stringify({ ok: true, job: { id: 'job-ff-ui-1', status: 'preview-ready', outputUrl: 'https://media.aheadterra.com/final.mp4', scenes: [] } }), { status: 200 })
        }
      }
      if (u.includes('youtube/status')) return new Response(JSON.stringify({ ok: true, connection: { connected: false, verified: false } }), { status: 200 })
      if (u.includes('ai-vlog-settings')) return new Response(JSON.stringify({ ok: true, settings: { personalAvatar: null } }), { status: 200 })
      if (u.includes('website-content/media')) return new Response(JSON.stringify({
        docs: [
          { id: 'm1', filename: 'planet.jpg', mimeType: 'image/jpeg', altText: 'Planet', siteKey: 'blog-ai-scene' },
          { id: 'm2', filename: 'cosmos.mp4', mimeType: 'video/mp4', altText: 'Cosmos', siteKey: 'blog-ai-scene' },
          { id: 'p1', filename: 'ganesha.png', mimeType: 'image/png', altText: 'Ganesha Print', siteKey: 'print' },
        ],
      }), { status: 200 })
      return new Response(JSON.stringify({ ok: true }), { status: 200 })
    }

    const React = (await import('react')).default
    const { createRoot } = await import('react-dom/client')
    const { act } = await import('react-dom/test-utils')
    const { default: BlogVideoManager } = await import(pathToFileURL(outFile).href)

    let root
    await act(async () => {
      root = createRoot(container)
      root.render(React.createElement(BlogVideoManager, { post: { id: 'post-1', title: 'Post 1' }, onClose: () => {} }))
    })
    await act(async () => { await new Promise((r) => setTimeout(r, 20)) })

    const modeOptions = findDomNodes(container, (n) => n.tagName === 'OPTION').map((n) => n.textContent)
    assert.ok(modeOptions.includes('Face-free scenes'))
    assert.ok(modeOptions.includes('Face + Scenes (Hybrid)'))
    assert.ok(modeOptions.some((t) => t.includes('Cosmos (MP4)')))
    assert.equal(modeOptions.some((t) => t.includes('Ganesha Print')), false, 'Print media must be excluded from scene visual selector')
    const avatarSelect = findDomNodes(container, (n) => n.tagName === 'OPTION' && n.textContent.includes('Use post author avatar'))[0]?.parentNode
    assert.ok(avatarSelect, 'Avatar / Default Visual selector should exist')
    const avatarOptions = findDomNodes(avatarSelect, (n) => n.tagName === 'OPTION').map((n) => n.textContent)
    assert.equal(avatarOptions.some((t) => t.includes('Planet')), false, 'Scene media must not appear in Avatar / Default Visual selector')

    const autoImgBtn = findDomNodes(container, (n) => n.tagName === 'BUTTON' && n.textContent.trim() === 'Generate Scene Images')[0]
    assert.equal(autoImgBtn, undefined, 'Generate Scene Images button hidden when all scenes already have visualMediaId')

    const findVisualBtns = findDomNodes(container, (n) => n.tagName === 'BUTTON' && n.textContent.trim() === 'Find/Generate Visual')
    assert.equal(findVisualBtns.length, 2, 'Expected per-scene Find/Generate Visual buttons')
    const approvedBtns = findDomNodes(container, (n) => n.tagName === 'BUTTON' && n.textContent.trim() === 'Image Approved')
    assert.equal(approvedBtns.length, 2, 'Expected Image Approved state when visualApproved is true')

    const queueBtn = findDomNodes(container, (n) => n.tagName === 'BUTTON' && n.textContent.trim() === 'Render pending scenes')[0]
    assert.ok(queueBtn, 'Expected Render pending scenes button to be mounted')
    await act(async () => {
      queueBtn.dispatchEvent({ type: 'click', bubbles: true, preventDefault() {} })
      await new Promise((r) => setTimeout(r, 30))
    })

    assert.deepEqual(renderedIndices, [1])
    assert.equal(finalized, true)
    await act(async () => { root.unmount() })
  } finally {
    globalThis.document = prevDoc
    globalThis.window = prevWin
    globalThis.Element = prevEl
    globalThis.HTMLElement = prevHtmlEl
    globalThis.fetch = prevFetch
    globalThis.localStorage = prevLocalStorage
    globalThis.IS_REACT_ACT_ENVIRONMENT = prevActEnv
    if (!prevNavigatorDesc) delete globalThis.navigator
    fs.rmSync(tmpDir, { recursive: true, force: true })
  }
})

test('BlogVideoManager renders Generate Scene Images button, scene previews, source badges, attribution, and per-scene errors', async () => {
  const { createRequire } = await import('node:module')
  const { pathToFileURL } = await import('node:url')
  const os = await import('node:os')
  const path = await import('node:path')
  const require = createRequire(import.meta.url)
  const { transformSync } = require('next/dist/build/swc')

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'aheadterra-dom-scene-'))
  const outFile = path.join(tmpDir, 'BlogVideoManager.mjs')
  const prevDoc = globalThis.document
  const prevWin = globalThis.window
  const prevEl = globalThis.Element
  const prevHtmlEl = globalThis.HTMLElement
  const prevFetch = globalThis.fetch
  const prevLocalStorage = globalThis.localStorage
  const prevActEnv = globalThis.IS_REACT_ACT_ENVIRONMENT
  const prevNavigatorDesc = Object.getOwnPropertyDescriptor(globalThis, 'navigator')
  try {
    const reactUrl = pathToFileURL(require.resolve('react')).href
    const jsxRuntimeUrl = pathToFileURL(require.resolve('react/jsx-runtime')).href
    const blogDir = path.dirname(new URL('../app/admin/blog/BlogVideoManager.jsx', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'))
    const libDir = path.resolve(blogDir, '../../../lib')
    const source = fs.readFileSync(path.join(blogDir, 'BlogVideoManager.jsx'), 'utf8')
    const transformed = transformSync(source, {
      filename: 'BlogVideoManager.jsx',
      jsc: {
        target: 'es2022',
        parser: { syntax: 'ecmascript', jsx: true },
        transform: { react: { runtime: 'automatic' } },
      },
    })
    const compiledCode = transformed.code
      .replace(/(['"])react\1/g, JSON.stringify(reactUrl))
      .replace(/(['"])react\/jsx-runtime\1/g, JSON.stringify(jsxRuntimeUrl))
      .replace(/(['"])\.\.\/\.\.\/\.\.\/lib\/(cmsEndpoints|mediaUpload|blogVideoSceneTts|blogVoiceStudioState)\1/g, (_m, _q, name) => JSON.stringify(pathToFileURL(path.join(libDir, `${name}.js`)).href))
      .replace(/(['"])\.\/BlogVoiceStudio\1/g, JSON.stringify('./BlogVoiceStudio.mjs'))
      .replace(/(['"])\.\/AiVideoWriterModal\1/g, JSON.stringify('./AiVideoWriterModal.mjs'))
    fs.writeFileSync(path.join(tmpDir, 'package.json'), '{"type":"module"}\n')
    fs.writeFileSync(path.join(tmpDir, 'BlogVoiceStudio.mjs'), 'export default function BlogVoiceStudio() { return null }\n')
    fs.writeFileSync(path.join(tmpDir, 'AiVideoWriterModal.mjs'), 'export default function AiVideoWriterModal() { return null }\n')
    fs.writeFileSync(outFile, compiledCode)

    const doc = createMinimalDom()
    const container = doc.createElement('div')
    doc.body.appendChild(container)
    globalThis.document = doc
    globalThis.Element = doc.MiniNode
    globalThis.HTMLElement = doc.MiniNode
    if (!prevNavigatorDesc) {
      Object.defineProperty(globalThis, 'navigator', {
        value: { userAgent: 'node-test' },
        configurable: true,
        writable: true,
      })
    }
    globalThis.window = {
      document: doc,
      navigator: globalThis.navigator,
      HTMLElement: doc.MiniNode,
      Element: doc.MiniNode,
      HTMLIFrameElement: class HTMLIFrameElement {},
      location: { origin: 'https://aheadterra.test', hostname: 'aheadterra.test' },
      addEventListener() {},
      removeEventListener() {},
    }
    globalThis.localStorage = { getItem: () => 'mock-jwt', setItem() {}, removeItem() {} }
    globalThis.IS_REACT_ACT_ENVIRONMENT = true

    let genCalled = false
    globalThis.fetch = async (url, init = {}) => {
      const u = String(url)
      if (init.method === 'POST' && init.body) {
        const parsed = JSON.parse(init.body)
        if (parsed.action === 'list') {
          return new Response(JSON.stringify({
            ok: true,
            jobs: [{
              id: 'job-scene-ui-1',
              postId: 'post-1',
              videoFormat: 'short',
              videoMode: 'face-free-scenes',
              scenes: [
                { order: 0, heading: 'Mars', narration: 'Mars transit.', estimatedDuration: 15, status: 'pending', visualMediaId: '' },
                { order: 1, heading: 'Fallback', narration: 'No match.', estimatedDuration: 15, status: 'pending', visualMediaId: '' },
              ],
              status: 'script-ready',
              actions: { generateScript: false, generateScenes: true, approve: false, publish: false, saveToLibrary: false, createVideoPost: false, uploadToYouTube: false },
            }],
            syncLabsQuota: { localUsed: 0, localLimit: 3 },
          }), { status: 200, headers: { 'Content-Type': 'application/json' } })
        }
        if (parsed.action === 'generate-scene-images') {
          genCalled = true
          return new Response(JSON.stringify({
            ok: true,
            generatedCount: 1,
            skippedCount: 0,
            sourceCounts: { nasa: 1, cloudflare: 0 },
            sceneErrors: [{ sceneIndex: 1, reason: 'No verified visual available' }],
            job: {
              id: 'job-scene-ui-1',
              postId: 'post-1',
              videoFormat: 'short',
              videoMode: 'face-free-scenes',
              scenes: [
                {
                  order: 0,
                  heading: 'Mars',
                  narration: 'Mars transit.',
                  estimatedDuration: 15,
                  status: 'pending',
                  visualMediaId: 'm-nasa-1',
                  visualMediaUrl: 'https://media.aheadterra.com/mars.jpg',
                  visualSourceProvider: 'nasa',
                  visualSourceAuthor: 'NASA/JPL',
                  visualSourceLicense: 'NASA Public Domain (No Endorsement)',
                  visualSourceUrl: 'https://images.nasa.gov/details/PIA_MARS',
                },
                {
                  order: 1,
                  heading: 'Fallback',
                  narration: 'No match.',
                  estimatedDuration: 15,
                  status: 'pending',
                  visualMediaId: 'm-ai-2',
                  visualMediaUrl: 'https://media.aheadterra.com/ai.png',
                  visualSourceProvider: 'cloudflare-ai',
                  visualSourceAuthor: 'Cloudflare Workers AI',
                  visualSourceLicense: 'Cloudflare Workers AI Terms (FLUX.2 Klein 4B)',
                  visualSourceUrl: 'https://developers.cloudflare.com/workers-ai/models/flux-2-klein-4b/',
                },
              ],
              status: 'script-ready',
              actions: { generateScript: false, generateScenes: true, approve: false, publish: false, saveToLibrary: false, createVideoPost: false, uploadToYouTube: false },
            },
          }), { status: 200, headers: { 'Content-Type': 'application/json' } })
        }
      }
      if (u.includes('youtube/status')) return new Response(JSON.stringify({ ok: true, connection: { connected: false, verified: false } }), { status: 200 })
      if (u.includes('ai-vlog-settings')) return new Response(JSON.stringify({ ok: true, settings: { personalAvatar: null } }), { status: 200 })
      if (u.includes('website-content/media')) return new Response(JSON.stringify({ docs: [{ id: 'm-nasa-1', filename: 'mars.jpg', mimeType: 'image/jpeg', altText: 'Mars' }] }), { status: 200 })
      return new Response(JSON.stringify({ ok: true }), { status: 200 })
    }

    const React = (await import('react')).default
    const { createRoot } = await import('react-dom/client')
    const { act } = await import('react-dom/test-utils')
    const { default: BlogVideoManager } = await import(pathToFileURL(outFile).href)

    let root
    await act(async () => {
      root = createRoot(container)
      root.render(React.createElement(BlogVideoManager, { post: { id: 'post-1', title: 'Post 1' }, onClose: () => {} }))
    })
    await act(async () => { await new Promise((r) => setTimeout(r, 20)) })

    const genBtn = findDomNodes(container, (n) => n.tagName === 'BUTTON' && n.textContent.trim() === 'Generate Scene Images')[0]
    assert.ok(genBtn, 'Expected Generate Scene Images button to be mounted')
    await act(async () => {
      genBtn.dispatchEvent({ type: 'click', bubbles: true, preventDefault() {} })
      await new Promise((r) => setTimeout(r, 30))
    })

    assert.equal(genCalled, true)
    const imgs = findDomNodes(container, (n) => n.tagName === 'IMG')
    assert.ok(imgs.some((img) => img.getAttribute('src') === 'https://media.aheadterra.com/mars.jpg'))
    const badges = findDomNodes(container, (n) => n.getAttribute && n.getAttribute('class') === 'blog-video-source-badge').map((n) => n.textContent.trim())
    assert.ok(badges.includes('NASA'))
    assert.ok(badges.includes('AI-generated'))
    const allText = container.textContent
    assert.ok(allText.includes('NASA Public Domain (No Endorsement)'))
    assert.ok(allText.includes('Cloudflare Workers AI Terms (FLUX.2 Klein 4B)'))
    assert.ok(allText.includes('Scene 2: No verified visual available'))
    await act(async () => { root.unmount() })
  } finally {
    globalThis.document = prevDoc
    globalThis.window = prevWin
    globalThis.Element = prevEl
    globalThis.HTMLElement = prevHtmlEl
    globalThis.fetch = prevFetch
    globalThis.localStorage = prevLocalStorage
    globalThis.IS_REACT_ACT_ENVIRONMENT = prevActEnv
    if (!prevNavigatorDesc) delete globalThis.navigator
    fs.rmSync(tmpDir, { recursive: true, force: true })
  }
})


test('BlogVideoManager writer launcher buttons open AiVideoWriterModal with correct defaults and reopen cleanly', async () => {
  const fs = await import('node:fs')
  const os = await import('node:os')
  const path = await import('node:path')
  const { pathToFileURL } = await import('node:url')
  const { createRequire } = await import('node:module')
  const require = createRequire(import.meta.url)
  const { transformSync } = require('next/dist/build/swc')

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'aheadterra-dom-writer-'))
  const outFile = path.join(tmpDir, 'BlogVideoManager.mjs')
  const outModalFile = path.join(tmpDir, 'AiVideoWriterModal.mjs')
  const prevDoc = globalThis.document
  const prevWin = globalThis.window
  const prevEl = globalThis.Element
  const prevHtmlEl = globalThis.HTMLElement
  const prevFetch = globalThis.fetch
  const prevLocalStorage = globalThis.localStorage
  const prevActEnv = globalThis.IS_REACT_ACT_ENVIRONMENT
  const prevNavigatorDesc = Object.getOwnPropertyDescriptor(globalThis, 'navigator')
  try {
    const reactUrl = pathToFileURL(require.resolve('react')).href
    const jsxRuntimeUrl = pathToFileURL(require.resolve('react/jsx-runtime')).href
    const blogDir = path.dirname(new URL('../app/admin/blog/BlogVideoManager.jsx', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'))
    const libDir = path.resolve(blogDir, '../../../lib')

    const compileJsx = (filename) => {
      const source = fs.readFileSync(path.join(blogDir, filename), 'utf8')
      const transformed = transformSync(source, {
        filename,
        jsc: { target: 'es2022', parser: { syntax: 'ecmascript', jsx: true }, transform: { react: { runtime: 'automatic' } } },
      })
      return transformed.code
        .replace(/(['"])react\1/g, JSON.stringify(reactUrl))
        .replace(/(['"])react\/jsx-runtime\1/g, JSON.stringify(jsxRuntimeUrl))
        .replace(/(['"])\.\.\/\.\.\/\.\.\/lib\/blogVoiceStudioState\1/g, JSON.stringify(pathToFileURL(path.join(libDir, 'blogVoiceStudioState.js')).href))
        .replace(/(['"])\.\.\/\.\.\/\.\.\/lib\/cmsEndpoints\1/g, JSON.stringify(pathToFileURL(path.join(libDir, 'cmsEndpoints.js')).href))
        .replace(/(['"])\.\.\/\.\.\/\.\.\/lib\/blogVideoSceneTts\1/g, JSON.stringify(pathToFileURL(path.join(libDir, 'blogVideoSceneTts.js')).href))
        .replace(/(['"])\.\.\/\.\.\/\.\.\/lib\/mediaUpload\1/g, JSON.stringify(pathToFileURL(path.join(libDir, 'mediaUpload.js')).href))
        .replace(/(['"])\.\/BlogVoiceStudio\1/g, JSON.stringify(pathToFileURL(path.join(tmpDir, 'BlogVoiceStudio.mjs')).href))
        .replace(/(['"])\.\/AiVideoWriterModal\1/g, JSON.stringify(pathToFileURL(outModalFile).href))
    }

    fs.writeFileSync(path.join(tmpDir, 'BlogVoiceStudio.mjs'), 'export default function BlogVoiceStudio() { return null }\n')
    fs.writeFileSync(outModalFile, compileJsx('AiVideoWriterModal.jsx'))
    fs.writeFileSync(outFile, compileJsx('BlogVideoManager.jsx'))

    class MiniNode {
      constructor(nodeType, tagName = '', text = '') {
        this.nodeType = nodeType; this.tagName = String(tagName || '').toUpperCase(); this.nodeValue = text
        this.children = []; this.props = {}; this.attrs = {}; this.parentNode = null; this.style = {}; this.eventListeners = {}
      }
      get ownerDocument() { return fakeDoc }
      get options() { return this.children.filter((c) => c.tagName === 'OPTION') }
      get textContent() { return this.nodeType === 3 ? this.nodeValue : (this.children.length ? this.children.map((c) => c.textContent).join('') : this.nodeValue) }
      set textContent(v) { this.nodeValue = String(v ?? ''); this.children = [] }
      appendChild(c) { c.parentNode = this; this.children.push(c); return c }
      insertBefore(c, r) { c.parentNode = this; const i = this.children.indexOf(r); if (i >= 0) this.children.splice(i, 0, c); else this.children.push(c); return c }
      removeChild(c) { const i = this.children.indexOf(c); if (i >= 0) this.children.splice(i, 1); c.parentNode = null; return c }
      setAttribute(k, v) { this.attrs[k] = String(v); if (k === 'disabled') this.disabled = true }
      removeAttribute(k) { delete this.attrs[k]; if (k === 'disabled') this.disabled = false }
      getAttribute(k) { return this.attrs[k] ?? null }
      addEventListener(t, fn) { (this.eventListeners[t] ||= []).push(fn) }
      removeEventListener(t, fn) { this.eventListeners[t] = (this.eventListeners[t] || []).filter((f) => f !== fn) }
    }
    const findDomNodes = (root, pred, acc = []) => {
      if (!root) return acc
      if (pred(root)) acc.push(root)
      for (const c of root.children || []) findDomNodes(c, pred, acc)
      return acc
    }

    const fakeDoc = {
      createElement: (tag) => new MiniNode(1, tag),
      createTextNode: (text) => new MiniNode(3, '', text),
      createComment: (text) => new MiniNode(8, '', text),
      addEventListener: () => {},
      removeEventListener: () => {},
      body: new MiniNode(1, 'body'),
      activeElement: null,
    }
    globalThis.document = fakeDoc
    globalThis.window = { localStorage: { getItem: () => 'admin-jwt' }, document: fakeDoc, HTMLElement: MiniNode, Element: MiniNode, HTMLIFrameElement: MiniNode }
    globalThis.Element = MiniNode
    globalThis.HTMLElement = MiniNode
    globalThis.HTMLIFrameElement = MiniNode
    globalThis.localStorage = globalThis.window.localStorage
    globalThis.IS_REACT_ACT_ENVIRONMENT = true
    if (!globalThis.navigator) Object.defineProperty(globalThis, 'navigator', { value: { userAgent: 'node' }, configurable: true })

    globalThis.fetch = async (url) => {
      if (String(url).includes('/api/cms-auth/ai-voices')) {
        return new Response(JSON.stringify({ ok: true, catalog: [], providers: [], preferences: null }), { status: 200 })
      }
      return new Response(JSON.stringify({ ok: true, jobs: [], media: [], avatar: null, youtube: { connected: false } }), { status: 200 })
    }

    const React = (await import('react')).default
    const { createRoot } = await import('react-dom/client')
    const { act } = await import('react-dom/test-utils')
    const { default: BlogVideoManager } = await import(pathToFileURL(outFile).href)
    const container = new MiniNode(1, 'div')
    const root = createRoot(container)
    await act(async () => {
      root.render(React.createElement(BlogVideoManager, { initialPost: { id: 'p1', title: 'Aries 2027', language: 'hi' }, onClose: () => {} }))
    })

    const clickBtn = async (label) => {
      const btn = findDomNodes(container, (n) => n.tagName === 'BUTTON' && n.textContent.trim() === label)[0]
      assert.ok(btn, `Button "${label}" should exist`)
      assert.equal(Boolean(btn.disabled), false, `Button "${label}" should not be disabled`)
      const reactPropsKey = Object.keys(btn).find((k) => k.startsWith('__reactProps$'))
      const handler = btn.eventListeners?.click?.[0] || btn[reactPropsKey]?.onClick || btn.props?.onClick
      assert.equal(typeof handler, 'function', `onClick handler for "${label}" should exist`)
      await act(async () => { await handler({ preventDefault: () => {} }) })
    }

    const cases = [
      { button: 'Open AI Vlog Writer', title: 'AI Vlog Writer', expectedFormat: 'long' },
      { button: 'Open AI Short Writer', title: 'AI Short Writer', expectedFormat: 'short' },
      { button: 'Open AI Long Writer', title: 'AI Long Writer', expectedFormat: 'long' },
    ]
    for (const c of cases) {
      await clickBtn(c.button)
      const modalTitle = findDomNodes(container, (n) => n.getAttribute && n.getAttribute('id') === 'ai-video-writer-title')[0]
      assert.ok(modalTitle, `Modal should open for ${c.button}`)
      assert.equal(modalTitle.textContent.trim(), c.title)
      const modal = findDomNodes(container, (n) => n.getAttribute && n.getAttribute('aria-labelledby') === 'ai-video-writer-title')[0]
      const formatSelect = findDomNodes(modal, (n) => n.tagName === 'SELECT' && n.children.some((o) => o.textContent.includes('16:9')))[0]
      assert.ok(formatSelect, 'Writer Format select should exist')
      const fmtPropsKey = Object.keys(formatSelect).find((k) => k.startsWith('__reactProps$'))
      assert.equal(formatSelect[fmtPropsKey]?.value ?? formatSelect.value, c.expectedFormat)
      await clickBtn('Cancel')
      const closedTitle = findDomNodes(container, (n) => n.getAttribute && n.getAttribute('id') === 'ai-video-writer-title')[0]
      assert.equal(closedTitle, undefined, 'Modal should close on Cancel')
    }

    await act(async () => { root.unmount() })
  } finally {
    globalThis.document = prevDoc
    globalThis.window = prevWin
    globalThis.Element = prevEl
    globalThis.HTMLElement = prevHtmlEl
    globalThis.fetch = prevFetch
    globalThis.localStorage = prevLocalStorage
    globalThis.IS_REACT_ACT_ENVIRONMENT = prevActEnv
    if (!prevNavigatorDesc) delete globalThis.navigator
    fs.rmSync(tmpDir, { recursive: true, force: true })
  }
})


test('BlogVideoManager shows Generate Audio when scene audio is missing and Regenerate Audio when audio exists', async () => {
  const fs = await import('node:fs')
  const path = await import('node:path')
  const blogDir = path.dirname(new URL('../app/admin/blog/BlogVideoManager.jsx', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'))
  const source = fs.readFileSync(path.join(blogDir, 'BlogVideoManager.jsx'), 'utf8')
  assert.ok(
    source.includes("scene.audioKey || scene.audioUrl ? 'Regenerate Audio' : 'Generate Audio'"),
    'BlogVideoManager should render Generate Audio when audioKey and audioUrl are missing, and Regenerate Audio when audio exists',
  )
})


test('BlogVideoManager decouples generate-scene-audio TTS approval from render-scene image approval', async () => {
  const fs = await import('node:fs')
  const path = await import('node:path')
  const blogDir = path.dirname(new URL('../app/admin/blog/BlogVideoManager.jsx', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'))
  const source = fs.readFileSync(path.join(blogDir, 'BlogVideoManager.jsx'), 'utf8')
  assert.ok(
    source.includes("ensureSceneTtsReady(sceneIndex, 'generate-scene-audio')"),
    'generateSceneAudio should request TTS approval with actionKind generate-scene-audio',
  )
  assert.ok(
    source.includes("if (sceneTtsApproval.actionKind === 'generate-scene-audio') return generateSceneAudio(sceneTtsApproval.sceneIndex)"),
    'TTS approval confirmation should route generate-scene-audio back to generateSceneAudio',
  )
  assert.ok(
    source.includes('isFaceFreeScenePendingImageApproval(active, active.scenes?.[sceneIndex])'),
    'renderSingleScene should still require scene image approval',
  )
})
