import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { cmsPostEditorUrl, normalizeAdminPost, postAdminFacetFilters, postAdminFilters } from '../lib/blogAdmin.js'

test('Blog admin helpers target the native Payload Posts editor and normalize safe dashboard fields', () => {
  assert.equal(cmsPostEditorUrl(), 'https://cms.aheadterra.com/admin/collections/posts/create')
  assert.equal(cmsPostEditorUrl('post-1'), 'https://cms.aheadterra.com/admin/collections/posts/post-1')
  const post = normalizeAdminPost({
    id: 'post-1',
    title: 'Private draft',
    slug: 'private-draft',
    status: 'draft',
    language: 'hi',
    author: { displayName: 'AheadTerra', identityEmail: 'private@example.test' },
    categories: [{ name: 'Technology', slug: 'technology' }],
    tags: [{ name: 'CMS' }],
    featuredImage: { id: 'media-1', url: 'https://media.aheadterra.com/image.webp' },
  })
  assert.equal(post.status, 'draft')
  assert.equal(post.language, 'hi')
  assert.equal(post.author, 'AheadTerra')
  assert.equal(post.featuredImage.url, 'https://media.aheadterra.com/image.webp')
  assert.equal(Object.hasOwn(post.author, 'identityEmail'), false)
})

test('Blog admin filters are bounded and schedule-aware', () => {
  const params = postAdminFilters(new URLSearchParams({
    page: '999',
    status: 'scheduled',
    language: 'hi',
    category: 'technology',
    author: 'AheadTerra',
    search: 'workflow',
  }))
  assert.equal(params.get('limit'), '50')
  assert.equal(params.get('page'), '999')
  assert.equal(params.get('where[status][equals]'), 'draft')
  assert.ok(params.get('where[scheduledAt][greater_than]'))
  assert.equal(params.get('where[language][equals]'), 'hi')
  assert.equal(params.get('where[author.displayName][equals]'), 'AheadTerra')
  const facets = postAdminFacetFilters()
  assert.equal(facets.get('limit'), '100')
  assert.equal(facets.get('pagination'), 'false')
  assert.equal(facets.get('where[status][equals]'), null)
})

test('Blog dashboard delegates editing to Payload and protects destructive actions', () => {
  const dashboard = fs.readFileSync(new URL('../app/admin/blog/BlogAdminClient.jsx', import.meta.url), 'utf8')
  const route = fs.readFileSync(new URL('../app/api/admin/blog/route.js', import.meta.url), 'utf8')
  const blogEntry = fs.readFileSync(new URL('../app/components/BlogAdminEntry.jsx', import.meta.url), 'utf8')
  const nav = fs.readFileSync(new URL('../app/components/NavBar.js', import.meta.url), 'utf8')
  const login = fs.readFileSync(new URL('../app/login/LoginClient.jsx', import.meta.url), 'utf8')
  assert.match(dashboard, />Create Post</)
  assert.match(dashboard, /Edit \/ Preview \/ Reader settings/)
  assert.match(dashboard, /Reader comments/)
  assert.match(dashboard, /Enable comments|Disable comments/)
  assert.match(dashboard, /AI Video/)
  assert.match(dashboard, /Type DELETE to confirm/)
  assert.match(dashboard, /reviewedBy|Publish|Unpublish/s)
  assert.match(route, /useradmin_required/)
  assert.match(route, /delete_confirmation_required/)
  assert.match(blogEntry, /role === 'useradmin'/)
  assert.match(nav, /Manage Blog/)
  assert.match(login, /requested === "\/admin\/blog"/)
  assert.match(route, /postAdminFacetFilters/)
  assert.match(dashboard, /load\(1, INITIAL_FILTERS\)/)
})

test('AI video history exposes finalized preview and download links without new rendering actions', () => {
  const studio = fs.readFileSync(new URL('../app/admin/blog/BlogVideoManager.jsx', import.meta.url), 'utf8')
  assert.match(studio, /href=\{job\.outputUrl\} target="_blank"/)
  assert.match(studio, />Preview<\/a>/)
  assert.match(studio, /href=\{job\.outputUrl\} download=/)
  assert.match(studio, />Download<\/a>/)
  assert.match(studio, /action: 'publish-to-blog'/)
  assert.match(studio, /'Published on AheadTerra' : 'Publish on AheadTerra'/)
  assert.match(studio, />Upload to YouTube</)
  assert.match(studio, />Save to Video Library</)
  assert.match(studio, /'Video Post draft created' : 'Create Draft Video Post'/)
  assert.match(studio, /AheadTerra publication embeds.*YouTube upload is separate/)
  assert.match(studio, /Connect YouTube/)
  assert.match(studio, /Verify Channel/)
  assert.match(studio, /set-youtube-url/)
  assert.match(studio, /disabledReason\('approve'\)/)
  assert.match(studio, /disabledReason\('publish-to-blog'\)/)
  assert.match(studio, /blog-video-disabled-reason/)
  assert.match(studio, /actionFeedback/)
  assert.match(studio, /ERROR_MESSAGES/)
  assert.match(studio, /disabledReason\('regenerate-scene'\)/)
  assert.match(studio, /Create a separate job to generate a replacement output/)
})

test('AI Video Studio persists a distinct personal avatar through Vlog settings', () => {
  const studio = fs.readFileSync(new URL('../app/admin/blog/BlogVideoManager.jsx', import.meta.url), 'utf8')
  assert.match(studio, /Vlog settings/)
  assert.match(studio, /My Avatar Photo/)
  assert.match(studio, /accept="image\/jpeg,image\/png,image\/webp"/)
  assert.match(studio, /save-personal-avatar/)
  assert.match(studio, /siteKey: 'vlog'/)
  assert.match(studio, /My Personal Avatar/)
  assert.match(studio, /setAvatarId\(String\(vlog\.settings\?\.personalAvatar\?\.id \|\| ''\)\)/)
  assert.match(studio, /Change/)
  assert.match(studio, /Remove/)
})

test('AI Video Studio requires explicit Anime fallback after lip-sync failure', () => {
  const studio = fs.readFileSync(new URL('../app/admin/blog/BlogVideoManager.jsx', import.meta.url), 'utf8')
  assert.match(studio, /active\.status === 'lip-sync-failed' && active\.videoMode === 'full-face-lipsync'/)
  assert.match(studio, /action: 'use-anime-fallback'/)
  assert.match(studio, />Use Anime Fallback</)
  assert.match(studio, /Lip-sync failed\. /)
  assert.match(studio, /anime-fallback.*Anime fallback \(legacy\)/)
})

test('AI Video Studio exposes an explicit quota-gated Sync Labs Test without changing defaults', () => {
  const studio = fs.readFileSync(new URL('../app/admin/blog/BlogVideoManager.jsx', import.meta.url), 'utf8')
  assert.match(studio, /action: 'sync-labs-submit'/)
  assert.match(studio, /action: 'sync-labs-test-submit'/)
  assert.match(studio, /action: 'sync-labs-poll'/)
  assert.match(studio, /action: 'sync-labs-confirm-quota'/)
  assert.match(studio, /quotaConfirmationToken: confirmation\.quotaConfirmationToken/)
  assert.match(studio, />15-second Sync Labs Test<\/button>/)
  assert.match(studio, /15-second Sync Labs Test preview/)
  assert.match(studio, /still has an available free generation/)
  assert.match(studio, /scene\.provider === 'sync-labs'/)
  assert.match(studio, /scene\.videoUrl && scene\.provider === 'sync-labs'/)
  assert.match(studio, /does not replace SadTalker/)
})
