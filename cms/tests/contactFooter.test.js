import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import {
  PERMANENT_CONTACT_CALL,
  PERMANENT_CONTACT_FOOTER,
  PERMANENT_CONTACT_WEBSITE,
  PERMANENT_CONTACT_WHATSAPP,
  appendPermanentContactDetails,
  hasPermanentContactDetails,
} from '../lib/contactFooter.js'
import { normalizeYouTubeUploadDescription } from '../lib/aiVideo.js'
import { buildFacebookVideoDescription } from '../lib/facebookPublish.js'
import { buildInstagramReelCaption } from '../lib/instagramPublish.js'
import { buildTelegramVideoCaption, TELEGRAM_CAPTION_LIMIT } from '../lib/telegramPublish.js'
import { buildLinkedInPostCommentary, LINKEDIN_MAX_COMMENTARY_LENGTH } from '../lib/linkedinPublish.js'
import { buildXPostText, X_MAX_POST_LENGTH } from '../lib/xPublish.js'
import { buildThreadsPostText, THREADS_TEXT_LIMIT } from '../lib/threadsPublish.js'

function assertHasAllContactLines(text, label) {
  assert.ok(text.includes(PERMANENT_CONTACT_CALL), `${label}: missing Call line`)
  assert.ok(text.includes(PERMANENT_CONTACT_WHATSAPP), `${label}: missing WhatsApp line`)
  assert.ok(text.includes(PERMANENT_CONTACT_WEBSITE), `${label}: missing Website line`)
}

function assertSingleOccurrence(text, needle, label) {
  const count = text.split(needle).length - 1
  assert.equal(count, 1, `${label}: expected exactly 1 occurrence of "${needle}", got ${count}`)
}

test('appendPermanentContactDetails appends once, deduplicates, and does not confuse blog URL with root website', () => {
  const withBlogUrl = 'Read more: https://aheadterra.com/blog/singh-rashi-2027'
  assert.equal(hasPermanentContactDetails(withBlogUrl), false)

  const once = appendPermanentContactDetails(withBlogUrl, { maxChars: 5000 })
  assert.ok(once.startsWith(withBlogUrl))
  assertHasAllContactLines(once, 'once')

  const twice = appendPermanentContactDetails(once, { maxChars: 5000 })
  assert.equal(twice, once)
  assertSingleOccurrence(twice, PERMANENT_CONTACT_CALL, 'dedupe call')
  assertSingleOccurrence(twice, PERMANENT_CONTACT_WHATSAPP, 'dedupe whatsapp')
  assertSingleOccurrence(twice, PERMANENT_CONTACT_WEBSITE, 'dedupe website')

  // Legacy wa.me/9336254564 without country code normalizes cleanly without duplicating
  const legacyWhatsappOnly = 'Chat: https://wa.me/9336254564'
  const completed = appendPermanentContactDetails(legacyWhatsappOnly, { maxChars: 5000 })
  assert.ok(completed.includes('https://wa.me/919336254564'))
  assert.ok(!completed.includes('wa.me/9336254564'))
  assert.ok(completed.includes(PERMANENT_CONTACT_CALL))
  assert.ok(completed.includes(PERMANENT_CONTACT_WEBSITE))
  assertSingleOccurrence(completed, 'wa.me/919336254564', 'wa.me dedupe')

  // Truncation keeps contact footer intact
  const longBase = 'A'.repeat(400)
  const capped = appendPermanentContactDetails(longBase, { maxChars: 280 })
  assert.ok(capped.length <= 280)
  assert.ok(capped.includes('…'))
  assertHasAllContactLines(capped, 'capped')
})

test('all 8 publishing platform description builders include permanent contact details and respect limits', async () => {
  const post = {
    slug: 'singh-rashi-2027',
    excerpt: 'Singh Rashi 2027 horoscope summary.',
    seo: { youtubeDescription: 'Guru aur Shani ka bada mod.' },
  }
  const job = {
    title: 'Singh Rashi 2027 Horoscope',
    description: 'Guru aur Shani ka bada mod.',
    videoFormat: 'short',
    showContactBranding: false,
  }

  // 1. YouTube (Short gets profile-link guidance; Long stays clean)
  const yt = normalizeYouTubeUploadDescription(job.description, { short: true })
  assert.ok(yt.includes('Guru aur Shani ka bada mod.'))
  assert.ok(yt.includes('#Shorts'))
  assert.match(yt, /channel profile for clickable/i)
  assertHasAllContactLines(yt, 'YouTube')
  assert.ok(yt.length <= 5000)
  const ytLong = normalizeYouTubeUploadDescription(job.description, { short: false })
  assert.doesNotMatch(ytLong, /channel profile for clickable/i)
  assertHasAllContactLines(ytLong, 'YouTube Long')
  const ytAgain = normalizeYouTubeUploadDescription(yt, { short: true })
  assertSingleOccurrence(ytAgain, PERMANENT_CONTACT_CALL, 'YouTube dedupe')

  // 2. AheadTerra Blog (wired in aiVideoHttp.js ensureVideoAsset) + Pinterest fallback Destination Link
  const aiVideoHttpSource = await readFile(new URL('../lib/aiVideoHttp.js', import.meta.url), 'utf8')
  assert.match(aiVideoHttpSource, /description:\s*appendPermanentContactDetails\(String\(job\.description \|\| sourcePost\?\.excerpt \|\| ''\), \{ maxChars: 5000 \}\)/)
  assert.match(aiVideoHttpSource, /const destinationLink = slug \? `https:\/\/aheadterra\.com\/blog\/\$\{slug\}` : 'https:\/\/aheadterra\.com'/)
  assert.match(aiVideoHttpSource, /link: destinationLink/)
  const blogDesc = appendPermanentContactDetails(job.description, { maxChars: 5000 })
  assert.ok(blogDesc.includes('Guru aur Shani ka bada mod.'))
  assertHasAllContactLines(blogDesc, 'Blog')

  // 3. Facebook
  const fb = buildFacebookVideoDescription(job, post)
  assert.ok(fb.includes('Guru aur Shani ka bada mod.'))
  assert.ok(fb.includes('https://aheadterra.com/blog/singh-rashi-2027'))
  assertHasAllContactLines(fb, 'Facebook')
  assert.ok(fb.length <= 5000)

  // 4. Instagram Reels (includes Bio / Story guidance)
  const ig = buildInstagramReelCaption(job, post)
  assert.ok(ig.includes('Guru aur Shani ka bada mod.'))
  assert.ok(ig.includes('https://aheadterra.com/blog/singh-rashi-2027'))
  assert.match(ig, /Bio \/ Story link/i)
  assertHasAllContactLines(ig, 'Instagram')
  assert.ok(ig.length <= 2200)

  // 5. Telegram
  const tg = buildTelegramVideoCaption(job, post)
  assert.ok(tg.includes('Guru aur Shani ka bada mod.'))
  assert.ok(tg.includes('https://aheadterra.com/blog/singh-rashi-2027'))
  assertHasAllContactLines(tg, 'Telegram')
  assert.ok(tg.length <= TELEGRAM_CAPTION_LIMIT)

  // 6. LinkedIn
  const li = buildLinkedInPostCommentary(job, post)
  assert.ok(li.includes('Guru aur Shani ka bada mod.'))
  assert.ok(li.includes('https://aheadterra.com/blog/singh-rashi-2027'))
  assertHasAllContactLines(li, 'LinkedIn')
  assert.ok(li.length <= LINKEDIN_MAX_COMMENTARY_LENGTH)

  // 7. X (280 char cap)
  const xText = buildXPostText(job, post)
  assertHasAllContactLines(xText, 'X')
  assert.ok(xText.length <= X_MAX_POST_LENGTH)

  // 8. Threads (500 char cap)
  const threads = buildThreadsPostText(job, post)
  assert.ok(threads.includes('https://aheadterra.com/blog/singh-rashi-2027'))
  assertHasAllContactLines(threads, 'Threads')
  assert.ok(threads.length <= THREADS_TEXT_LIMIT)
})

test('long X and Threads inputs still preserve contact footer within platform limits', () => {
  const longJob = { title: 'Very long horoscope title '.repeat(20), description: 'Detailed astrology forecast '.repeat(40) }
  const post = { slug: 'long-post-slug' }

  const xLong = buildXPostText(longJob, post)
  assert.ok(xLong.length <= X_MAX_POST_LENGTH)
  assertHasAllContactLines(xLong, 'X long')

  const threadsLong = buildThreadsPostText(longJob, post)
  assert.ok(threadsLong.length <= THREADS_TEXT_LIMIT)
  assertHasAllContactLines(threadsLong, 'Threads long')
  assert.equal(PERMANENT_CONTACT_FOOTER.split('\n').length, 3)
})
