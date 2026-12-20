import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { seedLegacyPageValues, updateGenericDirectSnapshot } from '../lib/pageVisualContent.js'
import {
  applyRealtyDirectRecord,
  captureRealtyDirectValues,
  getRealtyDirectNode,
  REALTY_DIRECT_NODES,
  sanitizeDirectText,
  updateRealtyDirectSnapshot,
} from '../lib/realtyDirectEditing.js'

const identity = { siteKey: 'realty', pageKey: 'realty-home', pathname: '/' }

test('Realty bindings provide contextual editor labels and real control types', () => {
  assert.equal(new Set(REALTY_DIRECT_NODES.map((node) => node.bindingKey)).size, REALTY_DIRECT_NODES.length)
  assert.equal(REALTY_DIRECT_NODES.every((node) => node.editorLabel?.trim()), true)
  assert.equal(REALTY_DIRECT_NODES.filter((node) => node.kind !== 'image').every((node) => ['input', 'textarea'].includes(node.control)), true)
  assert.equal(getRealtyDirectNode('realty-home:whatsapp-label').editorLabel, 'Chat WhatsApp Button Label')
  assert.equal(getRealtyDirectNode('realty-home:hero-primary-label').recordBindingKey, 'named-hero:primary-link')
})

test('Realty named hero fields use rendered values only when legacy CMS fields are empty', () => {
  const record = {
    sectionKey: 'hero',
    title: '',
    subtitle: '',
    ctaLabel: '',
    ctaHref: '',
    visualContractVersion: 1,
    visualContract: { version: 1, nodes: [] },
    items: [],
  }
  const values = {
    title: 'Rendered heading',
    subtitle: 'Rendered description',
    ctaLabel: 'Start Now',
    ctaHref: 'https://wa.me/919336254564',
    visualNodes: [],
  }
  const seeded = seedLegacyPageValues(record, { ...record }, null, values)
  assert.equal(seeded.title, 'Rendered heading')
  assert.equal(seeded.subtitle, 'Rendered description')
  assert.equal(seeded.ctaLabel, 'Start Now')
  assert.equal(seeded.ctaHref, 'https://wa.me/919336254564')
})

test('Realty direct editing captures actual approved homepage controls', () => {
  const elements = new Map()
  for (const node of REALTY_DIRECT_NODES) {
    const element = {
      textContent: node.kind === 'image' ? '' : `Value ${node.bindingKey}`,
      tagName: node.kind === 'link' ? 'A' : node.kind === 'image' ? 'IMG' : 'P',
      currentSrc: node.kind === 'image' ? `/images/${node.bindingKey}.png` : '',
      attributes: { href: node.kind === 'link' ? node.lockedHref === true ? 'https://paypal.example/pay' : node.lockedHref : '', alt: node.kind === 'image' ? `Alt ${node.bindingKey}` : '' },
      getAttribute(name) { return this.attributes[name] || null },
      setAttribute(name, value) { this.attributes[name] = value },
    }
    elements.set(node.selector, element)
  }
  const document = { querySelector: (selector) => elements.get(selector) || null, activeElement: null }
  const values = captureRealtyDirectValues(document, identity)
  assert.equal(values.hero.title, 'Value realty-home:hero-title')
  assert.equal(values.hero.ctaHref, 'https://wa.me/919336254564')
  assert.equal(values['page-visual-1'].items.length, REALTY_DIRECT_NODES.filter((node) => node.sectionKey === 'page-visual-1').length)
  assert.equal(values['page-visual-1'].directEditingContractKey, 'realty-home-direct-v1')
  assert.equal(values['page-visual-1'].visualNodes.some((node) => node.bindingKey === 'realty-home:primary-image'), true)
  assert.equal(values['page-visual-1'].visualNodes.every((node) => node.explicitKey === node.bindingKey), true)
})

test('direct editing updates only the selected item and keeps locked destinations', () => {
  const link = REALTY_DIRECT_NODES.find((node) => node.bindingKey === 'realty-home:checkout-label')
  const record = {
    sectionKey: 'page-visual-1',
    items: [
      { label: link.bindingKey, text: 'Pay by Card', linkHref: '/pay/checkout' },
    ],
  }
  const next = updateRealtyDirectSnapshot(record, link, '<b>Pay now</b>')
  assert.equal(next.items[0].text, '<b>Pay now</b>')
  assert.equal(next.items[0].linkHref, '/pay/checkout')
  assert.equal(sanitizeDirectText('  Hello\u0000\nWorld  '), 'Hello World')
})

test('direct item changes preserve visual contract baseline values for draft reopen', () => {
  const paragraph = REALTY_DIRECT_NODES.find((node) => node.bindingKey === 'realty-home:profile-summary')
  const baseline = {
    version: 1,
    nodes: [{
      bindingKey: paragraph.bindingKey,
      explicitKey: paragraph.bindingKey,
      kind: 'text',
      shapeFingerprint: `realty-direct:${paragraph.bindingKey}`,
      values: { text: 'Published summary', linkHref: '', imageSrc: '' },
    }],
  }
  const record = {
    sectionKey: 'page-visual-1',
    visualContractVersion: 1,
    visualContract: baseline,
    items: [{ label: paragraph.bindingKey, text: 'Published summary' }],
  }
  const next = updateRealtyDirectSnapshot(record, paragraph, 'Draft summary')
  assert.equal(next.items[0].text, 'Draft summary')
  assert.equal(next.visualContract.nodes[0].values.text, 'Published summary')
})

test('generic direct item changes update the matched visual node and preserve its destination', () => {
  const record = {
    sectionKey: 'page-visual-1',
    items: [
      { label: 'page-visual:link:abc:0', text: 'Old label', linkHref: '/safe-destination' },
      { label: 'page-visual:text:def:0', text: 'Other content' },
    ],
  }
  const next = updateGenericDirectSnapshot(record, {
    bindingKey: 'page-visual:link:abc:0',
    kind: 'link',
    linkHref: '/safe-destination',
    lockedHref: '/safe-destination',
  }, '<b>New label</b>')
  assert.equal(next.items[0].text, '<b>New label</b>')
  assert.equal(next.items[0].linkHref, '/safe-destination')
  assert.equal(next.items[1].text, 'Other content')
})

test('hero direct edits update named-hero fields, items and locked destinations together', () => {
  const title = REALTY_DIRECT_NODES.find((node) => node.bindingKey === 'realty-home:hero-title')
  const primary = REALTY_DIRECT_NODES.find((node) => node.bindingKey === 'realty-home:hero-primary-label')
  const record = {
    sectionKey: 'hero',
    title: '',
    ctaLabel: '',
    ctaHref: '',
    items: [
      { label: 'named-hero:title', text: 'Published title', sortOrder: 0 },
      { label: 'named-hero:primary-link', text: 'Start Now', linkHref: 'https://wa.me/919336254564', sortOrder: 1 },
    ],
  }
  const withTitle = updateRealtyDirectSnapshot(record, title, 'Draft title')
  const next = updateRealtyDirectSnapshot(withTitle, primary, 'Contact sales')
  assert.equal(next.title, 'Draft title')
  assert.equal(next.ctaLabel, 'Contact sales')
  assert.equal(next.ctaHref, 'https://wa.me/919336254564')
  assert.equal(next.items.find((item) => item.label === title.recordBindingKey).text, 'Draft title')
  assert.equal(next.items.find((item) => item.label === primary.recordBindingKey).text, 'Contact sales')
  assert.equal(next.items.find((item) => item.label === primary.recordBindingKey).linkHref, 'https://wa.me/919336254564')
})

test('hero direct application falls back to saved named-hero items when legacy fields are empty', () => {
  const title = REALTY_DIRECT_NODES.find((node) => node.bindingKey === 'realty-home:hero-title')
  const element = { textContent: 'Legacy DOM title' }
  const document = {
    activeElement: null,
    querySelector: (selector) => selector === title.selector ? element : null,
  }
  applyRealtyDirectRecord(document, {
    sectionKey: 'hero',
    title: '',
    items: [{ label: 'named-hero:title', text: 'Saved item title' }],
  })
  assert.equal(element.textContent, 'Saved item title')
})

test('direct application keeps payment destinations and supports PublicMedia image relationships', () => {
  const checkout = REALTY_DIRECT_NODES.find((node) => node.bindingKey === 'realty-home:checkout-label')
  const image = REALTY_DIRECT_NODES.find((node) => node.bindingKey === 'realty-home:primary-image')
  const linkElement = {
    textContent: 'Old label',
    attributes: { href: '/pay/checkout' },
    getAttribute(name) { return this.attributes[name] || null },
    setAttribute(name, value) { this.attributes[name] = value },
  }
  const imageElement = {
    attributes: { src: '/images/realestate1.JPG', alt: 'Old alt' },
    setAttribute(name, value) { this.attributes[name] = value },
  }
  const document = {
    activeElement: null,
    querySelector(selector) {
      if (selector === checkout.selector) return linkElement
      if (selector === image.selector) return imageElement
      return null
    },
  }
  const record = {
    sectionKey: 'page-visual-1',
    items: [
      { label: checkout.bindingKey, text: 'Pay Advance by Card', linkHref: '/pay/alternative' },
      { label: image.bindingKey, text: 'Approved alt', image: '507f1f77bcf86cd799439011' },
    ],
  }
  applyRealtyDirectRecord(document, record, { '507f1f77bcf86cd799439011': 'https://media.aheadterra.com/aheadterra/media/public/realty.webp' })
  assert.equal(linkElement.textContent, 'Pay Advance by Card')
  assert.equal(linkElement.attributes.href, '/pay/checkout')
  assert.equal(imageElement.attributes.src, 'https://media.aheadterra.com/aheadterra/media/public/realty.webp')
  assert.equal(imageElement.attributes.alt, 'Approved alt')
})

test('the existing editor keeps a route back from mobile direct editing', () => {
  const source = fs.readFileSync(new URL('../app/components/UniversalInlineEditor.jsx', import.meta.url), 'utf8')
  assert.match(source, /Edit on page/)
  assert.match(source, /Reopen Visual Editor/)
  assert.match(source, /useRealtyInlineEditing/)
  assert.match(source, /universal-cms-panel-minimized/)
  assert.match(source, /directEditingContractKey/)
  assert.match(source, /Locked destination/)
  assert.match(source, /aria-label=\{directEditing\.toolbar\.label\}/)
  const hook = fs.readFileSync(new URL('../app/components/useRealtyInlineEditing.js', import.meta.url), 'utf8')
  assert.doesNotMatch(hook, /visualContractRecord\(body, directValues/)
  assert.match(hook, /editSelectedValue/)
  assert.match(hook, /genericNodes/)
  assert.match(hook, /directIdentity \|\| genericNodes\.length > 0/)
  assert.match(hook, /freshByShape/)
  assert.match(hook, /new MutationObserver/)
})
