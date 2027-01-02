import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createRequire } from 'node:module'
import { pathToFileURL } from 'node:url'

const require = createRequire(import.meta.url)

function createMinimalDom() {
  const listeners = new Map()
  class MiniNode {
    constructor(tagName, nodeType = 1) {
      this.tagName = String(tagName || '').toUpperCase()
      this.nodeType = nodeType
      this.children = []
      this.parentNode = null
      this.attributes = {}
      this.style = {}
      this._textContent = ''
      this.disabled = false
      this.checked = false
      this.value = ''
      this.eventListeners = {}
    }
    get options() {
      return this.children.filter((c) => c.tagName === 'OPTION')
    }
    get textContent() {
      if (this.nodeType === 3 || !this.children.length) return this._textContent
      return this.children.map((c) => c.textContent).join('')
    }
    set textContent(v) {
      this._textContent = String(v ?? '')
      this.children = []
    }
    appendChild(child) {
      child.parentNode = this
      this.children.push(child)
      return child
    }
    insertBefore(child, ref) {
      child.parentNode = this
      const idx = ref ? this.children.indexOf(ref) : -1
      if (idx >= 0) this.children.splice(idx, 0, child)
      else this.children.push(child)
      return child
    }
    removeChild(child) {
      const idx = this.children.indexOf(child)
      if (idx >= 0) this.children.splice(idx, 1)
      child.parentNode = null
      return child
    }
    setAttribute(k, v) {
      this.attributes[k] = String(v)
      if (k === 'disabled') this.disabled = v !== false && v !== 'false'
      if (k === 'value') this.value = String(v)
    }
    removeAttribute(k) {
      delete this.attributes[k]
      if (k === 'disabled') this.disabled = false
    }
    addEventListener(type, fn) {
      if (!this.eventListeners[type]) this.eventListeners[type] = []
      this.eventListeners[type].push(fn)
    }
    removeEventListener(type, fn) {
      if (!this.eventListeners[type]) return
      this.eventListeners[type] = this.eventListeners[type].filter((f) => f !== fn)
    }
    dispatchEvent(event) {
      const list = this.eventListeners[event.type] || []
      for (const fn of list) fn(event)
      if (event.type === 'click' && !this.disabled) {
        if (typeof this.onclick === 'function') this.onclick(event)
      }
      if (this.parentNode && event.bubbles !== false) this.parentNode.dispatchEvent(event)
      return true
    }
  }
  const body = new MiniNode('body')
  const doc = {
    MiniNode,
    body,
    nodeType: 9,
    documentElement: new MiniNode('html'),
    createElement: (tag) => {
      const n = new MiniNode(tag, 1)
      n.ownerDocument = doc
      return n
    },
    createTextNode: (text) => {
      const n = new MiniNode('#text', 3)
      n.ownerDocument = doc
      n._textContent = String(text ?? '')
      return n
    },
    addEventListener: (t, fn) => listeners.set(t, fn),
    removeEventListener: (t) => listeners.delete(t),
  }
  body.ownerDocument = doc
  doc.documentElement.ownerDocument = doc
  return doc
}

function findDomNodes(root, predicate, out = []) {
  if (!root) return out
  if (predicate(root)) out.push(root)
  for (const child of root.children || []) findDomNodes(child, predicate, out)
  return out
}

test('BlogAdminClient exposes central AI Video Studio and post-level Open Video Studio for this Post', () => {
  const adminSource = fs.readFileSync(new URL('../app/admin/blog/BlogAdminClient.jsx', import.meta.url), 'utf8')
  assert.match(adminSource, /href="\/admin\/blog\/ai-video-studio">AI Video Studio<\/Link>/)
  assert.match(adminSource, /ai-video-studio\?postId=/)
  assert.match(adminSource, />Open Video Studio for this Post<\/Link>/)
  assert.doesNotMatch(adminSource, />AI Video<\/button>/)
})

test('Dedicated /admin/blog/ai-video-studio page reuses BlogVideoManager in full-page mode with useradmin auth guard', () => {
  const pageSrc = fs.readFileSync(new URL('../app/admin/blog/ai-video-studio/page.js', import.meta.url), 'utf8')
  const clientSrc = fs.readFileSync(new URL('../app/admin/blog/ai-video-studio/AiVideoStudioPageClient.jsx', import.meta.url), 'utf8')
  const managerSrc = fs.readFileSync(new URL('../app/admin/blog/BlogVideoManager.jsx', import.meta.url), 'utf8')
  assert.match(pageSrc, /AiVideoStudioPageClient/)
  assert.match(clientSrc, /\/api\/website-content\/session/)
  assert.match(clientSrc, /role !== 'useradmin'/)
  assert.match(clientSrc, /mode="page"/)
  assert.match(clientSrc, /postId/)
  assert.match(clientSrc, /for \(let page = 2; requestedPostId && !matched && page <= totalPages; page \+= 1\)/)
  assert.match(managerSrc, /blog-video-shell-page/)
  assert.match(managerSrc, /Back to Blog Admin/)
  assert.match(managerSrc, /\.blog-video-scene-image-editor,\.blog-video-single-thumbnail-editor\{grid-template-columns:1fr\}/)
})

test('BlogVideoManager central Studio lists jobs with post info, requires post confirmation before Create New Video, and locks selected post', async () => {
  const { transformSync } = require('next/dist/build/swc')
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'aheadterra-nav-dom-'))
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
      .replace(/(['"])\.\.\/\.\.\/\.\.\/lib\/(cmsEndpoints|mediaUpload|blogVideoSceneTts|blogVoiceStudioState|publishTargets)\1/g, (_m, _q, name) => JSON.stringify(pathToFileURL(path.join(libDir, `${name}.js`)).href))
      .replace(/(['"])\.\/BlogVoiceStudio\1/g, JSON.stringify('./BlogVoiceStudio.mjs'))
      .replace(/(['"])\.\/AiVideoWriterModal\1/g, JSON.stringify('./AiVideoWriterModal.mjs'))
      .replace(/(['"])\.\/UnifiedSeoModal\1/g, JSON.stringify('./UnifiedSeoModal.mjs'))
      .replace(/(['"])\.\/PersonalBrandingCtaPanel\1/g, JSON.stringify('./PersonalBrandingCtaPanel.mjs'))
    fs.writeFileSync(path.join(tmpDir, 'package.json'), '{"type":"module"}\n')
    fs.writeFileSync(path.join(tmpDir, 'BlogVoiceStudio.mjs'), 'export default function BlogVoiceStudio() { return null }\n')
    fs.writeFileSync(path.join(tmpDir, 'UnifiedSeoModal.mjs'), 'export default function UnifiedSeoModal() { return null }\n')
    fs.writeFileSync(path.join(tmpDir, 'PersonalBrandingCtaPanel.mjs'), 'export default function PersonalBrandingCtaPanel() { return null }\n')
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
    let confirmCalls = 0
    globalThis.window = {
      document: doc,
      navigator: globalThis.navigator,
      HTMLElement: doc.MiniNode,
      Element: doc.MiniNode,
      HTMLIFrameElement: class HTMLIFrameElement {},
      location: { origin: 'https://aheadterra.test', hostname: 'aheadterra.test' },
      confirm: () => {
        confirmCalls += 1
        return true
      },
      addEventListener() {},
      removeEventListener() {},
    }
    globalThis.localStorage = { getItem: () => 'mock-jwt', setItem() {}, removeItem() {} }
    globalThis.IS_REACT_ACT_ENVIRONMENT = true

    const posts = [
      { id: 'post-aries', title: 'मेष राशि 2027: गुरु गोचर', language: 'hi' },
      { id: 'post-taurus', title: 'Taurus 2027 Forecast', language: 'en' },
    ]
    const createdBodies = []
    const generatedRequestBodies = []
    const sceneCandidateSelectionBodies = []
    let resolveCandidateResponse
    let resolveGenerationStarted
    const generationStarted = new Promise((resolve) => { resolveGenerationStarted = resolve })
    globalThis.fetch = async (url, init = {}) => {
      const u = String(url)
      if (init.method === 'POST' && init.body) {
        const parsed = JSON.parse(init.body)
        if (parsed.action === 'list') {
          return new Response(JSON.stringify({
            ok: true,
            jobs: [
              {
                id: 'job-aries-1',
                postId: 'post-aries',
                title: 'मेष राशि 2027 — Short video',
                videoFormat: 'short',
                videoMode: 'face-free-scenes',
                status: 'approved',
                languageKind: 'hindi',
                updatedAt: '2026-12-24T10:00:00.000Z',
                scenes: [],
                actions: {},
              },
              {
                id: 'job-taurus-1',
                postId: 'post-taurus',
                title: 'Taurus 2027 — Long video',
                videoFormat: 'long',
                videoMode: 'face-free-scenes',
                status: 'draft',
                languageKind: 'english',
                updatedAt: '2026-12-24T09:00:00.000Z',
                scenes: [],
                actions: {},
              },
            ],
            syncLabsQuota: { localUsed: 0, localLimit: 3 },
          }), { status: 200 })
        }
        if (parsed.action === 'create') {
          createdBodies.push(parsed)
          return new Response(JSON.stringify({
            ok: true,
            job: {
              id: 'job-aries-2',
              postId: parsed.postId,
              title: 'मेष राशि 2027 — Short video',
              videoFormat: parsed.videoFormat,
              videoMode: 'face-free-scenes',
              status: 'draft',
              updatedAt: '2026-12-24T12:00:00.000Z',
              scenes: [{
                order: 0,
                heading: 'Career opportunities',
                narration: 'A practical career opportunity appears.',
                sceneMode: 'face-free',
                visualMediaId: 'scene-current',
                visualMediaUrl: 'https://media.aheadterra.test/scene-current.jpg',
                visualApproved: false,
                visualCandidates: [1, 2, 3].map((candidateIndex) => ({
                  candidateId: `scene-candidate-${candidateIndex}`,
                  visualMediaId: `scene-media-${candidateIndex}`,
                  visualMediaUrl: `https://media.aheadterra.test/scene-candidate-${candidateIndex}.jpg`,
                })),
              }],
              actions: { generateScript: true, generateScenes: false },
            },
          }), { status: 201 })
        }
        if (parsed.action === 'update-face-free-options') {
          sceneCandidateSelectionBodies.push(parsed)
          return new Response(JSON.stringify({ ok: true }), { status: 200 })
        }
        if (parsed.action === 'generate-primary-thumbnail') {
          generatedRequestBodies.push(parsed)
          if (generatedRequestBodies.length === 1) {
            return new Promise((resolve) => {
              resolveCandidateResponse = resolve
              resolveGenerationStarted()
            })
          }
          if (generatedRequestBodies.length === 3) {
            return new Promise((_resolve, reject) => {
              init.signal.addEventListener('abort', () => {
                reject(Object.assign(new Error('The request timed out.'), { name: 'AbortError' }))
              }, { once: true })
            })
          }
          return new Response(JSON.stringify({
            ok: false,
            message: 'Temporary Cloudflare failure. Retry manually.',
          }), { status: 503 })
        }
      }
      if (u.includes('youtube/status')) return new Response(JSON.stringify({ ok: true, connection: { connected: false, verified: false } }), { status: 200 })
      if (u.includes('ai-vlog-settings')) return new Response(JSON.stringify({ ok: true, settings: { personalAvatar: null } }), { status: 200 })
      if (u.includes('website-content/media')) return new Response(JSON.stringify({ docs: [] }), { status: 200 })
      return new Response(JSON.stringify({ ok: true }), { status: 200 })
    }

    const React = (await import('react')).default
    const { createRoot } = await import('react-dom/client')
    const { act } = await import('react-dom/test-utils')
    const { default: BlogVideoManager } = await import(pathToFileURL(outFile).href)

    // 1. Central Studio mode (post = null)
    let root
    await act(async () => {
      root = createRoot(container)
      root.render(React.createElement(BlogVideoManager, { post: null, posts, onClose: () => {} }))
    })
    await act(async () => { await new Promise((r) => setTimeout(r, 20)) })

    const createBtnBefore = findDomNodes(container, (n) => n.tagName === 'BUTTON' && n.textContent.trim() === 'Create New Video')[0]
    assert.ok(createBtnBefore, 'Expected Create New Video button')
    assert.equal(createBtnBefore.disabled, true, 'Create New Video must be disabled until a Blog Post is selected')
    assert.ok(findDomNodes(container, (n) => n.tagName === 'BUTTON' && n.textContent.trim() === 'Open AI Vlog Writer')[0])
    const shortWriterButtons = findDomNodes(container, (n) => n.tagName === 'BUTTON' && n.textContent.trim() === 'Open AI Short Writer')
    assert.equal(shortWriterButtons.length, 2, 'Expected sidebar alternative and prominent empty-state AI Short Writer action')
    const primaryShortWriter = shortWriterButtons.find((button) => button.attributes?.class === 'blog-video-primary-action')
    assert.ok(primaryShortWriter, 'Expected prominent AI Short Writer action in the empty state')
    assert.equal(primaryShortWriter.disabled, false)
    const longWriterButtons = findDomNodes(container, (n) => n.tagName === 'BUTTON' && n.textContent.trim() === 'Open AI Long Writer')
    assert.equal(longWriterButtons.length, 2, 'Expected sidebar alternative and prominent empty-state AI Long Writer action')
    assert.ok(longWriterButtons.find((button) => button.attributes?.class === 'blog-video-long-action'))
    const managerSrc = fs.readFileSync(new URL('../app/admin/blog/BlogVideoManager.jsx', import.meta.url), 'utf8')
    assert.match(managerSrc, /className="blog-video-primary-action"[\s\S]*onClick=\{\(\) => setActiveWriter\('short'\)\}/)
    assert.match(managerSrc, /className="blog-video-long-action"[\s\S]*onClick=\{\(\) => setActiveWriter\('long'\)\}/)
    const writerSrc = fs.readFileSync(new URL('../app/admin/blog/AiVideoWriterModal.jsx', import.meta.url), 'utf8')
    assert.match(writerSrc, /vlog:\s*\{[\s\S]*defaultFormat:\s*'long'/)
    assert.match(writerSrc, /short:\s*\{[\s\S]*defaultFormat:\s*'short'/)
    assert.match(writerSrc, /long:\s*\{[\s\S]*defaultFormat:\s*'long'/)
    assert.match(writerSrc, /aria-label="Long writer introduction and hook"/)
    assert.match(writerSrc, /aria-label="Long writer section plan"/)
    assert.match(writerSrc, /aria-label="Long writer target scene count"/)
    assert.match(writerSrc, /aria-label="Long writer visual direction"/)
    assert.match(writerSrc, /aria-label="Long writer conclusion"/)
    assert.match(writerSrc, /<option value="hindi">Hindi \(hi-IN\)<\/option>/)
    assert.match(writerSrc, /<option value="english">English \(en-IN\)<\/option>/)
    assert.match(writerSrc, /<option value="hinglish">Hinglish \(hi-Latn\)<\/option>/)
    assert.match(managerSrc, /Primary YouTube Thumbnail/)
    assert.match(managerSrc, /action: 'generate-primary-thumbnail'/)
    assert.match(managerSrc, /Generate 3 Fresh 9:16 Candidates/)
    assert.match(managerSrc, /const hasFinalizedOutput = Boolean\(active\.approved \|\| active\.outputUrl \|\| active\.outputKey\)/)
    assert.match(managerSrc, /This job already has a finalized video output\. Click Create Replacement Job to generate fresh 9:16 candidates safely\./)
    assert.match(managerSrc, /disabled=\{Boolean\(working\) \|\| hasFinalizedOutput \|\| active\.videoFormat === 'long'\}/)
    assert.match(managerSrc, /Create Replacement Job/)
    assert.match(managerSrc, /onClick=\{\(\) => perform\('Create Replacement Job', \{ action: 'create-replacement-job', jobId: active\.id \}\)\}/)
    assert.doesNotMatch(managerSrc, /\brun\('create-replacement-job'/)
    assert.match(managerSrc, /scene\.visualCandidates/)
    assert.match(managerSrc, /visualCandidateId: candidate\.candidateId/)
    assert.match(managerSrc, /visualCandidateIds: scene\.visualCandidates\.map/)
    assert.match(managerSrc, /All 3 selected in order/)
    assert.match(managerSrc, /Supporting Video Images/)
    assert.match(managerSrc, /active\.supportingVisualCandidates/)
    assert.match(managerSrc, /Approve Visual Arrangement/)
    assert.match(managerSrc, /approve-visual-timeline/)
    assert.match(managerSrc, /confirmedEstimatedNeurons/)
    assert.match(managerSrc, /visualTimelineApproved/)
    assert.match(managerSrc, /Final visual arrangement/)
    assert.match(managerSrc, /action: 'update-primary-thumbnail'/)
    assert.match(managerSrc, /action: 'approve-primary-thumbnail'/)
    assert.match(managerSrc, /action: 'update-visual-timeline'/)
    assert.match(managerSrc, /supportingVisualIds\.length >= 3/)
    assert.match(managerSrc, /apply-primary-thumbnail-to-post/)
    assert.match(managerSrc, /Primary YouTube Thumbnail/)
    assert.match(managerSrc, /Generating thumbnail…/)
    assert.match(managerSrc, /Supporting Video Images/)
    assert.match(managerSrc, /update-visual-timeline/)
    assert.match(managerSrc, /supportingVisualIds\.length >= 3/)

    const headerBannerBefore = findDomNodes(container, (n) => n.attributes?.['aria-label'] === 'Selected Blog Post')[0]
    assert.match(headerBannerBefore.textContent, /No Blog Post selected/)

    const historyText = findDomNodes(container, (n) => n.attributes?.class === 'blog-video-history')[0].textContent
    assert.match(historyText, /मेष राशि 2027: गुरु गोचर/)
    assert.match(historyText, /Taurus 2027 Forecast/)
    assert.match(historyText, /Short \(9:16\)/)
    assert.match(historyText, /Long \(16:9\)/)

    // Select Aries post via dropdown -> confirms title & language, filters jobs, enables Create New Video
    const postSelect = findDomNodes(container, (n) => n.tagName === 'SELECT' && n.attributes?.['aria-label'] === 'Select Blog Post for new video')[0]
    assert.ok(postSelect)
    await act(async () => {
      postSelect.value = 'post-aries'
      const propsKey = Object.keys(postSelect).find((k) => k.startsWith('__reactProps$'))
      postSelect[propsKey].onChange({ target: { value: 'post-aries' } })
      await new Promise((r) => setTimeout(r, 20))
    })

    const headerBannerAfter = findDomNodes(container, (n) => n.attributes?.['aria-label'] === 'Selected Blog Post')[0]
    assert.match(headerBannerAfter.textContent, /Selected Blog Post: मेष राशि 2027: गुरु गोचर/)
    assert.match(headerBannerAfter.textContent, /Language: Hindi/)

    const filteredHistory = findDomNodes(container, (n) => n.attributes?.class === 'blog-video-history')[0].textContent
    assert.match(filteredHistory, /मेष राशि 2027: गुरु गोचर/)
    assert.doesNotMatch(filteredHistory, /Taurus 2027 Forecast/)

    const createBtnAfter = findDomNodes(container, (n) => n.tagName === 'BUTTON' && n.textContent.trim() === 'Create New Video')[0]
    assert.equal(createBtnAfter.disabled, false)

    await act(async () => {
      const clickPropsKey = Object.keys(createBtnAfter).find((k) => k.startsWith('__reactProps$'))
      await createBtnAfter[clickPropsKey].onClick()
      await new Promise((r) => setTimeout(r, 20))
    })
    assert.equal(createdBodies.length, 1)
    assert.equal(createdBodies[0].postId, 'post-aries')

    const sceneCandidateGrid = findDomNodes(
      container,
      (n) => n.attributes?.class === 'blog-video-scene-candidates',
    )[0]
    assert.ok(sceneCandidateGrid, 'Expected per-scene candidate controls')
    const sceneCandidateCards = findDomNodes(
      sceneCandidateGrid,
      (n) => n.tagName === 'ARTICLE',
    )
    assert.equal(sceneCandidateCards.length, 3, 'All three per-scene candidates should be displayed')
    const selectSceneCandidate = findDomNodes(
      sceneCandidateGrid,
      (n) => n.tagName === 'BUTTON' && n.textContent.trim() === 'Select for Scene',
    )[1]
    assert.ok(selectSceneCandidate)
    await act(async () => {
      const propsKey = Object.keys(selectSceneCandidate).find((key) => key.startsWith('__reactProps$'))
      await selectSceneCandidate[propsKey].onClick()
      await new Promise((resolve) => setTimeout(resolve, 0))
    })
    assert.equal(sceneCandidateSelectionBodies.length, 1)
    assert.equal(sceneCandidateSelectionBodies[0].sceneIndex, 0)
    assert.equal(sceneCandidateSelectionBodies[0].visualCandidateId, 'scene-candidate-2')

    const selectAllSceneCandidates = findDomNodes(
      sceneCandidateGrid,
      (n) => n.tagName === 'BUTTON' && n.textContent.trim() === 'Use all 3 in this scene (1 -> 2 -> 3)',
    )[0]
    assert.ok(selectAllSceneCandidates, 'Expected one action to select the complete ordered scene sequence')
    await act(async () => {
      const propsKey = Object.keys(selectAllSceneCandidates).find((key) => key.startsWith('__reactProps$'))
      await selectAllSceneCandidates[propsKey].onClick()
      await new Promise((resolve) => setTimeout(resolve, 0))
    })
    assert.equal(sceneCandidateSelectionBodies.length, 2)
    assert.deepEqual(sceneCandidateSelectionBodies[1].visualCandidateIds, [
      'scene-candidate-1',
      'scene-candidate-2',
      'scene-candidate-3',
    ])

    let generateButton = findDomNodes(
      container,
      (n) => n.tagName === 'BUTTON' && n.textContent.trim() === 'Generate Thumbnail',
    )[0]
    assert.ok(generateButton, 'Expected the manual single-thumbnail generation button')
    assert.equal(generateButton.attributes.type, 'button', 'Image generation must not submit a form')

    await act(async () => {
      const propsKey = Object.keys(generateButton).find((key) => key.startsWith('__reactProps$'))
      generateButton[propsKey].onClick({ preventDefault() {} })
      await generationStarted
      await new Promise((resolve) => setTimeout(resolve, 0))
    })
    generateButton = findDomNodes(
      container,
      (n) => n.tagName === 'BUTTON' && n.textContent.includes('Generating…'),
    )[0]
    assert.ok(generateButton, 'Expected the loading label while generation is active')
    assert.equal(generateButton.disabled, true)
    assert.equal(generateButton.attributes['aria-busy'], 'true')

    await act(async () => {
      const propsKey = Object.keys(generateButton).find((key) => key.startsWith('__reactProps$'))
      generateButton[propsKey].onClick({ preventDefault() {} })
      await Promise.resolve()
    })
    assert.equal(generatedRequestBodies.length, 1, 'A rerendered click must not duplicate an in-flight request')
    assert.equal(confirmCalls, 1, 'A duplicate click should be rejected before another confirmation')

    const generatedCandidates = [{
      candidateId: 'candidate-1',
      headline: 'Taurus 1',
      designVariant: 'editorial',
      visualPrompt: 'Generated 16:9 golden thumbnail background',
      compositeMediaId: 'media-1',
      compositeMediaUrl: 'https://media.aheadterra.test/candidate-1.jpg',
    }]
    resolveCandidateResponse(new Response(JSON.stringify({
      ok: true,
      job: {
        id: 'job-aries-2',
        postId: 'post-aries',
        title: 'मेष राशि 2027 — Short video',
        videoFormat: 'short',
        videoMode: 'face-free-scenes',
        status: 'draft',
        primaryThumbnailCandidates: generatedCandidates,
        scenes: [],
        actions: {},
      },
    }), { status: 200 }))
    await act(async () => { await new Promise((resolve) => setTimeout(resolve, 20)) })

    const singleEditor = findDomNodes(container, (n) => String(n.attributes?.class || '').includes('blog-video-single-thumbnail-editor is-short'))[0]
    assert.ok(singleEditor, 'Expected 9:16 single-thumbnail editor layout for Shorts')
    generateButton = findDomNodes(
      container,
      (n) => n.tagName === 'BUTTON' && n.textContent.trim() === 'Regenerate',
    )[0]
    assert.equal(generateButton.disabled, false, 'The button must be restored after success')

    await act(async () => {
      const propsKey = Object.keys(generateButton).find((key) => key.startsWith('__reactProps$'))
      generateButton[propsKey].onClick({ preventDefault() {} })
      await new Promise((resolve) => setTimeout(resolve, 20))
    })
    assert.equal(generatedRequestBodies.length, 2, 'An intentional click after settlement can retry')
    assert.equal(confirmCalls, 2)
    generateButton = findDomNodes(
      container,
      (n) => n.tagName === 'BUTTON' && n.textContent.trim() === 'Regenerate',
    )[0]
    assert.equal(generateButton.disabled, false)
    const generationError = findDomNodes(
      container,
      (n) => n.attributes?.role === 'alert' && n.textContent.includes('Temporary Cloudflare failure'),
    )[0]
    assert.ok(generationError, 'Expected a clear error after the failed request')
    const preservedImg = findDomNodes(container, (n) => n.tagName === 'IMG' && n.attributes?.src === 'https://media.aheadterra.test/candidate-1.jpg')[0]
    assert.ok(preservedImg, 'Expected previous single thumbnail preview to be preserved on failure')

    const originalSetTimeout = globalThis.setTimeout
    globalThis.setTimeout = (callback, delay, ...args) => (
      originalSetTimeout(callback, delay === 180_000 ? 0 : delay, ...args)
    )
    try {
      await act(async () => {
        const propsKey = Object.keys(generateButton).find((key) => key.startsWith('__reactProps$'))
        generateButton[propsKey].onClick({ preventDefault() {} })
        await new Promise((resolve) => originalSetTimeout(resolve, 20))
      })
    } finally {
      globalThis.setTimeout = originalSetTimeout
    }
    assert.equal(generatedRequestBodies.length, 3)
    generateButton = findDomNodes(
      container,
      (n) => n.tagName === 'BUTTON' && n.textContent.trim() === 'Regenerate',
    )[0]
    assert.equal(generateButton.disabled, false, 'The button must be restored after timeout')
    const timeoutError = findDomNodes(
      container,
      (n) => n.attributes?.role === 'alert' && n.textContent.includes('timed out'),
    )[0]
    assert.ok(timeoutError, 'Expected a clear timeout message')

    assert.match(managerSrc, /primaryThumbnailRequestsInFlightRef\.current\.has\(jobId\)/)
    assert.match(managerSrc, /PRIMARY_THUMBNAIL_REQUEST_TIMEOUT_MS/)
    assert.match(managerSrc, /requestError\.name === 'AbortError'/)
    assert.match(managerSrc, /primaryThumbnailRequestStates\[String\(active\?\.id \|\| ''\)\]/)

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

test('BlogVideoManager central Studio searches and paginates across later Blog Post pages (Hindi and English)', async () => {
  const { transformSync } = require('next/dist/build/swc')
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'aheadterra-page-dom-'))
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
      .replace(/(['"])\.\.\/\.\.\/\.\.\/lib\/(cmsEndpoints|mediaUpload|blogVideoSceneTts|blogVoiceStudioState|publishTargets)\1/g, (_m, _q, name) => JSON.stringify(pathToFileURL(path.join(libDir, `${name}.js`)).href))
      .replace(/(['"])\.\/BlogVoiceStudio\1/g, JSON.stringify('./BlogVoiceStudio.mjs'))
      .replace(/(['"])\.\/AiVideoWriterModal\1/g, JSON.stringify('./AiVideoWriterModal.mjs'))
      .replace(/(['"])\.\/UnifiedSeoModal\1/g, JSON.stringify('./UnifiedSeoModal.mjs'))
      .replace(/(['"])\.\/PersonalBrandingCtaPanel\1/g, JSON.stringify('./PersonalBrandingCtaPanel.mjs'))
    fs.writeFileSync(path.join(tmpDir, 'package.json'), '{"type":"module"}\n')
    fs.writeFileSync(path.join(tmpDir, 'BlogVoiceStudio.mjs'), 'export default function BlogVoiceStudio() { return null }\n')
    fs.writeFileSync(path.join(tmpDir, 'UnifiedSeoModal.mjs'), 'export default function UnifiedSeoModal() { return null }\n')
    fs.writeFileSync(path.join(tmpDir, 'PersonalBrandingCtaPanel.mjs'), 'export default function PersonalBrandingCtaPanel() { return null }\n')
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

    const blogFetches = []
    const createdBodies = []
    globalThis.fetch = async (url, init = {}) => {
      const u = String(url)
      if (init.method === 'POST' && init.body) {
        const parsed = JSON.parse(init.body)
        if (parsed.action === 'list') {
          return new Response(JSON.stringify({ ok: true, jobs: [], syncLabsQuota: { localUsed: 0, localLimit: 3 } }), { status: 200 })
        }
        if (parsed.action === 'create') {
          createdBodies.push(parsed)
          return new Response(JSON.stringify({
            ok: true,
            job: { id: 'job-page2-1', postId: parsed.postId, title: 'Created', videoFormat: parsed.videoFormat, videoMode: parsed.videoMode, status: 'draft', scenes: [], actions: {} },
          }), { status: 201 })
        }
      }
      if (u.startsWith('/api/admin/blog')) {
        blogFetches.push(u)
        const qs = new URLSearchParams(u.split('?')[1] || '')
        const search = qs.get('search') || ''
        const pageNum = Number(qs.get('page') || '1')
        if (search === 'Saturn') {
          return new Response(JSON.stringify({
            ok: true,
            page: 1,
            totalPages: 1,
            docs: [{ id: 'post-page2-en', title: 'Saturn Transit 2027 Guide', language: 'en' }],
          }), { status: 200 })
        }
        if (pageNum === 2) {
          return new Response(JSON.stringify({
            ok: true,
            page: 2,
            totalPages: 2,
            docs: [{ id: 'post-page2-hi', title: 'शनि गोचर 2027 प्रभाव', language: 'hi' }],
          }), { status: 200 })
        }
        return new Response(JSON.stringify({
          ok: true,
          page: 1,
          totalPages: 2,
          docs: [{ id: 'post-page1-hi', title: 'मेष राशि 2027', language: 'hi' }],
        }), { status: 200 })
      }
      if (u.includes('youtube/status')) return new Response(JSON.stringify({ ok: true, connection: { connected: false, verified: false } }), { status: 200 })
      if (u.includes('ai-vlog-settings')) return new Response(JSON.stringify({ ok: true, settings: { personalAvatar: null } }), { status: 200 })
      if (u.includes('website-content/media')) return new Response(JSON.stringify({ docs: [] }), { status: 200 })
      return new Response(JSON.stringify({ ok: true }), { status: 200 })
    }

    const React = (await import('react')).default
    const { createRoot } = await import('react-dom/client')
    const { act } = await import('react-dom/test-utils')
    const { default: BlogVideoManager } = await import(pathToFileURL(outFile).href)

    let root
    await act(async () => {
      root = createRoot(container)
      root.render(React.createElement(BlogVideoManager, { post: null, posts: [], onClose: () => {} }))
    })
    await act(async () => { await new Promise((r) => setTimeout(r, 20)) })

    // 1. Load page 2 via "Load more posts" -> finds Hindi post on page 2
    const loadMoreBtn = findDomNodes(container, (n) => n.tagName === 'BUTTON' && n.textContent.includes('Load more posts'))[0]
    assert.ok(loadMoreBtn, 'Expected Load more posts button when totalPages > 1')
    await act(async () => {
      const k = Object.keys(loadMoreBtn).find((key) => key.startsWith('__reactProps$'))
      await loadMoreBtn[k].onClick()
      await new Promise((r) => setTimeout(r, 20))
    })

    const optionsAfterPage2 = findDomNodes(container, (n) => n.tagName === 'OPTION').map((n) => n.textContent)
    assert.ok(optionsAfterPage2.some((t) => t.includes('शनि गोचर 2027 प्रभाव (Hindi)')))

    // 2. Search by title -> finds English post from server-side search and creates job with exact postId
    const searchInput = findDomNodes(container, (n) => n.tagName === 'INPUT' && n.attributes?.['aria-label'] === 'Search Blog Posts by title')[0]
    assert.ok(searchInput)
    await act(async () => {
      const k = Object.keys(searchInput).find((key) => key.startsWith('__reactProps$'))
      searchInput[k].onChange({ target: { value: 'Saturn' } })
    })
    const searchBtn = findDomNodes(container, (n) => n.tagName === 'BUTTON' && n.textContent.trim() === 'Search')[0]
    await act(async () => {
      const k = Object.keys(searchBtn).find((key) => key.startsWith('__reactProps$'))
      await searchBtn[k].onClick()
      await new Promise((r) => setTimeout(r, 20))
    })

    const postSelect = findDomNodes(container, (n) => n.tagName === 'SELECT' && n.attributes?.['aria-label'] === 'Select Blog Post for new video')[0]
    const optionsAfterSearch = findDomNodes(postSelect, (n) => n.tagName === 'OPTION').map((n) => n.textContent)
    assert.ok(optionsAfterSearch.some((t) => t.includes('Saturn Transit 2027 Guide (English)')))

    await act(async () => {
      const k = Object.keys(postSelect).find((key) => key.startsWith('__reactProps$'))
      postSelect[k].onChange({ target: { value: 'post-page2-en' } })
      await new Promise((r) => setTimeout(r, 20))
    })

    const createBtn = findDomNodes(container, (n) => n.tagName === 'BUTTON' && n.textContent.trim() === 'Create New Video')[0]
    await act(async () => {
      const k = Object.keys(createBtn).find((key) => key.startsWith('__reactProps$'))
      await createBtn[k].onClick()
      await new Promise((r) => setTimeout(r, 20))
    })

    assert.equal(createdBodies.length, 1)
    assert.equal(createdBodies[0].postId, 'post-page2-en')
    assert.ok(blogFetches.some((u) => u.includes('page=2')))
    assert.ok(blogFetches.some((u) => u.includes('search=Saturn')))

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

test('AI Short Writer button sends threeParagraphMode=true and durationSeconds, keeps modal open on error, and renders 3 ordered scenes with overlay text on success', async () => {
  const { transformSync } = require('next/dist/build/swc')
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'aheadterra-short-dom-'))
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

    const rewriteImports = (code) => code
      .replace(/(['"])react\1/g, JSON.stringify(reactUrl))
      .replace(/(['"])react\/jsx-runtime\1/g, JSON.stringify(jsxRuntimeUrl))
      .replace(/(['"])\.\.\/\.\.\/\.\.\/lib\/(cmsEndpoints|mediaUpload|blogVideoSceneTts|blogVoiceStudioState|publishTargets)\1/g, (_m, _q, name) => JSON.stringify(pathToFileURL(path.join(libDir, `${name}.js`)).href))
      .replace(/(['"])\.\/BlogVoiceStudio\1/g, JSON.stringify('./BlogVoiceStudio.mjs'))
      .replace(/(['"])\.\/AiVideoWriterModal\1/g, JSON.stringify('./AiVideoWriterModal.mjs'))
      .replace(/(['"])\.\/UnifiedSeoModal\1/g, JSON.stringify('./UnifiedSeoModal.mjs'))
      .replace(/(['"])\.\/PersonalBrandingCtaPanel\1/g, JSON.stringify('./PersonalBrandingCtaPanel.mjs'))

    const managerTransformed = transformSync(fs.readFileSync(path.join(blogDir, 'BlogVideoManager.jsx'), 'utf8'), {
      filename: 'BlogVideoManager.jsx',
      jsc: { target: 'es2022', parser: { syntax: 'ecmascript', jsx: true }, transform: { react: { runtime: 'automatic' } } },
    })
    const writerTransformed = transformSync(fs.readFileSync(path.join(blogDir, 'AiVideoWriterModal.jsx'), 'utf8'), {
      filename: 'AiVideoWriterModal.jsx',
      jsc: { target: 'es2022', parser: { syntax: 'ecmascript', jsx: true }, transform: { react: { runtime: 'automatic' } } },
    })

    fs.writeFileSync(path.join(tmpDir, 'package.json'), '{"type":"module"}\n')
    fs.writeFileSync(path.join(tmpDir, 'BlogVoiceStudio.mjs'), 'export default function BlogVoiceStudio() { return null }\n')
    fs.writeFileSync(path.join(tmpDir, 'UnifiedSeoModal.mjs'), 'export default function UnifiedSeoModal() { return null }\n')
    fs.writeFileSync(path.join(tmpDir, 'PersonalBrandingCtaPanel.mjs'), 'export default function PersonalBrandingCtaPanel() { return null }\n')
    fs.writeFileSync(path.join(tmpDir, 'AiVideoWriterModal.mjs'), rewriteImports(writerTransformed.code))
    fs.writeFileSync(outFile, rewriteImports(managerTransformed.code))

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
      confirm: () => true,
      alert() {},
      addEventListener() {},
      removeEventListener() {},
    }
    globalThis.localStorage = { getItem: () => 'mock-jwt', setItem() {}, removeItem() {} }
    globalThis.IS_REACT_ACT_ENVIRONMENT = true

    const React = (await import('react')).default
    const { createRoot } = await import('react-dom/client')
    const { act } = await import('react-dom/test-utils')
    const { default: BlogVideoManager } = await import(pathToFileURL(outFile).href)

    const videoBodies = []
  let scriptAttempt = 0
  const THREE_INPUT =
    'Jupiter brings new opportunities in your career [NEW OPPORTUNITIES]. Your financial situation may improve through careful decisions [FINANCIAL GROWTH]. Family support brings happiness and stability [FAMILY HAPPINESS].'

  const makeJob = (overrides = {}) => ({
    id: '507f1f77bcf86cd799439777',
    title: 'AI Short Video',
    videoFormat: 'short',
    videoMode: 'face-free-scenes',
    durationSeconds: 120,
    status: 'draft',
    approved: false,
    scenes: [],
    supportingVisualCandidates: [],
    visualTimeline: [],
    ...overrides,
  })

  globalThis.fetch = async (url, init = {}) => {
    const u = String(url)
    if (u.includes('/api/admin/blog/videos')) {
      const body = init.body ? JSON.parse(init.body) : {}
      videoBodies.push(body)
      if (body.action === 'list') {
        return new Response(JSON.stringify({ ok: true, jobs: [], syncLabsQuota: null }), { status: 200 })
      }
      if (body.action === 'vlog-settings') {
        return new Response(JSON.stringify({ ok: true, avatar: null }), { status: 200 })
      }
      if (body.action === 'youtube-status') {
        return new Response(JSON.stringify({ ok: true, connection: { connected: false, verified: false } }), { status: 200 })
      }
      if (body.action === 'create') {
        return new Response(JSON.stringify({ ok: true, job: makeJob({ durationSeconds: body.durationSeconds }) }), { status: 201 })
      }
      if (body.action === 'script') {
        scriptAttempt += 1
        if (scriptAttempt === 1) {
          return new Response(JSON.stringify({
            ok: false,
            reason: 'mock_script_error',
            message: 'Simulated script generation failure',
          }), { status: 400 })
        }
        return new Response(JSON.stringify({
          ok: true,
          threeParagraphMode: true,
          durationSeconds: body.durationSeconds,
          perSceneDurationSeconds: Math.round(body.durationSeconds / 3),
          job: makeJob({
            status: 'script-ready',
            durationSeconds: body.durationSeconds,
            script: 'Jupiter brings new opportunities in your career.\n\nYour financial situation may improve through careful decisions.\n\nFamily support brings happiness and stability.',
            scenes: [
              { order: 1, heading: 'Paragraph 1: NEW OPPORTUNITIES', narration: 'Jupiter brings new opportunities in your career.', overlayText: 'NEW OPPORTUNITIES', estimatedDuration: 40, status: 'pending', sceneMode: 'face-free' },
              { order: 2, heading: 'Paragraph 2: FINANCIAL GROWTH', narration: 'Your financial situation may improve through careful decisions.', overlayText: 'FINANCIAL GROWTH', estimatedDuration: 40, status: 'pending', sceneMode: 'face-free' },
              { order: 3, heading: 'Paragraph 3: FAMILY HAPPINESS', narration: 'Family support brings happiness and stability.', overlayText: 'FAMILY HAPPINESS', estimatedDuration: 40, status: 'pending', sceneMode: 'face-free' },
            ],
          }),
        }), { status: 200 })
      }
    }
    if (u.includes('/api/admin/blog/voices')) {
      return new Response(JSON.stringify({ ok: true, providers: [] }), { status: 200 })
    }
    return new Response(JSON.stringify({ docs: [] }), { status: 200 })
  }

  let root
  await act(async () => {
      root = createRoot(container)
      root.render(React.createElement(BlogVideoManager, { post: null, posts: [], onClose: () => {} }))
    })
    await act(async () => { await new Promise((r) => setTimeout(r, 20)) })

    // Open AI Short Writer modal
    const openShortBtn = findDomNodes(container, (n) => n.tagName === 'BUTTON' && n.textContent.trim() === 'Open AI Short Writer')[0]
    assert.ok(openShortBtn, 'Expected Open AI Short Writer button')
    await act(async () => {
      const k = Object.keys(openShortBtn).find((key) => key.startsWith('__reactProps$'))
      openShortBtn[k].onClick()
    })

    // Fill 3-sentence topic and select 120s duration
    const topicArea = findDomNodes(container, (n) => n.tagName === 'TEXTAREA' && n.attributes?.['aria-label'] === 'Video topic')[0]
    assert.ok(topicArea, 'Expected Video topic textarea in AI Short Writer modal')
    await act(async () => {
      const k = Object.keys(topicArea).find((key) => key.startsWith('__reactProps$'))
      topicArea[k].onChange({ target: { value: THREE_INPUT } })
    })

    const durationSelect = findDomNodes(container, (n) => n.tagName === 'SELECT' && n.attributes?.['aria-label'] === 'Writer duration')[0]
    assert.ok(durationSelect, 'Expected Writer duration select')
    const durationValues = findDomNodes(durationSelect, (n) => n.tagName === 'OPTION').map((n) => n.attributes?.value)
    assert.deepEqual(durationValues, ['24', '60', '90', '120', '180'])
    await act(async () => {
      const k = Object.keys(durationSelect).find((key) => key.startsWith('__reactProps$'))
      durationSelect[k].onChange({ target: { value: '120' } })
    })

    // 1. First click -> API error -> modal MUST remain open and show error alert
    const genBtn1 = findDomNodes(container, (n) => n.tagName === 'BUTTON' && n.textContent.includes('Generate Hindi Script'))[0]
    assert.ok(genBtn1)
    assert.equal(genBtn1.disabled, false)
    await act(async () => {
      const k = Object.keys(genBtn1).find((key) => key.startsWith('__reactProps$'))
      await genBtn1[k].onClick()
      await new Promise((r) => setTimeout(r, 20))
    })

    const scriptReq1 = videoBodies.find((b) => b.action === 'script')
    assert.ok(scriptReq1, 'Expected script API request on first click')
    assert.equal(scriptReq1.threeParagraphMode, true)
    assert.equal(scriptReq1.writerKind, 'short')
    assert.equal(scriptReq1.durationSeconds, 120)

    const modalStillOpen = findDomNodes(container, (n) => n.attributes?.['aria-labelledby'] === 'ai-video-writer-title')[0]
    assert.ok(modalStillOpen, 'AI Short Writer modal must stay open when script API fails')
    assert.match(modalStillOpen.textContent, /Simulated script generation failure/)

    // 2. Second click -> success -> modal closes and renders 3 ordered scenes with overlay text
    const genBtn2 = findDomNodes(modalStillOpen, (n) => n.tagName === 'BUTTON' && n.textContent.includes('Generate Hindi Script'))[0]
    await act(async () => {
      const k = Object.keys(genBtn2).find((key) => key.startsWith('__reactProps$'))
      await genBtn2[k].onClick()
      await new Promise((r) => setTimeout(r, 20))
    })

    const dialogAfter2 = findDomNodes(container, (n) => n.attributes?.['aria-labelledby'] === 'ai-video-writer-title')
    assert.equal(dialogAfter2.length, 0, 'AI Short Writer modal should close after script succeeds')
    assert.equal(videoBodies.some((b) => b.action === 'save-script'), false, 'Must not call save-script in threeParagraphMode')

    const scenesContainer = findDomNodes(container, (n) => n.attributes?.class === 'blog-video-scenes')[0]
    assert.ok(scenesContainer, 'Expected rendered scenes container')
    const sceneArticles = scenesContainer.children.filter((n) => n.tagName === 'ARTICLE')
    assert.equal(sceneArticles.length, 3)
    assert.match(sceneArticles[0].textContent, /NEW OPPORTUNITIES/)
    assert.match(sceneArticles[1].textContent, /FINANCIAL GROWTH/)
    assert.match(sceneArticles[2].textContent, /FAMILY HAPPINESS/)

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

test('3-paragraph job shows single Generate All Audio button, makes one generate-full-audio call, handles failure with retry, and displays combined audio preview', async () => {
  const { transformSync } = require('next/dist/build/swc')
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'aheadterra-bulk-audio-dom-'))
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

    const rewriteImports = (code) => code
      .replace(/(['"])react\1/g, JSON.stringify(reactUrl))
      .replace(/(['"])react\/jsx-runtime\1/g, JSON.stringify(jsxRuntimeUrl))
      .replace(/(['"])\.\.\/\.\.\/\.\.\/lib\/(cmsEndpoints|mediaUpload|blogVideoSceneTts|blogVoiceStudioState|publishTargets)\1/g, (_m, _q, name) => JSON.stringify(pathToFileURL(path.join(libDir, `${name}.js`)).href))
      .replace(/(['"])\.\/BlogVoiceStudio\1/g, JSON.stringify('./BlogVoiceStudio.mjs'))
      .replace(/(['"])\.\/AiVideoWriterModal\1/g, JSON.stringify('./AiVideoWriterModal.mjs'))
      .replace(/(['"])\.\/UnifiedSeoModal\1/g, JSON.stringify('./UnifiedSeoModal.mjs'))
      .replace(/(['"])\.\/PersonalBrandingCtaPanel\1/g, JSON.stringify('./PersonalBrandingCtaPanel.mjs'))

    const managerTransformed = transformSync(fs.readFileSync(path.join(blogDir, 'BlogVideoManager.jsx'), 'utf8'), {
      filename: 'BlogVideoManager.jsx',
      jsc: { target: 'es2022', parser: { syntax: 'ecmascript', jsx: true }, transform: { react: { runtime: 'automatic' } } },
    })
    fs.writeFileSync(path.join(tmpDir, 'package.json'), '{"type":"module"}\n')
    fs.writeFileSync(path.join(tmpDir, 'BlogVoiceStudio.mjs'), 'export default function BlogVoiceStudio() { return null }\n')
    fs.writeFileSync(path.join(tmpDir, 'UnifiedSeoModal.mjs'), 'export default function UnifiedSeoModal() { return null }\n')
    fs.writeFileSync(path.join(tmpDir, 'PersonalBrandingCtaPanel.mjs'), 'export default function PersonalBrandingCtaPanel() { return null }\n')
    fs.writeFileSync(path.join(tmpDir, 'AiVideoWriterModal.mjs'), 'export default function AiVideoWriterModal() { return null }\n')
    fs.writeFileSync(outFile, rewriteImports(managerTransformed.code))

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
      confirm: () => true,
      alert() {},
      addEventListener() {},
      removeEventListener() {},
    }
    globalThis.localStorage = { getItem: () => 'mock-jwt', setItem() {}, removeItem() {} }
    globalThis.IS_REACT_ACT_ENVIRONMENT = true

    const React = (await import('react')).default
    const { createRoot } = await import('react-dom/client')
    const { act } = await import('react-dom/test-utils')
    const { default: BlogVideoManager } = await import(pathToFileURL(outFile).href)

    const jobState = {
      id: '507f1f77bcf86cd799439666',
      title: 'Three Paragraph Short',
      videoFormat: 'short',
      videoMode: 'face-free-scenes',
      durationSeconds: 60,
      status: 'script-ready',
      approved: false,
      supportingVisualCandidates: [],
      visualTimeline: [],
      scenes: [
        { order: 1, heading: 'P1', narration: 'One.', status: 'pending', sceneMode: 'face-free', audioKey: '', audioUrl: '', audioDurationSec: 0, audioApproved: false, scriptApproved: true },
        { order: 2, heading: 'P2', narration: 'Two.', status: 'pending', sceneMode: 'face-free', audioKey: '', audioUrl: '', audioDurationSec: 0, audioApproved: false, scriptApproved: true },
        { order: 3, heading: 'P3', narration: 'Three.', status: 'pending', sceneMode: 'face-free', audioKey: '', audioUrl: '', audioDurationSec: 0, audioApproved: false, scriptApproved: true },
      ],
    }

    const calledActions = []
    let fullAttempts = 0
    globalThis.fetch = async (url, init = {}) => {
      const u = String(url)
      if (u.includes('/api/admin/blog/videos')) {
        const body = init.body ? JSON.parse(init.body) : {}
        calledActions.push(body.action)
        if (body.action === 'list') return new Response(JSON.stringify({ ok: true, jobs: [jobState], syncLabsQuota: null }), { status: 200 })
        if (body.action === 'vlog-settings') return new Response(JSON.stringify({ ok: true, avatar: null }), { status: 200 })
        if (body.action === 'youtube-status') return new Response(JSON.stringify({ ok: true, connection: { connected: false, verified: false } }), { status: 200 })
        if (body.action === 'generate-full-audio') {
          fullAttempts += 1
          if (fullAttempts === 1) {
            return new Response(JSON.stringify({ ok: false, reason: 'tts_timeout', message: 'Mock timeout on full narration' }), { status: 502 })
          }
          jobState.combinedAudioKey = 'aheadterra/video/public/full.wav'
          jobState.combinedAudioUrl = 'https://media.aheadterra.com/aheadterra/video/public/full.wav'
          jobState.combinedAudioDurationSec = 60
          return new Response(JSON.stringify({
            ok: true,
            ttsCallCount: 1,
            paragraphCount: 3,
            combinedAudioKey: jobState.combinedAudioKey,
            combinedAudioUrl: jobState.combinedAudioUrl,
            combinedAudioDurationSec: 60,
            job: { ...jobState, scenes: [...jobState.scenes] },
          }), { status: 200 })
        }
      }
      if (u.includes('/api/admin/blog/voices')) return new Response(JSON.stringify({ ok: true, providers: [] }), { status: 200 })
      return new Response(JSON.stringify({ docs: [] }), { status: 200 })
    }

    let root
    await act(async () => {
      root = createRoot(container)
      root.render(React.createElement(BlogVideoManager, { post: null, posts: [], onClose: () => {} }))
    })
    await act(async () => { await new Promise((r) => setTimeout(r, 20)) })

    const selectJobBtn = findDomNodes(container, (n) => n.tagName === 'BUTTON' && n.textContent.includes('Three Paragraph Short'))[0]
    assert.ok(selectJobBtn)
    await act(async () => {
      const k = Object.keys(selectJobBtn).find((key) => key.startsWith('__reactProps$'))
      selectJobBtn[k].onClick()
      await new Promise((r) => setTimeout(r, 20))
    })

    // No repeated per-scene Generate Audio buttons
    assert.equal(findDomNodes(container, (n) => n.tagName === 'BUTTON' && /^(Generate|Regenerate) Audio$/.test(n.textContent.trim())).length, 0)
    const bulkBtn = findDomNodes(container, (n) => n.tagName === 'BUTTON' && n.textContent.trim() === 'Generate All Audio')[0]
    assert.ok(bulkBtn)

    // Same-tick double click -> only ONE generate-full-audio call, NEVER per-scene generate-scene-audio
    await act(async () => {
      const k = Object.keys(bulkBtn).find((key) => key.startsWith('__reactProps$'))
      await Promise.all([bulkBtn[k].onClick(), bulkBtn[k].onClick()])
      await new Promise((r) => setTimeout(r, 20))
    })
    assert.equal(calledActions.filter((a) => a === 'generate-full-audio').length, 1, 'Double click must only trigger one generate-full-audio call')
    assert.equal(calledActions.includes('generate-scene-audio'), false, 'Must NEVER call per-scene generate-scene-audio')
    assert.match(container.textContent, /Mock timeout on full narration/)

    // Retry -> succeeds with single combined audio preview + 60.0s duration + all 7 global controls
    const retryBtn = findDomNodes(container, (n) => n.tagName === 'BUTTON' && n.textContent.trim() === 'Retry Full Audio')[0]
    assert.ok(retryBtn)
    await act(async () => {
      const k = Object.keys(retryBtn).find((key) => key.startsWith('__reactProps$'))
      await retryBtn[k].onClick()
      await new Promise((r) => setTimeout(r, 20))
    })

    assert.equal(calledActions.filter((a) => a === 'generate-full-audio').length, 2)
    assert.equal(calledActions.includes('generate-scene-audio'), false)
    assert.ok(findDomNodes(container, (n) => n.attributes?.['aria-label'] === 'Combined 3-scene audio preview')[0])
    assert.match(container.textContent, /60\.0s/)

    const bulkPanel = findDomNodes(container, (n) => n.attributes?.['aria-label'] === '3-Scene Bulk Actions')[0]
    assert.ok(bulkPanel)
    for (const label of ['All Scripts Approved', 'All Audio Generated', 'Approve All Audio', 'Find/Generate All Visuals', 'Generate 3 Fresh 9:16 Images (1 per Scene)', 'Approve All Images', 'Render Complete Video']) {
      assert.ok(findDomNodes(bulkPanel, (n) => n.tagName === 'BUTTON' && n.textContent.includes(label))[0], `Expected global control: ${label}`)
    }
    assert.equal(findDomNodes(container, (n) => n.tagName === 'BUTTON' && n.textContent.trim() === 'Generate 3 Fresh 9:16 Candidates').length, 0)

    const mgrSource = fs.readFileSync(path.join(blogDir, 'BlogVideoManager.jsx'), 'utf8')
    assert.match(mgrSource, /const hasCombinedAudio = Boolean\(current\.combinedAudioUrl && Number\(current\.combinedAudioDurationSec \|\| 0\) > 0\)\s*if \(!hasCombinedAudio\) \{/, 'runSceneQueue must skip per-scene TTS approval and render-scene loop when combinedAudioUrl is active')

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

test('Mithun 2027 job hides cross-zodiac Vrishabh/Mesh/Mars media options and renders all 7 global bulk controls without per-scene candidate buttons', async () => {
  const { transformSync } = require('next/dist/build/swc')
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'aheadterra-mithun-dom-'))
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

    const rewriteImports = (code) => code
      .replace(/(['"])react\1/g, JSON.stringify(reactUrl))
      .replace(/(['"])react\/jsx-runtime\1/g, JSON.stringify(jsxRuntimeUrl))
      .replace(/(['"])\.\.\/\.\.\/\.\.\/lib\/(cmsEndpoints|mediaUpload|blogVideoSceneTts|blogVoiceStudioState|publishTargets)\1/g, (_m, _q, name) => JSON.stringify(pathToFileURL(path.join(libDir, `${name}.js`)).href))
      .replace(/(['"])\.\/BlogVoiceStudio\1/g, JSON.stringify('./BlogVoiceStudio.mjs'))
      .replace(/(['"])\.\/AiVideoWriterModal\1/g, JSON.stringify('./AiVideoWriterModal.mjs'))
      .replace(/(['"])\.\/UnifiedSeoModal\1/g, JSON.stringify('./UnifiedSeoModal.mjs'))
      .replace(/(['"])\.\/PersonalBrandingCtaPanel\1/g, JSON.stringify('./PersonalBrandingCtaPanel.mjs'))

    const managerTransformed = transformSync(fs.readFileSync(path.join(blogDir, 'BlogVideoManager.jsx'), 'utf8'), {
      filename: 'BlogVideoManager.jsx',
      jsc: { target: 'es2022', parser: { syntax: 'ecmascript', jsx: true }, transform: { react: { runtime: 'automatic' } } },
    })
    fs.writeFileSync(path.join(tmpDir, 'package.json'), '{"type":"module"}\n')
    fs.writeFileSync(path.join(tmpDir, 'BlogVoiceStudio.mjs'), 'export default function BlogVoiceStudio() { return null }\n')
    fs.writeFileSync(path.join(tmpDir, 'UnifiedSeoModal.mjs'), 'export default function UnifiedSeoModal() { return null }\n')
    fs.writeFileSync(path.join(tmpDir, 'PersonalBrandingCtaPanel.mjs'), 'export default function PersonalBrandingCtaPanel() { return null }\n')
    fs.writeFileSync(path.join(tmpDir, 'AiVideoWriterModal.mjs'), 'export default function AiVideoWriterModal() { return null }\n')
    fs.writeFileSync(outFile, rewriteImports(managerTransformed.code))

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
      confirm: () => true,
      alert() {},
      addEventListener() {},
      removeEventListener() {},
    }
    globalThis.localStorage = { getItem: () => 'mock-jwt', setItem() {}, removeItem() {} }
    globalThis.IS_REACT_ACT_ENVIRONMENT = true

    const React = (await import('react')).default
    const { createRoot } = await import('react-dom/client')
    const { act } = await import('react-dom/test-utils')
    const { default: BlogVideoManager } = await import(pathToFileURL(outFile).href)

    const mithunJob = {
      id: '6b3118bb7a65716f39537eae',
      title: 'Mithun Rashi 2027 Rashifal: Guru Aur Shani Ka Gochar',
      videoFormat: 'short',
      videoMode: 'face-free-scenes',
      durationSeconds: 180,
      status: 'script-ready',
      approved: false,
      supportingVisualCandidates: [],
      visualTimeline: [],
      scenes: [
        { order: 1, heading: 'Paragraph 1', narration: 'Mithun rashi ke liye Guru shubh hai.', overlayText: '', status: 'pending', sceneMode: 'face-free', visualMediaId: '', scriptApproved: true, audioApproved: false, visualApproved: false, visualCandidates: [] },
        { order: 2, heading: 'Paragraph 2', narration: 'Shani ka gochar samajhdari mangta hai.', overlayText: '', status: 'pending', sceneMode: 'face-free', visualMediaId: '', scriptApproved: false, audioApproved: false, visualApproved: false, visualCandidates: [] },
        { order: 3, heading: 'Paragraph 3', narration: '2027 mein pragati ke sanket hain.', overlayText: '', status: 'pending', sceneMode: 'face-free', visualMediaId: '', scriptApproved: false, audioApproved: false, visualApproved: false, visualCandidates: [] },
      ],
    }

    const mediaDocs = [
      { id: 'm-vrishabh', siteKey: 'blog-ai-scene', mimeType: 'image/png', altText: 'वृषभ राशि 2027: शनि और गुरु गोचर का प्रभाव candidate 1' },
      { id: 'm-mesh', siteKey: 'blog-ai-scene', mimeType: 'image/png', altText: 'मेष राशि 2027 की शुरुआत' },
      { id: 'm-mars', siteKey: 'blog-ai-scene', mimeType: 'image/png', altText: 'Mars planet in space' },
      { id: 'm-mithun', siteKey: 'blog-ai-scene', mimeType: 'image/png', altText: 'Mithun Rashi 2027 cosmic sky' },
      { id: 'm-neutral', siteKey: 'blog-ai-scene', mimeType: 'image/png', altText: 'Scene 1 cosmic light' },
    ]

    globalThis.fetch = async (url, init = {}) => {
      const u = String(url)
      if (u.includes('/api/admin/blog/videos')) {
        const body = init.body ? JSON.parse(init.body) : {}
        if (body.action === 'list') return new Response(JSON.stringify({ ok: true, jobs: [mithunJob], syncLabsQuota: null }), { status: 200 })
        if (body.action === 'vlog-settings') return new Response(JSON.stringify({ ok: true, avatar: null }), { status: 200 })
        if (body.action === 'youtube-status') return new Response(JSON.stringify({ ok: true, connection: { connected: false, verified: false } }), { status: 200 })
      }
      if (u.includes('/api/website-content/media')) return new Response(JSON.stringify({ docs: mediaDocs }), { status: 200 })
      if (u.includes('/api/admin/blog/voices')) return new Response(JSON.stringify({ ok: true, providers: [] }), { status: 200 })
      return new Response(JSON.stringify({ docs: [] }), { status: 200 })
    }

    let root
    await act(async () => {
      root = createRoot(container)
      root.render(React.createElement(BlogVideoManager, { post: null, posts: [], onClose: () => {} }))
    })
    await act(async () => { await new Promise((r) => setTimeout(r, 20)) })

    const selectJobBtn = findDomNodes(container, (n) => n.tagName === 'BUTTON' && n.textContent.includes('Mithun Rashi 2027'))[0]
    assert.ok(selectJobBtn)
    await act(async () => {
      const k = Object.keys(selectJobBtn).find((key) => key.startsWith('__reactProps$'))
      selectJobBtn[k].onClick()
      await new Promise((r) => setTimeout(r, 20))
    })

    const bulkPanel = findDomNodes(container, (n) => n.attributes?.['aria-label'] === '3-Scene Bulk Actions')[0]
    assert.ok(bulkPanel, 'Expected 3-Scene Bulk Actions panel on live Mithun 2027 job')
    assert.ok(findDomNodes(bulkPanel, (n) => n.tagName === 'BUTTON' && n.textContent.includes('Generate 3 Fresh 9:16 Images (1 per Scene)'))[0])
    assert.equal(findDomNodes(container, (n) => n.tagName === 'BUTTON' && n.textContent.trim() === 'Generate 3 Fresh 9:16 Candidates').length, 0)
    const mgrSrcCheck = fs.readFileSync(path.join(blogDir, 'BlogVideoManager.jsx'), 'utf8')
    assert.match(mgrSrcCheck, /generateCandidates:\s*false,/, '3-paragraph fresh image generation must request 1 image per scene')
    assert.doesNotMatch(mgrSrcCheck, /skipBakedOverlay:\s*true/, '3-paragraph images must composite exact English headline before approval')
    assert.match(mgrSrcCheck, /!isThreeParagraphJob\(active\)\s*&&\s*Array\.isArray\(scene\.visualCandidates\)/, '3-paragraph jobs must hide 3-candidate-per-scene gallery')
    assert.match(mgrSrcCheck, /!isThreeParagraphJob\(active\)\s*&&\s*scene\.visualMediaUrl/, '3-paragraph jobs must hide duplicate visual preview')

    const allOptions = findDomNodes(container, (n) => n.tagName === 'OPTION').map((o) => o.textContent)
    assert.equal(allOptions.some((t) => t.includes('वृषभ राशि')), false, 'Must exclude Vrishabh media from Mithun job')
    assert.equal(allOptions.some((t) => t.includes('मेष राशि')), false, 'Must exclude Mesh media from Mithun job')
    assert.equal(allOptions.some((t) => t.includes('Mars planet in space')), false, 'Must exclude Mars media from Mithun job')
    assert.equal(allOptions.some((t) => t.includes('Mithun Rashi 2027 cosmic sky')), true, 'Must keep matching Mithun media')
    assert.equal(allOptions.some((t) => t.includes('Scene 1 cosmic light')), true, 'Must keep neutral media')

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

test('AiVideoWriterModal Gemini Hinglish voice dropdown falls back to Hindi voices when no Hinglish voices exist', async () => {
  const { transformSync } = require('next/dist/build/swc')
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'aheadterra-hinglish-voice-dom-'))
  const outFile = path.join(tmpDir, 'AiVideoWriterModal.mjs')
  const prevDoc = globalThis.document
  const prevWin = globalThis.window
  const prevEl = globalThis.Element
  const prevHtmlEl = globalThis.HTMLElement
  const prevActEnv = globalThis.IS_REACT_ACT_ENVIRONMENT
  const prevNavigatorDesc = Object.getOwnPropertyDescriptor(globalThis, 'navigator')

  try {
    const reactUrl = pathToFileURL(require.resolve('react')).href
    const jsxRuntimeUrl = pathToFileURL(require.resolve('react/jsx-runtime')).href
    const writerPath = new URL('../app/admin/blog/AiVideoWriterModal.jsx', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')
    const libDir = path.resolve(path.dirname(writerPath), '../../../lib')

    const transformed = transformSync(fs.readFileSync(writerPath, 'utf8'), {
      filename: 'AiVideoWriterModal.jsx',
      jsc: { target: 'es2022', parser: { syntax: 'ecmascript', jsx: true }, transform: { react: { runtime: 'automatic' } } },
    })
    const code = transformed.code
      .replace(/(['"])react\1/g, JSON.stringify(reactUrl))
      .replace(/(['"])react\/jsx-runtime\1/g, JSON.stringify(jsxRuntimeUrl))
      .replace(/(['"])\.\.\/\.\.\/\.\.\/lib\/(blogVoiceStudioState|publishTargets)\1/g, (_m, _q, name) => JSON.stringify(pathToFileURL(path.join(libDir, `${name}.js`)).href))

    fs.writeFileSync(path.join(tmpDir, 'package.json'), '{"type":"module"}\n')
    fs.writeFileSync(outFile, code)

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
    globalThis.IS_REACT_ACT_ENVIRONMENT = true

    const React = (await import('react')).default
    const { createRoot } = await import('react-dom/client')
    const { act } = await import('react-dom/test-utils')
    const { default: AiVideoWriterModal } = await import(pathToFileURL(outFile).href)

    const voiceCatalog = {
      providers: [
        {
          id: 'gemini',
          displayName: 'Gemini TTS',
          configured: true,
          models: [{ id: 'gemini-3.8-flash-lite-tts', displayName: 'Gemini Flash Lite TTS' }],
          voices: [
            { provider: 'gemini', model: 'gemini-3.8-flash-lite-tts', voiceId: 'Achernar', displayName: 'Achernar', languageKind: 'hindi', gender: 'female' },
            { provider: 'gemini', model: 'gemini-3.8-flash-lite-tts', voiceId: 'Kore', displayName: 'Kore', languageKind: 'hindi', gender: 'female' },
            { provider: 'gemini', model: 'gemini-3.8-flash-lite-tts', voiceId: 'Puck', displayName: 'Puck', languageKind: 'english', gender: 'male' },
          ],
        },
      ],
    }

    let root
    await act(async () => {
      root = createRoot(container)
      root.render(React.createElement(AiVideoWriterModal, {
        writerKind: 'short',
        selectedPost: null,
        voiceCatalog,
        working: false,
        error: '',
        onClose: () => {},
        onSubmit: () => {},
      }))
    })

    const langSelect = findDomNodes(container, (n) => n.tagName === 'SELECT' && n.attributes?.['aria-label'] === 'Writer language')[0]
    assert.ok(langSelect, 'Expected Writer language select')
    const langValues = findDomNodes(langSelect, (n) => n.tagName === 'OPTION').map((o) => o.attributes?.value)
    assert.deepEqual(langValues, ['hindi', 'english', 'hinglish'])

    const initialBtn = findDomNodes(container, (n) => n.tagName === 'BUTTON' && n.textContent.includes('Script'))[0]
    assert.equal(initialBtn?.textContent?.trim(), 'Generate Hindi Script')

    await act(async () => {
      const k = Object.keys(langSelect).find((key) => key.startsWith('__reactProps$'))
      langSelect[k].onChange({ target: { value: 'english' } })
    })
    assert.equal(findDomNodes(container, (n) => n.tagName === 'BUTTON' && n.textContent.includes('Script'))[0]?.textContent?.trim(), 'Generate English Script')

    await act(async () => {
      const k = Object.keys(langSelect).find((key) => key.startsWith('__reactProps$'))
      langSelect[k].onChange({ target: { value: 'hinglish' } })
    })
    assert.equal(findDomNodes(container, (n) => n.tagName === 'BUTTON' && n.textContent.includes('Script'))[0]?.textContent?.trim(), 'Generate Hinglish Script')

    const voiceSelect = findDomNodes(container, (n) => n.tagName === 'SELECT' && n.attributes?.['aria-label'] === 'Writer TTS Voice')[0]
    assert.ok(voiceSelect, 'Expected Writer TTS Voice select')
    const voiceValues = findDomNodes(voiceSelect, (n) => n.tagName === 'OPTION').map((o) => o.attributes?.value)
    assert.deepEqual(voiceValues, ['Achernar', 'Kore'], 'Hinglish on Gemini must fall back to Hindi voices at render-time')
    const voicePropsKey = Object.keys(voiceSelect).find((key) => key.startsWith('__reactProps$'))
    assert.equal(voiceSelect[voicePropsKey]?.value, 'Achernar')

    await act(async () => { root.unmount() })
  } finally {
    globalThis.document = prevDoc
    globalThis.window = prevWin
    globalThis.Element = prevEl
    globalThis.HTMLElement = prevHtmlEl
    globalThis.IS_REACT_ACT_ENVIRONMENT = prevActEnv
    if (!prevNavigatorDesc) delete globalThis.navigator
    fs.rmSync(tmpDir, { recursive: true, force: true })
  }
})

test('internal ai-blog proxy forwards Gemini finishReason (MAX_TOKENS -> length) and sets thinkingBudget=0 for gemini-2.5-flash', () => {
  const routeSrc = fs.readFileSync(
    new URL('../app/api/internal/ai-blog/route.js', import.meta.url),
    'utf8',
  )
  assert.match(routeSrc, /thinkingConfig:\s*\{\s*thinkingBudget:\s*0\s*\}/)
  assert.match(routeSrc, /modelName\.includes\('gemini-2\.5-flash'\)/)
  assert.match(routeSrc, /rawFinishReason === 'MAX_TOKENS'\s*\?\s*'length'/)
  assert.match(routeSrc, /finish_reason:\s*finishReason/)
})

test('BlogVideoManager runSceneQueue calls ensure-seo-metadata before rendering and halts on failure', () => {
  const mgrSrc = fs.readFileSync(
    new URL('../app/admin/blog/BlogVideoManager.jsx', import.meta.url),
    'utf8',
  )
  const queueSrc = mgrSrc.slice(mgrSrc.indexOf('const runSceneQueue ='))
  const ensureIdx = queueSrc.indexOf("action: 'ensure-seo-metadata'")
  const renderIdx = queueSrc.indexOf("action: 'render-scene'")
  assert.ok(ensureIdx > 0, 'Expected ensure-seo-metadata pre-check in runSceneQueue')
  assert.ok(renderIdx > ensureIdx, 'ensure-seo-metadata must run BEFORE render-scene')
  assert.match(queueSrc, /if \(!seoResult\?\.ok\)\s*\{\s*setQueueState\('idle'\)/)
})

test('BlogVideoManager generateOpeningHookWithMedia chains hook creation, FLUX visual, and approval-safe TTS audio on Scene 1', () => {
  const mgrSrc = fs.readFileSync(
    new URL('../app/admin/blog/BlogVideoManager.jsx', import.meta.url),
    'utf8',
  )
  const start = mgrSrc.indexOf('const generateOpeningHookWithMedia =')
  assert.ok(start > 0, 'Expected generateOpeningHookWithMedia handler')
  const body = mgrSrc.slice(start, start + 2200)
  const hookIdx = body.indexOf("action: 'generate-opening-hook'")
  const imgIdx = body.indexOf("action: 'generate-scene-images'")
  const approvalIdx = body.indexOf('needsSceneTtsApproval(latestJob, 0)')
  const ttsIdx = body.indexOf('await generateSceneAudio(0)')
  assert.ok(hookIdx > 0 && imgIdx > hookIdx && approvalIdx > imgIdx && ttsIdx > approvalIdx)
  assert.match(body, /requestSceneTtsApproval\(0,\s*'generate-scene-audio'\)/)
  assert.match(body, /sceneIndex:\s*0/)
  assert.match(body, /customPrompt:\s*hookPrompt/)
  assert.match(mgrSrc, /Approved video is locked\. Create a new video job to add or change the 3s Opening Hook\./)
  assert.match(mgrSrc, /A finalized preview already exists\. Create a new video job to add or change the 3s Opening Hook\./)
  assert.match(mgrSrc, /disabledReason\('generate-opening-hook'\)/)
})

test('3-paragraph Short per-scene Image Editor renders editable prompt, Update Image, Reset Description, blocks double-clicks, keeps previous image on error, and updates only selected scene', async () => {
  const { transformSync } = require('next/dist/build/swc')
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'aheadterra-scene-img-editor-'))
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

    const rewriteImports = (code) => code
      .replace(/(['"])react\1/g, JSON.stringify(reactUrl))
      .replace(/(['"])react\/jsx-runtime\1/g, JSON.stringify(jsxRuntimeUrl))
      .replace(/(['"])\.\.\/\.\.\/\.\.\/lib\/(cmsEndpoints|mediaUpload|blogVideoSceneTts|blogVoiceStudioState|publishTargets)\1/g, (_m, _q, name) => JSON.stringify(pathToFileURL(path.join(libDir, `${name}.js`)).href))
      .replace(/(['"])\.\/BlogVoiceStudio\1/g, JSON.stringify('./BlogVoiceStudio.mjs'))
      .replace(/(['"])\.\/AiVideoWriterModal\1/g, JSON.stringify('./AiVideoWriterModal.mjs'))
      .replace(/(['"])\.\/UnifiedSeoModal\1/g, JSON.stringify('./UnifiedSeoModal.mjs'))
      .replace(/(['"])\.\/PersonalBrandingCtaPanel\1/g, JSON.stringify('./PersonalBrandingCtaPanel.mjs'))

    const managerTransformed = transformSync(fs.readFileSync(path.join(blogDir, 'BlogVideoManager.jsx'), 'utf8'), {
      filename: 'BlogVideoManager.jsx',
      jsc: { target: 'es2022', parser: { syntax: 'ecmascript', jsx: true }, transform: { react: { runtime: 'automatic' } } },
    })
    fs.writeFileSync(path.join(tmpDir, 'package.json'), '{"type":"module"}\n')
    fs.writeFileSync(path.join(tmpDir, 'BlogVoiceStudio.mjs'), 'export default function BlogVoiceStudio() { return null }\n')
    fs.writeFileSync(path.join(tmpDir, 'UnifiedSeoModal.mjs'), 'export default function UnifiedSeoModal() { return null }\n')
    fs.writeFileSync(path.join(tmpDir, 'PersonalBrandingCtaPanel.mjs'), 'export default function PersonalBrandingCtaPanel() { return null }\n')
    fs.writeFileSync(path.join(tmpDir, 'AiVideoWriterModal.mjs'), 'export default function AiVideoWriterModal() { return null }\n')
    fs.writeFileSync(outFile, rewriteImports(managerTransformed.code))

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
      confirm: () => true,
      alert() {},
      addEventListener() {},
      removeEventListener() {},
    }
    globalThis.localStorage = { getItem: () => 'mock-jwt', setItem() {}, removeItem() {} }
    globalThis.IS_REACT_ACT_ENVIRONMENT = true

    const React = (await import('react')).default
    const { createRoot } = await import('react-dom/client')
    const { act } = await import('react-dom/test-utils')
    const { default: BlogVideoManager } = await import(pathToFileURL(outFile).href)

    const jobState = {
      id: '507f1f77bcf86cd799439888',
      title: 'Kark Rashi 3-Scene Short',
      postId: 'post-same',
      videoFormat: 'short',
      videoMode: 'face-free-scenes',
      durationSeconds: 60,
      status: 'script-ready',
      approved: false,
      visualTimelineApproved: true,
      scenes: [
        { order: 1, heading: 'P1', narration: 'Aaj (Kark Rashi) ka din hai.', overlayText: 'Kark Rashi', visualPrompt: 'Original prompt one', visualMediaId: 'm1', visualMediaUrl: 'https://media.test/orig-1.jpg', visualApproved: true, status: 'pending', sceneMode: 'face-free' },
        { order: 2, heading: 'P2', narration: 'Aaj (Career Growth) milegi.', overlayText: 'Career Growth', visualPrompt: 'Original prompt two', visualMediaId: 'm2', visualMediaUrl: 'https://media.test/orig-2.jpg', visualApproved: true, status: 'pending', sceneMode: 'face-free' },
        { order: 3, heading: 'P3', narration: 'Aaj (Family Peace) rahegi.', overlayText: 'Family Peace', visualPrompt: 'Original prompt three', visualMediaId: 'm3', visualMediaUrl: 'https://media.test/orig-3.jpg', visualApproved: true, status: 'pending', sceneMode: 'face-free' },
      ],
    }
    const secondJob = {
      id: '507f1f77bcf86cd799439889',
      title: 'Second Same-Post Short',
      postId: 'post-same',
      videoFormat: 'short',
      videoMode: 'face-free-scenes',
      durationSeconds: 60,
      status: 'script-ready',
      approved: false,
      visualTimelineApproved: false,
      scenes: [
        { order: 1, heading: 'P1', narration: 'Dusra (Simha Rashi) scene.', overlayText: 'Simha Rashi', visualPrompt: 'Job two prompt one', visualMediaId: 'm2-1', visualMediaUrl: 'https://media.test/job2-1.jpg', visualApproved: false, status: 'pending', sceneMode: 'face-free' },
        { order: 2, heading: 'P2', narration: 'Dusra scene two.', overlayText: '', visualPrompt: 'Job two prompt two', visualMediaId: 'm2-2', visualMediaUrl: 'https://media.test/job2-2.jpg', visualApproved: false, status: 'pending', sceneMode: 'face-free' },
        { order: 3, heading: 'P3', narration: 'Dusra scene three.', overlayText: '', visualPrompt: 'Job two prompt three', visualMediaId: 'm2-3', visualMediaUrl: 'https://media.test/job2-3.jpg', visualApproved: false, status: 'pending', sceneMode: 'face-free' },
      ],
    }

    const updateRequests = []
    let failNext = true
    globalThis.fetch = async (url, init = {}) => {
      const u = String(url)
      if (u.includes('/api/admin/blog/videos')) {
        const body = init.body ? JSON.parse(init.body) : {}
        if (body.action === 'list') return new Response(JSON.stringify({ ok: true, jobs: [jobState, secondJob], syncLabsQuota: null }), { status: 200 })
        if (body.action === 'vlog-settings') return new Response(JSON.stringify({ ok: true, avatar: null }), { status: 200 })
        if (body.action === 'youtube-status') return new Response(JSON.stringify({ ok: true, connection: { connected: false, verified: false } }), { status: 200 })
        if (body.action === 'generate-scene-images') {
          updateRequests.push(body)
          if (failNext) {
            return new Response(JSON.stringify({
              ok: true,
              generatedCount: 0,
              sceneErrors: [{ sceneIndex: body.sceneIndex, reason: 'invalid_scene_aspect_ratio', message: 'Must be 9:16 portrait' }],
              job: jobState,
            }), { status: 200 })
          }
          const nextScenes = jobState.scenes.map((sc, idx) => (idx === body.sceneIndex
            ? { ...sc, visualPrompt: body.customPrompt, visualMediaId: 'm1-new', visualMediaUrl: 'https://media.test/new-1.jpg', visualApproved: false }
            : sc))
          jobState.scenes = nextScenes
          jobState.visualTimelineApproved = false
          return new Response(JSON.stringify({
            ok: true,
            generatedCount: 1,
            sceneErrors: [],
            sceneDiagnostics: [{ sceneIndex: body.sceneIndex, overlayText: 'Kark Rashi', overlayMode: 'composited-thumbnail' }],
            job: { ...jobState, scenes: nextScenes },
          }), { status: 200 })
        }
      }
      if (u.includes('/api/admin/blog/voices')) return new Response(JSON.stringify({ ok: true, providers: [] }), { status: 200 })
      return new Response(JSON.stringify({ docs: [] }), { status: 200 })
    }

    let root
    await act(async () => {
      root = createRoot(container)
      root.render(React.createElement(BlogVideoManager, { post: null, posts: [], onClose: () => {} }))
    })
    await act(async () => { await new Promise((r) => setTimeout(r, 20)) })

    const selectJobBtn = findDomNodes(container, (n) => n.tagName === 'BUTTON' && n.textContent.includes('Kark Rashi 3-Scene Short'))[0]
    assert.ok(selectJobBtn)
    await act(async () => {
      const k = Object.keys(selectJobBtn).find((key) => key.startsWith('__reactProps$'))
      selectJobBtn[k].onClick()
      await new Promise((r) => setTimeout(r, 20))
    })

    const editor1 = findDomNodes(container, (n) => n.attributes?.['aria-label'] === 'Scene 1 Image Editor')[0]
    assert.ok(editor1, 'Expected Scene 1 Image Editor')
    const textarea1 = findDomNodes(editor1, (n) => n.tagName === 'TEXTAREA')[0]
    const tk1 = Object.keys(textarea1).find((key) => key.startsWith('__reactProps$'))
    assert.equal(textarea1[tk1].value, 'Original prompt one')

    // Edit prompt -> Reset Description restores original
    await act(async () => { textarea1[tk1].onChange({ target: { value: 'Temporary edit' } }) })
    assert.equal(findDomNodes(editor1, (n) => n.tagName === 'TEXTAREA')[0][tk1].value, 'Temporary edit')
    const resetBtn = findDomNodes(editor1, (n) => n.tagName === 'BUTTON' && n.textContent.trim() === 'Reset Description')[0]
    await act(async () => {
      const rk = Object.keys(resetBtn).find((key) => key.startsWith('__reactProps$'))
      resetBtn[rk].onClick()
    })
    assert.equal(findDomNodes(editor1, (n) => n.tagName === 'TEXTAREA')[0][tk1].value, 'Original prompt one')

    // Edit prompt -> same-tick double click sends ONE request; failure keeps previous image
    await act(async () => { textarea1[tk1].onChange({ target: { value: 'New golden coastal prompt' } }) })
    const updateBtn = findDomNodes(editor1, (n) => n.tagName === 'BUTTON' && n.textContent.trim() === 'Update Image')[0]
    await act(async () => {
      const uk = Object.keys(updateBtn).find((key) => key.startsWith('__reactProps$'))
      await Promise.all([updateBtn[uk].onClick(), updateBtn[uk].onClick()])
    })
    assert.equal(updateRequests.length, 1, 'Synchronous lock must prevent duplicate clicks')
    assert.equal(updateRequests[0].sceneIndex, 0)
    assert.equal(updateRequests[0].customPrompt, 'New golden coastal prompt')
    assert.match(editor1.textContent, /Must be 9:16 portrait/)
    const imgAfterFail = findDomNodes(editor1, (n) => n.tagName === 'IMG')[0]
    assert.equal(imgAfterFail.attributes?.src, 'https://media.test/orig-1.jpg', 'Previous image must stay visible on failure')

    // Retry succeeds -> updates Scene 1 image & prompt, keeps Scene 2 & 3 untouched
    failNext = false
    const updateBtn2 = findDomNodes(editor1, (n) => n.tagName === 'BUTTON' && n.textContent.trim() === 'Update Image')[0]
    await act(async () => {
      const uk2 = Object.keys(updateBtn2).find((key) => key.startsWith('__reactProps$'))
      await updateBtn2[uk2].onClick()
    })
    assert.equal(updateRequests.length, 2)
    assert.match(editor1.textContent, /updated \(576×1024\)/i)
    assert.equal(findDomNodes(editor1, (n) => n.tagName === 'IMG')[0].attributes?.src, 'https://media.test/new-1.jpg')
    const editor2 = findDomNodes(container, (n) => n.attributes?.['aria-label'] === 'Scene 2 Image Editor')[0]
    assert.equal(findDomNodes(editor2, (n) => n.tagName === 'IMG')[0].attributes?.src, 'https://media.test/orig-2.jpg')

    // Unsaved draft and success message reset when switching to another job under the same blog post
    const job1Textarea = findDomNodes(editor1, (n) => n.tagName === 'TEXTAREA')[0]
    const jt1 = Object.keys(job1Textarea).find((key) => key.startsWith('__reactProps$'))
    await act(async () => { job1Textarea[jt1].onChange({ target: { value: 'Unsaved job one draft' } }) })
    const historyContainer = findDomNodes(container, (n) => n.attributes?.class === 'blog-video-history')[0]
    const historyButtons = findDomNodes(historyContainer, (n) => n.tagName === 'BUTTON')
    const selectJob2Btn = historyButtons[1]
    assert.ok(selectJob2Btn, 'Expected second job button in same-post history list')
    await act(async () => {
      const sk2 = Object.keys(selectJob2Btn).find((key) => key.startsWith('__reactProps$'))
      selectJob2Btn[sk2].onClick()
      await new Promise((r) => setTimeout(r, 20))
    })
    const job2Editor1 = findDomNodes(container, (n) => n.attributes?.['aria-label'] === 'Scene 1 Image Editor')[0]
    const job2Textarea = findDomNodes(job2Editor1, (n) => n.tagName === 'TEXTAREA')[0]
    const jt2 = Object.keys(job2Textarea).find((key) => key.startsWith('__reactProps$'))
    assert.equal(job2Textarea[jt2].value, 'Job two prompt one', 'Switching jobs under the same post must clear previous prompt draft')
    assert.doesNotMatch(job2Editor1.textContent, /updated \(576×1024\)/i, 'Switching jobs must clear previous status message')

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

test('BlogVideoManager YouTube upload settings default to Public, confirm Public visibility, and link to YouTube Studio for Related Video', () => {
  const managerPath = new URL('../app/admin/blog/BlogVideoManager.jsx', import.meta.url)
  const src = fs.readFileSync(managerPath, 'utf8')
  assert.match(src, /useState\('public'\)/)
  assert.match(src, /This video will become PUBLIC immediately after upload\./)
  assert.match(src, /action:\s*'youtube-playlists'/)
  assert.match(src, /madeForKids:\s*Boolean\(youtubeMadeForKids\)/)
  assert.match(src, /alteredContent:\s*Boolean\(youtubeAlteredContent\)/)
  assert.match(src, /playlistId:\s*String\(youtubePlaylistId/)
  assert.match(src, /Open YouTube Studio → Details → Related video/)
  assert.match(src, /aheadterra_youtube_upload_prefs_v1/)
  assert.match(src, /full-face-lipsync/)
})

test('public blog page prefers privacy-enhanced YouTube embed and keeps R2 MP4 fallback for older posts', () => {
  const pagePath = new URL('../app/blog/[slug]/page.js', import.meta.url)
  const src = fs.readFileSync(pagePath, 'utf8')
  assert.match(src, /https:\/\/www\.youtube-nocookie\.com\/embed\//)
  assert.match(src, /safeYouTubeId\s*\?/)
  assert.match(src, /<source src=\{video\.url\} type="video\/mp4" \/>/)
})

test('primary thumbnail controls stay enabled on approved jobs and disable only during uploading/rendering', () => {
  const src = fs.readFileSync(new URL('../app/admin/blog/BlogVideoManager.jsx', import.meta.url), 'utf8')
  const sectionStart = src.indexOf('aria-label="Primary thumbnail and supporting images"')
  assert.ok(sectionStart > 0)
  const section = src.slice(sectionStart, sectionStart + 7500)
  assert.match(section, /\['uploading', 'rendering'\]\.includes\(active\.status\)/)
  assert.doesNotMatch(section, /Generate 3 Candidates/)
  assert.match(section, /Generate Thumbnail/)
  assert.match(section, /Primary thumbnail visual prompt/)
  assert.match(section, /Apply Headline/)
  assert.match(section, /Approve Thumbnail/)

  const fnStart = src.indexOf('const generatePrimaryThumbnails =')
  assert.ok(fnStart > 0)
  const fnBody = src.slice(fnStart, fnStart + 4000)
  assert.match(fnBody, /\['uploading', 'rendering'\]\.includes\(job\.status\)/)
  assert.doesNotMatch(fnBody, /!jobId \|\| job\.approved/)
  assert.match(fnBody, /action:\s*'generate-primary-thumbnail'/)
  assert.match(fnBody, /delete next\[jobId\]/)
  assert.match(src, /\.blog-video-single-thumbnail-preview img\{[^}]*aspect-ratio:9\/16/)
  assert.match(src, /\.blog-video-single-thumbnail-editor\.is-long \.blog-video-single-thumbnail-preview img\{aspect-ratio:16\/9\}/)
  assert.match(src, /function buildDefaultThumbnailPrompt\(job\)/)
  assert.match(src, /buildDefaultThumbnailPrompt\(active\)/)
  assert.match(src, /Key themes:/)
})

test('stale primary thumbnail lock recovery button requires eligibility and confirmation without auto-calling Cloudflare', () => {
  const src = fs.readFileSync(new URL('../app/admin/blog/BlogVideoManager.jsx', import.meta.url), 'utf8')
  assert.match(src, /const releaseStaleThumbnailLock = async \(\) =>/)
  assert.match(src, /action:\s*'release-stale-primary-thumbnail-lock'/)
  assert.match(src, /confirmReleaseStaleLock:\s*true/)
  assert.match(src, /primaryThumbnailRequestState\.status === 'error' && primaryThumbnailRequestState\.lockRecovery\?\.eligible/)
  assert.match(src, /Clear Stale Thumbnail Lock/)
  const fnStart = src.indexOf('const releaseStaleThumbnailLock =')
  const fnBody = src.slice(fnStart, fnStart + 1800)
  assert.doesNotMatch(fnBody, /generatePrimaryThumbnails\(/)
  assert.match(fnBody, /No Cloudflare request will be sent/)
})

test('generatePrimaryThumbnails reuses the original cloudflareRequestId on retry for the same unfinished operation', () => {
  const src = fs.readFileSync(new URL('../app/admin/blog/BlogVideoManager.jsx', import.meta.url), 'utf8')
  assert.match(src, /pendingPrimaryThumbnailRequestIdsRef\s*=\s*useRef\(\{\}\)/)
  const fnStart = src.indexOf('const generatePrimaryThumbnails =')
  const fnBody = src.slice(fnStart, fnStart + 4800)
  assert.match(fnBody, /existingPending\?\.signature === requestSignature && existingPending\?\.requestId/)
  assert.match(fnBody, /pendingPrimaryThumbnailRequestIdsRef\.current\[jobId\]\s*=\s*\{/)
  assert.match(fnBody, /delete pendingPrimaryThumbnailRequestIdsRef\.current\[jobId\]/)
  const catchIdx = fnBody.indexOf('catch (requestError)')
  assert.ok(catchIdx > 0)
  assert.doesNotMatch(fnBody.slice(catchIdx), /delete pendingPrimaryThumbnailRequestIdsRef\.current\[jobId\]/)
})

test('AiVideoWriterModal exposes WhatsApp Contact Branding checkbox inheriting sidebar default and forwarding ON/OFF to runAiVideoWriter', () => {
  const modalSrc = fs.readFileSync(new URL('../app/admin/blog/AiVideoWriterModal.jsx', import.meta.url), 'utf8')
  const managerSrc = fs.readFileSync(new URL('../app/admin/blog/BlogVideoManager.jsx', import.meta.url), 'utf8')
  assert.match(modalSrc, /initialShowContactBranding = true/)
  assert.match(modalSrc, /const \[showContactBranding, setShowContactBranding\] = useState\(Boolean\(initialShowContactBranding\)\)/)
  assert.match(modalSrc, /Show WhatsApp Contact Branding \(\+91 93362 54564\)/)
  assert.match(modalSrc, /showContactBranding: Boolean\(showContactBranding\)/)
  const checkboxIdx = modalSrc.indexOf('Show WhatsApp Contact Branding (+91 93362 54564)')
  const generateIdx = modalSrc.indexOf('onClick={() => onGenerate({')
  assert.ok(checkboxIdx > 0 && generateIdx > checkboxIdx, 'Checkbox must appear above Generate button')
  assert.match(managerSrc, /initialShowContactBranding=\{showContactBranding\}/)
  assert.match(managerSrc, /const resolvedContactBranding = typeof writerContactBranding === 'boolean' \? writerContactBranding : showContactBranding/)
  assert.match(managerSrc, /showContactBranding: Boolean\(resolvedContactBranding\)/)
})

test('Publish Targets UI supports all 12 platforms, enforces Short/Long/duration rules, and wires all three writers', async () => {
  const {
    DEFAULT_PUBLISH_TARGETS,
    PUBLISH_TARGET_OPTIONS,
    evaluatePublishTarget,
    normalizePublishTargetsForFormat,
  } = await import('../lib/publishTargets.js')
  assert.equal(PUBLISH_TARGET_OPTIONS.length, 12)
  assert.deepEqual([...DEFAULT_PUBLISH_TARGETS], ['youtube', 'aheadterra-blog', 'download-mp4'])

  const byId = Object.fromEntries(PUBLISH_TARGET_OPTIONS.map((o) => [o.id, o]))
  // Short 60s allows Instagram Reels & WhatsApp Status (no warning)
  assert.equal(evaluatePublishTarget(byId['instagram-reels'], { videoFormat: 'short', durationSeconds: 60 }).supported, true)
  assert.equal(evaluatePublishTarget(byId['whatsapp-status'], { videoFormat: 'short', durationSeconds: 60 }).supported, true)
  // Short 120s warns on both Reels (>90s) and WhatsApp Status (>60s)
  assert.ok(evaluatePublishTarget(byId['instagram-reels'], { videoFormat: 'short', durationSeconds: 120 }).warning)
  assert.ok(evaluatePublishTarget(byId['whatsapp-status'], { videoFormat: 'short', durationSeconds: 120 }).warning)
  // Long 600s allows Instagram Reels (<= 900s, with 16:9 warning) and blocks WhatsApp Status & Threads (> 300s)
  const igLong600 = evaluatePublishTarget(byId['instagram-reels'], { videoFormat: 'long', durationSeconds: 600 })
  assert.equal(igLong600.supported, true)
  assert.match(igLong600.warning, /16:9|cropped|9:16/i)
  assert.equal(evaluatePublishTarget(byId['instagram-reels'], { videoFormat: 'long', durationSeconds: 901 }).status, 'Unsupported Format')
  assert.equal(evaluatePublishTarget(byId['whatsapp-status'], { videoFormat: 'long', durationSeconds: 600 }).status, 'Unsupported Format')
  assert.equal(evaluatePublishTarget(byId['threads'], { videoFormat: 'long', durationSeconds: 300 }).supported, true)
  assert.equal(evaluatePublishTarget(byId['threads'], { videoFormat: 'long', durationSeconds: 600 }).status, 'Unsupported Format')
  assert.equal(evaluatePublishTarget(byId.x, { videoFormat: 'long', durationSeconds: 600 }).supported, true)
  assert.equal(evaluatePublishTarget(byId.x, { videoFormat: 'long', durationSeconds: 1201 }).status, 'Unsupported Format')
  // Pinterest supports Long up to 900s (15m), blocks 1200s (20m)
  assert.equal(evaluatePublishTarget(byId['pinterest-video-pin'], { videoFormat: 'long', durationSeconds: 900 }).supported, true)
  assert.equal(evaluatePublishTarget(byId['pinterest-video-pin'], { videoFormat: 'long', durationSeconds: 1200 }).supported, false)
  // Normalization drops unsupported targets for Long 1200s
  assert.deepEqual(
    normalizePublishTargetsForFormat(
      ['youtube', 'aheadterra-blog', 'download-mp4', 'instagram-reels', 'whatsapp-status', 'pinterest-video-pin', 'facebook-page'],
      { videoFormat: 'long', durationSeconds: 1200 },
    ),
    ['youtube', 'aheadterra-blog', 'download-mp4', 'facebook-page'],
  )

  const modalSrc = fs.readFileSync(new URL('../app/admin/blog/AiVideoWriterModal.jsx', import.meta.url), 'utf8')
  const managerSrc = fs.readFileSync(new URL('../app/admin/blog/BlogVideoManager.jsx', import.meta.url), 'utf8')
  assert.match(modalSrc, /Where do you want to publish\?/)
  assert.match(modalSrc, /Specify other platform/)
  assert.match(managerSrc, /action: 'update-publish-targets'/)
  assert.match(managerSrc, /Open AI Vlog Writer/)
  assert.match(managerSrc, /Open AI Short Writer/)
  assert.match(managerSrc, /Open AI Long Writer/)
})

test('active job editor allows editing and saving otherPlatformLabel (maxLength 120) via update-publish-targets without changing other targets', () => {
  const managerSrc = fs.readFileSync(new URL('../app/admin/blog/BlogVideoManager.jsx', import.meta.url), 'utf8')
  assert.match(managerSrc, /const \[otherPlatformLabelDraft, setOtherPlatformLabelDraft\] = useState\(''\)/)
  assert.match(managerSrc, /setOtherPlatformLabelDraft\(String\(job\.otherPlatformLabel \|\| ''\)\)/)
  assert.match(managerSrc, /aria-label="Other platform label"/)
  assert.match(managerSrc, /maxLength=\{120\}/)
  assert.match(managerSrc, /perform\('Save other platform label', \{[\s\S]{0,220}action: 'update-publish-targets',[\s\S]{0,220}publishTargets: Array\.isArray\(active\.publishTargets\) \? active\.publishTargets : \[\],[\s\S]{0,220}otherPlatformLabel:/)
})

test('facebook-page publish target badge updates dynamically from connection state while keeping autoPublish false', async () => {
  const { PUBLISH_TARGET_OPTIONS, evaluatePublishTarget } = await import('../lib/publishTargets.js')
  const facebookOption = PUBLISH_TARGET_OPTIONS.find((item) => item.id === 'facebook-page')
  assert.ok(facebookOption)
  assert.equal(facebookOption.autoPublish, false)

  assert.equal(
    evaluatePublishTarget(facebookOption, { videoFormat: 'short', durationSeconds: 60 }).status,
    'Setup Required',
  )
  assert.equal(
    evaluatePublishTarget(facebookOption, {
      videoFormat: 'short',
      durationSeconds: 60,
      facebookConnection: { connected: false, verified: false, oauthConfigured: false },
    }).status,
    'Setup Required',
  )
  assert.equal(
    evaluatePublishTarget(facebookOption, {
      videoFormat: 'short',
      durationSeconds: 60,
      facebookConnection: { connected: false, verified: false, oauthConfigured: true },
    }).status,
    'Not Connected',
  )
  assert.equal(
    evaluatePublishTarget(facebookOption, {
      videoFormat: 'long',
      durationSeconds: 600,
      facebookConnection: { connected: true, verified: true, oauthConfigured: true },
    }).status,
    'Connected',
  )
  assert.equal(
    evaluatePublishTarget(facebookOption, {
      videoFormat: 'short',
      durationSeconds: 60,
      facebookConnection: { connected: true, verified: false, oauthConfigured: true },
    }).status,
    'Setup Required',
  )
})

test('instagram-reels publish target badge updates dynamically from verified IG connection and scopes while keeping autoPublish false', async () => {
  const { PUBLISH_TARGET_OPTIONS, evaluatePublishTarget } = await import('../lib/publishTargets.js')
  const igOption = PUBLISH_TARGET_OPTIONS.find((item) => item.id === 'instagram-reels')
  assert.ok(igOption)
  assert.equal(igOption.autoPublish, false)

  const connectedState = {
    connected: true,
    verified: true,
    instagramConnected: true,
    instagramAccountId: '17841402225175183',
    scopes: 'pages_show_list,pages_read_engagement,pages_manage_posts,business_management,instagram_basic,instagram_content_publish',
  }

  assert.equal(
    evaluatePublishTarget(igOption, { videoFormat: 'short', durationSeconds: 60, facebookConnection: connectedState }).status,
    'Connected',
  )
  assert.equal(
    evaluatePublishTarget(igOption, { videoFormat: 'long', durationSeconds: 600, facebookConnection: connectedState }).status,
    'Connected',
  )
  assert.equal(
    evaluatePublishTarget(igOption, { videoFormat: 'long', durationSeconds: 901, facebookConnection: connectedState }).status,
    'Unsupported Format',
  )
  assert.equal(
    evaluatePublishTarget(igOption, { videoFormat: 'short', durationSeconds: 60 }).status,
    'Setup Required',
  )
  assert.equal(
    evaluatePublishTarget(igOption, {
      videoFormat: 'short',
      durationSeconds: 60,
      facebookConnection: { ...connectedState, scopes: 'pages_show_list,instagram_basic' },
    }).status,
    'Setup Required',
  )
  assert.equal(
    evaluatePublishTarget(igOption, {
      videoFormat: 'short',
      durationSeconds: 60,
      facebookConnection: { ...connectedState, instagramAccountId: '' },
    }).status,
    'Setup Required',
  )
  assert.equal(
    evaluatePublishTarget(igOption, {
      videoFormat: 'short',
      durationSeconds: 60,
      facebookConnection: { ...connectedState, verified: false },
    }).status,
    'Setup Required',
  )
})

test('telegram-channel publish target badge updates dynamically from verified Telegram status while keeping autoPublish false', async () => {
  const { PUBLISH_TARGET_OPTIONS, evaluatePublishTarget } = await import('../lib/publishTargets.js')
  const tgOption = PUBLISH_TARGET_OPTIONS.find((item) => item.id === 'telegram-channel')
  assert.ok(tgOption)
  assert.equal(tgOption.autoPublish, false)

  const verifiedTg = {
    configured: true,
    connected: true,
    verified: true,
    canPostMessages: true,
  }

  assert.equal(
    evaluatePublishTarget(tgOption, { videoFormat: 'short', durationSeconds: 60, telegramConnection: verifiedTg }).status,
    'Connected',
  )
  assert.equal(
    evaluatePublishTarget(tgOption, { videoFormat: 'long', durationSeconds: 600, telegramConnection: verifiedTg }).status,
    'Connected',
  )
  assert.equal(
    evaluatePublishTarget(tgOption, { videoFormat: 'short', durationSeconds: 60 }).status,
    'Setup Required',
  )
  assert.equal(
    evaluatePublishTarget(tgOption, { videoFormat: 'short', durationSeconds: 60, telegramConnection: { ...verifiedTg, configured: false } }).status,
    'Setup Required',
  )
  assert.equal(
    evaluatePublishTarget(tgOption, { videoFormat: 'short', durationSeconds: 60, telegramConnection: { ...verifiedTg, connected: false } }).status,
    'Setup Required',
  )
  assert.equal(
    evaluatePublishTarget(tgOption, { videoFormat: 'short', durationSeconds: 60, telegramConnection: { ...verifiedTg, verified: false } }).status,
    'Setup Required',
  )
  assert.equal(
    evaluatePublishTarget(tgOption, { videoFormat: 'short', durationSeconds: 60, telegramConnection: { ...verifiedTg, canPostMessages: false } }).status,
    'Setup Required',
  )

  const managerSrc = fs.readFileSync(new URL('../app/admin/blog/BlogVideoManager.jsx', import.meta.url), 'utf8')
  const modalSrc = fs.readFileSync(new URL('../app/admin/blog/AiVideoWriterModal.jsx', import.meta.url), 'utf8')
  assert.match(managerSrc, /telegramConnection={telegramConnection}/)
  assert.match(modalSrc, /telegramConnection = null/)
  assert.match(modalSrc, /evaluatePublishTarget\(option, \{ videoFormat, durationSeconds, facebookConnection, telegramConnection, linkedinConnection, xConnection, threadsConnection \}\)/)
})

test('x publish target badge updates dynamically from verified X status while keeping autoPublish false and avoiding busy', async () => {
  const { PUBLISH_TARGET_OPTIONS, evaluatePublishTarget } = await import('../lib/publishTargets.js')
  const xOption = PUBLISH_TARGET_OPTIONS.find((item) => item.id === 'x')
  assert.ok(xOption)
  assert.equal(xOption.autoPublish, false)
  assert.equal(xOption.maxDurationSeconds, 1200)

  const verifiedX = {
    connected: true,
    verified: true,
    canPublish: true,
  }
  assert.equal(
    evaluatePublishTarget(xOption, { videoFormat: 'short', durationSeconds: 180, xConnection: verifiedX }).supported,
    true,
  )
  assert.equal(
    evaluatePublishTarget(xOption, { videoFormat: 'short', durationSeconds: 180, xConnection: verifiedX }).status,
    'Connected',
  )
  assert.equal(
    evaluatePublishTarget(xOption, { videoFormat: 'short', durationSeconds: 1201, xConnection: verifiedX }).supported,
    false,
  )
  assert.equal(
    evaluatePublishTarget(xOption, { videoFormat: 'short', durationSeconds: 60 }).status,
    'Setup Required',
  )
  assert.equal(
    evaluatePublishTarget(xOption, { videoFormat: 'short', durationSeconds: 60, xConnection: { ...verifiedX, canPublish: false } }).status,
    'Setup Required',
  )

  const proxySrc = fs.readFileSync(new URL('../app/api/admin/blog/x/route.js', import.meta.url), 'utf8')
  assert.match(proxySrc, /authorizeBlogAdmin/)
  assert.match(proxySrc, /invalid_origin/)
  assert.match(proxySrc, /no-store/)
  assert.doesNotMatch(proxySrc, /Access-Control-Allow-Origin.*?\*/)

  const managerSrc = fs.readFileSync(new URL('../app/admin/blog/BlogVideoManager.jsx', import.meta.url), 'utf8')
  const xStart = managerSrc.indexOf('<strong>X (Twitter)</strong>')
  assert.ok(xStart >= 0)
  const xCard = managerSrc.slice(xStart, managerSrc.indexOf('</section>', xStart))
  assert.doesNotMatch(xCard, /\bbusy\b/)
  assert.match(xCard, /Boolean\(working\)/)
  assert.match(xCard, /active\.outputDurationSec \|\| active\.combinedAudioDurationSec \|\| active\.durationSeconds \|\| 0/)
})

test('linkedin publish target badge updates dynamically from verified LinkedIn status while keeping autoPublish false', async () => {
  const { PUBLISH_TARGET_OPTIONS, evaluatePublishTarget } = await import('../lib/publishTargets.js')
  const liOption = PUBLISH_TARGET_OPTIONS.find((item) => item.id === 'linkedin')
  assert.ok(liOption)
  assert.equal(liOption.autoPublish, false)

  const verifiedLi = {
    connected: true,
    verified: true,
    canPublish: true,
  }
  assert.equal(
    evaluatePublishTarget(liOption, { videoFormat: 'short', durationSeconds: 60, linkedinConnection: verifiedLi }).status,
    'Connected',
  )
  assert.equal(
    evaluatePublishTarget(liOption, { videoFormat: 'long', durationSeconds: 600, linkedinConnection: verifiedLi }).status,
    'Connected',
  )
  assert.equal(
    evaluatePublishTarget(liOption, { videoFormat: 'short', durationSeconds: 60 }).status,
    'Setup Required',
  )
  assert.equal(
    evaluatePublishTarget(liOption, { videoFormat: 'short', durationSeconds: 60, linkedinConnection: { ...verifiedLi, canPublish: false } }).status,
    'Setup Required',
  )
  const proxySrc = fs.readFileSync(new URL('../app/api/admin/blog/linkedin/route.js', import.meta.url), 'utf8')
  assert.match(proxySrc, /authorizeBlogAdmin/)
  assert.match(proxySrc, /invalid_origin/)
  assert.match(proxySrc, /no-store/)
  assert.doesNotMatch(proxySrc, /Access-Control-Allow-Origin.*?\*/)

  const managerSrc = fs.readFileSync(new URL('../app/admin/blog/BlogVideoManager.jsx', import.meta.url), 'utf8')
  const linkedinStart = managerSrc.indexOf('<strong>LinkedIn Profile</strong>')
  assert.ok(linkedinStart >= 0, 'LinkedIn Profile card should exist in BlogVideoManager.jsx')
  const linkedinCard = managerSrc.slice(linkedinStart, managerSrc.indexOf('</section>', linkedinStart))
  assert.doesNotMatch(linkedinCard, /\bbusy\b/)
  assert.match(linkedinCard, /linkedinBusy[\s\S]*Boolean\(working\)/)
  assert.match(linkedinCard, /disabled=\{linkedinBusy \|\| Boolean\(working\)\}/)
})

test('same-origin Facebook proxy route enforces useradmin auth, strict Origin CSRF check, validates disconnect action, uses no-store, and avoids wildcard CORS', () => {
  const proxySrc = fs.readFileSync(new URL('../app/api/admin/blog/facebook/route.js', import.meta.url), 'utf8')
  assert.match(proxySrc, /'https:\/\/aheadterra\.com'/)
  assert.match(proxySrc, /'https:\/\/www\.aheadterra\.com'/)
  assert.match(proxySrc, /if \(!origin\) return noStoreJson\(\{ ok: false, reason: 'invalid_origin' \}, 403\)/)
  assert.match(proxySrc, /Origin: origin/)
  assert.match(proxySrc, /authorizeBlogAdmin\(request\)/)
  assert.match(proxySrc, /\/api\/cms-auth\/facebook\/status/)
  assert.match(proxySrc, /\/api\/cms-auth\/facebook\/disconnect/)
  assert.match(proxySrc, /body\?\.action !== 'disconnect'/)
  assert.match(proxySrc, /'Cache-Control': 'no-store'/)
  assert.doesNotMatch(proxySrc, /Access-Control-Allow-Origin/i)
})

test('same-origin Pinterest proxy route enforces useradmin auth, strict Origin CSRF check, board view, no-store, and avoids wildcard CORS', () => {
  const proxySrc = fs.readFileSync(new URL('../app/api/admin/blog/pinterest/route.js', import.meta.url), 'utf8')
  assert.match(proxySrc, /'https:\/\/aheadterra\.com'/)
  assert.match(proxySrc, /'https:\/\/www\.aheadterra\.com'/)
  assert.match(proxySrc, /if \(!origin\) return noStoreJson\(\{ ok: false, reason: 'invalid_origin' \}, 403\)/)
  assert.match(proxySrc, /Origin: origin/)
  assert.match(proxySrc, /authorizeBlogAdmin\(request\)/)
  assert.match(proxySrc, /\/api\/cms-auth\/pinterest\/status/)
  assert.match(proxySrc, /\/api\/cms-auth\/pinterest\/boards/)
  assert.match(proxySrc, /\/api\/cms-auth\/pinterest\/disconnect/)
  assert.match(proxySrc, /body\?\.action !== 'disconnect'/)
  assert.match(proxySrc, /'Cache-Control': 'no-store'/)
  assert.doesNotMatch(proxySrc, /Access-Control-Allow-Origin/i)
})

test('BlogVideoManager and AiVideoWriterModal wire Facebook connect, status, disconnect confirmation, callback feedback, and target badge', () => {
  const managerSrc = fs.readFileSync(new URL('../app/admin/blog/BlogVideoManager.jsx', import.meta.url), 'utf8')
  const modalSrc = fs.readFileSync(new URL('../app/admin/blog/AiVideoWriterModal.jsx', import.meta.url), 'utf8')

  assert.match(managerSrc, /aria-label="Facebook Page connection"/)
  assert.match(managerSrc, /\/api\/admin\/blog\/facebook/)
  assert.match(managerSrc, /\/api\/cms-auth\/facebook\/connect/)
  assert.match(managerSrc, /Connect Facebook Page/)
  assert.match(managerSrc, /Disconnect Facebook Page/)
  assert.match(managerSrc, /window\.confirm\(/)
  assert.match(managerSrc, /facebookConnection\.pageName \|\| facebookConnection\.pageId/)
  assert.match(managerSrc, /params\.get\('facebook'\)/)
  assert.match(managerSrc, /fbResult === 'connected'/)
  assert.match(managerSrc, /fbResult === 'error'/)
  assert.match(managerSrc, /params\.get\('reason'\)/)
  assert.match(managerSrc, /facebookConnection={facebookConnection}/)
  assert.match(managerSrc, /Publish to Facebook Page/)
  assert.match(managerSrc, /action: 'facebook-publish'/)
  assert.match(managerSrc, /active\?\.facebookPostUrl/)
  assert.match(managerSrc, /active\?\.facebookLastError/)
  assert.match(managerSrc, /Publish to Instagram Reels/)
  assert.match(managerSrc, /action: 'instagram-publish'/)
  assert.match(managerSrc, /active\?\.instagramPermalink/)
  assert.match(managerSrc, /active\?\.instagramLastError/)
  assert.match(managerSrc, /active\.videoFormat === 'short'/)
  assert.match(managerSrc, /aria-label="Pinterest connection"/)
  assert.match(managerSrc, /Load Pinterest Boards/)
  assert.match(managerSrc, /action: 'pinterest-boards'/)
  assert.match(managerSrc, /action: 'pinterest-publish'/)
  assert.match(managerSrc, /Target Pinterest Board/)
  assert.match(managerSrc, /Publish to Pinterest Video Pin/)
  assert.match(managerSrc, /active\.pinterestPublishStatus === 'uncertain'/)
  assert.match(managerSrc, /Verify Pinterest Board/)
  assert.match(managerSrc, /Check your Pinterest board before any retry to avoid duplicate Pins\./)
  assert.match(managerSrc, /Pinterest Trial access cannot publish live public Pins until Standard access is approved\./)
  assert.match(managerSrc, /aria-label="Telegram Channel connection"/)
  assert.match(managerSrc, /action: 'telegram-status'/)
  assert.match(managerSrc, /action: 'telegram-publish'/)
  assert.match(managerSrc, /Publish to Telegram Channel/)
  assert.match(managerSrc, /active\.telegramPublishStatus === 'uncertain'/)
  assert.match(managerSrc, /Verify Telegram Channel/)
  assert.match(managerSrc, /Check your Telegram channel before any retry to avoid duplicate posts\./)
  assert.match(managerSrc, /Auto-publishing to Facebook Page is not enabled yet\./)
  assert.match(modalSrc, /facebookConnection = null/)
  assert.match(modalSrc, /evaluatePublishTarget\(option, \{ videoFormat, durationSeconds, facebookConnection, telegramConnection, linkedinConnection, xConnection, threadsConnection \}\)/)
})

test('threads confirmation modal shows video preview, title, VIDEO type, destination username, invalid HTTPS error, and keeps autoPublish false', async () => {
  const { PUBLISH_TARGET_OPTIONS, evaluatePublishTarget } = await import('../lib/publishTargets.js')
  const threadsOption = PUBLISH_TARGET_OPTIONS.find((item) => item.id === 'threads')
  assert.ok(threadsOption)
  assert.equal(threadsOption.autoPublish, false)
  assert.equal(
    evaluatePublishTarget(threadsOption, {
      videoFormat: 'short',
      durationSeconds: 60,
      threadsConnection: { connected: true, verified: true, canPublish: true },
    }).status,
    'Connected',
  )
  assert.equal(
    evaluatePublishTarget(threadsOption, {
      videoFormat: 'short',
      durationSeconds: 60,
      threadsConnection: { connected: false, verified: false, canPublish: false },
    }).status,
    'Setup Required',
  )

  const managerSrc = fs.readFileSync(new URL('../app/admin/blog/BlogVideoManager.jsx', import.meta.url), 'utf8')
  assert.match(managerSrc, /const \[threadsConfirmOpen, setThreadsConfirmOpen\] = useState\(false\)/)
  assert.match(managerSrc, /function isValidHttpsMediaUrl\(rawUrl\)/)
  assert.match(managerSrc, /Confirm Publish to Threads/)
  assert.match(managerSrc, /aria-labelledby="threads-confirm-title"/)
  assert.match(managerSrc, /src=\{active\.outputUrl\}/)
  assert.match(managerSrc, /<strong>Media Type:<\/strong> VIDEO/)
  assert.match(managerSrc, /<strong>Destination:<\/strong> @\{threadsConnection\.username \|\| 'threads'\}/)
  assert.match(managerSrc, /Confirm &amp; Publish to Threads/)
  assert.match(managerSrc, /No valid HTTPS rendered video URL is available for this job\. Threads VIDEO publishing is blocked\./)
  assert.match(managerSrc, /action: 'threads-publish'/)
})

test('threads confirmation modal DOM interaction: preview, Cancel, Escape, and single Confirm publish call', async () => {
  const { transformSync } = require('next/dist/build/swc')
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'aheadterra-threads-dom-'))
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
      .replace(/(['"])\.\.\/\.\.\/\.\.\/lib\/(cmsEndpoints|mediaUpload|blogVideoSceneTts|blogVoiceStudioState|publishTargets)\1/g, (_m, _q, name) => JSON.stringify(pathToFileURL(path.join(libDir, `${name}.js`)).href))
      .replace(/(['"])\.\/BlogVoiceStudio\1/g, JSON.stringify('./BlogVoiceStudio.mjs'))
      .replace(/(['"])\.\/AiVideoWriterModal\1/g, JSON.stringify('./AiVideoWriterModal.mjs'))
      .replace(/(['"])\.\/UnifiedSeoModal\1/g, JSON.stringify('./UnifiedSeoModal.mjs'))
      .replace(/(['"])\.\/PersonalBrandingCtaPanel\1/g, JSON.stringify('./PersonalBrandingCtaPanel.mjs'))
    fs.writeFileSync(path.join(tmpDir, 'package.json'), '{"type":"module"}\n')
    fs.writeFileSync(path.join(tmpDir, 'BlogVoiceStudio.mjs'), 'export default function BlogVoiceStudio() { return null }\n')
    fs.writeFileSync(path.join(tmpDir, 'UnifiedSeoModal.mjs'), 'export default function UnifiedSeoModal() { return null }\n')
    fs.writeFileSync(path.join(tmpDir, 'PersonalBrandingCtaPanel.mjs'), 'export default function PersonalBrandingCtaPanel() { return null }\n')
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
    const keyListeners = new Set()
    let addedListeners = 0
    let removedListeners = 0
    globalThis.window = {
      document: doc,
      navigator: globalThis.navigator,
      HTMLElement: doc.MiniNode,
      Element: doc.MiniNode,
      HTMLIFrameElement: class HTMLIFrameElement {},
      location: { origin: 'https://aheadterra.com', hostname: 'aheadterra.com', search: '' },
      confirm: () => { throw new Error('window.confirm should NOT be called for Threads publishing') },
      addEventListener(type, fn) {
        if (type === 'keydown') {
          addedListeners += 1
          keyListeners.add(fn)
        }
      },
      removeEventListener(type, fn) {
        if (type === 'keydown' && keyListeners.delete(fn)) {
          removedListeners += 1
        }
      },
    }
    globalThis.localStorage = { getItem: () => 'test-token', setItem() {}, removeItem() {} }
    globalThis.IS_REACT_ACT_ENVIRONMENT = true

    const videoUrl = 'https://media.aheadterra.com/aheadterra/videos/mesh-2027-short.mp4'
    const threadsPublishCalls = []
    globalThis.fetch = async (url, init = {}) => {
      const u = String(url)
      if (u.includes('/api/admin/blog/threads')) {
        return new Response(JSON.stringify({
          ok: true,
          connection: {
            hasConnection: true,
            connected: true,
            verified: true,
            canPublish: true,
            oauthConfigured: true,
            username: 'aheadterra',
            scopes: 'threads_basic,threads_content_publish',
          },
        }), { status: 200, headers: { 'Content-Type': 'application/json' } })
      }
      if (u.includes('/api/admin/blog/videos')) {
        const body = init.body ? JSON.parse(init.body) : {}
        if (body.action === 'threads-publish') {
          threadsPublishCalls.push(body)
          return new Response(JSON.stringify({
            ok: true,
            job: {
              id: 'job-th-1',
              postId: 'post-th-1',
              title: 'Mesh Rashi 2027 Short',
              videoFormat: 'short',
              durationSeconds: 60,
              approved: true,
              status: 'approved',
              outputUrl: videoUrl,
              threadsPostId: 'tp-dom-1',
              threadsPostUrl: 'https://www.threads.net/@aheadterra/post/1',
              threadsPublishStatus: 'published',
              script: 'Test script',
            },
          }), { status: 200, headers: { 'Content-Type': 'application/json' } })
        }
        if (body.action === 'list') {
          return new Response(JSON.stringify({
            ok: true,
            jobs: [{
              id: 'job-th-1',
              postId: 'post-th-1',
              postTitle: 'Mesh Rashi 2027',
              title: 'Mesh Rashi 2027 Short',
              videoFormat: 'short',
              durationSeconds: 60,
              approved: true,
              status: 'approved',
              outputUrl: videoUrl,
              threadsPostId: '',
              threadsPostUrl: '',
              threadsPublishStatus: '',
              script: 'Test script',
            }],
          }), { status: 200, headers: { 'Content-Type': 'application/json' } })
        }
        if (body.action === 'vlog-settings') {
          return new Response(JSON.stringify({ ok: true, settings: {} }), { status: 200, headers: { 'Content-Type': 'application/json' } })
        }
        if (body.action === 'youtube-status') {
          return new Response(JSON.stringify({ ok: true, connection: { connected: false, verified: false } }), { status: 200, headers: { 'Content-Type': 'application/json' } })
        }
        if (body.action === 'telegram-status') {
          return new Response(JSON.stringify({ ok: true, connection: { configured: false, connected: false, verified: false } }), { status: 200, headers: { 'Content-Type': 'application/json' } })
        }
      }
      return new Response(JSON.stringify({ ok: true, docs: [], connection: { connected: false, verified: false } }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })
    }

    const walk = (node, acc = []) => {
      if (!node) return acc
      acc.push(node)
      for (const child of node.children || []) walk(child, acc)
      return acc
    }
    const textOf = (node) => String(node?.textContent || '')
    const findButton = (label) => walk(container).find((n) => n.tagName === 'BUTTON' && textOf(n).trim() === label)
    const findDialog = () => walk(container).find((n) => n.attributes?.role === 'dialog' && n.attributes?.['aria-labelledby'] === 'threads-confirm-title') || null
    const React = await import('react')
    const { createRoot } = await import('react-dom/client')
    const { act } = await import('react-dom/test-utils')
    const { default: BlogVideoManager } = await import(pathToFileURL(outFile).href)
    const click = async (node) => {
      const propKey = Object.keys(node).find((k) => k.startsWith('__reactProps$'))
      assert.ok(propKey && typeof node[propKey]?.onClick === 'function', 'Expected React onClick handler')
      await act(async () => { node[propKey].onClick({ preventDefault() {}, stopPropagation() {} }) })
    }
    const root = createRoot(container)
    await act(async () => {
      root.render(React.createElement(BlogVideoManager, { post: { id: 'post-th-1', title: 'Mesh Rashi 2027' }, mode: 'modal', onClose() {} }))
    })
    await act(async () => { await new Promise((r) => setTimeout(r, 25)) })

    const openBtn = findButton('Publish to Threads')
    assert.ok(openBtn, 'Expected Publish to Threads button')
    assert.equal(Boolean(openBtn.disabled || openBtn.attributes?.disabled), false)

    // 1. Open modal and verify video preview, title, VIDEO type, and destination
    await click(openBtn)
    const dialog = findDialog()
    assert.ok(dialog, 'Expected Threads confirmation dialog to open')
    const videoEl = walk(dialog).find((n) => n.tagName === 'VIDEO')
    assert.ok(videoEl, 'Expected video preview element in modal')
    assert.equal(videoEl.attributes?.src || videoEl.src, videoUrl)
    const dialogText = textOf(dialog)
    assert.match(dialogText, /Mesh Rashi 2027 Short/)
    assert.match(dialogText, /Media Type:\s*VIDEO/)
    assert.match(dialogText, /@aheadterra/)
    assert.equal(keyListeners.size, 1)

    // 2. Click Cancel -> closes without calling threads-publish & removes key listener
    await click(findButton('Cancel'))
    assert.equal(findDialog(), null)
    assert.equal(threadsPublishCalls.length, 0)
    assert.equal(keyListeners.size, 0)

    // 3. Reopen and press Escape -> closes without calling threads-publish & removes key listener
    await click(findButton('Publish to Threads'))
    assert.ok(findDialog())
    assert.equal(keyListeners.size, 1)
    await act(async () => {
      for (const listener of Array.from(keyListeners)) listener({ key: 'Escape' })
    })
    assert.equal(findDialog(), null)
    assert.equal(threadsPublishCalls.length, 0)
    assert.equal(keyListeners.size, 0)

    // 4. Reopen and click Confirm -> calls threads-publish exactly once
    await click(findButton('Publish to Threads'))
    await click(findButton('Confirm & Publish to Threads'))
    await act(async () => { await new Promise((r) => setTimeout(r, 25)) })
    assert.equal(findDialog(), null)
    assert.equal(threadsPublishCalls.length, 1)
    assert.deepEqual(threadsPublishCalls[0], {
      action: 'threads-publish',
      postId: 'post-th-1',
      jobId: 'job-th-1',
    })
    assert.equal(removedListeners, addedListeners)

    await act(async () => { root.unmount() })
  } finally {
    globalThis.document = prevDoc
    globalThis.window = prevWin
    globalThis.Element = prevEl
    globalThis.HTMLElement = prevHtmlEl
    globalThis.fetch = prevFetch
    globalThis.localStorage = prevLocalStorage
    globalThis.IS_REACT_ACT_ENVIRONMENT = prevActEnv
    if (prevNavigatorDesc) Object.defineProperty(globalThis, 'navigator', prevNavigatorDesc)
    fs.rmSync(tmpDir, { recursive: true, force: true })
  }
})

test('isThreeParagraphJob recognizes both 3-scene Shorts and 4-scene Opening Hook Shorts and bulk handlers iterate all scenes', () => {
  const managerSrc = fs.readFileSync(new URL('../app/admin/blog/BlogVideoManager.jsx', import.meta.url), 'utf8')
  const match = managerSrc.match(/const isThreeParagraphJob = \(job\) => \{[\s\S]*?\n  \}/)
  assert.ok(match, 'isThreeParagraphJob helper should exist')
  const isThreeParagraphJob = new Function(`return (${match[0].replace(/^const isThreeParagraphJob = /, '')})`)()

  // Normal 3-scene Short -> true
  assert.equal(isThreeParagraphJob({
    videoMode: 'face-free-scenes',
    scenes: [{ heading: 'P1' }, { heading: 'P2' }, { heading: 'P3' }],
  }), true)

  // 4-scene Short with Opening Hook as Scene 1 -> true
  assert.equal(isThreeParagraphJob({
    videoMode: 'face-free-scenes',
    scenes: [{ heading: 'Opening Hook (3s)' }, { heading: 'P1' }, { heading: 'P2' }, { heading: 'P3' }],
  }), true)

  // 4-scene job WITHOUT Opening Hook as Scene 1 -> false
  assert.equal(isThreeParagraphJob({
    videoMode: 'face-free-scenes',
    scenes: [{ heading: 'P1' }, { heading: 'P2' }, { heading: 'P3' }, { heading: 'P4' }],
  }), false)

  // 5-scene job even with Opening Hook -> false
  assert.equal(isThreeParagraphJob({
    videoMode: 'face-free-scenes',
    scenes: [{ heading: 'Opening Hook (3s)' }, { heading: 'P1' }, { heading: 'P2' }, { heading: 'P3' }, { heading: 'P4' }],
  }), false)

  // Bulk handlers must dynamically iterate active.scenes (no hardcoded 3)
  assert.match(managerSrc, /const approveAllScripts = [\s\S]{0,300}scenes\.map\(\(s, idx\) => \(s\.scriptApproved \? null : idx\)\)/)
  assert.match(managerSrc, /const approveAllAudio = [\s\S]{0,300}scenes\.map\(\(s, idx\) => \(s\.audioApproved \? null : idx\)\)/)
  assert.match(managerSrc, /const generateAllVisuals = [\s\S]{0,300}scenes\.map\(\(s, idx\) => \(s\.visualMediaId \? null : idx\)\)/)
  assert.match(managerSrc, /const approveAllImages = [\s\S]{0,300}scenes\.map\(\(s, idx\) => \(s\.visualApproved \? null : idx\)\)/)
})
