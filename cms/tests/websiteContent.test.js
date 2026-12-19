import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { WebsiteContent } from '../collections/WebsiteContent.ts'

test('WebsiteContent collection is registered and publicly readable', () => {
  assert.equal(WebsiteContent.slug, 'website-content')
  assert.deepEqual(WebsiteContent.access.read({}, {}), { status: { equals: 'published' } })
  assert.equal(WebsiteContent.access.create({ req: { user: { role: 'useradmin' } }, data: { siteKey: 'aheadterra' } }, {}), false)
  assert.equal(WebsiteContent.access.create({ req: { user: { role: 'useradmin' } }, data: { siteKey: 'print' } }, {}), true)
  assert.equal(WebsiteContent.access.create({ req: { user: { role: 'userexpert' } } }, {}), false)
  assert.equal(WebsiteContent.access.create({ req: { user: { role: 'usernormal' } } }, {}), false)
  assert.deepEqual(WebsiteContent.access.delete({ req: { user: { role: 'useradmin' } } }, {}), { siteKey: { equals: 'print' } })
  assert.equal(WebsiteContent.access.delete({ req: { user: { role: 'userexpert' } } }, {}), false)

  const configText = fs.readFileSync(path.resolve('payload.config.ts'), 'utf8')
  assert.match(configText, /WebsiteContent/)
  assert.match(configText, /collections:\s*\[.*WebsiteContent.*\]/)
})

test('WebsiteContent exposes stable keys, native SEO, public-media relationship and Lexical editor', () => {
  const names = Object.fromEntries(WebsiteContent.fields.map((field) => [field.name, field]))
  for (const name of ['siteKey', 'pageKey', 'sectionKey', 'status', 'publishedAt', 'title', 'subtitle', 'richContent', 'image', 'visible', 'sortOrder', 'items']) {
    assert.ok(names[name], `missing ${name}`)
  }

  assert.equal(names.image.relationTo, 'public-media')
  assert.equal(names.image.hasMany, false)
  assert.equal(names.seo.type, 'group')
  const seoNames = Object.fromEntries(names.seo.fields.map((field) => [field.name, field]))
  assert.deepEqual(Object.keys(seoNames), ['metaTitle', 'metaDescription', 'keywords', 'openGraphImage'])
  assert.equal(seoNames.metaTitle.maxLength, 100)
  assert.equal(seoNames.metaDescription.maxLength, 320)
  assert.equal(seoNames.openGraphImage.relationTo, 'public-media')
  assert.ok(names.items.fields.find((field) => field.name === 'image'))
  assert.ok(names.items.fields.find((field) => field.name === 'linkLabel'))
  assert.ok(names.items.fields.find((field) => field.name === 'linkHref'))
  assert.ok(names.richContent.editor)
  assert.ok(WebsiteContent.hooks.beforeValidate?.length)
  assert.ok(names.contentVersion)
  assert.equal(WebsiteContent.hooks.beforeChange?.[0] instanceof Function, true)
  assert.equal(WebsiteContent.hooks.beforeDelete?.[0] instanceof Function, true)
})

test('WebsiteContent navigation exposes Manage Website Content to admin and expert', () => {
  const navText = fs.readFileSync(path.resolve('app/components/AheadTerraUsersNav.tsx'), 'utf8')
  assert.match(navText, /Manage Website Content/)
  assert.match(navText, /\/admin\/collections\/website-content/)
  assert.match(navText, /useradmin.*userexpert|userexpert.*useradmin/)
})
