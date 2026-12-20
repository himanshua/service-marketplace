import test from 'node:test'
import assert from 'node:assert/strict'
import { lexicalContentToSafeHtml } from '../lib/lexicalContent.js'

test('Lexical content renders supported blocks and formats escaped text', () => {
  const html = lexicalContentToSafeHtml({
    root: {
      type: 'root',
      children: [
        { type: 'heading', tag: 'h2', children: [{ type: 'text', text: 'About <Print>', format: 1 }] },
        { type: 'paragraph', children: [{ type: 'text', text: 'Safe & readable' }, { type: 'linebreak' }, { type: 'text', text: 'next' }] },
        { type: 'list', tag: 'ul', children: [{ type: 'listitem', children: [{ type: 'text', text: 'First' }] }] },
      ],
    },
  })

  assert.equal(html, '<h2><strong>About &lt;Print&gt;</strong></h2><p>Safe &amp; readable<br>next</p><ul><li>First</li></ul>')
})

test('Lexical renderer excludes executable links and unknown HTML while retaining safe text', () => {
  const html = lexicalContentToSafeHtml({
    root: {
      type: 'root',
      children: [
        { type: 'link', url: 'javascript:alert(1)', children: [{ type: 'text', text: 'unsafe link' }] },
        { type: 'html', value: '<script>alert(1)</script>' },
        { type: 'upload', value: { url: 'javascript:alert(1)' } },
      ],
    },
  })

  assert.equal(html, 'unsafe link')
  assert.doesNotMatch(html, /javascript:|<script|onerror=/i)
})

test('Lexical renderer only embeds approved PublicMedia image origins', () => {
  const html = lexicalContentToSafeHtml({
    root: {
      type: 'root',
      children: [
        { type: 'upload', value: { url: 'https://evil.test/tracker.png' } },
        { type: 'upload', value: { url: 'https://media.aheadterra.com/aheadterra/media/public/safe.png', altText: 'Safe' } },
      ],
    },
  })
  assert.equal(html, '<img src="https://media.aheadterra.com/aheadterra/media/public/safe.png" alt="Safe" loading="lazy">')
})

test('Lexical renderer preserves safe table structure for readable CMS content', () => {
  const html = lexicalContentToSafeHtml({
    root: {
      type: 'root',
      children: [{
        type: 'table',
        children: [{
          type: 'tablerow',
          children: [
            { type: 'tablecell', headerState: 1, children: [{ type: 'text', text: 'Plan' }] },
            { type: 'tablecell', children: [{ type: 'text', text: 'Accessible' }] },
          ],
        }],
      }],
    },
  })

  assert.equal(html, '<table><tbody><tr><th>Plan</th><td>Accessible</td></tr></tbody></table>')
})
