import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { safeBlockHref } from '../lib/reusableBlocks.js'

test('reusable block links preserve only approved destination schemes', () => {
  assert.equal(safeBlockHref('/services'), '/services')
  assert.equal(safeBlockHref('#contact'), '#contact')
  assert.equal(safeBlockHref('https://aheadterra.com'), 'https://aheadterra.com')
  assert.equal(safeBlockHref('javascript:alert(1)'), '')
  assert.equal(safeBlockHref('//evil.example'), '')
})

test('reusable block components contain responsive hero, feature and contact forms', () => {
  const component = fs.readFileSync(new URL('../app/components/ReusableBlocks.jsx', import.meta.url), 'utf8')
  assert.match(component, /cms-hero-/)
  assert.match(component, /cms-feature-items/)
  assert.match(component, /name="companyWebsite"/)
  assert.match(component, /maxLength=\{4000\}/)
  const css = fs.readFileSync(new URL('../app/globals.css', import.meta.url), 'utf8')
  assert.match(css, /@media\(max-width:900px\)/)
  assert.match(css, /@media\(max-width:600px\)/)
})
