import test from 'node:test'
import assert from 'node:assert/strict'
import { applyGenericPageItems, applyPrintingCoverageCards, applyPrintingPageLinks, applyPrintingServicePoints, applyPrintingServicesSection, captureEditablePageValues, captureNamedHeroPageValues, capturePageInventory, genericVisualReady, getCodePageValues, inventoryClassification, inventoryExplanation, inventoryFieldSources, mergePrintingFaq, printingCoverageCardsReady, printingServicePointsReady, rememberCodePageValues, safePrintingLinkHref, PRINTING_COVERAGE_CARDS, PRINTING_PAGE_LINKS, PRINTING_SERVICE_POINTS, seedLegacyPageValues } from '../lib/pageVisualContent.js'
import { getPageSectionDefinitions, printingServicesRowId } from '../lib/pageEditingRegistry.js'

function node(text = '', attributes = {}) {
  return {
    textContent: text,
    attributes: { ...attributes },
    getAttribute(name) { return this.attributes[name] ?? null },
    setAttribute(name, value) { this.attributes[name] = value },
    removeAttribute(name) { delete this.attributes[name] },
  }
}

function section(fields) {
  return { querySelector(selector) { return fields[selector.match(/data-cms-field="([^"]+)"/)?.[1]] || null } }
}

test('generic page snapshots preserve rendered text, links, and exact page structure', () => {
  const main = { tagName: 'MAIN', childNodes: [], nodeName: 'MAIN' }
  const heading = { tagName: 'H1', nodeName: 'H1', parentNode: main, childNodes: [], getClientRects: () => [{}], getAttribute: () => null, matches: () => false, closest: () => null }
  const anchor = { tagName: 'A', nodeName: 'A', parentNode: main, childNodes: [], getClientRects: () => [{}], getAttribute: (name) => name === 'href' ? '/services' : null, setAttribute(name, value) { if (name === 'href') this.href = value }, matches(selector) { return selector === 'a,button' || selector === 'a' }, closest(selector) { return selector === 'a,button' || selector === 'a' ? anchor : null }, href: '/services' }
  const headingText = { nodeType: 3, nodeValue: ' Existing heading ', parentNode: heading }
  const linkText = { nodeType: 3, nodeValue: ' Services ', parentNode: anchor }
  heading.childNodes = [headingText]
  anchor.childNodes = [linkText]
  main.childNodes = [heading, anchor]
  const document = {
    querySelector: () => main,
    defaultView: { getComputedStyle: () => ({ visibility: 'visible', display: 'block' }) },
  }
  main.querySelectorAll = () => [heading, anchor]
  const values = captureEditablePageValues(document, '/services')
  const group = values['page-visual-1']
  assert.equal(group.items.length, 2)
  assert.equal(group.items[0].text, 'Existing heading')
  assert.equal(group.items[1].linkHref, '/services')
  const edited = { ...group, sectionKey: 'page-visual-1', items: group.items.map((item, index) => index ? { ...item, text: 'All services', linkHref: '/print' } : { ...item, text: 'Updated heading' }) }
  assert.equal(edited.visualContractVersion, 1)
  assert.equal(applyGenericPageItems(document, edited, {}), true)
  assert.equal(headingText.nodeValue, ' Updated heading ')
  assert.equal(linkText.nodeValue, ' All services ')
  assert.equal(anchor.href, '/print')
  const contracted = captureEditablePageValues(document, '/realtor-templates', { contractKey: 'realtor-templates-generic-v1' })
  const linkContract = contracted['page-visual-1'].visualContract.nodes.find((entry) => entry.kind === 'link')
  assert.equal(linkContract.editableHref, false)
  assert.equal(linkContract.lockedHref, '/services')
  anchor.parentNode = null
  main.querySelectorAll = () => [heading]
  assert.equal(applyGenericPageItems(document, edited, {}), true)
})

test('the first code render is retained as the contract baseline before CMS bindings apply', () => {
  const oldWindow = globalThis.window
  globalThis.window = {}
  try {
    const identity = { siteKey: 'aheadterra', pageKey: 'services', pathname: '/services' }
    const codeValues = { title: 'Code fallback' }
    assert.equal(rememberCodePageValues({}, identity, codeValues), codeValues)
    assert.equal(rememberCodePageValues({}, identity, { title: 'Applied CMS override' }), codeValues)
    assert.equal(getCodePageValues(identity).title, 'Code fallback')
  } finally {
    if (oldWindow === undefined) delete globalThis.window
    else globalThis.window = oldWindow
  }
})

test('late-rendered source nodes join the cached direct editing baseline', () => {
  const oldWindow = globalThis.window
  globalThis.window = {}
  try {
    const identity = { siteKey: 'aheadterra', pageKey: 'homepage', pathname: '/' }
    const first = { 'page-visual-1': { visualNodes: [{ bindingKey: 'footer', kind: 'text' }] } }
    const hydrated = { 'page-visual-1': { visualNodes: [
      { bindingKey: 'hero', kind: 'text' },
      { bindingKey: 'footer', kind: 'text' },
    ] } }
    rememberCodePageValues({}, identity, first)
    assert.deepEqual(rememberCodePageValues({}, identity, hydrated)['page-visual-1'].visualNodes.map((node) => node.bindingKey), ['hero', 'footer'])
    assert.equal(rememberCodePageValues({}, identity, {
      'page-visual-1': { visualNodes: [{ bindingKey: 'cms-override', kind: 'text' }, { bindingKey: 'footer', kind: 'text' }] },
    })['page-visual-1'].visualNodes[0].bindingKey, 'hero')
  } finally {
    if (oldWindow === undefined) delete globalThis.window
    else globalThis.window = oldWindow
  }
})

test('source node reconciliation refreshes detached DOM targets without replacing baseline values', () => {
  const oldWindow = globalThis.window
  globalThis.window = {}
  try {
    const identity = { siteKey: 'aheadterra', pageKey: 'homepage-targets', pathname: '/fresh-targets' }
    const staleTarget = { id: 'stale' }
    const liveTarget = { id: 'live' }
    const baseline = { 'page-visual-1': { visualNodes: [{
      bindingKey: 'hero',
      kind: 'text',
      shapeFingerprint: 'text:main@hero',
      text: 'Code baseline',
      target: staleTarget,
    }] } }
    rememberCodePageValues({}, identity, baseline)
    const refreshed = rememberCodePageValues({}, identity, { 'page-visual-1': { visualNodes: [{
      bindingKey: 'hero',
      kind: 'text',
      shapeFingerprint: 'text:main@hero',
      text: 'CMS override',
      target: liveTarget,
    }] } })
    assert.equal(refreshed['page-visual-1'].visualNodes[0].target, liveTarget)
    assert.equal(refreshed['page-visual-1'].visualNodes[0].text, 'Code baseline')
  } finally {
    if (oldWindow === undefined) delete globalThis.window
    else globalThis.window = oldWindow
  }
})

test('named hero capture uses stable contract keys and exact selectors', () => {
  const title = {
    tagName: 'H1',
    textContent: 'Stable heading',
    getAttribute: () => null,
    ownerDocument: { defaultView: { getComputedStyle: () => ({}) } },
  }
  const subtitle = {
    tagName: 'P',
    textContent: 'Stable subtitle',
    getAttribute: () => null,
    ownerDocument: { defaultView: { getComputedStyle: () => ({}) } },
  }
  const document = {
    querySelector(selector) {
      return selector.includes('title') ? title : selector.includes('subtitle') ? subtitle : null
    },
  }
  const contract = {
    sourceKind: 'named-hero',
    sectionKey: 'hero',
    nodes: [
      { bindingKey: 'named-hero:title', tag: 'h1', kind: 'text', selectors: ['[data-cms-field="title"]'] },
      { bindingKey: 'named-hero:subtitle', tag: 'p', kind: 'text', selectors: ['[data-cms-field="subtitle"]'] },
    ],
  }
  const captured = captureNamedHeroPageValues(document, contract)
  assert.deepEqual(captured.visualContract.nodes.map((node) => node.bindingKey), ['named-hero:title', 'named-hero:subtitle'])
  assert.deepEqual(captured.items.map((item) => item.label), ['named-hero:title', 'named-hero:subtitle'])
})

test('named hero contracts retain the rest of the rendered page for generic direct editing', () => {
  const main = { tagName: 'MAIN', childNodes: [], nodeName: 'MAIN' }
  const heading = {
    tagName: 'H1',
    nodeName: 'H1',
    parentNode: main,
    childNodes: [],
    getClientRects: () => [{}],
    getAttribute: () => null,
    matches: () => false,
    closest: () => null,
  }
  const link = {
    tagName: 'A',
    nodeName: 'A',
    parentNode: main,
    childNodes: [],
    getClientRects: () => [{}],
    getAttribute: (name) => name === 'href' ? '/safe-destination' : null,
    matches: (selector) => selector === 'a,button' || selector === 'a',
    closest: (selector) => selector === 'a,button' || selector === 'a' ? link : null,
  }
  heading.childNodes = [{ nodeType: 3, nodeValue: 'Stable heading', parentNode: heading }]
  link.childNodes = [{ nodeType: 3, nodeValue: 'Safe link', parentNode: link }]
  main.childNodes = [heading, link]
  main.querySelectorAll = () => [heading, link]
  const document = {
    querySelector: (selector) => selector === 'main' ? main : selector.includes('named-title') ? heading : null,
    defaultView: { getComputedStyle: () => ({ visibility: 'visible', display: 'block' }) },
  }
  const values = captureEditablePageValues(document, '/', {
    sourceKind: 'named-hero',
    sectionKey: 'hero',
    nodes: [{ bindingKey: 'named-hero:title', tag: 'h1', kind: 'text', selectors: ['named-title'] }],
  })
  assert.deepEqual(values.hero.items.map((item) => item.label), ['named-hero:title'])
  assert.equal(values['page-visual-1'].items.length, 1)
  assert.equal(values['page-visual-1'].items[0].text, 'Safe link')
  assert.equal(values['page-visual-1'].items[0].linkHref, '/safe-destination')
})

test('failed named hero capture still retains the rendered page visual contract', () => {
  const main = { tagName: 'MAIN', childNodes: [], nodeName: 'MAIN' }
  const paragraph = {
    tagName: 'P',
    nodeName: 'P',
    parentNode: main,
    childNodes: [{ nodeType: 3, nodeValue: 'Rendered content' }],
    getClientRects: () => [{}],
    getAttribute: () => null,
    matches: () => false,
    closest: () => null,
  }
  paragraph.childNodes[0].parentNode = paragraph
  main.childNodes = [paragraph]
  main.querySelectorAll = () => [paragraph]
  const document = {
    querySelector: (selector) => selector === 'main' ? main : null,
    defaultView: { getComputedStyle: () => ({ visibility: 'visible', display: 'block' }) },
  }
  const values = captureEditablePageValues(document, '/', {
    sourceKind: 'named-hero',
    sectionKey: 'hero',
    siteKey: 'aheadterra',
    pageKey: 'homepage',
    nodes: [{ bindingKey: 'named-hero:title', tag: 'h1', kind: 'text', selectors: ['missing-title'] }],
  })
  assert.equal(values['page-visual-1'].items[0].text, 'Rendered content')
})

test('homepage named hero selectors tolerate deployed and locally marked shapes', () => {
  const title = {
    tagName: 'H1',
    textContent: 'Deployed title',
    getAttribute: () => null,
    ownerDocument: { defaultView: { getComputedStyle: () => ({ getPropertyValue: () => '' }) } },
  }
  const subtitle = {
    tagName: 'P',
    textContent: 'Deployed subtitle',
    getAttribute: () => null,
    ownerDocument: { defaultView: { getComputedStyle: () => ({ getPropertyValue: () => '' }) } },
  }
  const document = {
    querySelector(selector) {
      if (selector.startsWith('[data-cms-section')) return null
      if (selector === 'main h1') return title
      if (selector === 'main h1 + p') return subtitle
      return null
    },
  }
  const contract = {
    sourceKind: 'named-hero',
    sectionKey: 'hero',
    nodes: [
      { bindingKey: 'named-hero:title', tag: 'h1', kind: 'text', selectors: ['[data-cms-section="hero"] [data-cms-field="title"]', 'main h1'] },
      { bindingKey: 'named-hero:subtitle', tag: 'p', kind: 'text', selectors: ['[data-cms-section="hero"] [data-cms-field="subtitle"]', 'main h1 + p'] },
    ],
  }
  assert.deepEqual(
    captureNamedHeroPageValues(document, contract).items.map((item) => item.text),
    ['Deployed title', 'Deployed subtitle'],
  )
})

test('a later /services component scope is added from its first render', () => {
  const oldWindow = globalThis.window
  globalThis.window = {}
  try {
    const identity = { siteKey: 'aheadterra', pageKey: 'services', pathname: '/services' }
    const hero = {
      kind: 'text', text: 'Hero', linkHref: '', imageSrc: '', explicitKey: '',
      shapeFingerprint: 'text:main@services-hero>h1', sortOrder: 0,
    }
    const list = {
      kind: 'text', text: 'Services heading', linkHref: '', imageSrc: '', explicitKey: '',
      shapeFingerprint: 'text:main@services-list>h1', sortOrder: 1,
    }
    rememberCodePageValues({}, identity, { 'page-visual-1': { items: [{ label: 'hero', text: 'Hero' }], visualNodes: [hero] } })
    const merged = rememberCodePageValues({}, identity, { 'page-visual-1': { items: [{ label: 'hero', text: 'CMS-applied hero' }, { label: 'list', text: 'Services heading' }], visualNodes: [{ ...hero, text: 'CMS-applied hero' }, list] } })
    assert.deepEqual(merged['page-visual-1'].visualNodes.map((node) => node.text), ['Hero', 'Services heading'])
  } finally {
    if (oldWindow === undefined) delete globalThis.window
    else globalThis.window = oldWindow
  }
})

test('captures actual legacy hero and image values without overriding saved drafts', () => {
  const sections = {
    hero: section({ title: node('Printing and Plotting Services!'), subtitle: node('Existing description'), 'cta-href': node('Start Now', { href: 'https://example.com', target: '_blank' }) }),
    about: section({ title: node('Navigation'), subtitle: node('Existing navigation'), image: node('', { src: '/images/Terra2.png', alt: 'Services overview' }) }),
  }
  const document = { querySelector(selector) { return sections[selector.match(/data-cms-section="([^"]+)"/)?.[1]] || null } }
  const captured = captureEditablePageValues(document, '/printing-services')
  assert.deepEqual(captured.hero, { title: 'Printing and Plotting Services!', subtitle: 'Existing description', ctaLabel: 'Start Now', ctaHref: 'https://example.com', ctaExternal: true })
  assert.equal(captured.about.fallbackImageSrc, '/images/Terra2.png')
  const seeded = seedLegacyPageValues({ title: 'CMS title', subtitle: '', items: [{ label: 'Preserved' }] }, { title: 'CMS title' }, null, captured.hero)
  assert.equal(seeded.title, 'CMS title')
  assert.equal(seeded.subtitle, 'Existing description')
  assert.deepEqual(seeded.items, [{ label: 'Preserved' }])
  const draft = { title: '', subtitle: 'Private draft' }
  assert.equal(seedLegacyPageValues(draft, null, { id: 'draft' }, captured.hero), draft)
})

test('printing services bindings update only explicitly mapped elements', () => {
  const heading = node('Original')
  const link = node('Start Now', { href: 'https://example.com', target: '_blank' })
  const image = node('', { src: '/images/Terra2.png', alt: 'Original alt' })
  const sections = { hero: section({ title: heading, 'cta-href': link }), about: section({ image }) }
  const document = { querySelector(selector) { return sections[selector.match(/data-cms-section="([^"]+)"/)?.[1]] || null } }
  applyPrintingServicesSection(document, { sectionKey: 'hero', title: 'Draft title' })
  assert.equal(heading.textContent, 'Draft title')
  assert.equal(link.getAttribute('target'), '_blank')
  applyPrintingServicesSection(document, { sectionKey: 'hero', ctaLabel: 'Updated', ctaHref: '/services', ctaExternal: false })
  assert.equal(link.textContent, 'Updated')
  assert.equal(link.getAttribute('href'), '/services')
  assert.equal(link.getAttribute('target'), null)
  applyPrintingServicesSection(document, { sectionKey: 'about', image: 'media-id', fallbackImageSrc: '/images/Terra2.png', imageAltOverride: 'New alt' }, { 'media-id': 'https://media.aheadterra.com/aheadterra/media/public/image.png' })
  assert.equal(image.getAttribute('src'), 'https://media.aheadterra.com/aheadterra/media/public/image.png')
  assert.equal(image.getAttribute('alt'), 'New alt')
  applyPrintingServicesSection(document, { sectionKey: 'services', title: 'Wrong section' })
  assert.equal(heading.textContent, 'Draft title')
})

test('shop figure images preserve separate legacy fallbacks and relationships', () => {
  const primary = node('', { src: '/images/shop.jpeg', alt: 'Shop' })
  const reference = node('', { src: '/images/printing/external-large-format-printer.jpg', alt: 'Reference' })
  const sections = { 'ps-shop-primary-image': section({ image: primary }), 'ps-shop-reference-image': section({ image: reference }) }
  const document = { querySelector(selector) { return sections[selector.match(/data-cms-section="([^"]+)"/)?.[1]] || null } }
  const values = captureEditablePageValues(document, '/printing-services')
  assert.equal(values['ps-shop-primary-image'].fallbackImageSrc, '/images/shop.jpeg')
  assert.equal(values['ps-shop-reference-image'].fallbackImageSrc, '/images/printing/external-large-format-printer.jpg')
  applyPrintingServicesSection(document, { sectionKey: 'ps-shop-primary-image', image: 'chosen', imageAltOverride: 'New shop' }, { chosen: 'https://media.aheadterra.com/aheadterra/media/public/shop.png' })
  assert.equal(primary.getAttribute('src'), 'https://media.aheadterra.com/aheadterra/media/public/shop.png')
  assert.equal(primary.getAttribute('alt'), 'New shop')
  assert.equal(reference.getAttribute('src'), '/images/printing/external-large-format-printer.jpg')
})

test('printing services row sections preserve legacy content and mixed markup', () => {
  const heading = Object.assign(node('Existing heading'), { tagName: 'H2', childElementCount: 0 })
  const paragraph = Object.assign(node('Existing plain description'), { tagName: 'P', childElementCount: 0 })
  const mixed = Object.assign(node('Address with a link'), { tagName: 'P', childElementCount: 1 })
  const image = node('', { src: '/images/printing/original.jpg', alt: 'Original image' })
  const row = (children, rowImage) => ({
    querySelector(selector) {
      if (selector === '.home-content-col .at-home-content-inner') return { children }
      if (selector === 'img.home-hero-image') return rowImage
      return null
    },
  })
  const rows = {
    'fast-quote-printing': row([heading, paragraph], image),
    'contact-terra-print': row([mixed], null),
  }
  const document = { querySelector: () => null, getElementById: (id) => rows[id] || null }
  const values = captureEditablePageValues(document, '/printing-services')
  assert.deepEqual(values['ps-fast-quote-printing'], {
    title: 'Existing heading', subtitle: 'Existing plain description',
    fallbackImageSrc: '/images/printing/original.jpg', imageAltOverride: 'Original image',
  })
  assert.deepEqual(values['ps-contact-terra-print'], {})
  assert.equal(seedLegacyPageValues({ title: '' }, null, null, values['ps-fast-quote-printing']).title, 'Existing heading')

  applyPrintingServicesSection(document, { sectionKey: 'ps-fast-quote-printing', title: 'Draft title', subtitle: '', fallbackImageSrc: '/images/printing/replacement.jpg' })
  assert.equal(heading.textContent, 'Draft title')
  assert.equal(paragraph.textContent, 'Existing plain description')
  assert.equal(image.getAttribute('src'), '/images/printing/replacement.jpg')
  applyPrintingServicesSection(document, { sectionKey: 'ps-contact-terra-print', subtitle: 'Must not remove the link' })
  applyPrintingServicesSection(document, { sectionKey: 'ps-unknown', title: 'Must not affect another row' })
  assert.equal(mixed.textContent, 'Address with a link')
  assert.equal(heading.textContent, 'Draft title')

  assert.equal(printingServicesRowId('ps-fast-quote-printing'), 'fast-quote-printing')
  assert.equal(printingServicesRowId('ps-unknown'), '')
  assert.ok(getPageSectionDefinitions({ siteKey: 'aheadterra', pageKey: 'printing-services', pathname: '/printing-services' }).some(([key]) => key === 'ps-fast-quote-printing'))
  assert.ok(!getPageSectionDefinitions({ siteKey: 'print', pageKey: 'print-store', pathname: '/print' }).some(([key]) => key === 'ps-fast-quote-printing'))
})

test('coverage cards seed actual content and preserve stable identities and markup', () => {
  const firstTitle = node('First title')
  const firstText = node('First description')
  const secondTitle = node('Second title')
  const secondText = node('Second description')
  const card = (slot, title, text) => ({
    getAttribute: () => String(slot),
    querySelector: (selector) => selector.includes('card-title') ? title : text,
  })

  const cards = [card(1, firstTitle, firstText), card(2, secondTitle, secondText)]
  const root = { querySelectorAll: () => cards }
  const document = { querySelector: (selector) => selector.includes(PRINTING_COVERAGE_CARDS) ? root : null }
  const captured = captureEditablePageValues(document, '/printing-services')[PRINTING_COVERAGE_CARDS]
  assert.deepEqual(captured.items, [
    { sortOrder: 1, label: 'First title', text: 'First description' },
    { sortOrder: 2, label: 'Second title', text: 'Second description' },
  ])
  const seeded = seedLegacyPageValues({ sectionKey: PRINTING_COVERAGE_CARDS, items: [] }, null, null, captured)
  assert.deepEqual(seeded.items, captured.items)
  assert.equal(printingCoverageCardsReady(seeded.items, captured.items), true)
  const record = { sectionKey: PRINTING_COVERAGE_CARDS, items: [
    { sortOrder: 2, label: 'Changed second', text: 'Changed description' },
    { sortOrder: 1, label: '', text: '' },
  ] }
  applyPrintingCoverageCards(document, record)
  assert.equal(firstTitle.textContent, 'First title')
  assert.equal(firstText.textContent, 'First description')
  assert.equal(secondTitle.textContent, 'Changed second')
  assert.equal(secondText.textContent, 'Changed description')
  assert.equal(printingCoverageCardsReady([{ sortOrder: 1 }, { sortOrder: 1 }], captured.items), false)
  assert.equal(printingCoverageCardsReady([{ sortOrder: 1 }], captured.items), false)
  const incomplete = { sectionKey: PRINTING_COVERAGE_CARDS, items: [{ sortOrder: 1, label: '', text: '' }, { sortOrder: 2, label: 'Saved', text: 'Saved text' }] }
  const merged = seedLegacyPageValues(incomplete, { items: incomplete.items }, null, captured)
  assert.equal(merged.items[0].label, 'First title')
  assert.equal(merged.items[0].text, 'First description')
  assert.equal(merged.items[1].label, 'Saved')
})

test('service points preserve their original identities and ignore malformed or blank content', () => {
  const first = { textContent: 'First point', childElementCount: 0, getAttribute: () => 'one' }
  const second = { textContent: 'Second point', childElementCount: 0, getAttribute: () => 'two' }
  const document = { querySelector: () => null, querySelectorAll: (selector) => selector === '[data-cms-point-id]' ? [first, second] : [] }
  const captured = captureEditablePageValues(document, '/printing-services')[PRINTING_SERVICE_POINTS]
  const seeded = seedLegacyPageValues({ sectionKey: PRINTING_SERVICE_POINTS, items: [] }, null, null, captured)
  assert.deepEqual(seeded.items, [{ label: 'one', text: 'First point' }, { label: 'two', text: 'Second point' }])
  const record = { sectionKey: PRINTING_SERVICE_POINTS, items: [{ label: 'two', text: 'Changed second' }, { label: 'one', text: ' ' }] }
  assert.equal(printingServicePointsReady(record.items, captured.items), true)
  applyPrintingServicePoints(document, record)
  assert.equal(first.textContent, 'First point')
  assert.equal(second.textContent, 'Changed second')
  assert.equal(printingServicePointsReady([{ label: 'one' }, { label: 'one' }], captured.items), false)
  assert.equal(printingServicePointsReady([{ label: 'one' }], captured.items), false)
  const merged = seedLegacyPageValues(record, { items: record.items }, null, captured)
  assert.equal(merged.items[1].text, 'First point')
})

test('mixed text edits preserve nested elements and refuse unexpected markup', () => {
  const text = { nodeType: 3, nodeValue: ' Original ' }
  const strong = { nodeType: 1, tagName: 'STRONG', textContent: 'Bold', childElementCount: 0, getAttribute: (key) => key === 'data-cms-detail-id' ? 'bold' : null }
  const parent = { childNodes: [strong, text], getAttribute: (key) => ({ 'data-cms-mixed-id': 'example', 'data-cms-mixed-shape': 'strong,text' })[key] }
  const document = { querySelector: () => null, querySelectorAll: (selector) => selector === '[data-cms-detail-id]' ? [strong] : selector === '[data-cms-mixed-id]' ? [parent] : [] }
  const values = captureEditablePageValues(document, '/printing-services')['ps-detail-text']
  assert.deepEqual(values.items, [{ label: 'bold', text: 'Bold' }, { label: 'mixed:example:1', text: 'Original' }])
  const record = { sectionKey: 'ps-detail-text', items: [{ label: 'bold', text: 'Updated bold' }, { label: 'mixed:example:1', text: 'Updated text' }] }
  applyPrintingServicePoints(document, record)
  assert.equal(strong.textContent, 'Updated bold')
  assert.equal(text.nodeValue, ' Updated text ')
  assert.equal(parent.childNodes[0], strong)
  parent.childNodes.reverse()
  const log = console.error
  console.error = () => {}
  try { applyPrintingServicePoints(document, record) } finally { console.error = log }
  assert.equal(text.nodeValue, ' Updated text ')
})

test('page links preserve markup and reject unsafe destinations', () => {
  const link = { textContent: 'Existing', childElementCount: 0, href: '/existing', getAttribute(name) { return name === 'href' ? this.href : 'link-one' }, setAttribute(name, value) { if (name === 'href') this.href = value } }
  const document = { querySelectorAll: () => [link] }
  const record = { sectionKey: PRINTING_PAGE_LINKS, items: [{ label: 'link-one', text: 'Updated', linkHref: '/updated' }] }
  applyPrintingPageLinks(document, record)
  assert.equal(link.textContent, 'Updated')
  assert.equal(link.href, '/updated')
  for (const href of ['javascript:alert(1)', '//evil.example', 'https:\\evil.example', 'data:text/html,test']) assert.equal(safePrintingLinkHref(href), false)
  for (const href of ['/services', '#contact', 'https://aheadterra.com', 'tel:+919336254564', 'mailto:test@example.test']) assert.equal(safePrintingLinkHref(href), true)
  const captured = { items: [{ label: 'link-one', text: 'Existing', linkHref: '/existing' }] }
  const blank = seedLegacyPageValues({ sectionKey: PRINTING_PAGE_LINKS, items: [{ label: 'link-one', text: '', linkHref: '' }] }, {}, null, captured)
  assert.equal(blank.items[0].text, 'Existing')
  assert.equal(blank.items[0].linkHref, '/existing')
})

test('published FAQ data uses stable original questions and preserves missing legacy values', () => {
  const faq = [{ q: 'Original question', a: 'Original answer' }]
  assert.equal(mergePrintingFaq(faq, { items: [] }), faq)
  const items = [{ label: 'faq-question:Original question', text: 'Updated question' }, { label: 'faq-answer:Original question', text: '' }]
  assert.deepEqual(mergePrintingFaq(faq, { items }), [{ q: 'Updated question', a: 'Original answer', sourceQuestion: 'Original question' }])
  assert.equal(mergePrintingFaq(faq, { items: [...items, items[0]] }), faq)
})

test('inventory identifies only verified mapped sources and keeps mixed CTA sources separate', () => {
  const workflow = { hero: { published: { title: 'CMS title', ctaLabel: 'CMS action' } } }
  const source = (entry) => inventoryFieldSources(entry, '/printing-services', workflow, [])
  assert.equal(source({ sectionKey: 'hero', field: 'title', text: 'CMS title' }), 'Payload-managed')
  assert.equal(source({ sectionKey: 'hero', field: 'title', text: 'Still rendering old title' }), 'Unresolved')
  assert.equal(source({ sectionKey: 'hero', field: 'subtitle', text: 'Legacy copy' }), 'Legacy hardcoded')
  assert.equal(source({ sectionKey: 'hero', field: 'cta-href', kind: 'link', text: 'CMS action', href: '/legacy' }), 'Label: Payload-managed; link: Legacy hardcoded')
  assert.equal(source({ kind: 'link', textSource: 'legacy', hrefSource: 'dynamic' }), 'Label: Legacy hardcoded; link: Dynamically generated')
  assert.equal(source({ kind: 'strong', textSource: 'dynamic' }), 'Dynamically generated')
  assert.equal(source({ sectionKey: 'hero', field: '', text: 'Unknown source' }), 'Not individually mapped')
})

test('inventory explains shared controls, calculated prices and unconnected legacy content separately', () => {
  const reason = (entry) => inventoryExplanation(entry, '/printing-services', {}, [])
  assert.match(reason({ control: 'row-share', kind: 'summary' }), /^Intentionally excluded:.*share-menu/)
  assert.match(reason({ control: 'workflow-step-number', kind: 'strong' }), /^Intentionally excluded:.*generated from its position/)
  assert.match(reason({ textSource: 'dynamic', kind: 'strong' }), /^Intentionally excluded:.*price is calculated/)
  assert.match(reason({ kind: 'link', textSource: 'legacy', hrefSource: 'dynamic' }), /^Unresolved:.*label is not connected/)
  assert.match(reason({ kind: 'p', mixedContent: true }), /^Unresolved:.*nested markup/)
  assert.match(reason({ kind: 'image' }), /^Unresolved:.*image is not connected/)
  assert.equal(inventoryClassification({ control: 'row-share' }, '/printing-services', {}, []), 'Intentionally excluded')
  assert.equal(inventoryClassification({ kind: 'p' }, '/printing-services', {}, []), 'Unresolved')
  assert.equal(inventoryClassification({ sectionKey: 'hero', field: 'title', text: 'Legacy title' }, '/printing-services', {}, []), 'Editable and mapped')
  assert.equal(inventoryClassification({ sectionKey: 'hero', field: 'cta-href', kind: 'link', text: 'Old label', href: '/legacy' }, '/printing-services', { hero: { published: { ctaLabel: 'New label' } } }, []), 'Unresolved')
})

test('inventory excludes elements hidden by layout or visibility', () => {
  const element = (text, rects, visibility) => ({
    textContent: text,
    tagName: 'P',
    visibility,
    getClientRects: () => rects,
    closest: () => null,
    matches: () => false,
    getAttribute: () => null,
  })
  const elements = [element('Visible', [{}], 'visible'), element('Closed menu', [], 'visible'), element('Hidden', [{}], 'hidden')]
  const document = {
    defaultView: { getComputedStyle: (item) => ({ visibility: item.visibility }) },
    querySelector: () => ({ querySelectorAll: () => elements }),
  }
  assert.deepEqual(capturePageInventory(document, '/printing-services').map((item) => item.text), ['Visible'])
})

test('inventory excludes closed details contents but keeps their summary', () => {
  const summary = {}
  const closedDetails = { querySelector: () => ({ contains: (element) => element === summary }) }
  const makeElement = (element, text) => Object.assign(element, {
    textContent: text,
    tagName: 'SPAN',
    getClientRects: () => [{}],
    closest: (selector) => selector === 'details:not([open])' ? closedDetails : null,
    matches: () => false,
    getAttribute: () => null,
  })
  const elements = [makeElement(summary, 'Summary'), makeElement({}, 'Closed content')]
  const document = {
    defaultView: { getComputedStyle: () => ({ visibility: 'visible' }) },
    querySelector: () => ({ querySelectorAll: () => elements }),
  }
  assert.deepEqual(capturePageInventory(document, '/printing-services').map((item) => item.text), ['Summary'])
})
