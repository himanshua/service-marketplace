import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

test('CMS route wires Next.js after() into handleAiVideoRequest with maxDuration 300', async () => {
  const routeSrc = await readFile(new URL('../app/api/cms-auth/ai-blog-video/route.js', import.meta.url), 'utf8')
  assert.match(routeSrc, /import \{ after \} from 'next\/server'/)
  assert.match(routeSrc, /export const maxDuration = 300/)
  assert.match(routeSrc, /scheduleBackground:\s*\(fn\) => after\(fn\)/)
})

test('aiVideoHttp supports lightweight job-status, atomic lock, after() failure recovery, 202 Accepted, and 300s long video warning', async () => {
  const source = await readFile(new URL('../lib/aiVideoHttp.js', import.meta.url), 'utf8')
  assert.match(source, /if \(body\?\.action === 'job-status'\)/)
  assert.match(source, /status:\s*\{ \$ne: 'rendering' \}/)
  assert.match(source, /after_schedule_failed/)
  assert.match(source, /status:\s*'failed'/)
  assert.match(source, /accepted:\s*true/)
  assert.match(source, /status:\s*202/)
  assert.match(source, /Vercel background execution is limited to 300 seconds/)
  assert.match(source, /\[ai-video\] background finalize failed/)
})

test('frontend proxy surfaces structured timeout/error messages and BlogVideoManager polls every 4s', async () => {
  const proxySrc = await readFile(new URL('../../frontend/app/api/admin/blog/videos/route.js', import.meta.url), 'utf8')
  assert.match(proxySrc, /response\.status === 524 \|\| response\.status === 504/)
  assert.match(proxySrc, /video_service_timeout/)
  assert.match(proxySrc, /video_service_error/)
  assert.doesNotMatch(proxySrc, /response\?\.json\?\.\(\)\.catch\(\(\) => \(\{\}\)\)/)

  const uiSrc = await readFile(new URL('../../frontend/app/admin/blog/BlogVideoManager.jsx', import.meta.url), 'utf8')
  assert.match(uiSrc, /finalizePollTimerRef/)
  assert.match(uiSrc, /finalizePollCancelledRef/)
  assert.match(uiSrc, /finalizePollCancelledRef\.current = true/)
  assert.match(uiSrc, /finalizePollCancelledRef\.current = false/)
  assert.match(uiSrc, /const polled = await request\(\{ action: 'job-status', jobId \}\)\s*if \(finalizePollCancelledRef\.current\) return/)
  assert.match(uiSrc, /const FINALIZE_POLL_INTERVAL_MS = 4000/)
  assert.match(uiSrc, /action:\s*'job-status'/)
  assert.match(uiSrc, /polledJob\?\.status === 'preview-ready' && polledJob\?\.outputUrl/)
  assert.match(uiSrc, /polledJob\?\.status === 'failed'/)
  assert.match(uiSrc, /polledJob\.lastError/)
  assert.match(uiSrc, /finalizeResult\?\.accepted === true/)
})
