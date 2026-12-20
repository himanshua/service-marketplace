import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

test('shared navigation exposes Blog in desktop and mobile quick links', () => {
  const source = fs.readFileSync(new URL('../app/components/NavBar.js', import.meta.url), 'utf8')
  assert.match(source, /const BLOG_URL = "https:\/\/aheadterra\.com\/blog"/)
  assert.equal((source.match(/href=\{BLOG_URL\}/g) || []).length, 2)
  assert.match(source, /className={`nav-home-link \$\{pathname === "\/blog" \? "nav-blog-active" : ""\}`}/)
  assert.match(source, /className={`nav-drawer-link \$\{pathname === "\/blog" \? "nav-blog-active" : ""\}`}/)
  assert.match(source, /aria-current=\{pathname === "\/blog" \? "page" : undefined\}/)
  assert.match(source, /<a href=\{BLOG_URL\}.*onClick=\{\(\) => setMenuOpen\(false\)\}/s)
})

test('Blog routes remain Posts-owned and excluded from WebsiteContent editing', async () => {
  const { getPageEditingCapability, resolveEditingIdentity } = await import('../lib/pageEditingRegistry.js')
  assert.equal(getPageEditingCapability(resolveEditingIdentity('aheadterra.com', '/blog')), 'universal')
  const contracts = fs.readFileSync(new URL('../lib/sourceModeContracts.js', import.meta.url), 'utf8')
  assert.match(contracts, /pageKeyPattern:.*blog/s)
})
