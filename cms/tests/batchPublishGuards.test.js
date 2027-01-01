import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

test('aiVideoHttp enforces uncertain duplicate protection for Facebook and Instagram', async () => {
  const source = await readFile(new URL('../lib/aiVideoHttp.js', import.meta.url), 'utf8')
  assert.match(source, /publishToFacebook: approved && Boolean\(job\.outputUrl\) && !job\.facebookVideoId && job\.facebookPublishStatus !== 'publishing' && job\.facebookPublishStatus !== 'uncertain'/)
  assert.match(source, /publishToInstagram: approved && job\.videoFormat === 'short' && Boolean\(job\.outputUrl\) && !job\.instagramMediaId && job\.instagramPublishStatus !== 'publishing' && job\.instagramPublishStatus !== 'uncertain'/)
  assert.match(source, /reason: 'facebook_publish_uncertain'/)
  assert.match(source, /facebookPublishStatus: \{ \$nin: \['publishing', 'uncertain'\] \}/)
  assert.match(source, /facebookPublishStatus: publishError\?\.uncertain \? 'uncertain' : 'failed'/)
  assert.match(source, /reason: 'instagram_publish_uncertain'/)
  assert.match(source, /instagramPublishStatus: \{ \$nin: \['publishing', 'uncertain'\] \}/)
  assert.match(source, /instagramPublishStatus: publishError\?\.uncertain \? 'uncertain' : 'failed'/)
})
