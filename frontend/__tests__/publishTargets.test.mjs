import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import {
  BATCH_MANUAL_TARGET_IDS,
  PUBLISH_TARGET_OPTIONS,
  buildBatchPublishPlan,
  evaluatePublishTarget,
} from '../lib/publishTargets.js'

const ALL_CONNECTED = {
  youtubeConnection: { connected: true, verified: true },
  facebookConnection: {
    connected: true,
    verified: true,
    instagramConnected: true,
    instagramAccountId: 'ig-1',
    scopes: 'instagram_basic,instagram_content_publish',
  },
  pinterestConnection: { connected: true, verified: true },
  pinterestBoardId: 'board-123',
  telegramConnection: { configured: true, connected: true, verified: true, canPostMessages: true },
  linkedinConnection: { connected: true, verified: true, canPublish: true },
  xConnection: { connected: true, verified: true, canPublish: true },
  threadsConnection: { connected: true, verified: true, canPublish: true },
}

test('evaluatePublishTarget recognizes youtubeConnection and pinterestConnection', () => {
  const ytOption = PUBLISH_TARGET_OPTIONS.find((item) => item.id === 'youtube')
  const pinOption = PUBLISH_TARGET_OPTIONS.find((item) => item.id === 'pinterest-video-pin')

  assert.equal(evaluatePublishTarget(ytOption, { youtubeConnection: { connected: false, verified: false } }).status, 'Setup Required')
  assert.equal(evaluatePublishTarget(ytOption, { youtubeConnection: { connected: true, verified: true } }).status, 'Connected')
  assert.equal(evaluatePublishTarget(pinOption, { pinterestConnection: { connected: false, verified: false } }).status, 'Setup Required')
  assert.equal(evaluatePublishTarget(pinOption, { pinterestConnection: { connected: true, verified: true } }).status, 'Connected')
})

test('buildBatchPublishPlan classifies all 8 API targets, excludes blog unless selected, and marks manual targets', () => {
  const job = {
    videoFormat: 'short',
    durationSeconds: 180,
    approved: true,
    outputUrl: 'https://media.aheadterra.com/v.mp4',
    otherPlatformLabel: 'ShareChat',
    publishTargets: [
      'youtube',
      'facebook-page',
      'instagram-reels',
      'pinterest-video-pin',
      'telegram-channel',
      'linkedin',
      'x',
      'threads',
      'whatsapp-status',
      'other',
    ],
  }
  const plan = buildBatchPublishPlan({ job, ...ALL_CONNECTED })
  assert.deepEqual(
    plan.willPublish.map((item) => item.id),
    ['youtube', 'facebook-page', 'instagram-reels', 'pinterest-video-pin', 'telegram-channel', 'linkedin', 'x', 'threads'],
  )
  assert.equal(plan.willSkip.length, 0)
  assert.deepEqual(plan.manualShare.map((item) => item.id), ['whatsapp-status', 'other'])
  assert.match(plan.manualShare[1].label, /ShareChat/)

  // Blog is included ONLY when explicitly selected
  const withBlog = buildBatchPublishPlan({
    job: { ...job, publishTargets: ['aheadterra-blog'] },
    currentPostId: 'post-1',
    ...ALL_CONNECTED,
  })
  assert.deepEqual(withBlog.willPublish.map((item) => item.id), ['aheadterra-blog'])
})

test('buildBatchPublishPlan prevents duplicates (published, publishing, uncertain), checks Pinterest board, and filters Long format', () => {
  const job = {
    videoFormat: 'long',
    durationSeconds: 600,
    approved: true,
    outputUrl: 'https://media.aheadterra.com/long.mp4',
    youtubeVideoId: 'yt-1',
    facebookPublishStatus: 'uncertain',
    instagramPublishStatus: 'uncertain',
    telegramPublishStatus: 'publishing',
    linkedinPostUrn: 'urn:li:share:1',
    xPublishStatus: 'uncertain',
    publishTargets: [
      'youtube',
      'facebook-page',
      'instagram-reels',
      'pinterest-video-pin',
      'telegram-channel',
      'linkedin',
      'x',
      'threads',
    ],
  }
  const plan = buildBatchPublishPlan({
    job,
    ...ALL_CONNECTED,
    pinterestBoardId: '',
  })
  assert.equal(plan.willPublish.length, 0)
  const skipById = new Map(plan.willSkip.map((item) => [item.id, item.reason]))
  assert.match(skipById.get('youtube'), /Already published/)
  assert.match(skipById.get('facebook-page'), /uncertain/i)
  assert.match(skipById.get('instagram-reels'), /uncertain/i)
  assert.match(skipById.get('pinterest-video-pin'), /board/i)
  assert.match(skipById.get('telegram-channel'), /in progress/i)
  assert.match(skipById.get('linkedin'), /Already published/)
  assert.match(skipById.get('x'), /uncertain/i)
  assert.match(skipById.get('threads'), /Max duration.*300s/i)
})

test('evaluatePublishTarget enforces format and duration matrix across all targets with Long warnings', () => {
  const byId = new Map(PUBLISH_TARGET_OPTIONS.map((item) => [item.id, item]))
  const check = (id, videoFormat, durationSeconds) =>
    evaluatePublishTarget(byId.get(id), { videoFormat, durationSeconds, ...ALL_CONNECTED })

  // Instagram Reels: short & long up to 900s with cropping warning on long
  assert.equal(check('instagram-reels', 'short', 60).supported, true)
  const igShortLong = check('instagram-reels', 'short', 120)
  assert.equal(igShortLong.supported, true)
  assert.match(igShortLong.warning, /90s/i)
  const igLongOk = check('instagram-reels', 'long', 900)
  assert.equal(igLongOk.supported, true)
  assert.match(igLongOk.warning, /16:9|cropped|9:16/i)
  assert.equal(check('instagram-reels', 'long', 901).supported, false)

  // Threads: short & long up to 300s with cropping warning on long
  assert.equal(check('threads', 'short', 180).supported, true)
  const thLongOk = check('threads', 'long', 300)
  assert.equal(thLongOk.supported, true)
  assert.match(thLongOk.warning, /16:9|cropped|9:16/i)
  assert.equal(check('threads', 'long', 301).supported, false)

  // LinkedIn: short & long up to 900s
  assert.equal(check('linkedin', 'short', 180).supported, true)
  assert.equal(check('linkedin', 'long', 900).supported, true)
  assert.equal(check('linkedin', 'long', 901).supported, false)

  // Facebook Page: short & long up to 1200s
  assert.equal(check('facebook-page', 'short', 180).supported, true)
  assert.equal(check('facebook-page', 'long', 1200).supported, true)
  assert.equal(check('facebook-page', 'long', 1201).supported, false)

  // Pinterest Video Pin: warns on long (16:9 not in recommended vertical/square list) and blocks > 900s
  const pinLongOk = check('pinterest-video-pin', 'long', 900)
  assert.equal(pinLongOk.supported, true)
  assert.match(pinLongOk.warning, /16:9|vertical|square/i)
  assert.equal(check('pinterest-video-pin', 'long', 901).supported, false)

  // X: short & long up to 1200s
  assert.equal(check('x', 'long', 1200).supported, true)
  assert.equal(check('x', 'long', 1201).supported, false)

  // YouTube, Blog, Download MP4, Telegram, Other: both formats
  for (const id of ['youtube', 'aheadterra-blog', 'download-mp4', 'telegram-channel', 'other']) {
    assert.equal(check(id, 'short', 60).supported, true)
    assert.equal(check(id, 'long', 1200).supported, true)
  }

  // WhatsApp Status: manual share, short-only
  assert.equal(check('whatsapp-status', 'short', 45).supported, true)
  assert.equal(check('whatsapp-status', 'long', 300).supported, false)
  assert.ok(BATCH_MANUAL_TARGET_IDS.includes('whatsapp-status'))
  assert.ok(BATCH_MANUAL_TARGET_IDS.includes('other'))
})

test('BlogVideoManager wires batch confirmation modal, sequential failure isolation, and YouTube settings', async () => {
  const source = await readFile(new URL('../app/admin/blog/BlogVideoManager.jsx', import.meta.url), 'utf8')
  assert.match(source, /Publish to Selected Platforms/)
  assert.match(source, /Will Publish \(/)
  assert.match(source, /Will Skip \(/)
  assert.match(source, /Manual Sharing \(/)
  assert.match(source, /const runBatchPublish = async \(plan\) =>/)
  assert.match(source, /batchPublishInFlightRef\.current/)
  assert.match(source, /batchPublishInFlightRef\.current = true/)
  assert.match(source, /batchPublishInFlightRef\.current = false/)
  assert.match(source, /privacyStatus: youtubePrivacyStatus \|\| 'public'/)
  assert.match(source, /madeForKids: Boolean\(youtubeMadeForKids\)/)
  assert.match(source, /alteredContent: Boolean\(youtubeAlteredContent\)/)
  assert.match(source, /playlistId: String\(youtubePlaylistId \|\| ''\)\.trim\(\)/)
  assert.match(source, /setBatchPublishModalOpen\(false\)/)
  assert.match(source, /if \(!batchPublishRunning\) setBatchPublishModalOpen\(false\)/)
})
