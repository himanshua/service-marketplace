import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { archiveDateRange, blogPublished } from '../lib/blog.js'
import { lexicalHeadings, lexicalContentToSafeHtml } from '../lib/lexicalContent.js'

test('Blog article uses two columns, TOC, reader actions and moderated comments', () => {
  const page = fs.readFileSync(new URL('../app/blog/[slug]/page.js', import.meta.url), 'utf8')
  const css = fs.readFileSync(new URL('../app/blog/blog.module.css', import.meta.url), 'utf8')
  const actions = fs.readFileSync(new URL('../app/blog/BlogArticleEnhancements.jsx', import.meta.url), 'utf8')
  const comments = fs.readFileSync(new URL('../app/blog/BlogCommentsClient.jsx', import.meta.url), 'utf8')
  assert.match(page, /className=\{styles\.articleGrid\}/)
  assert.match(page, /lexicalContentToSafeHtml\(post\.content, \{ withHeadingIds: true \}\)/)
  assert.match(page, /BlogCommentsClient/)
  assert.match(page, /blog\/archive\?category/)
  assert.match(page, /blog\/archive\?author/)
  assert.match(css, /grid-template-columns: minmax\(260px/)
  assert.match(actions, /WhatsApp/)
  assert.match(actions, /navigator\.share/)
  assert.match(comments, /awaiting moderation/)
  assert.match(comments, /companyWebsite/)
})

test('Archive ranges and published-only predicates preserve private draft separation', () => {
  const month = archiveDateRange('2027', '03')
  assert.equal(month.from, '2027-03-01T00:00:00.000Z')
  assert.equal(month.to, '2027-04-01T00:00:00.000Z')
  assert.equal(blogPublished({
    siteKey: 'aheadterra',
    status: 'draft',
    publishedAt: '2025-01-01T00:00:00.000Z',
  }), false)
  assert.equal(blogPublished({
    siteKey: 'aheadterra',
    status: 'published',
    publishedAt: '2025-01-01T00:00:00.000Z',
  }), true)
})

test('Lexical headings receive stable IDs for the table of contents', () => {
  const value = { root: { type: 'root', children: [
    { type: 'heading', tag: 'h2', children: [{ type: 'text', text: 'Opening Notes' }] },
    { type: 'heading', tag: 'h2', children: [{ type: 'text', text: 'Opening Notes' }] },
  ] } }
  assert.deepEqual(lexicalHeadings(value), [
    { id: 'opening-notes', text: 'Opening Notes', level: 2 },
    { id: 'opening-notes-2', text: 'Opening Notes', level: 2 },
  ])
  assert.match(lexicalContentToSafeHtml(value, { withHeadingIds: true }), /id="opening-notes-2"/)
})

test('Blog archive and sitemap are public discovery surfaces', () => {
  const archive = fs.readFileSync(new URL('../app/blog/archive/page.js', import.meta.url), 'utf8')
  const sitemap = fs.readFileSync(new URL('../app/sitemap.js', import.meta.url), 'utf8')
  assert.match(archive, /Blog Archive/)
  assert.match(archive, /name="year"/)
  assert.match(archive, /name="tag"/)
  assert.match(archive, /name="author"/)
  assert.match(archive, /relevant content|article text/)
  assert.match(archive, /index: !hasFilters/)
  assert.match(sitemap, /"\/blog\/archive"/)
})
