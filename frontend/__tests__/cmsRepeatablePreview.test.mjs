import test from 'node:test'
import assert from 'node:assert/strict'
import { applyRepeatablePreview } from '../lib/cmsRepeatablePreview.js'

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

test('other sites retain their section fallback for repeatable previews', () => {
  const { document, section } = fixture(false)
  applyRepeatablePreview(document, 'services', 'travel', [{ label: 'Service' }], String)
  assert.equal(section.children[0].children[0].textContent, 'Service')
})
