import test from 'node:test'
import assert from 'node:assert/strict'
import { applyPrintStoreRepeatablePreview, applyRepeatablePreview } from '../lib/cmsRepeatablePreview.js'

function fixture(hasRepeatable) {
  const section = { children: ['product heading', 'image', 'order form'], replaceChildren(...children) { this.children = children } }
  const repeatable = { children: [], replaceChildren(...children) { this.children = children } }
  const document = {
    querySelector(selector) {
      return selector.includes('[data-cms-repeatable=') ? (hasRepeatable ? repeatable : null) : section
    },
    createElement(tag) {
      return { tag, children: [], append(...children) { this.children.push(...children) } }
    },
  }
  return { document, section, repeatable }
}

test('print draft items do not replace the product page when no repeatable container exists', () => {
  const { document, section } = fixture(false)
  applyRepeatablePreview(document, 'hero', 'print', [{ label: 'Draft' }], String)
  assert.deepEqual(section.children, ['product heading', 'image', 'order form'])
})

test('draft items update an explicit repeatable container in order without replacing the section', () => {
  const { document, section, repeatable } = fixture(true)
  applyRepeatablePreview(document, 'gallery', 'print', [
    { label: 'Second', sortOrder: 2 },
    { label: 'First', sortOrder: 1 },
  ], String)
  assert.deepEqual(section.children, ['product heading', 'image', 'order form'])
  assert.deepEqual(repeatable.children.map((article) => article.children[0].textContent), ['First', 'Second'])
})

test('an empty published repeatable list clears its explicit preview container', () => {
  const { document, repeatable } = fixture(true)
  repeatable.children = ['Existing']
  applyRepeatablePreview(document, 'gallery', 'print', [], String)
  assert.deepEqual(repeatable.children, [])
})

test('other sites retain their section fallback for repeatable previews', () => {
  const { document, section } = fixture(false)
  applyRepeatablePreview(document, 'services', 'travel', [{ label: 'Service' }], String)
  assert.equal(section.children[0].children[0].textContent, 'Service')
})

test('Print Store repeatable previews preserve each section layout', () => {
  const containers = new Map([
    ['[data-cms-section="hero"] .hero-chips', []],
    ['[data-cms-section="order-process"] ol', []],
    ['[data-cms-section="zodiac-rose-mapping"] .zodiac-grid', []],
  ])
  const document = {
    querySelector(selector) {
      return containers.has(selector) ? { replaceChildren(...children) { containers.set(selector, children) } } : null
    },
    createElement(tag) {
      return { tag, children: [], append(...children) { this.children.push(...children) } }
    },
  }
  const items = [{ label: 'Second', text: 'Second text', sortOrder: 2 }, { label: 'First', text: 'First text', sortOrder: 1 }]
  applyPrintStoreRepeatablePreview(document, 'hero', items)
  applyPrintStoreRepeatablePreview(document, 'order-process', items)
  applyPrintStoreRepeatablePreview(document, 'zodiac-rose-mapping', items)
  assert.deepEqual(containers.get('[data-cms-section="hero"] .hero-chips').map((entry) => [entry.tag, entry.textContent]), [['span', 'First'], ['span', 'Second']])
  assert.deepEqual(containers.get('[data-cms-section="order-process"] ol').map((entry) => [entry.tag, entry.textContent]), [['li', 'First text'], ['li', 'Second text']])
  const cards = containers.get('[data-cms-section="zodiac-rose-mapping"] .zodiac-grid')
  assert.equal(cards[0].className, 'zodiac-card')
  assert.deepEqual(cards[0].children.map((entry) => [entry.tag, entry.textContent]), [['strong', 'First'], ['span', 'First text']])

  applyPrintStoreRepeatablePreview(document, 'hero', [])
  assert.deepEqual(containers.get('[data-cms-section="hero"] .hero-chips'), [])
})
