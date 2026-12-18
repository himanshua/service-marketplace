import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

function read(relativePath) {
  return fs.readFileSync(new URL(relativePath, import.meta.url), 'utf8')
}

test('inline editor uses browser JWT helper and forwards Bearer authorization', () => {
  const source = read('../app/components/UniversalInlineEditor.jsx')
  const helper = read('../lib/cmsEndpoints.js')
  const watcher = read('../lib/editorAuth.js')
  assert.match(source, /getBrowserAheadTerraJwt/)
  assert.match(helper, /browser\.localStorage\.getItem\('token'\)/)
  assert.match(watcher, /Authorization:\s*`Bearer \$\{token\}`/)
  assert.match(watcher, /\/api\/website-content\/session/)
})

test('session route forwards incoming Bearer authorization to CMS', () => {
  const source = read('../app/api/website-content/session/route.js')
  assert.match(source, /headers:\s*\{ Authorization: authorization \}/)
  assert.doesNotMatch(source, /localStorage/)
})

test('website-content session uses environment-aware local CMS auth endpoint', () => {
  const source = read('../app/api/website-content/session/route.js')
  assert.match(source, /getCmsServerEndpoints\(\)/)
  assert.match(source, /cmsEndpoints\.cmsAuthMe|cmsAuthMe/)
  assert.match(source, /missing_bearer/)
  assert.match(source, /cms_auth_failed/)
  assert.match(source, /role_not_allowed/)
  assert.match(source, /authenticated: true/)
})

test('media uploads remain admin-only while WebsiteContent drafts are role-scoped', () => {
  const media = read('../app/api/website-content/media/route.js')
  const content = read('../app/api/website-content/route.js')
  const drafts = read('../app/api/website-content/drafts/route.js')
  assert.match(media, /Authorization/i)
  assert.match(media, /Bearer/i)
  assert.match(media, /roles = \['useradmin'\]/)
  assert.match(content, /Direct WebsiteContent writes are disabled/)
  assert.match(drafts, /'useradmin', 'userexpert'/)
  assert.match(drafts, /cmsAuthMe/)
})

test('authenticated Media Library includes legacy uploads and Print uploads', () => {
  const source = read('../app/api/website-content/media/route.js')
  assert.doesNotMatch(source, /where\[siteKey\]\[in\].*print,aheadterra/)
})

test('CMS auth me validates backend JWT and preserves useradmin role', () => {
  const source = read('../../cms/app/api/cms-auth/me/route.js')
  assert.match(source, /authenticateAheadTerraJwt/)
  assert.match(source, /getAheadTerraToken/)
  assert.match(source, /canAccessAdmin/)
})
