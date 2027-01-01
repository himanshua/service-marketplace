import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import {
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
  assert.match(skipById.get('instagram-reels'), /short only/i)
  assert.match(skipById.get('pinterest-video-pin'), /board/i)
  assert.match(skipById.get('telegram-channel'), /in progress/i)
  assert.match(skipById.get('linkedin'), /Already published/)
  assert.match(skipById.get('x'), /uncertain/i)
  assert.match(skipById.get('threads'), /short only/i)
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
