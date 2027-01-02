import { readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { createHash, randomUUID } from 'node:crypto'
import sharp from 'sharp'
import { authenticateAheadTerraJwt, getAheadTerraToken } from './aheadterraAuth.js'
import {
  BLOG_TAGS_MAX_ROWS,
  YOUTUBE_DESCRIPTION_MAX_CHARS,
  extractPlainTextFromLexical,
  generateAiVideoPlan,
  generateOpeningHook,
  generateThreeParagraphShortRewrite,
  generateUnifiedSeoMetadata,
  normalizeYouTubeDescription,
  normalizeYouTubeTags,
} from './aiBlog.js'
import { findAiVoice, publicAiVoiceCatalog } from './aiVoiceCatalog.js'
import { estimateJobTtsCost, estimateSceneTtsCost } from './aiVoiceCost.js'
import {
  assertSceneTtsWithinSpendCeiling,
  consumeVoiceAuditionApproval,
  createVoiceAuditionApproval,
  releaseSceneTtsWindowSlot,
  reserveSceneTtsWindowSlot,
  voiceAuditionCacheKey,
  voiceAuditionRequestHash,
  voiceAuditionScriptHash,
} from './aiVoiceAudition.js'
import { isVideoSceneTtsEnabled, maxSingleRequestTtsChars } from './aiVoiceProviders.js'
import {
  buildSceneVisualPrompt,
  claimCloudflareImageRequest,
  cloudflareAccountId,
  cloudflareImageRequestState,
  cloudflareImageReadiness,
  cloudflareImageRequestHash,
  completeCloudflareImageRequest,
  estimateFluxKlein4bNeurons,
  generateCloudflareSceneImage,
  inspectPrimaryThumbnailLock,
  isCloudflareSceneImagesEnabled,
  persistCloudflareImageResult,
  persistCloudflareImageResultWithR2Backup,
  primaryThumbnailActiveLockIdentity,
  publicLockRecoverySummary,
  recoverCloudflareImageFromR2,
  recoverCloudflareImageResult,
  releaseCloudflareImageRequest,
  releaseStalePrimaryThumbnailLock,
  reserveCloudflareImageSlot,
  updateCloudflareImageRequest,
} from './cloudflareSceneImages.js'
import { validateIncomingMedia } from './mediaValidation.js'
import {
  MAX_VISUAL_PROMPT_LENGTH,
  buildPrimaryThumbnailConcept,
  buildPrimaryThumbnailConcepts,
  composePrimaryThumbnail,
  primaryThumbnailDimensions,
} from './primaryThumbnail.js'
import { composeSceneTextOverlay, composeThumbnailTextOverlay, parseThreeParagraphShortInput } from './shortThreeParagraph.js'
import { composeTopSceneOverlay, extractTrailingParentheticalOverlay } from './manualPromptOverlay.js'
import {
  buildPixabaySearchQuery,
  findReusableCachedVisual,
} from './pixabayMedia.js'
import { normalizeBlogSlug } from './blog.js'
import {
  decryptYouTubeToken,
  findYouTubeConnection,
  publicYouTubeStatus,
  verifyYouTubeChannel,
  youtubeOAuthClient,
} from './youtubeOAuth.js'
import {
  decryptFacebookToken,
  findFacebookConnection,
  publicFacebookStatus,
} from './facebookOAuth.js'
import {
  buildFacebookVideoDescription,
  publishVideoToFacebookPage,
} from './facebookPublish.js'
import {
  buildInstagramReelCaption,
  publishReelToInstagram,
} from './instagramPublish.js'
import {
  findPinterestConnection,
  getValidPinterestAccessToken,
  listPinterestBoards,
  publicPinterestStatus,
} from './pinterestOAuth.js'
import {
  PINTEREST_PUBLISH_BUDGET_MS,
  buildPinterestPinDescription,
  publishVideoPinToPinterest,
} from './pinterestPublish.js'
import {
  TELEGRAM_MULTIPART_MAX_BYTES,
  TELEGRAM_URL_UPLOAD_MAX_BYTES,
  buildTelegramVideoCaption,
  checkTelegramStatus,
  prepareTelegramThumbnail,
  publishVideoToTelegram,
  sanitizeTelegramErrorMessage,
} from './telegramPublish.js'
import {
  findLinkedInConnection,
  getValidLinkedInAccessToken,
  publicLinkedInStatus,
  sanitizeLinkedInErrorMessage,
} from './linkedinOAuth.js'
import {
  LINKEDIN_MAX_VIDEO_BYTES,
  buildLinkedInPostCommentary,
  publishVideoToLinkedIn,
} from './linkedinPublish.js'
import {
  findXConnection,
  getValidXAccessToken,
  publicXStatus,
  sanitizeXErrorMessage,
} from './xOAuth.js'
import {
  X_MAX_VIDEO_BYTES,
  X_MAX_VIDEO_DURATION_SECONDS,
  buildXPostText,
  publishVideoToX,
  resolveEffectiveXDurationSeconds,
  resolveStoredXDurationSeconds,
} from './xPublish.js'
import {
  findThreadsConnection,
  getValidThreadsAccessToken,
  publicThreadsStatus,
} from './threadsOAuth.js'
import {
  THREADS_PUBLISH_BUDGET_MS,
  buildThreadsPostText,
  publishToThreads,
} from './threadsPublish.js'
import { appendPermanentContactDetails } from './contactFooter.js'
import {
  DEFAULT_BRANDING_CTA_TEXT,
  DEFAULT_SPOKEN_CTA_TEXT,
  appendBrandedOutroAndCta,
  appendSpokenCtaOnce,
  checkOutroDurationImpact,
  clampOutroDurationSeconds,
  normalizeBrandingCtaSettings,
} from './brandingOutro.js'
import {
  applyContactBrandingOverlay,
  assertSyncLabsOutputAvailable,
  buildBurnedCaptionFilter,
  buildCaptionFfmpegEnv,
  buildSrt,
  shouldBurnCaptionsForTargets,
  buildTimedHindiSrtFromJob,
  buildSceneAwareVisualSegments,
  combineScenes,
  concatAudioFiles,
  createThumbnail,
  downloadR2Object,
  downloadUrl,
  estimateNarrationDuration,
  getFfmpegPath,
  getR2RecoveryObject,
  headR2Object,
  inferRequiresSyntheticMediaDisclosure,
  listYouTubePlaylists,
  normalizeYouTubePrivacyStatus,
  pollSyncLabsGeneration,
  probeMediaDuration,
  putR2RecoveryObject,
  renderAnimeScene,
  renderFaceFreeScene,
  renderVisualTimelineVideo,
  replaceVideoAudio,
  renderLipSyncScene,
  resolveUnifiedYouTubeMetadata,
  splitVideoScenes,
  submitSyncLabsGeneration,
  syncLabsOutputExpiry,
  synthesizeHindiAudio,
  synthesizeJobSceneAudio,
  trimAudio,
  uploadToYouTube,
  uploadPublicMediaR2Object,
  uploadVideoArtifact,
  validateVideoJobInput,
  validateSyncLabsDuration,
  videoSpec,
  withVideoWorkspace,
} from './aiVideo.js'

const sceneImageJobsInFlight = new Set()
const FRESH_SCENE_CANDIDATE_SPEC = Object.freeze({
  videoFormat: 'short',
  width: 1080,
  height: 1920,
})
const THREE_PARAGRAPH_PROMPT_MODEL = '@cf/meta/llama-3.1-8b-instruct'
const THREE_PARAGRAPH_IMAGE_MODEL = '@cf/black-forest-labs/flux-2-klein-4b'
const THREE_PARAGRAPH_IMAGE_WIDTH = 576
const THREE_PARAGRAPH_IMAGE_HEIGHT = 1024
const PORTRAIT_9_16_RATIO = 9 / 16
const PORTRAIT_9_16_TOLERANCE = 0.03

function normalizeScenePrompt(value) {
  return String(value || '')
    .trim()
    .replace(/^["'`]+|["'`]+$/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

function countPromptWords(value) {
  const normalized = normalizeScenePrompt(value)
  return normalized ? normalized.split(/\s+/).filter(Boolean).length : 0
}

const SCENE_PROMPT_STYLE_TAIL_WORDS = Object.freeze([
  'with', 'natural', 'golden', 'hour', 'sunlight,', 'crisp', 'candid',
  'DSLR', 'depth,', 'clean', 'empty', 'left', 'negative', 'space,',
  'balanced', 'minimalist', 'modern', 'Western', 'framing,', 'soft',
  'realistic', 'shadows,', 'and', 'authentic', 'uncluttered', 'photorealistic',
  'atmosphere.',
])

function enforceExactPromptWordCount(value, targetWords = 35) {
  const normalized = normalizeScenePrompt(value)
  const words = normalized ? normalized.split(/\s+/).filter(Boolean) : []
  if (!words.length) return ''
  if (words.length > targetWords) {
    return words.slice(0, targetWords).join(' ')
  }
  if (words.length < targetWords) {
    const padded = [...words]
    for (let i = 0; padded.length < targetWords; i += 1) {
      padded.push(SCENE_PROMPT_STYLE_TAIL_WORDS[i % SCENE_PROMPT_STYLE_TAIL_WORDS.length])
    }
    return padded.join(' ')
  }
  return words.join(' ')
}

async function assertPortraitNineSixteenImage(buffer) {
  const meta = await sharp(buffer).metadata().catch(() => null)
  const actualWidth = Number(meta?.width || 0)
  const actualHeight = Number(meta?.height || 0)
  if (!Number.isFinite(actualWidth) || !Number.isFinite(actualHeight) || actualWidth <= 0 || actualHeight <= 0) {
    throw Object.assign(
      new Error('Generated scene image dimensions could not be verified; portrait 9:16 is required.'),
      { code: 'invalid_scene_aspect_ratio', status: 502 },
    )
  }
  const actualRatio = actualWidth / actualHeight
  if (actualHeight <= actualWidth || Math.abs(actualRatio - PORTRAIT_9_16_RATIO) > PORTRAIT_9_16_TOLERANCE) {
    throw Object.assign(
      new Error(`Generated scene image must be portrait 9:16, but received ${actualWidth}x${actualHeight}.`),
      { code: 'invalid_scene_aspect_ratio', status: 502 },
    )
  }
  return { width: actualWidth, height: actualHeight }
}

function extractParenthesesText(text, fallbackText = '') {
  const source = String(text || '')
  const match = source.match(/\(([^()]+)\)/)
  if (match?.[1]) return match[1].trim()
  return String(fallbackText || '').trim()
}

function buildThreeParagraphCombinedPrompt(scenePrompt, bracketText) {
  const cleanScene = String(scenePrompt || '').trim()
  const cleanBracket = String(bracketText || '').trim()
  if (!cleanBracket) return cleanScene
  return `${cleanScene} In the clean space on the left, large bold metallic gold 3D typography text reading "${cleanBracket}" with a subtle dark drop shadow, crisp readable thumbnail text.`
}

async function generateThreeParagraphScenePrompt({
  paragraphText,
  env = process.env,
  fetchImpl = fetch,
  timeoutMs = 45_000,
}) {
  const accountId = cloudflareAccountId(env)
  const apiToken = String(env.CLOUDFLARE_AI_API_TOKEN || env.CLOUDFLARE_API_TOKEN || '').trim()
  if (!accountId || !apiToken) {
    throw Object.assign(new Error('Cloudflare Workers AI credentials are not configured.'), {
      code: 'cloudflare_ai_not_configured',
      status: 503,
    })
  }
  const cleanParagraph = String(paragraphText || '').trim()
  if (!cleanParagraph) {
    throw Object.assign(new Error('Paragraph text is required to generate a scene prompt.'), {
      code: 'invalid_visual_prompt',
      status: 400,
    })
  }
  const systemInstruction = [
    'Return ONLY an exactly 35-word English visual scene prompt describing the mood and meaning of the paragraph.',
    'Strictly Western real-world environment: modern European/American cityscapes, scenic coastal roads, contemporary minimalist interiors, Western lifestyle/models.',
    'Candid, photorealistic DSLR photography, 35mm lens realism, natural golden-hour lighting.',
    'Keep clean, empty negative space on the LEFT for typography.',
    'No existing text, lettering, logos, watermarks or graphics in the scene.',
    'Output only the 35-word scene prompt with no quotes, headings, or extra commentary.',
  ].join(' ')

  const redactCfError = (text) => String(text || '')
    .replace(/Bearer\s+\S+/gi, 'Bearer [redacted]')
    .replace(/((?:api[_-]?token|access[_-]?token|authorization)\s*[:=]\s*)["']?[^"'\s,}]+/gi, '$1[redacted]')
    .slice(0, 240)

  let lastPrompt = ''
  let lastWordCount = 0
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), timeoutMs)
    let response
    try {
      const url = `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(accountId)}/ai/run/${THREE_PARAGRAPH_PROMPT_MODEL}`
      const delta = 35 - lastWordCount
      const correction = delta > 0 ? `add ${delta} words` : `remove ${Math.abs(delta)} words`
      const userContent = attempt === 0
        ? cleanParagraph
        : `${cleanParagraph}\n\nIMPORTANT: Your previous response had ${lastWordCount} words after whitespace normalization. Rewrite it to contain EXACTLY 35 words (${correction}). Count carefully.`
      response = await fetchImpl(url, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messages: [
            { role: 'system', content: systemInstruction },
            { role: 'user', content: userContent },
          ],
          max_tokens: 120,
        }),
        signal: controller.signal,
      })
    } catch (error) {
      throw Object.assign(new Error('Cloudflare Workers AI scene prompt request failed.'), {
        code: error?.name === 'AbortError' ? 'cloudflare_ai_timeout' : 'cloudflare_ai_network_error',
        status: 502,
      })
    } finally {
      clearTimeout(timer)
    }

    if (!response.ok) {
      const responseText = await response.text().catch(() => '')
      const safeDetail = redactCfError(responseText)
      throw Object.assign(new Error(`Cloudflare Workers AI prompt model returned HTTP ${response.status}${safeDetail ? `: ${safeDetail}` : ''}`), {
        code: response.status === 429 ? 'cloudflare_daily_quota_exceeded' : 'cloudflare_ai_failed',
        status: response.status === 429 ? 429 : 502,
      })
    }

    const json = await response.json().catch(() => null)
    const cleanedPrompt = normalizeScenePrompt(json?.result?.response ?? json?.response ?? '')
    if (!cleanedPrompt) {
      throw Object.assign(new Error('Cloudflare Workers AI returned an empty scene prompt.'), {
        code: 'cloudflare_scene_prompt_empty',
        status: 502,
      })
    }
    lastPrompt = cleanedPrompt
    lastWordCount = countPromptWords(cleanedPrompt)
    if (lastWordCount === 35) return cleanedPrompt
  }

  // Small 8B models frequently miss exact 35-word targets by a few words (e.g. 28/32/33 words).
  // Deterministically normalize usable prompts (>= 20 words) to exactly 35 words while still
  // rejecting severely short/unusable outputs.
  if (lastWordCount >= 20) {
    const finalizedPrompt = enforceExactPromptWordCount(lastPrompt, 35)
    if (countPromptWords(finalizedPrompt) === 35) return finalizedPrompt
  }

  throw Object.assign(new Error(`Cloudflare Workers AI scene prompt must be exactly 35 words (received ${lastWordCount} words after retry).`), {
    code: 'cloudflare_scene_prompt_invalid_length',
    status: 502,
  })
}

async function generateThreeParagraphFluxImage({
  prompt,
  width = THREE_PARAGRAPH_IMAGE_WIDTH,
  height = THREE_PARAGRAPH_IMAGE_HEIGHT,
  env = process.env,
  fetchImpl = fetch,
  timeoutMs = 45_000,
}) {
  if (!isCloudflareSceneImagesEnabled(env)) {
    throw Object.assign(new Error('Cloudflare automatic scene image generation is disabled by server configuration.'), {
      code: 'cloudflare_images_disabled',
      status: 503,
    })
  }
  const accountId = cloudflareAccountId(env)
  const apiToken = String(env.CLOUDFLARE_AI_API_TOKEN || env.CLOUDFLARE_API_TOKEN || '').trim()
  if (!accountId || !apiToken) {
    throw Object.assign(new Error('Cloudflare Workers AI credentials are not configured.'), {
      code: 'cloudflare_ai_not_configured',
      status: 503,
    })
  }
  const cleanPrompt = String(prompt || '').trim()
  if (!cleanPrompt) {
    throw Object.assign(new Error('A visual prompt is required for scene image generation.'), {
      code: 'invalid_visual_prompt',
      status: 400,
    })
  }

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  const form = new FormData()
  form.append('prompt', cleanPrompt)
  form.append('width', String(width))
  form.append('height', String(height))
  let response
  try {
    const url = `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(accountId)}/ai/run/${THREE_PARAGRAPH_IMAGE_MODEL}`
    const providerRequest = new Request(url, {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiToken}` },
      body: form,
      signal: controller.signal,
    })
    response = await fetchImpl(providerRequest)
  } catch (error) {
    throw Object.assign(new Error('Cloudflare Workers AI image request failed.'), {
      code: error?.name === 'AbortError' ? 'cloudflare_ai_timeout' : 'cloudflare_ai_network_error',
      status: 502,
    })
  } finally {
    clearTimeout(timer)
  }

  if (!response.ok) {
    const status = response.status === 429 ? 429 : 502
    const responseText = await response.text().catch(() => '')
    let errBody = null
    try {
      errBody = responseText ? JSON.parse(responseText) : null
    } catch {
      errBody = null
    }
    const firstErr = Array.isArray(errBody?.errors) ? errBody.errors[0] : null
    const cfCode = firstErr?.code !== undefined ? ` [${firstErr.code}]` : ''
    const providerMessage = Array.isArray(errBody?.errors)
      ? errBody.errors
        .slice(0, 3)
        .map((item) => String(item?.message || '').trim())
        .filter(Boolean)
        .join('; ')
      : String(errBody?.message || responseText || '').trim()
    const cfMsg = providerMessage
      ? `: ${providerMessage
        .replace(/Bearer\s+\S+/gi, 'Bearer [redacted]')
        .replace(/((?:api[_-]?token|access[_-]?token|authorization)\s*[:=]\s*)["']?[^"'\s,}]+/gi, '$1[redacted]')
        .slice(0, 360)}`
      : ''
    throw Object.assign(new Error(`Cloudflare Workers AI returned HTTP ${response.status}${cfCode}${cfMsg}`), {
      code: response.status === 429 ? 'cloudflare_daily_quota_exceeded' : 'cloudflare_ai_failed',
      status,
      cloudflareStatus: response.status,
      cloudflareCode: firstErr?.code ?? null,
    })
  }

  const contentType = String(response.headers?.get?.('content-type') || '').toLowerCase()
  let buffer
  let mimeType = 'image/png'
  if (contentType.includes('application/json')) {
    const json = await response.json().catch(() => null)
    const b64 = json?.result?.image || json?.image || ''
    buffer = Buffer.from(String(b64), 'base64')
    if (buffer[0] === 0xff && buffer[1] === 0xd8) mimeType = 'image/jpeg'
  } else {
    buffer = Buffer.from(await response.arrayBuffer())
    if (contentType.includes('image/jpeg')) mimeType = 'image/jpeg'
    else if (contentType.includes('image/webp')) mimeType = 'image/webp'
  }

  const ext = mimeType === 'image/jpeg' ? 'jpg' : mimeType === 'image/webp' ? 'webp' : 'png'
  const filename = `scene-${Date.now()}.${ext}`
  await validateIncomingMedia({ filename, mimeType, buffer, size: buffer.length })
  const verified = await assertPortraitNineSixteenImage(buffer)

  return {
    buffer,
    mimeType,
    filename,
    width: verified.width,
    height: verified.height,
    model: THREE_PARAGRAPH_IMAGE_MODEL,
    estimatedNeurons: estimateFluxKlein4bNeurons('short', verified.width, verified.height),
  }
}

function acquireSceneImageInFlightGuard(jobId) {
  const key = String(jobId || '')
  if (!key || sceneImageJobsInFlight.has(key)) return null
  sceneImageJobsInFlight.add(key)
  let released = false
  return () => {
    if (released) return
    released = true
    sceneImageJobsInFlight.delete(key)
  }
}

const LEGACY_FINALIZED_RECOVERY = {
  jobId: '6b283264cbb947e28563e142',
  postId: '6b280491d691564ccb7d253c',
  outputKey: 'aheadterra/video/public/b7f325fb-13d1-4d3b-bf75-08c1b633b8ee/video.mp4',
  subtitleKey: 'aheadterra/video/public/dfbffe4e-644d-4bda-9fc8-b99dad3db70b/captions.hi.srt',
  thumbnailKey: 'aheadterra/video/public/154df5bc-fe02-44ec-9d38-ce3f264e4703/thumbnail.jpg',
  sceneVideoKey: 'aheadterra/video/public/c45ea9d7-b112-4380-80a9-6b7644b96013/scene-0.mp4',
}

function expectedR2Url(key) {
  return `https://media.aheadterra.com/${key}`
}

function textFromLexical(value) {
  const walk = (node) => {
    if (!node || typeof node !== 'object') return ''
    if (node.type === 'text') return String(node.text || '')
    return Array.isArray(node.children) ? node.children.map(walk).join(' ') : ''
  }
  return walk(value?.root || value).replace(/\s+/g, ' ').trim()
}

function sanitizeJobVoiceConfig(voiceConfig) {
  if (!voiceConfig || !voiceConfig.provider || !voiceConfig.model || !voiceConfig.voiceId) return null
  return {
    provider: String(voiceConfig.provider),
    model: String(voiceConfig.model),
    voiceId: String(voiceConfig.voiceId),
    displayName: String(voiceConfig.displayName || voiceConfig.voiceId),
    languageCode: String(voiceConfig.languageCode || ''),
    languageKind: String(voiceConfig.languageKind || ''),
    gender: String(voiceConfig.gender || ''),
    timingMode: String(voiceConfig.timingMode || 'approximate'),
    lockedAt: voiceConfig.lockedAt || '',
  }
}

function publicSceneVisualUrl(visual) {
  const raw = String(visual?.url || '').trim()
  if (!raw) return ''
  const normalizedSceneKey = (key) => String(key || '').replace(
    /^(aheadterra\/media\/public\/)[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\/(scene-[^/]+)$/i,
    '$1$2',
  )
  try {
    const parsed = new URL(raw)
    const host = parsed.hostname.toLowerCase()
    if (host === 'media.aheadterra.com') {
      const key = normalizedSceneKey(parsed.pathname.replace(/^\/+/, ''))
      if (key !== parsed.pathname.replace(/^\/+/, '')) return `https://media.aheadterra.com/${key}`
    }
    if (host === 'r2.cloudflarestorage.com' || host.endsWith('.r2.cloudflarestorage.com')) {
      const parts = parsed.pathname.replace(/^\/+/, '').split('/').filter(Boolean)
      const rawKey = parts.length >= 2 ? parts.slice(1).join('/') : parts.join('/')
      const key = normalizedSceneKey(rawKey)
      if (key) return `https://media.aheadterra.com/${key}`
    }
  } catch {
    // Keep non-URL relative paths (e.g. /api/public-media/file/...) as-is
  }
  return raw
}

const ALLOWED_PUBLISH_TARGET_IDS = new Set([
  'youtube',
  'aheadterra-blog',
  'download-mp4',
  'facebook-page',
  'instagram-reels',
  'pinterest-video-pin',
  'whatsapp-status',
  'telegram-channel',
  'linkedin',
  'x',
  'threads',
  'other',
])

const PUBLISH_TARGET_RULES = {
  'facebook-page': { formats: ['short', 'long'], maxDurationSeconds: 1200 },
  'instagram-reels': { formats: ['short', 'long'], maxDurationSeconds: 900 },
  'pinterest-video-pin': { formats: ['short', 'long'], maxDurationSeconds: 900 },
  'whatsapp-status': { formats: ['short'] },
  linkedin: { formats: ['short', 'long'], maxDurationSeconds: 900 },
  x: { formats: ['short', 'long'], maxDurationSeconds: 1200 },
  threads: { formats: ['short', 'long'], maxDurationSeconds: 300 },
}

export function normalizePublishTargets(rawTargets, { videoFormat = 'short', durationSeconds = 60 } = {}) {
  if (!Array.isArray(rawTargets)) return []
  const format = videoFormat === 'long' ? 'long' : 'short'
  const duration = Number(durationSeconds || 0)
  const seen = new Set()
  const out = []
  for (const item of rawTargets) {
    const id = String(item || '').trim().toLowerCase()
    if (!id || seen.has(id) || !ALLOWED_PUBLISH_TARGET_IDS.has(id)) continue
    const rule = PUBLISH_TARGET_RULES[id]
    if (rule) {
      if (!rule.formats.includes(format)) continue
      if (rule.maxDurationSeconds && Number.isFinite(duration) && duration > rule.maxDurationSeconds) continue
    }
    seen.add(id)
    out.push(id)
  }
  return out
}

export function publicJob(job) {
  const avatar = job.avatar && typeof job.avatar === 'object' ? job.avatar : null
  const bgm = job.backgroundMusic && typeof job.backgroundMusic === 'object' ? job.backgroundMusic : null
  const brandingPhotoRel = job.brandingPhoto && typeof job.brandingPhoto === 'object' ? job.brandingPhoto : null
  const brandingPhotoLandscapeRel = job.brandingPhotoLandscape && typeof job.brandingPhotoLandscape === 'object' ? job.brandingPhotoLandscape : null
  const primaryThumbnail = job.primaryThumbnail && typeof job.primaryThumbnail === 'object' ? job.primaryThumbnail : null
  const approved = job.approved === true && Boolean(job.outputKey) && job.approvedOutputKey === job.outputKey
  const generationBusy = ['rendering', 'uploading'].includes(job.status)
  const generationEditable = !approved && !generationBusy && ['draft', 'script-ready', 'failed', 'lip-sync-failed'].includes(job.status)
  return {
    id: String(job.id || job._id),
    postId: String(job.post?.id || job.post || ''),
    title: job.title,
    videoFormat: job.videoFormat,
    videoMode: job.videoMode,
    burnSubtitles: job.burnSubtitles !== false,
    showContactBranding: job.showContactBranding === true,
    brandingCtaEnabled: job.brandingCtaEnabled === true,
    brandingSpokenCtaEnabled: job.brandingSpokenCtaEnabled === true,
    brandingOnScreenCtaEnabled: job.brandingOnScreenCtaEnabled === true,
    brandingOutroEnabled: job.brandingOutroEnabled === true,
    brandingOutroDurationSec: clampOutroDurationSeconds(job.brandingOutroDurationSec, 4),
    brandingCtaText: String(job.brandingCtaText || DEFAULT_BRANDING_CTA_TEXT),
    brandingSpokenCtaText: String(job.brandingSpokenCtaText || DEFAULT_SPOKEN_CTA_TEXT),
    brandingCtaAppended: job.brandingCtaAppended === true,
    brandingPhotoId: String(brandingPhotoRel?.id || job.brandingPhoto || ''),
    brandingPhotoUrl: brandingPhotoRel
      ? (brandingPhotoRel._objectKey && brandingPhotoRel.filename
        ? `https://media.aheadterra.com/aheadterra/media/public/${brandingPhotoRel._objectKey}/${brandingPhotoRel.filename}`
        : String(brandingPhotoRel.url || ''))
      : '',
    brandingPhotoLandscapeId: String(brandingPhotoLandscapeRel?.id || job.brandingPhotoLandscape || ''),
    brandingPhotoLandscapeUrl: brandingPhotoLandscapeRel
      ? (brandingPhotoLandscapeRel._objectKey && brandingPhotoLandscapeRel.filename
        ? `https://media.aheadterra.com/aheadterra/media/public/${brandingPhotoLandscapeRel._objectKey}/${brandingPhotoLandscapeRel.filename}`
        : String(brandingPhotoLandscapeRel.url || ''))
      : '',
    publishTargets: Array.isArray(job.publishTargets) ? job.publishTargets : [],
    otherPlatformLabel: String(job.otherPlatformLabel || ''),
    backgroundMusicId: String(bgm?.id || job.backgroundMusic || ''),
    backgroundMusicLabel: String(bgm?.altText || bgm?.filename || ''),
    backgroundMusicVolume: typeof job.backgroundMusicVolume === 'number' ? job.backgroundMusicVolume : 0.1,
    durationSeconds: job.durationSeconds,
    outputDurationSec: Number(job.outputDurationSec || 0),
    languageKind: job.languageKind || '',
    voiceConfig: sanitizeJobVoiceConfig(job.voiceConfig),
    avatarId: String(avatar?.id || job.avatar || ''),
    avatarKind: avatar?.siteKey === 'vlog' ? 'personal-avatar' : 'media-avatar',
    avatarLabel: avatar?.siteKey === 'vlog' ? 'My Personal Avatar' : String(avatar?.altText || avatar?.filename || ''),
    script: job.script || '',
    primaryThumbnailCandidates: (job.primaryThumbnailCandidates || []).map((candidate) => {
      const background = candidate.backgroundMedia && typeof candidate.backgroundMedia === 'object' ? candidate.backgroundMedia : null
      const composite = candidate.compositeMedia && typeof candidate.compositeMedia === 'object' ? candidate.compositeMedia : null
      return {
        ...candidate,
        backgroundMediaId: String(background?.id || candidate.backgroundMedia || ''),
        backgroundMediaUrl: publicSceneVisualUrl(background),
        compositeMediaId: String(composite?.id || candidate.compositeMedia || ''),
        compositeMediaUrl: publicSceneVisualUrl(composite),
      }
    }),
    primaryThumbnailId: String(primaryThumbnail?.id || job.primaryThumbnail || ''),
    primaryThumbnailUrl: publicSceneVisualUrl(primaryThumbnail),
    primaryThumbnailHeadline: String(job.primaryThumbnailHeadline || ''),
    primaryThumbnailApproved: job.primaryThumbnailApproved === true,
    primaryThumbnailApprovedAt: job.primaryThumbnailApprovedAt || '',
    visualTimeline: (job.visualTimeline || []).map((item) => {
      const visual = item.visualMedia && typeof item.visualMedia === 'object' ? item.visualMedia : null
      return {
        ...item,
        visualMediaId: String(visual?.id || item.visualMedia || ''),
        visualMediaUrl: publicSceneVisualUrl(visual),
      }
    }),
    supportingVisualCandidates: supportingVisualCandidates(job),
    visualTimelineApproved: visualTimelineApprovalIsCurrent(job),
    visualTimelineApprovedAt: visualTimelineApprovalIsCurrent(job) ? (job.visualTimelineApprovedAt || '') : '',
    visualTimelineApprovalSignature: visualTimelineApprovalIsCurrent(job)
      ? String(job.visualTimelineApprovalSignature || '')
      : '',
    scenes: (job.scenes || []).map((scene) => {
      const visual = scene.visualMedia && typeof scene.visualMedia === 'object' ? scene.visualMedia : null
      const includeFaceFreeFields = job.videoMode === 'face-free-scenes' || job.videoMode === 'hybrid-face-scenes'
      return {
        ...scene,
        id: undefined,
        providerIdempotencyKey: undefined,
        providerImageUrl: undefined,
        providerAudioUrl: undefined,
        ...(includeFaceFreeFields ? {
          sceneMode: scene.sceneMode || 'face-free',
          visualPrompt: String(scene.visualPrompt || ''),
          overlayText: String(scene.overlayText || ''),
          visualMediaId: String(visual?.id || scene.visualMedia || ''),
          visualCandidates: (scene.visualCandidates || []).map((candidate) => {
            const candidateVisual = candidate.visualMedia && typeof candidate.visualMedia === 'object'
              ? candidate.visualMedia
              : null
            return {
              ...candidate,
              visualMediaId: String(candidateVisual?.id || candidate.visualMedia || ''),
              visualMediaUrl: publicSceneVisualUrl(candidateVisual),
              visualMediaLabel: String(candidateVisual?.altText || candidateVisual?.filename || ''),
              visualMediaMimeType: String(candidateVisual?.mimeType || ''),
            }
          }),
          selectedVisualCandidates: (scene.selectedVisualCandidates || []).map((selected) => {
            const candidateId = String(selected.candidateId || '')
            const candidate = (scene.visualCandidates || []).find((item) => (
              String(item.candidateId || '') === candidateId
            ))
            const candidateVisual = selected.visualMedia && typeof selected.visualMedia === 'object'
              ? selected.visualMedia
              : candidate?.visualMedia && typeof candidate.visualMedia === 'object'
                ? candidate.visualMedia
                : null
            return {
              candidateId,
              visualMediaId: String(candidateVisual?.id || selected.visualMedia?.id || selected.visualMedia || candidate?.visualMedia?.id || ''),
              visualMediaUrl: publicSceneVisualUrl(candidateVisual),
            }
          }),
          visualApproved: scene.visualApproved === true,
          scriptApproved: scene.scriptApproved === true,
          audioApproved: scene.audioApproved === true,
          audioDurationSec: Number(scene.audioDurationSec || 0) || 0,
          audioUrl: scene.audioKey ? `https://media.aheadterra.com/${scene.audioKey}` : '',
          subtitleUrl: scene.subtitleKey ? `https://media.aheadterra.com/${scene.subtitleKey}` : '',
          visualMediaUrl: publicSceneVisualUrl(visual),
          visualMediaMimeType: String(visual?.mimeType || ''),
          visualMediaLabel: String(visual?.altText || visual?.filename || ''),
          visualSourceProvider: String(visual?.sourceProvider || ''),
          visualSourceAuthor: String(visual?.sourceAuthor || ''),
          visualSourceLicense: String(visual?.sourceLicense || ''),
          visualSourceUrl: String(visual?.sourceUrl || ''),
        } : {}),
        submissionNeedsReconciliation: Boolean(scene.providerIdempotencyKey && !scene.providerGenerationId),
        videoUrl: scene.videoKey ? `https://media.aheadterra.com/${scene.videoKey}` : '',
      }
    }),
    syncLabsTest: job.syncLabsTest ? {
      ...job.syncLabsTest,
      providerIdempotencyKey: undefined,
      providerImageUrl: undefined,
      providerAudioUrl: undefined,
    } : null,
    status: job.status,
    provider: job.provider || '',
    approved,
    actions: {
      generateScript: generationEditable,
      generateScenes: generationEditable && Boolean(String(job.script || '').trim()),
      approve: job.status === 'preview-ready' && Boolean(job.outputKey && job.outputUrl),
      publish: approved && !job.sitePublishedAt,
      saveToLibrary: approved,
      createVideoPost: approved && !job.independentVideoPost,
      uploadToYouTube: approved && Boolean(job.outputUrl) && !job.youtubeVideoId && job.status !== 'uploading',
      publishToFacebook: approved && Boolean(job.outputUrl) && !job.facebookVideoId && job.facebookPublishStatus !== 'publishing' && job.facebookPublishStatus !== 'uncertain',
      publishToInstagram: approved && job.videoFormat === 'short' && Boolean(job.outputUrl) && !job.instagramMediaId && job.instagramPublishStatus !== 'publishing' && job.instagramPublishStatus !== 'uncertain',
      publishToPinterest: approved && Boolean(job.outputUrl) && !job.pinterestPinId && job.pinterestPublishStatus !== 'publishing' && job.pinterestPublishStatus !== 'uncertain',
      publishToTelegram: approved && Boolean(job.outputUrl) && !job.telegramMessageId && job.telegramPublishStatus !== 'publishing' && job.telegramPublishStatus !== 'uncertain',
      publishToLinkedIn: approved && Boolean(job.outputUrl) && !job.linkedinPostUrn && job.linkedinPublishStatus !== 'publishing' && job.linkedinPublishStatus !== 'uncertain',
      publishToX: approved && Boolean(job.outputUrl) && !job.xPostId && job.xPublishStatus !== 'publishing' && job.xPublishStatus !== 'uncertain',
      publishToThreads: approved && job.videoFormat === 'short' && Boolean(job.outputUrl) && !job.threadsPostId && job.threadsPublishStatus !== 'publishing' && job.threadsPublishStatus !== 'uncertain',
    },
    outputUrl: job.outputUrl || '',
    combinedAudioKey: String(job.combinedAudioKey || ''),
    combinedAudioUrl: job.combinedAudioKey ? `https://media.aheadterra.com/${job.combinedAudioKey}` : '',
    combinedAudioDurationSec: Number(job.combinedAudioDurationSec || 0) || 0,
    thumbnailUrl: job.thumbnailUrl || '',
    sitePublishedAt: job.sitePublishedAt || '',
    sitePublishedPostId: String(job.sitePublishedPostId || ''),
    sitePublishedVideoId: String(job.sitePublishedVideoId || ''),
    videoAssetId: String(job.videoAsset?.id || job.videoAsset || ''),
    independentVideoPostId: String(job.independentVideoPost?.id || job.independentVideoPost || ''),
    youtubeVideoId: job.youtubeVideoId || '',
    youtubeUrl: job.youtubeUrl || '',
    youtubeStudioEditUrl: job.youtubeVideoId ? `https://studio.youtube.com/video/${job.youtubeVideoId}/edit` : '',
    youtubePrivacyStatus: normalizeYouTubePrivacyStatus(job.youtubePrivacyStatus, 'public'),
    youtubeMadeForKids: typeof job.youtubeMadeForKids === 'boolean' ? job.youtubeMadeForKids : false,
    youtubeAlteredContent: typeof job.youtubeAlteredContent === 'boolean'
      ? job.youtubeAlteredContent
      : inferRequiresSyntheticMediaDisclosure(job),
    youtubePlaylistId: String(job.youtubePlaylistId || ''),
    youtubePlaylistTitle: String(job.youtubePlaylistTitle || ''),
    youtubePrivacyVerified: String(job.youtubePrivacyVerified || ''),
    youtubeCaptionStatus: String(job.youtubeCaptionStatus || ''),
    youtubePlaylistStatus: String(job.youtubePlaylistStatus || ''),
    facebookVideoId: String(job.facebookVideoId || ''),
    facebookPostUrl: String(job.facebookPostUrl || ''),
    facebookPublishStatus: String(job.facebookPublishStatus || ''),
    facebookPublishedAt: job.facebookPublishedAt || '',
    facebookLastError: String(job.facebookLastError || ''),
    instagramMediaId: String(job.instagramMediaId || ''),
    instagramContainerId: String(job.instagramContainerId || ''),
    instagramPermalink: String(job.instagramPermalink || ''),
    instagramPublishStatus: String(job.instagramPublishStatus || ''),
    instagramPublishedAt: job.instagramPublishedAt || '',
    instagramLastError: String(job.instagramLastError || ''),
    pinterestMediaId: String(job.pinterestMediaId || ''),
    pinterestPinId: String(job.pinterestPinId || ''),
    pinterestPinUrl: String(job.pinterestPinUrl || ''),
    pinterestBoardId: String(job.pinterestBoardId || ''),
    pinterestPublishStatus: String(job.pinterestPublishStatus || ''),
    pinterestPublishedAt: job.pinterestPublishedAt || '',
    pinterestLastError: String(job.pinterestLastError || ''),
    telegramMessageId: String(job.telegramMessageId || ''),
    telegramPostUrl: String(job.telegramPostUrl || ''),
    telegramChatId: String(job.telegramChatId || ''),
    telegramPublishStatus: String(job.telegramPublishStatus || ''),
    telegramPublishedAt: job.telegramPublishedAt || '',
    telegramLastError: String(job.telegramLastError || ''),
    linkedinVideoUrn: String(job.linkedinVideoUrn || ''),
    linkedinPostUrn: String(job.linkedinPostUrn || ''),
    linkedinPostUrl: String(job.linkedinPostUrl || ''),
    linkedinPublishStatus: String(job.linkedinPublishStatus || ''),
    linkedinPublishedAt: job.linkedinPublishedAt || '',
    linkedinLastError: String(job.linkedinLastError || ''),
    xMediaId: String(job.xMediaId || ''),
    xPostId: String(job.xPostId || ''),
    xPostUrl: String(job.xPostUrl || ''),
    xPublishStatus: String(job.xPublishStatus || ''),
    xPublishedAt: job.xPublishedAt || '',
    xLastError: String(job.xLastError || ''),
    threadsContainerId: String(job.threadsContainerId || ''),
    threadsPostId: String(job.threadsPostId || ''),
    threadsPostUrl: String(job.threadsPostUrl || ''),
    threadsPublishStatus: String(job.threadsPublishStatus || ''),
    threadsPublishedAt: job.threadsPublishedAt || '',
    threadsLastError: String(job.threadsLastError || ''),
    lastError: job.lastError || '',
    createdAt: job.createdAt,
    updatedAt: job.updatedAt,
  }
}

function assertGenerationActionAvailable(job, action, allowedStatuses = ['draft', 'script-ready', 'failed', 'lip-sync-failed']) {
  if (job.status === 'uploading' || (job.status === 'rendering' && !allowedStatuses.includes('rendering'))) {
    throw Object.assign(new Error(`The video job is already ${job.status}. Wait for it to finish before ${action}.`), {
      code: job.status === 'uploading' ? 'youtube_upload_in_progress' : 'video_generation_in_progress',
    })
  }
  if (job.outputKey || job.approved || job.approvedOutputKey) {
    throw Object.assign(new Error('This video output is already approved. Create a separate job to generate a replacement.'), {
      code: 'approved_output_immutable',
    })
  }
  if (!allowedStatuses.includes(job.status)) {
    throw Object.assign(new Error('This job is not in a generation-ready state.'), { code: 'generation_not_ready' })
  }
}

function assertPrimaryThumbnailActionAvailable(job, action) {
  if (job.status === 'uploading' || job.status === 'rendering') {
    throw Object.assign(new Error(`The video job is currently ${job.status}. Wait for it to finish before ${action}.`), {
      code: job.status === 'uploading' ? 'youtube_upload_in_progress' : 'video_generation_in_progress',
      status: 409,
    })
  }
}

function normalizeRelationshipId(value) {
  if (value === undefined) return undefined
  if (value === null || value === '') return null
  if (typeof value === 'string') return value
  if (typeof value === 'object') {
    if (typeof value.toHexString === 'function') return value.toHexString()
    const nested = value.id ?? value._id
    if (nested !== undefined && nested !== null) {
      return typeof nested.toHexString === 'function' ? nested.toHexString() : String(nested)
    }
  }
  return String(value)
}

function isBsonObjectId(value) {
  return Boolean(
    value
    && typeof value === 'object'
    && (typeof value.toHexString === 'function' || value._bsontype === 'ObjectId'),
  )
}

function normalizeSceneForPayloadUpdate(scene) {
  if (!scene || typeof scene !== 'object') return scene
  const normalized = { ...scene }
  if ('visualMedia' in scene) {
    normalized.visualMedia = normalizeRelationshipId(scene.visualMedia)
  }
  if (Array.isArray(scene.visualCandidates)) {
    normalized.visualCandidates = scene.visualCandidates.map((candidate) => ({
      ...candidate,
      visualMedia: normalizeRelationshipId(candidate.visualMedia),
    }))
  }
  if (Array.isArray(scene.selectedVisualCandidates)) {
    normalized.selectedVisualCandidates = scene.selectedVisualCandidates.map((candidate) => ({
      ...candidate,
      visualMedia: normalizeRelationshipId(candidate.visualMedia),
    }))
  }
  return normalized
}

function normalizeScenesForPayloadUpdate(scenes) {
  return Array.isArray(scenes) ? scenes.map(normalizeSceneForPayloadUpdate) : scenes
}

function invalidateSceneVisualRender(scene) {
  return {
    ...scene,
    status: 'pending',
    videoKey: '',
    renderedAt: null,
    error: '',
  }
}

function jobDocId(job) {
  return normalizeRelationshipId(job?.id || job?._id) || ''
}

function withNormalizedJobId(job) {
  if (!job || typeof job !== 'object') return job
  const id = jobDocId(job)
  const next = id && job.id !== id ? { ...job, id } : { ...job }
  if (Array.isArray(next.scenes)) {
    next.scenes = next.scenes.map((scene) => (
      scene && isBsonObjectId(scene.visualMedia)
        ? { ...scene, visualMedia: normalizeRelationshipId(scene.visualMedia) }
        : scene
    ))
  }
  return next
}

function normalizeVisualTimeline(timeline) {
  return (Array.isArray(timeline) ? timeline : [])
    .map((item) => ({
      order: Number(item?.order),
      visualMedia: normalizeRelationshipId(item?.visualMedia),
      durationSeconds: Number(item?.durationSeconds),
    }))
    .sort((a, b) => a.order - b.order)
}

function visualTimelineSignature(timeline) {
  const normalized = normalizeVisualTimeline(timeline)
  if (!normalized.length) return 'v1:none'
  return `v1:${normalized.map((item) => (
    `${item.order}:${item.visualMedia}:${Number(item.durationSeconds).toFixed(3)}`
  )).join('|')}`
}

function supportingVisualCandidates(job) {
  const byId = new Map()
  for (const [index, candidate] of (job?.primaryThumbnailCandidates || []).entries()) {
    const media = candidate?.backgroundMedia && typeof candidate.backgroundMedia === 'object'
      ? candidate.backgroundMedia
      : null
    const id = String(media?.id || media?._id || candidate?.backgroundMedia || '').trim()
    if (!id || byId.has(id) || !String(media?.mimeType || '').startsWith('image/')) continue
    byId.set(id, {
      id,
      url: publicSceneVisualUrl(media),
      mimeType: String(media.mimeType || ''),
      altText: String(media.altText || candidate?.headline || `Image candidate ${index + 1}`),
      filename: String(media.filename || ''),
      sceneHeading: String(candidate?.headline || `Image candidate ${index + 1}`),
    })
  }
  for (const scene of job?.scenes || []) {
    const media = scene?.visualMedia && typeof scene.visualMedia === 'object' ? scene.visualMedia : null
    const id = String(media?.id || media?._id || scene?.visualMedia || '').trim()
    if (!id || byId.has(id) || !String(media?.mimeType || '').startsWith('image/')) continue
    byId.set(id, {
      id,
      url: publicSceneVisualUrl(media),
      mimeType: String(media.mimeType || ''),
      altText: String(media.altText || scene?.heading || ''),
      filename: String(media.filename || ''),
      sceneHeading: String(scene?.heading || ''),
    })
  }
  return [...byId.values()]
}

function visualTimelineApprovalIsCurrent(job) {
  const ownedIds = new Set(supportingVisualCandidates(job).map((item) => item.id))
  const timeline = normalizeVisualTimeline(job?.visualTimeline)
  return Number(job?.visualTimelineWorkflowVersion) === 2
    && job?.visualTimelineApproved === true
    && timeline.every((item) => !item.visualMedia || ownedIds.has(item.visualMedia))
    && String(job.visualTimelineApprovalSignature || '') === visualTimelineSignature(job.visualTimeline)
}

function visualTimelineApprovalAllowsFinalization(job) {
  return visualTimelineApprovalIsCurrent(job)
}

function cloudflareReservationWasDefinitelyUnused(error) {
  const code = String(error?.code || '')
  if ([
    'cloudflare_images_disabled',
    'cloudflare_ai_not_configured',
    'invalid_visual_prompt',
    'cloudflare_daily_quota_exceeded',
  ].includes(code)) {
    return true
  }
  const cloudflareStatus = Number(error?.cloudflareStatus || 0)
  return code === 'cloudflare_ai_failed'
    && cloudflareStatus >= 400
    && cloudflareStatus < 500
    && cloudflareStatus !== 408
    && cloudflareStatus !== 499
}

function primaryThumbnailRequestClaimInput(job, concept, index, requestGenerationId = '') {
  return {
    model: '@cf/black-forest-labs/flux-2-klein-4b',
    jobId: String(job.id || job._id || ''),
    entityType: 'primary-thumbnail',
    entityId: String(index),
    prompt: String(concept.visualPrompt || ''),
    headline: String(concept.headline || ''),
    designVariant: String(concept.designVariant || ''),
    requestGenerationId: String(requestGenerationId || 'initial'),
    width: 1280,
    height: 720,
  }
}

async function claimPrimaryThumbnailBatch(
  payload,
  job,
  concepts,
  requestedIndex,
  requestGenerationId = '',
  indexVerified = false,
) {
  const thumbDims = primaryThumbnailDimensions(job.videoFormat)
  const selected = concepts
    .map((concept, index) => ({ concept, index }))
    .filter(({ index }) => requestedIndex === null || index === requestedIndex)
  const logicalInput = {
    model: '@cf/black-forest-labs/flux-2-klein-4b',
    jobId: String(job.id || job._id || ''),
    entityType: 'primary-thumbnail-batch',
    selectedCandidates: selected.map(({ concept, index }) => ({
      index,
      headline: String(concept.headline || ''),
      prompt: String(concept.visualPrompt || ''),
      designVariant: String(concept.designVariant || ''),
    })),
    width: thumbDims.width,
    height: thumbDims.height,
  }
  const logicalHash = cloudflareImageRequestHash(logicalInput)
  const requestHash = cloudflareImageRequestHash({
    ...logicalInput,
    requestGenerationId: String(requestGenerationId || 'initial'),
  })
  if (requestedIndex !== null) {
    const batchOwnerId = `cloudflare:${String(job?.id || job?._id || '')}:primary-thumbnail-batch:all`
    const batchClaims = await payload.find({
      collection: 'media-reconciliation-locks',
      limit: 20,
      where: { ownerId: { equals: batchOwnerId } },
      overrideAccess: true,
    })
    const pendingBatch = (batchClaims?.docs || []).find((record) => {
      const state = cloudflareImageRequestState({ record })
      return state.state === 'provider_submission_pending'
        && state.logicalHash === logicalHash
        && (!Number.isInteger(state.candidateIndex)
          || state.candidateIndex === requestedIndex)
    })
    if (pendingBatch) {
      throw Object.assign(
        new Error('This exact Cloudflare request is already submitted, completed, or awaiting an uncertain outcome.'),
        { code: 'cloudflare_request_duplicate', status: 409, lockKey: pendingBatch.lockKey },
      )
    }
  }
  return claimCloudflareImageRequest(payload, {
    jobId: logicalInput.jobId,
    entityType: logicalInput.entityType,
    entityId: requestedIndex === null ? 'all' : String(requestedIndex),
    requestHash,
    logicalHash,
    indexVerified,
    requestDetails: {
      model: logicalInput.model,
      width: logicalInput.width,
      height: logicalInput.height,
      promptHash: requestHash,
    },
  })
}

function assertCloudflareClaimResumable(claim) {
  if (!claim?.duplicate) return claim
  const state = String(cloudflareImageRequestState(claim)?.state || '')
  if (![
    'provider_succeeded_pending_persistence',
    'media_persisted_pending_job_update',
  ].includes(state)) {
    throw Object.assign(
      new Error('This exact Cloudflare request is already submitted, completed, or awaiting an uncertain outcome.'),
      { code: 'cloudflare_request_duplicate', status: 409, lockKey: claim.lockKey },
    )
  }
  return claim
}

export async function claimJobTransition(payload, job, filter, data) {
  const model = payload?.db?.collections?.['ai-video-jobs']
  if (!model?.findOneAndUpdate) {
    return payload.update({ collection: 'ai-video-jobs', id: jobDocId(job), overrideAccess: true, data })
  }
  const updated = await model.findOneAndUpdate(
    { _id: job._id || job.id, ...filter },
    { $set: data },
    { new: true, lean: true },
  )
  return withNormalizedJobId(updated)
}

function publicMediaAssetUrl(asset) {
  if (!asset || typeof asset !== 'object') return ''
  const safeFilename = String(asset.filename || '').trim()
  if (!asset._objectKey || !safeFilename) return String(asset.url || '')
  return `https://media.aheadterra.com/aheadterra/media/public/${asset._objectKey}/${safeFilename}`
}

function publicVlogSettings(settings) {
  const avatar = settings?.personalAvatar && typeof settings.personalAvatar === 'object'
    ? settings.personalAvatar
    : null
  const publicUrl = (filename) => {
    const safeFilename = String(filename || '').trim()
    if (!avatar?._objectKey || !safeFilename) return String(avatar?.url || '')
    return `https://media.aheadterra.com/aheadterra/media/public/${avatar._objectKey}/${safeFilename}`
  }
  // Never fall back to personalAvatar for brandingPhoto.
  const rawCta = settings?.brandingCta && typeof settings.brandingCta === 'object' ? settings.brandingCta : {}
  const bPhoto = rawCta.brandingPhoto && typeof rawCta.brandingPhoto === 'object' ? rawCta.brandingPhoto : null
  const bPhotoLandscape = rawCta.brandingPhotoLandscape && typeof rawCta.brandingPhotoLandscape === 'object' ? rawCta.brandingPhotoLandscape : null
  const normalizedCta = normalizeBrandingCtaSettings(rawCta)
  return {
    personalAvatar: avatar ? {
      id: String(avatar.id),
      url: publicUrl(avatar.filename),
      thumbnailUrl: publicUrl(avatar.sizes?.thumbnail?.filename || avatar.filename),
      filename: String(avatar.filename || ''),
      altText: String(avatar.altText || 'My Personal Avatar'),
      mimeType: String(avatar.mimeType || ''),
    } : null,
    brandingCta: {
      enabled: normalizedCta.enabled,
      includeSpokenCta: normalizedCta.includeSpokenCta,
      includeOnScreenCta: normalizedCta.includeOnScreenCta,
      includeBrandedOutro: normalizedCta.includeBrandedOutro,
      outroDurationSeconds: normalizedCta.outroDurationSeconds,
      defaultCtaText: normalizedCta.defaultCtaText,
      spokenCtaText: normalizedCta.spokenCtaText,
      brandingPhoto: bPhoto ? {
        id: String(bPhoto.id),
        url: publicMediaAssetUrl(bPhoto),
        thumbnailUrl: bPhoto._objectKey && bPhoto.sizes?.thumbnail?.filename
          ? `https://media.aheadterra.com/aheadterra/media/public/${bPhoto._objectKey}/${bPhoto.sizes.thumbnail.filename}`
          : publicMediaAssetUrl(bPhoto),
        filename: String(bPhoto.filename || ''),
        altText: String(bPhoto.altText || 'Personal Branding Photo'),
        mimeType: String(bPhoto.mimeType || ''),
      } : null,
      brandingPhotoLandscape: bPhotoLandscape ? {
        id: String(bPhotoLandscape.id),
        url: publicMediaAssetUrl(bPhotoLandscape),
        thumbnailUrl: bPhotoLandscape._objectKey && bPhotoLandscape.sizes?.thumbnail?.filename
          ? `https://media.aheadterra.com/aheadterra/media/public/${bPhotoLandscape._objectKey}/${bPhotoLandscape.sizes.thumbnail.filename}`
          : publicMediaAssetUrl(bPhotoLandscape),
        filename: String(bPhotoLandscape.filename || ''),
        altText: String(bPhotoLandscape.altText || 'Landscape Branding Photo'),
        mimeType: String(bPhotoLandscape.mimeType || ''),
      } : null,
    },
  }
}

async function adminUser(request) {
  const token = getAheadTerraToken(request.headers)
  const auth = await authenticateAheadTerraJwt({
    token,
    apiUrl: process.env.AHEADTERRA_API_URL || 'https://service-marketplace-backend.onrender.com',
  })
  return auth.ok && auth.user?.role === 'useradmin' ? auth.user : null
}

function safePostBody(body) {
  return {
    postId: String(body?.postId || ''),
    ...validateVideoJobInput(body),
  }
}

function syncLabsQuotaFromJobs(jobs, now = Date.now()) {
const since = now - 30 * 24 * 60 * 60 * 1000
const submitted = []
let active = 0
for (const job of jobs || []) {
  if (job.syncLabsTest?.providerSubmittedAt) {
    const submittedAt = Date.parse(job.syncLabsTest.providerSubmittedAt)
    if (Number.isFinite(submittedAt) && submittedAt >= since) {
      submitted.push(...Array.from({ length: Number(job.syncLabsTest.providerBillableAttemptCount || 0) }))
    }
    if (['PREPARING', 'SUBMITTING', 'SUBMISSION_UNKNOWN', 'PENDING', 'PROCESSING'].includes(
      String(job.syncLabsTest.providerStatus || '').toUpperCase(),
    )) active += 1
  }
  for (const scene of job.scenes || []) {
    if (scene.provider !== 'sync-labs') continue
    if (['PREPARING', 'SUBMITTING', 'SUBMISSION_UNKNOWN', 'PENDING', 'PROCESSING'].includes(String(scene.providerStatus || '').toUpperCase())) {
      active += 1
      }
    if (!scene.providerSubmittedAt) continue
    const submittedAt = Date.parse(scene.providerSubmittedAt)
    if (Number.isFinite(submittedAt) && submittedAt >= since) {
      submitted.push(...Array.from({ length: Number(scene.providerBillableAttemptCount || 0) }))
    }
    }
}
return {
  localUsed: submitted.length,
  localLimit: 3,
  localRemaining: Math.max(0, 3 - submitted.length),
  active,
  window: '30-day-conservative',
  providerQuotaConfirmed: false,
  }
}

async function allVideoJobsForSyncQuota(payload) {
const model = payload?.db?.collections?.['ai-video-jobs']
if (model) {
  const query = model.find({
    $or: [
      { 'scenes.provider': 'sync-labs' },
      { 'syncLabsTest.provider': 'sync-labs' },
    ],
  })
    .select({ scenes: 1, syncLabsTest: 1 })
  return typeof query.lean === 'function' ? query.lean() : query
}
const result = await payload.find({
  collection: 'ai-video-jobs',
  depth: 0,
  limit: 1000,
  sort: '-createdAt',
  overrideAccess: true,
})
return result.docs || []
}

function accessibleAvatarUrl(avatar) {
const candidates = []
if (avatar?._objectKey && avatar?.filename) {
  candidates.push(`https://media.aheadterra.com/aheadterra/media/public/${avatar._objectKey}/${avatar.filename}`)
  }
if (avatar?.url) candidates.push(avatar.url)
if (avatar?.thumbnailURL) candidates.push(avatar.thumbnailURL)
if (avatar?.sizes?.card?.url) candidates.push(avatar.sizes.card.url)
return candidates.find((value) => /^https?:\/\//i.test(String(value || ''))) || ''
}

function updateScene(job, sceneIndex, changes) {
const scenes = [...(job.scenes || [])]
scenes[sceneIndex] = { ...scenes[sceneIndex], ...changes }
return scenes
}

const SYNC_LABS_SUBMISSION_LOCK_KEY = 'ai-video-sync-labs-submission'
const SYNC_LABS_SUBMISSION_LOCK_MS = 10 * 60 * 1000
const SYNC_LABS_CONFIRMATION_MS = 10 * 60 * 1000

async function acquireSyncLabsSubmissionLock(payload, now = new Date()) {
const model = payload?.db?.collections?.['media-reconciliation-locks']
if (!model) throw Object.assign(new Error('Sync Labs submission lock is unavailable.'), { code: 'sync_lock_unavailable' })
const ownerId = randomUUID()
const expiresAt = new Date(now.getTime() + SYNC_LABS_SUBMISSION_LOCK_MS)
try {
  await payload.create({
    collection: 'media-reconciliation-locks',
    data: { lockKey: SYNC_LABS_SUBMISSION_LOCK_KEY, ownerId, expiresAt: expiresAt.toISOString() },
    depth: 0,
    overrideAccess: true,
  })
  return ownerId
} catch {
  const recovered = await model.findOneAndUpdate(
    { lockKey: SYNC_LABS_SUBMISSION_LOCK_KEY, expiresAt: { $lte: now } },
    { $set: { ownerId, expiresAt } },
    { new: true },
  )
  return recovered ? ownerId : ''
}
}

async function releaseSyncLabsSubmissionLock(payload, ownerId) {
if (!ownerId) return
const model = payload?.db?.collections?.['media-reconciliation-locks']
if (!model) return
await model.findOneAndUpdate(
  { lockKey: SYNC_LABS_SUBMISSION_LOCK_KEY, ownerId },
  { $set: { expiresAt: new Date(0) } },
  { new: true },
).catch(() => null)
}

async function renewSyncLabsSubmissionLock(payload, ownerId, now = new Date()) {
if (!ownerId) return false
const model = payload?.db?.collections?.['media-reconciliation-locks']
if (!model) return false
const renewed = await model.findOneAndUpdate(
  { lockKey: SYNC_LABS_SUBMISSION_LOCK_KEY, ownerId },
  { $set: { expiresAt: new Date(now.getTime() + SYNC_LABS_SUBMISSION_LOCK_MS) } },
  { new: true },
)
return Boolean(renewed)
}

async function assertSyncLabsSubmissionLock(payload, ownerId) {
const model = payload?.db?.collections?.['media-reconciliation-locks']
if (!model) return false
const locked = await model.findOne({ lockKey: SYNC_LABS_SUBMISSION_LOCK_KEY, ownerId }).lean()
return Boolean(locked && Date.parse(locked.expiresAt) > Date.now())
}

function assertNoBoundSyncScenes(job) {
const bound = (job.scenes || []).some((scene) => scene.provider === 'sync-labs' && (
  scene.providerIdempotencyKey || scene.providerGenerationId
))
if (bound) {
  throw Object.assign(
    new Error('This job already has Sync Labs requests. Create a new job before changing its script or scenes.'),
    { code: 'sync_job_immutable' },
  )
}
}

function validSyncLabsConfirmation(job, user, token, now = Date.now()) {
const confirmedAt = Date.parse(job?.syncLabsQuotaConfirmedAt || '')
return Boolean(
  token
  && token === job?.syncLabsQuotaConfirmationToken
  && String(job?.syncLabsQuotaConfirmedById || '') === String(user?.id || '')
  && Number.isFinite(confirmedAt)
  && confirmedAt > now - SYNC_LABS_CONFIRMATION_MS
  && confirmedAt <= now,
)
}

function effectiveJobVoiceConfig(voiceConfig, env = process.env) {
  return voiceConfig || null
}

function sceneTtsCacheDetails(job, scene, env = process.env) {
  const voiceConfig = effectiveJobVoiceConfig(job?.voiceConfig, env)
  if (!voiceConfig?.provider) return null
  const narration = String(scene?.narration || '').trim()
  const scriptHash = voiceAuditionScriptHash(narration)
  const cacheKey = voiceAuditionCacheKey({
    provider: voiceConfig.provider,
    model: voiceConfig.model,
    voiceId: voiceConfig.voiceId,
    languageCode: voiceConfig.languageCode,
    languageKind: voiceConfig.languageKind,
    gender: voiceConfig.gender,
    scriptHash,
    style: '',
    pace: 1,
    pitch: 0,
    temperature: 1,
  })
  return { voiceConfig, narration, scriptHash, cacheKey }
}

function buildSceneTtsApprovalContract({ user, job, scene, estimate, env = process.env }) {
  const details = sceneTtsCacheDetails(job, scene, env)
  if (!details) return null
  return {
    userId: String(user.id),
    provider: details.voiceConfig.provider,
    model: details.voiceConfig.model,
    voiceId: details.voiceConfig.voiceId,
    languageCode: details.voiceConfig.languageCode,
    languageKind: details.voiceConfig.languageKind,
    gender: details.voiceConfig.gender,
    scriptHash: details.scriptHash,
    estimatedCostUsd: Number(estimate?.estimatedChargeUsd || 0),
    estimatedCostInr: Number(estimate?.estimatedChargeInr || 0),
  }
}

function hasCachedSceneSpeech(job, scene, env = process.env) {
  const details = sceneTtsCacheDetails(job, scene, env)
  if (!details) return false
  return Boolean(
    scene?.ttsCacheKey
    && scene.ttsCacheKey === details.cacheKey
    && scene?.audioKey
    && scene?.subtitleKey,
  )
}

async function findReusableCachedSceneSpeech(payload, job, scene, env = process.env, services = {}) {
  const details = sceneTtsCacheDetails(job, scene, env)
  if (!details) return null
  const postId = String(job?.post?.id || job?.post || '')
  if (!postId || typeof payload?.find !== 'function') return null
  const currentJobId = String(job?.id || job?._id || '')
  const existingJobs = await payload.find({
    collection: 'ai-video-jobs',
    depth: 0,
    limit: 25,
    sort: '-updatedAt',
    where: { post: { equals: postId } },
    overrideAccess: true,
  }).catch(() => ({ docs: [] }))
  const checkR2 = services?.headR2Object || headR2Object
  for (const doc of existingJobs?.docs || []) {
    const docId = String(doc?.id || doc?._id || '')
    if (docId && docId === currentJobId) continue
    for (const candidate of doc?.scenes || []) {
      if (
        candidate?.ttsCacheKey !== details.cacheKey
        || !candidate?.audioKey
        || !candidate?.subtitleKey
      ) {
        continue
      }
      try {
        const audioHead = await checkR2(candidate.audioKey, env)
        const subtitleHead = await checkR2(candidate.subtitleKey, env)
        if (!audioHead || !subtitleHead) continue
        return {
          cached: true,
          cacheKey: details.cacheKey,
          audioKey: String(candidate.audioKey),
          subtitleKey: String(candidate.subtitleKey),
          ttsCacheKey: details.cacheKey,
          ttsTimingMode: String(candidate.ttsTimingMode || details.voiceConfig?.timingMode || ''),
          sourceJobId: docId,
        }
      } catch {
        continue
      }
    }
  }
  return null
}

async function authorizeAndReserveSceneTts(payload, job, sceneIndex, user, body, env, services) {
  const scene = job?.scenes?.[sceneIndex]
  const details = sceneTtsCacheDetails(job, scene, env)
  if (!details) {
    return { cached: false, cacheKey: '', releaseSlot: async () => {} }
  }
  if (hasCachedSceneSpeech(job, scene, env)) {
    return { cached: true, cacheKey: details.cacheKey, releaseSlot: async () => {} }
  }
  const crossJobCached = await findReusableCachedSceneSpeech(payload, job, scene, env, services)
  if (crossJobCached) {
    return {
      cached: true,
      cacheKey: crossJobCached.cacheKey,
      reusableSpeech: crossJobCached,
      releaseSlot: async () => {},
    }
  }
  if (services?.synthesizeJobSceneAudio === synthesizeJobSceneAudio && !isVideoSceneTtsEnabled(env)) {
    throw Object.assign(new Error('AI video scene TTS is disabled by server configuration.'), {
      code: 'provider_calls_disabled',
      status: 503,
    })
  }
  const estimate = estimateSceneTtsCost({
    voiceConfig: details.voiceConfig,
    narration: details.narration,
    estimatedDuration: scene?.estimatedDuration || 0,
    accountTier: body?.accountTier || 'unknown',
  })
  assertSceneTtsWithinSpendCeiling(estimate, env)
  const expected = buildSceneTtsApprovalContract({ user, job, scene, estimate, env })
  const slot = await reserveSceneTtsWindowSlot({
    payload,
    userId: user.id,
    env,
  })
  try {
    await consumeVoiceAuditionApproval({
      payload,
      token: String(body?.sceneTtsApprovalToken || ''),
      expected,
      env,
    })
  } catch (error) {
    await releaseSceneTtsWindowSlot({ payload, slot })
    throw error
  }
  return {
    cached: false,
    cacheKey: details.cacheKey,
    releaseSlot: () => releaseSceneTtsWindowSlot({ payload, slot }),
  }
}

async function synthesizeSceneSpeechForJob(job, narration, audioPath, services, env = process.env, scene = null, subtitlePath = '') {
  if (job?.voiceConfig?.provider) {
    const voiceConfig = effectiveJobVoiceConfig(job.voiceConfig, env)
    const details = sceneTtsCacheDetails(job, scene || { narration }, env)
    if (scene && hasCachedSceneSpeech(job, scene, env) && typeof services?.downloadR2Object === 'function') {
      await services.downloadR2Object(scene.audioKey, audioPath, env)
      if (subtitlePath && scene.subtitleKey) {
        await services.downloadR2Object(scene.subtitleKey, subtitlePath, env)
      }
      return {
        audioPath,
        cues: [],
        timingMode: scene.ttsTimingMode || 'approximate',
        cached: true,
        audioKey: scene.audioKey,
        subtitleKey: scene.subtitleKey,
        ttsCacheKey: details?.cacheKey || '',
      }
    }
    const speech = await services.synthesizeJobSceneAudio(narration, audioPath, { voiceConfig, env })
    return {
      ...speech,
      cached: false,
      ttsCacheKey: details?.cacheKey || '',
    }
  }
  return services.synthesizeHindiAudio(narration, audioPath)
}

async function prepareSyncLabsScene(payload, job, sceneIndex, services, env = process.env) {
const scene = job.scenes?.[sceneIndex]
if (!scene) throw Object.assign(new Error('Scene not found.'), { code: 'scene_not_found' })
validateSyncLabsDuration(scene.estimatedDuration)
const avatar = await avatarForJob(payload, job)
const imageUrl = accessibleAvatarUrl(avatar)
if (!imageUrl) throw Object.assign(new Error('The selected avatar has no provider-accessible public URL.'), { code: 'sync_image_unavailable' })
return withVideoWorkspace(async (directory) => {
  const audioPath = path.join(directory, `scene-${sceneIndex}.mp3`)
  const subtitlePath = path.join(directory, `scene-${sceneIndex}.srt`)
  const speech = await synthesizeSceneSpeechForJob(job, String(scene.narration || '').trim(), audioPath, services, env, scene, subtitlePath)
  let audioKey = speech.audioKey || ''
  let subtitleKey = speech.subtitleKey || ''
  let audioUrl = ''
  if (!speech.cached) {
    await writeFile(subtitlePath, buildSrt(speech.cues))
    const audioUpload = await services.uploadVideoArtifact(audioPath, 'audio/mpeg')
    const subtitleUpload = await services.uploadVideoArtifact(subtitlePath, 'application/x-subrip')
    audioKey = audioUpload.key
    subtitleKey = subtitleUpload.key
    audioUrl = audioUpload.url
  } else {
    audioUrl = `https://media.aheadterra.com/${String(audioKey).replace(/^\/+/, '')}`
  }
  const duration = validateSyncLabsDuration(await services.probeMediaDuration(audioPath))
  return {
    imageUrl,
    audioUrl,
    audioKey,
    subtitleKey,
    ttsCacheKey: speech.ttsCacheKey || '',
    ttsTimingMode: speech.timingMode || '',
    inputDuration: duration,
  }
}, `aheadterra-sync-scene-${sceneIndex}-`)
}

const SYNC_LABS_TEST_MAX_SECONDS = 14.5

async function prepareIsolatedSyncLabsTest(payload, job, sceneIndex, services, env = process.env) {
  const scene = job.scenes?.[sceneIndex]
  if (!scene) throw Object.assign(new Error('Scene not found.'), { code: 'scene_not_found' })
  const avatar = await avatarForJob(payload, job)
  const imageUrl = accessibleAvatarUrl(avatar)
  if (!imageUrl) throw Object.assign(new Error('The selected avatar has no provider-accessible public URL.'), {
    code: 'sync_image_unavailable',
  })
  return withVideoWorkspace(async (directory) => {
    const fullAudioPath = path.join(directory, `scene-${sceneIndex}-full.mp3`)
    const trimmedAudioPath = path.join(directory, `scene-${sceneIndex}-sync-test-14.5s.mp3`)
    await synthesizeSceneSpeechForJob(job, String(scene.narration || '').trim(), fullAudioPath, services, env)
    const sourceDuration = await services.probeMediaDuration(fullAudioPath)
    if (!Number.isFinite(sourceDuration) || sourceDuration <= 0) {
      throw Object.assign(new Error('Full Hindi audio duration could not be verified.'), {
        code: 'sync_source_duration_unverified',
      })
    }
    const trimmed = await services.trimAudio(fullAudioPath, trimmedAudioPath, SYNC_LABS_TEST_MAX_SECONDS)
    const independentlyVerifiedDuration = await services.probeMediaDuration(trimmedAudioPath)
    if (!Number.isFinite(independentlyVerifiedDuration)
      || independentlyVerifiedDuration <= 0
      || independentlyVerifiedDuration > SYNC_LABS_TEST_MAX_SECONDS
      || Math.abs(independentlyVerifiedDuration - Number(trimmed.duration)) > 0.1) {
      throw Object.assign(new Error('Trimmed Sync test audio duration could not be verified independently.'), {
        code: 'sync_trimmed_duration_unverified',
      })
    }
    const audioUpload = await services.uploadVideoArtifact(trimmedAudioPath, 'audio/mpeg')
    return {
      imageUrl,
      audioUrl: audioUpload.url,
      audioKey: audioUpload.key,
      sourceDuration,
      trimmedDuration: independentlyVerifiedDuration,
    }
  }, `aheadterra-sync-test-${sceneIndex}-`)
}

function signedUrlExpiry(urlValue) {
  try {
    const url = new URL(urlValue)
    const expires = Number(url.searchParams.get('Expires') || 0)
    if (expires > 0) return expires * 1000
    const signedAt = String(url.searchParams.get('X-Amz-Date') || '')
    const expiresIn = Number(url.searchParams.get('X-Amz-Expires') || 0)
    const match = signedAt.match(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})Z$/)
    if (match && expiresIn > 0) {
      const start = Date.parse(`${match[1]}-${match[2]}-${match[3]}T${match[4]}:${match[5]}:${match[6]}Z`)
      if (Number.isFinite(start)) return start + expiresIn * 1000
    }
  } catch {}
  return null
}

function assertSyncInputAvailable(label, urlValue, now = Date.now()) {
  if (!/^https?:\/\//i.test(String(urlValue || ''))) {
    throw Object.assign(new Error(`The original Sync Labs ${label} URL is unavailable.`), {
      code: `sync_${label}_unavailable`,
    })
  }
  const expiresAt = signedUrlExpiry(urlValue)
  if (expiresAt !== null && expiresAt <= now) {
    throw Object.assign(
      new Error(`The original Sync Labs ${label} URL expired. Create a new job for a new idempotency payload.`),
      { code: `sync_${label}_expired` },
    )
  }
}

async function submitSyncLabsTest(payload, job, sceneIndex, environment, services, lockOwner) {
const scene = job.scenes?.[sceneIndex]
if (!scene) throw Object.assign(new Error('Scene not found.'), { code: 'scene_not_found' })
if (job.videoMode !== 'full-face-lipsync') {
  throw Object.assign(new Error('Sync Labs Test is only available for full-face lip-sync jobs.'), { code: 'sync_mode_required' })
}
const providerStatus = String(scene.providerStatus || '').toUpperCase()
if (scene.providerGenerationId && !['SUBMISSION_UNKNOWN', 'SUBMITTING'].includes(providerStatus)) {
      if (!['FAILED', 'REJECTED'].includes(providerStatus) || !scene.providerIdempotencyKey) {
  throw Object.assign(new Error('This Sync Labs scene is already submitted.'), { code: 'sync_duplicate_submission' })
      }
}
const isReconciliation = Boolean(scene.providerIdempotencyKey && !scene.providerGenerationId)
const isTerminalRetry = ['FAILED', 'REJECTED'].includes(providerStatus) && Boolean(scene.providerIdempotencyKey)
if (scene.providerIdempotencyKey && !isReconciliation) {
    if (!isTerminalRetry) {
      throw Object.assign(new Error('This scene already has a Sync Labs request. Create a new scene/job for another attempt.'), {
        code: 'sync_duplicate_submission',
      })
    }
}
if (!String(environment.SYNC_API_KEY || '').trim()) {
  throw Object.assign(new Error('Sync Labs is not configured on the CMS server.'), { code: 'sync_not_configured' })
  }
const idempotencyKey = (isReconciliation || isTerminalRetry)
  ? scene.providerIdempotencyKey
  : `aheadterra-${job.id}-${sceneIndex}-${randomUUID()}`
let reservedJob = job
try {
  let prepared
  if ((isReconciliation || isTerminalRetry) && scene.providerImageUrl && scene.providerAudioUrl) {
    assertSyncInputAvailable('image', scene.providerImageUrl)
    assertSyncInputAvailable('audio', scene.providerAudioUrl)
    prepared = {
      imageUrl: scene.providerImageUrl,
      audioUrl: scene.providerAudioUrl,
      audioKey: scene.audioKey,
      subtitleKey: scene.subtitleKey,
      inputDuration: scene.providerInputDuration,
    }
  } else if (isReconciliation || isTerminalRetry) {
    throw Object.assign(new Error('The original Sync Labs input payload is incomplete; this idempotency action cannot be regenerated safely.'), {
      code: 'sync_original_payload_missing',
    })
  } else {
    const reservedScenes = updateScene(job, sceneIndex, {
      provider: 'sync-labs',
      providerIdempotencyKey: idempotencyKey,
      providerStatus: 'PREPARING',
      providerSubmittedAt: null,
      providerCompletedAt: null,
      providerErrorCode: '',
      providerResultExpiresAt: null,
      videoKey: '',
      status: 'rendering',
      error: '',
    })
    reservedJob = await payload.update({
      collection: 'ai-video-jobs',
      id: job.id,
      overrideAccess: true,
      data: { scenes: reservedScenes, provider: 'sync-labs', status: 'rendering', lastError: '' },
    })
    prepared = await prepareSyncLabsScene(payload, reservedJob, sceneIndex, services, environment)
  }
  if (!(await renewSyncLabsSubmissionLock(payload, lockOwner))) {
  throw Object.assign(new Error('Sync Labs submission lease was lost.'), { code: 'sync_submission_lease_lost' })
  }
  reservedJob = await payload.update({
    collection: 'ai-video-jobs',
    id: job.id,
    overrideAccess: true,
    data: {
      scenes: updateScene(reservedJob, sceneIndex, {
        providerStatus: 'SUBMITTING',
        providerSubmittedAt: new Date().toISOString(),
        providerAttemptCount: Number(scene.providerAttemptCount || 0) + 1,
        providerGenerationId: isTerminalRetry ? null : scene.providerGenerationId,
        providerImageUrl: prepared.imageUrl,
        providerAudioUrl: prepared.audioUrl,
        providerInputDuration: prepared.inputDuration,
        audioKey: prepared.audioKey,
        subtitleKey: prepared.subtitleKey,
      }),
    },
  })
  let leaseHealthy = true
  const leaseRenewal = setInterval(() => {
    renewSyncLabsSubmissionLock(payload, lockOwner).then((healthy) => {
      leaseHealthy = healthy
    }).catch(() => {
      leaseHealthy = false
    })
  }, 2 * 60 * 1000)
  let generation
  try {
    generation = await services.submitSyncLabsGeneration({
      imageUrl: prepared.imageUrl,
      audioUrl: prepared.audioUrl,
      idempotencyKey,
      env: environment,
    })
  } finally {
    clearInterval(leaseRenewal)
  }
  if (!(await assertSyncLabsSubmissionLock(payload, lockOwner))) {
    throw Object.assign(new Error('Sync Labs submission lease expired before persistence.'), {
      code: 'sync_submission_uncertain',
      generationId: generation.id,
    })
  }
  if (!leaseHealthy) {
    throw Object.assign(new Error('Sync Labs submission lease renewal failed.'), {
      code: 'sync_submission_uncertain',
      generationId: generation.id,
    })
  }
  const terminalFailure = ['FAILED', 'REJECTED', 'NO_OP'].includes(generation.status)
  const priorBillableAttempts = Number(reservedJob.scenes?.[sceneIndex]?.providerBillableAttemptCount || 0)
  const billableIncrement = generation.httpStatus === 201
    || (generation.idempotencyReplayed === true && priorBillableAttempts === 0)
  return payload.update({
    collection: 'ai-video-jobs',
    id: job.id,
    overrideAccess: true,
    data: {
      scenes: updateScene(reservedJob, sceneIndex, {
        providerGenerationId: generation.id,
        providerLastAttemptId: generation.id,
        providerBillableAttemptCount: priorBillableAttempts + (billableIncrement ? 1 : 0),
        providerLastHttpStatus: generation.httpStatus,
        providerIdempotencyReplayed: generation.idempotencyReplayed === true,
        providerStatus: generation.status,
        status: terminalFailure ? 'failed' : 'rendering',
        providerCompletedAt: terminalFailure ? generation.finishedAt || new Date().toISOString() : null,
        error: generation.error,
        providerErrorCode: generation.errorCode || '',
      }),
      status: terminalFailure ? 'lip-sync-failed' : 'rendering',
      provider: 'sync-labs',
    },
  })
} catch (error) {
  const blocked = error.code === 'sync_quota_or_payment_blocked'
  const uncertain = error.code === 'sync_submission_uncertain'
    || (!error.code && !blocked)
  const scenes = updateScene(reservedJob, sceneIndex, {
    status: uncertain ? 'rendering' : 'failed',
    providerStatus: blocked ? 'BLOCKED' : uncertain ? 'SUBMISSION_UNKNOWN' : 'FAILED',
    providerGenerationId: error.generationId || reservedJob.scenes?.[sceneIndex]?.providerGenerationId || null,
    providerErrorCode: error.providerErrorCode || error.code || 'sync_provider_failed',
    error: `${error.code || 'sync_provider_failed'}: ${error.message}`,
  })
  await payload.update({
    collection: 'ai-video-jobs',
    id: job.id,
    overrideAccess: true,
    data: {
      scenes,
      provider: 'sync-labs',
      status: uncertain ? 'rendering' : 'lip-sync-failed',
      lastError: `${error.code || 'sync_provider_failed'}: ${error.message}`,
    },
  })
  throw error
}
}

async function submitIsolatedSyncLabsTest(payload, job, sceneIndex, environment, services, lockOwner) {
  if (job.videoMode !== 'full-face-lipsync') {
    throw Object.assign(new Error('Sync Labs Test is only available for full-face lip-sync jobs.'), {
      code: 'sync_mode_required',
    })
  }
  if (job.syncLabsTest?.providerGenerationId || job.syncLabsTest?.providerIdempotencyKey) {
    throw Object.assign(new Error('This job already has a Sync Labs test submission.'), {
      code: 'sync_test_duplicate_submission',
    })
  }
  const idempotencyKey = `aheadterra-sync-test-${job.id}-${sceneIndex}-${randomUUID()}`
  let reservedJob = job
  try {
    reservedJob = await payload.update({
      collection: 'ai-video-jobs',
      id: job.id,
      overrideAccess: true,
      data: {
        syncLabsTest: {
          label: '15-second Sync Labs Test',
          sourceSceneIndex: sceneIndex,
          provider: 'sync-labs',
          providerIdempotencyKey: idempotencyKey,
          providerStatus: 'PREPARING',
          providerSubmittedAt: null,
          providerCompletedAt: null,
          providerErrorCode: '',
        },
      },
    })
    const prepared = await prepareIsolatedSyncLabsTest(payload, reservedJob, sceneIndex, services, environment)
    if (!(await renewSyncLabsSubmissionLock(payload, lockOwner))) {
      throw Object.assign(new Error('Sync Labs test lease was lost.'), { code: 'sync_submission_lease_lost' })
    }
    reservedJob = await payload.update({
      collection: 'ai-video-jobs',
      id: job.id,
      overrideAccess: true,
      data: {
        syncLabsTest: {
          ...reservedJob.syncLabsTest,
          providerStatus: 'SUBMITTING',
          providerSubmittedAt: new Date().toISOString(),
          providerImageUrl: prepared.imageUrl,
          providerAudioUrl: prepared.audioUrl,
          audioKey: prepared.audioKey,
          sourceDuration: prepared.sourceDuration,
          trimmedDuration: prepared.trimmedDuration,
        },
      },
    })
    let leaseHealthy = true
    const leaseRenewal = setInterval(() => {
      renewSyncLabsSubmissionLock(payload, lockOwner).then((healthy) => {
        leaseHealthy = healthy
      }).catch(() => {
        leaseHealthy = false
      })
    }, 2 * 60 * 1000)
    let generation
    try {
      generation = await services.submitSyncLabsGeneration({
        imageUrl: prepared.imageUrl,
        audioUrl: prepared.audioUrl,
        idempotencyKey,
        env: environment,
      })
    } finally {
      clearInterval(leaseRenewal)
    }
    if (!(await assertSyncLabsSubmissionLock(payload, lockOwner)) || !leaseHealthy) {
      throw Object.assign(new Error('Sync Labs test outcome is uncertain after lease loss.'), {
        code: 'sync_submission_uncertain',
        generationId: generation.id,
      })
    }
    const terminalFailure = ['FAILED', 'REJECTED', 'NO_OP'].includes(generation.status)
    return payload.update({
      collection: 'ai-video-jobs',
      id: job.id,
      overrideAccess: true,
      data: {
        syncLabsTest: {
          ...reservedJob.syncLabsTest,
          providerGenerationId: generation.id,
          providerBillableAttemptCount: generation.httpStatus === 201 ? 1 : 0,
          providerLastHttpStatus: generation.httpStatus,
          providerStatus: generation.status,
          providerCompletedAt: terminalFailure ? generation.finishedAt || new Date().toISOString() : null,
          providerErrorCode: generation.errorCode || '',
          error: generation.error || '',
        },
      },
    })
  } catch (error) {
    const uncertain = error.code === 'sync_submission_uncertain'
    const test = reservedJob.syncLabsTest || {}
    await payload.update({
      collection: 'ai-video-jobs',
      id: job.id,
      overrideAccess: true,
      data: {
        syncLabsTest: {
          ...test,
          providerGenerationId: error.generationId || test.providerGenerationId || null,
          providerStatus: uncertain ? 'SUBMISSION_UNKNOWN' : 'FAILED',
          providerCompletedAt: uncertain ? null : new Date().toISOString(),
          providerErrorCode: error.providerErrorCode || error.code || 'sync_provider_failed',
          error: `${error.code || 'sync_provider_failed'}: ${error.message}`,
        },
      },
    })
    throw error
  }
}

async function reconcileIsolatedSyncLabsTest(payload, job, environment, services) {
  const test = job.syncLabsTest
  if (!test?.providerIdempotencyKey || !test?.providerImageUrl || !test?.providerAudioUrl) {
    throw Object.assign(new Error('The isolated Sync Labs test payload is incomplete.'), {
      code: 'sync_test_payload_unavailable',
    })
  }
  assertSyncInputAvailable('image', test.providerImageUrl)
  assertSyncInputAvailable('audio', test.providerAudioUrl)
  const generation = await services.submitSyncLabsGeneration({
    imageUrl: test.providerImageUrl,
    audioUrl: test.providerAudioUrl,
    idempotencyKey: test.providerIdempotencyKey,
    env: environment,
  })
  const terminalFailure = ['FAILED', 'REJECTED', 'NO_OP'].includes(generation.status)
  const priorBillable = Number(test.providerBillableAttemptCount || 0)
  const recoveredBillable = generation.httpStatus === 201
    || (generation.idempotencyReplayed === true && priorBillable === 0)
  return payload.update({
    collection: 'ai-video-jobs',
    id: job.id,
    overrideAccess: true,
    data: {
      syncLabsTest: {
        ...test,
        providerGenerationId: generation.id,
        providerBillableAttemptCount: priorBillable + (recoveredBillable ? 1 : 0),
        providerLastHttpStatus: generation.httpStatus,
        providerStatus: generation.status,
        providerCompletedAt: terminalFailure ? generation.finishedAt || new Date().toISOString() : null,
        providerErrorCode: generation.errorCode || '',
        error: generation.error || '',
      },
    },
  })
}

async function pollIsolatedSyncLabsTest(payload, job, environment, services) {
  const test = job.syncLabsTest
  if (!test?.providerGenerationId) {
    throw Object.assign(new Error('This test has no Sync Labs generation to poll.'), {
      code: 'sync_generation_required',
    })
  }
  const generation = await services.pollSyncLabsGeneration({
    generationId: test.providerGenerationId,
    env: environment,
  })
  if (['PENDING', 'PROCESSING'].includes(generation.status)) {
    return payload.update({
      collection: 'ai-video-jobs',
      id: job.id,
      overrideAccess: true,
      data: { syncLabsTest: { ...test, providerStatus: generation.status, error: '' } },
    })
  }
  if (['FAILED', 'REJECTED', 'NO_OP'].includes(generation.status)) {
    return payload.update({
      collection: 'ai-video-jobs',
      id: job.id,
      overrideAccess: true,
      data: {
        syncLabsTest: {
          ...test,
          providerStatus: generation.status,
          providerCompletedAt: generation.finishedAt || new Date().toISOString(),
          providerErrorCode: generation.errorCode || '',
          error: generation.error || generation.status,
        },
      },
    })
  }
  const expiresAt = syncLabsOutputExpiry(generation.outputUrl)
  assertSyncLabsOutputAvailable(generation.outputUrl, expiresAt)
  const uploaded = await withVideoWorkspace(async (directory) => {
    const providerVideo = path.join(directory, 'sync-labs-test.mp4')
    await services.downloadUrl(generation.outputUrl, providerVideo)
    return services.uploadVideoArtifact(providerVideo, 'video/mp4')
  }, 'aheadterra-sync-test-download-')
  return payload.update({
    collection: 'ai-video-jobs',
    id: job.id,
    overrideAccess: true,
    data: {
      syncLabsTest: {
        ...test,
        providerStatus: 'COMPLETED',
        providerCompletedAt: generation.finishedAt || new Date().toISOString(),
        providerResultExpiresAt: expiresAt || null,
        providerErrorCode: '',
        outputKey: uploaded.key,
        outputUrl: uploaded.url,
        error: '',
      },
    },
  })
}

async function pollSyncLabsTest(payload, job, sceneIndex, environment, services) {
const scene = job.scenes?.[sceneIndex]
if (scene?.provider !== 'sync-labs' || !scene.providerGenerationId) {
  throw Object.assign(new Error('This scene has no Sync Labs generation to poll.'), { code: 'sync_generation_required' })
}
const generation = await services.pollSyncLabsGeneration({
  generationId: scene.providerGenerationId,
  env: environment,
})
if (generation.status === 'PENDING' || generation.status === 'PROCESSING') {
    return payload.update({
      collection: 'ai-video-jobs',
      id: job.id,
      overrideAccess: true,
    data: { scenes: updateScene(job, sceneIndex, { providerStatus: generation.status, error: '' }) },
    })
}
if (generation.status === 'FAILED' || generation.status === 'REJECTED' || generation.status === 'NO_OP') {
  const reason = generation.errorCode || generation.error || 'Sync Labs generation failed.'
  return payload.update({
    collection: 'ai-video-jobs',
    id: job.id,
    overrideAccess: true,
    data: {
      scenes: updateScene(job, sceneIndex, {
        status: 'failed',
        providerStatus: generation.status,
        providerErrorCode: generation.errorCode,
        providerCompletedAt: generation.finishedAt || new Date().toISOString(),
        error: `${generation.errorCode || 'sync_provider_failed'}: ${generation.error || generation.status}`,
      }),
      provider: 'sync-labs',
      status: 'lip-sync-failed',
      lastError: `${generation.errorCode || 'sync_provider_failed'}: ${generation.error || reason}`,
    },
  })
}
const expiresAt = syncLabsOutputExpiry(generation.outputUrl)
assertSyncLabsOutputAvailable(generation.outputUrl, expiresAt)
const uploaded = await withVideoWorkspace(async (directory) => {
  const providerVideo = path.join(directory, `sync-${sceneIndex}.mp4`)
  await services.downloadUrl(generation.outputUrl, providerVideo)
  return services.uploadVideoArtifact(providerVideo, 'video/mp4')
}, `aheadterra-sync-download-${sceneIndex}-`)
return payload.update({
  collection: 'ai-video-jobs',
  id: job.id,
  overrideAccess: true,
  data: {
    scenes: updateScene(job, sceneIndex, {
      status: 'rendered',
      providerStatus: 'COMPLETED',
      providerCompletedAt: generation.finishedAt || new Date().toISOString(),
      providerResultExpiresAt: expiresAt || null,
      providerErrorCode: '',
      videoKey: uploaded.key,
      error: '',
    }),
    provider: 'sync-labs',
    status: 'rendering',
    lastError: '',
  },
})
}

async function getPost(payload, postId) {
  if (!/^[a-f0-9]{24}$/i.test(postId)) throw Object.assign(new Error('Invalid post.'), { code: 'invalid_post' })
  const post = await payload.findByID({ collection: 'posts', id: postId, depth: 1, overrideAccess: true })
  if (!post) throw Object.assign(new Error('Post not found.'), { code: 'post_not_found' })
  return post
}

async function optionalSourcePost(payload, job) {
  const postId = String(job.post?.id || job.post || '').trim()
  return postId ? getPost(payload, postId) : null
}

function validImageRelationshipId(media) {
  if (!media || typeof media !== 'object' || !String(media.mimeType || '').startsWith('image/')) return ''
  return String(media.id || media._id || '').trim()
}

function independentVideoFeaturedImage(job, sourcePost) {
  if (job.primaryThumbnailApproved && (job.primaryThumbnail?.id || job.primaryThumbnail)) {
    return String(job.primaryThumbnail?.id || job.primaryThumbnail)
  }
  const sourceImage = sourcePost?.featuredImage?.id || sourcePost?.featuredImage
  if (sourceImage) return sourceImage
  for (const scene of job.scenes || []) {
    const imageId = validImageRelationshipId(scene?.visualMedia)
    if (imageId) return imageId
  }
  return validImageRelationshipId(job.avatar)
}

async function approvedPrimaryThumbnailMedia(payload, job) {
  if (job.primaryThumbnailApproved !== true || (!job.primaryThumbnail?.id && !job.primaryThumbnail)) return null
  if (typeof job.primaryThumbnail === 'object') return job.primaryThumbnail
  return payload.findByID({
    collection: 'public-media',
    id: String(job.primaryThumbnail),
    depth: 0,
    overrideAccess: true,
  }).catch(() => null)
}

async function ensureVideoAsset(payload, job, user) {
  if (!isCurrentVideoApproved(job) || !job.outputKey || !job.outputUrl) {
    throw Object.assign(new Error('Approve the current video output before saving it to the Video Library.'), {
      code: 'approval_required',
    })
  }
  if (!/^https:\/\/media\.aheadterra\.com\//.test(String(job.outputUrl || ''))) {
    throw Object.assign(new Error('Only permanent AheadTerra R2 video URLs can be saved to the Video Library.'), {
      code: 'invalid_video_asset_url',
    })
  }
  if ((job.primaryThumbnailCandidates || []).length && job.primaryThumbnailApproved !== true) {
    throw Object.assign(new Error('Approve one primary thumbnail before saving this video for publishing.'), {
      code: 'primary_thumbnail_approval_required',
    })
  }
  const assetKey = `${job.id}:${job.outputKey}`
  const existing = await payload.find({
    collection: 'video-assets',
    depth: 0,
    limit: 1,
    where: { assetKey: { equals: assetKey } },
    overrideAccess: true,
  })
  const primaryMedia = await approvedPrimaryThumbnailMedia(payload, job)
  if (existing.docs?.[0]) {
    if (!primaryMedia) return existing.docs[0]
    return payload.update({
      collection: 'video-assets',
      id: existing.docs[0].id,
      overrideAccess: true,
      data: {
        primaryImage: primaryMedia.id,
        thumbnailUrl: publicSceneVisualUrl(primaryMedia) || String(existing.docs[0].thumbnailUrl || ''),
      },
    })
  }
  const sourcePost = await optionalSourcePost(payload, job)
  return payload.create({
    collection: 'video-assets',
    depth: 0,
    overrideAccess: true,
    data: {
      title: String(job.title || sourcePost?.title || 'AheadTerra video'),
      description: appendPermanentContactDetails(String(job.description || sourcePost?.excerpt || ''), { maxChars: 5000 }),
      sourceJob: job.id,
      ...(sourcePost?.id ? { sourcePost: sourcePost.id } : {}),
      assetKey,
      outputKey: String(job.outputKey),
      url: String(job.outputUrl),
      thumbnailKey: String(job.thumbnailKey || ''),
      thumbnailUrl: publicSceneVisualUrl(primaryMedia) || String(job.thumbnailUrl || ''),
      ...(primaryMedia
        ? { primaryImage: primaryMedia.id || job.primaryThumbnail }
        : {}),
      durationSeconds: Number(job.durationSeconds) || 60,
      videoFormat: job.videoFormat === 'long' ? 'long' : 'short',
      language: String(job.language || 'hi'),
      status: 'published',
      publishedAt: new Date().toISOString(),
      createdById: String(user.id),
      createdByEmail: String(user.email || ''),
    },
  })
}

function lexicalVideoDraft(description) {
  return {
    root: {
      type: 'root',
      children: [{
        type: 'paragraph',
        children: [{ type: 'text', detail: 0, format: 0, mode: 'normal', style: '', text: String(description || ''), version: 1 }],
        direction: 'ltr',
        format: '',
        indent: 0,
        version: 1,
        textFormat: 0,
        textStyle: '',
      }],
      direction: 'ltr',
      format: '',
      indent: 0,
      version: 1,
    },
  }
}

async function createIndependentVideoPost(payload, job, asset, user) {
  if (asset.independentPost?.id || asset.independentPost) {
    return payload.findByID({
      collection: 'posts',
      id: asset.independentPost.id || asset.independentPost,
      depth: 0,
      overrideAccess: true,
    })
  }
  const sourcePost = await optionalSourcePost(payload, job)
  const existing = await payload.find({
    collection: 'posts',
    depth: 0,
    limit: 1,
    where: { independentVideoAsset: { equals: asset.id } },
    overrideAccess: true,
  })
  if (existing.docs?.[0]) return existing.docs[0]
  const baseSlug = normalizeBlogSlug(`${job.title || sourcePost?.title || 'AheadTerra'} video`)
  let slug = baseSlug
  for (let suffix = 2; suffix <= 99; suffix += 1) {
    const duplicate = await payload.find({
      collection: 'posts',
      depth: 0,
      limit: 1,
      where: { and: [{ siteKey: { equals: 'aheadterra' } }, { slug: { equals: slug } }] },
      overrideAccess: true,
    })
    if (!duplicate.docs?.length) break
    slug = `${baseSlug}-${suffix}`
  }
  const excerpt = String(job.description || `Watch ${job.title || 'this AheadTerra video'}.`).slice(0, 320)
  const featuredImage = independentVideoFeaturedImage(job, sourcePost)
  if (!featuredImage) {
    throw Object.assign(new Error('A valid scene image or existing source post image is required for the video Post.'), {
      code: 'featured_image_required',
    })
  }
  const author = sourcePost
    ? {
        displayName: sourcePost.author?.displayName || 'AheadTerra',
        bio: sourcePost.author?.bio || '',
        avatar: sourcePost.author?.avatar?.id || sourcePost.author?.avatar || null,
      }
    : {
        displayName: String(user?.name || user?.email?.split('@')[0] || 'AheadTerra').trim() || 'AheadTerra',
        bio: '',
        avatar: null,
        ...(user?.id ? { identityId: String(user.id) } : {}),
        ...(user?.email ? { identityEmail: String(user.email) } : {}),
      }
  const created = await payload.create({
    collection: 'posts',
    depth: 0,
    overrideAccess: true,
    data: {
      siteKey: 'aheadterra',
      language: String(job.language || sourcePost?.language || 'hi'),
      title: String(job.title || sourcePost?.title || 'AheadTerra video').slice(0, 180),
      slug,
      excerpt,
      featuredImage,
      ...(job.primaryThumbnailApproved ? { seo: { openGraphImage: String(featuredImage) } } : {}),
      content: lexicalVideoDraft(excerpt),
      author,
      categories: sourcePost?.categories || [],
      tags: sourcePost?.tags || [],
      status: 'draft',
      readerFeatures: { commentsEnabled: false, whatsappContactEnabled: false },
      independentVideoAsset: asset.id,
      videoEmbeds: [{
        video: asset.id,
        title: String(job.title || 'AheadTerra video'),
        placement: 'after-introduction',
      }],
    },
  })
  await payload.update({
    collection: 'video-assets',
    id: asset.id,
    overrideAccess: true,
    data: { independentPost: created.id },
  })
  return created
}

async function publishVideoOnPost(payload, job, user) {
  if (!isCurrentVideoApproved(job) || !job.outputUrl) {
    throw Object.assign(new Error('Approve the final video before publishing it on the Blog Post.'), {
      code: 'approval_required',
    })
  }
  if (!/^https:\/\/media\.aheadterra\.com\//.test(String(job.outputUrl || ''))) {
    throw Object.assign(new Error('Only permanent AheadTerra R2 video URLs can be published on a Blog Post.'), {
      code: 'invalid_blog_video_url',
    })
  }
  const post = await getPost(payload, String(job.post?.id || job.post || ''))
  const asset = await ensureVideoAsset(payload, job, user)
  if (post.siteKey !== 'aheadterra') {
    throw Object.assign(new Error('AI video publishing is currently limited to AheadTerra Blog Posts.'), {
      code: 'post_site_unsupported',
    })
  }
  if (post.status !== 'published' || !post.publishedAt || Date.parse(post.publishedAt) > Date.now()) {
    throw Object.assign(new Error('Publish the associated Blog Post before attaching its video.'), {
      code: 'blog_post_not_published',
    })
  }
  const model = payload?.db?.collections?.posts
  if (!model) throw Object.assign(new Error('Blog Post video storage is unavailable.'), { code: 'post_video_storage_unavailable' })
  const existing = Array.isArray(post.videos)
    ? post.videos.find((video) => String(video?.jobId || '') === String(job.id))
    : null
  const ytVideoId = String(job.youtubeVideoId || '').trim()
  const ytUrl = String(job.youtubeUrl || (ytVideoId ? `https://youtu.be/${ytVideoId}` : '')).trim()
  if (existing) {
    if (ytVideoId && (!existing.youtubeVideoId || existing.youtubeVideoId !== ytVideoId || existing.youtubeUrl !== ytUrl)) {
      const patched = await model.findOneAndUpdate(
        {
          _id: post._id || post.id,
          'videos.jobId': String(job.id),
        },
        {
          $set: {
            'videos.$.youtubeVideoId': ytVideoId,
            'videos.$.youtubeUrl': ytUrl,
          },
        },
        { new: true, lean: true },
      )
      const saved = patched?.videos?.find((item) => String(item?.jobId || '') === String(job.id)) || {
        ...existing,
        youtubeVideoId: ytVideoId,
        youtubeUrl: ytUrl,
      }
      return { post: patched || post, video: saved, asset }
    }
    return { post, video: existing, asset }
  }

  const primaryMedia = await approvedPrimaryThumbnailMedia(payload, job)
  const approvedThumbnailUrl = publicSceneVisualUrl(primaryMedia)
  const publishedAt = new Date().toISOString()
  const video = {
    videoId: randomUUID(),
    assetId: String(asset.id),
    jobId: String(job.id),
    title: String(job.title || 'AheadTerra video'),
    url: String(job.outputUrl),
    ...(ytVideoId ? { youtubeVideoId: ytVideoId, youtubeUrl: ytUrl } : {}),
    thumbnailUrl: approvedThumbnailUrl || String(job.thumbnailUrl || ''),
    durationSeconds: Number(job.durationSeconds) || undefined,
    publishedAt,
    publishedById: String(user.id),
  }
  const updated = await model.findOneAndUpdate(
    {
      _id: post._id || post.id,
      'videos.jobId': { $ne: String(job.id) },
    },
    { $push: { videos: video } },
    { new: true, lean: true },
  )
  if (!updated) {
    const concurrent = await model.findOne({
      _id: post._id || post.id,
      'videos.jobId': String(job.id),
    }).lean()
    const saved = concurrent?.videos?.find((item) => String(item?.jobId || '') === String(job.id))
    if (!saved) throw Object.assign(new Error('The Blog Post changed while publishing the video. Retry the same publish action.'), {
      code: 'blog_video_publish_conflict',
    })
    return { post: concurrent, video: saved }
  }
  return {
    post: updated,
    asset,
    video: updated.videos.find((item) => String(item?.jobId || '') === String(job.id)) || video,
  }
}

export async function syncYouTubeVideoToPost(payload, job, user) {
  const postId = normalizeRelationshipId(job?.post)
  const ytVideoId = String(job?.youtubeVideoId || '').trim()
  const ytUrl = String(job?.youtubeUrl || (ytVideoId ? `https://youtu.be/${ytVideoId}` : '')).trim()
  if (!postId || !ytVideoId) {
    return { synced: false, skipped: true, reason: !postId ? 'no_linked_post' : 'no_youtube_video_id' }
  }
  const post = await payload.findByID({ collection: 'posts', id: postId, depth: 0, overrideAccess: true }).catch(() => null)
  if (!post) return { synced: false, skipped: true, reason: 'post_not_found' }
  if (post.siteKey !== 'aheadterra') return { synced: false, skipped: true, reason: 'post_site_unsupported' }
  const model = payload?.db?.collections?.posts
  const existing = Array.isArray(post.videos)
    ? post.videos.find((video) => String(video?.jobId || '') === String(job.id))
    : null
  if (existing) {
    if (existing.youtubeVideoId === ytVideoId && existing.youtubeUrl === ytUrl) {
      return { synced: true, alreadySynced: true, postId: String(post.id || post._id) }
    }
    if (!model) {
      return { synced: false, skipped: true, reason: 'post_video_storage_unavailable' }
    }
    await model.findOneAndUpdate(
      { _id: post._id || post.id, 'videos.jobId': String(job.id) },
      { $set: { 'videos.$.youtubeVideoId': ytVideoId, 'videos.$.youtubeUrl': ytUrl } },
      { new: true, lean: true },
    )
    return { synced: true, updatedExisting: true, postId: String(post.id || post._id) }
  }
  if (post.status !== 'published' || !post.publishedAt || Date.parse(post.publishedAt) > Date.now()) {
    return { synced: false, skipped: true, reason: 'blog_post_not_published' }
  }
  if (!isCurrentVideoApproved(job) || !/^https:\/\/media\.aheadterra\.com\//.test(String(job.outputUrl || ''))) {
    return { synced: false, skipped: true, reason: 'video_not_publishable' }
  }
  const published = await publishVideoOnPost(payload, job, user)
  return {
    synced: true,
    createdEntry: true,
    postId: String(published.post?.id || published.post?._id || postId),
    videoId: String(published.video?.videoId || ''),
  }
}

function isCurrentVideoApproved(job) {
  return job?.approved === true
    && Boolean(job.outputKey)
    && job.approvedOutputKey === job.outputKey
}

export function parseYouTubeVideoId(value) {
  try {
    const url = new URL(String(value || '').trim())
    if (url.hostname === 'youtu.be') return url.pathname.slice(1).split('/')[0]
    if (!['youtube.com', 'www.youtube.com', 'm.youtube.com', 'music.youtube.com'].includes(url.hostname)) return ''
    if (url.pathname === '/watch') return url.searchParams.get('v') || ''
    const match = url.pathname.match(/^\/(?:shorts|embed|live)\/([^/?#]+)/)
    return match?.[1] || ''
  } catch {
    return ''
  }
}

async function avatarForJob(payload, job) {
  const avatarId = job.avatar?.id || job.avatar
  if (avatarId) return payload.findByID({ collection: 'public-media', id: avatarId, depth: 0, overrideAccess: true }).catch(() => null)
  const post = await getPost(payload, String(job.post?.id || job.post || ''))
  return post.author?.avatar?.url ? post.author.avatar : post.featuredImage
}

async function loadVlogSettings(payload, user) {
  const result = await payload.find({
    collection: 'ai-vlog-settings',
    depth: 1,
    limit: 1,
    where: { ownerId: { equals: String(user.id) } },
    overrideAccess: true,
  })
  return result.docs?.[0] || null
}

async function saveVlogPersonalAvatar(payload, user, avatarId) {
  let personalAvatar = null
  if (avatarId) {
    const avatar = await payload.findByID({
      collection: 'public-media',
      id: avatarId,
      depth: 0,
      overrideAccess: true,
    }).catch(() => null)
    const mimeTypes = new Set(['image/jpeg', 'image/png', 'image/webp'])
    if (!avatar || avatar.siteKey !== 'vlog' || String(avatar.uploadedById || '') !== String(user.id) || !mimeTypes.has(avatar.mimeType)) {
      throw Object.assign(new Error('Choose a JPG, PNG or WebP uploaded as My Personal Avatar.'), { code: 'invalid_personal_avatar' })
    }
    personalAvatar = avatar.id
  }
  const existing = await loadVlogSettings(payload, user)
  const data = {
    ownerId: String(user.id),
    ownerEmail: String(user.email),
    personalAvatar,
  }
  return existing
    ? payload.update({ collection: 'ai-vlog-settings', id: existing.id, data, depth: 1, overrideAccess: true })
    : payload.create({ collection: 'ai-vlog-settings', data, depth: 1, overrideAccess: true })
}

async function saveVlogBrandingCta(payload, user, input = {}) {
  let brandingPhoto = null
  const rawPhotoId = String(input?.brandingPhotoId ?? '').trim()
  if (rawPhotoId) {
    if (!/^[a-f0-9]{24}$/i.test(rawPhotoId)) {
      throw Object.assign(new Error('Invalid branding photo ID.'), { code: 'invalid_branding_photo', status: 400 })
    }
    const photo = await payload.findByID({
      collection: 'public-media',
      id: rawPhotoId,
      depth: 0,
      overrideAccess: true,
    }).catch(() => null)
    const mimeTypes = new Set(['image/jpeg', 'image/png', 'image/webp'])
    if (!photo || String(photo.uploadedById || '') !== String(user.id) || !mimeTypes.has(photo.mimeType)) {
      throw Object.assign(new Error('Upload a JPG, PNG, or WebP branding photo owned by your account.'), { code: 'invalid_branding_photo', status: 400 })
    }
    brandingPhoto = photo.id
  }
  const existing = await loadVlogSettings(payload, user)
  const prevCta = existing?.brandingCta && typeof existing.brandingCta === 'object' ? existing.brandingCta : {}
  const preservePhoto = input?.brandingPhotoId === undefined
  let brandingPhotoLandscape = null
  const rawLandscapeId = String(input?.brandingPhotoLandscapeId ?? '').trim()
  if (rawLandscapeId) {
    if (!/^[a-f0-9]{24}$/i.test(rawLandscapeId)) {
      throw Object.assign(new Error('Invalid landscape branding photo ID.'), { code: 'invalid_branding_photo_landscape', status: 400 })
    }
    const lPhoto = await payload.findByID({
      collection: 'public-media',
      id: rawLandscapeId,
      depth: 0,
      overrideAccess: true,
    }).catch(() => null)
    const mimeTypes = new Set(['image/jpeg', 'image/png', 'image/webp'])
    if (!lPhoto || String(lPhoto.uploadedById || '') !== String(user.id) || !mimeTypes.has(lPhoto.mimeType)) {
      throw Object.assign(new Error('Upload a JPG, PNG, or WebP landscape branding photo owned by your account.'), { code: 'invalid_branding_photo_landscape', status: 400 })
    }
    brandingPhotoLandscape = lPhoto.id
  }
  const preserveLandscapePhoto = input?.brandingPhotoLandscapeId === undefined
  const nextBrandingCta = {
    enabled: input?.enabled !== undefined ? Boolean(input.enabled) : (prevCta.enabled !== false),
    includeSpokenCta: input?.includeSpokenCta !== undefined ? Boolean(input.includeSpokenCta) : (prevCta.includeSpokenCta !== false),
    includeOnScreenCta: input?.includeOnScreenCta !== undefined ? Boolean(input.includeOnScreenCta) : (prevCta.includeOnScreenCta !== false),
    includeBrandedOutro: input?.includeBrandedOutro !== undefined ? Boolean(input.includeBrandedOutro) : (prevCta.includeBrandedOutro !== false),
    outroDurationSeconds: clampOutroDurationSeconds(
      input?.outroDurationSeconds !== undefined ? input.outroDurationSeconds : prevCta.outroDurationSeconds,
      4,
    ),
    defaultCtaText: String(
      input?.defaultCtaText !== undefined ? input.defaultCtaText : (prevCta.defaultCtaText || DEFAULT_BRANDING_CTA_TEXT),
    ).trim().slice(0, 600) || DEFAULT_BRANDING_CTA_TEXT,
    spokenCtaText: String(
      input?.spokenCtaText !== undefined ? input.spokenCtaText : (prevCta.spokenCtaText || DEFAULT_SPOKEN_CTA_TEXT),
    ).trim().slice(0, 500) || DEFAULT_SPOKEN_CTA_TEXT,
    brandingPhoto: preservePhoto
      ? (prevCta.brandingPhoto?.id || prevCta.brandingPhoto || null)
      : brandingPhoto,
    brandingPhotoLandscape: preserveLandscapePhoto
      ? (prevCta.brandingPhotoLandscape?.id || prevCta.brandingPhotoLandscape || null)
      : brandingPhotoLandscape,
  }
  const data = {
    ownerId: String(user.id),
    ownerEmail: String(user.email),
    brandingCta: nextBrandingCta,
  }
  return existing
    ? payload.update({ collection: 'ai-vlog-settings', id: existing.id, data, depth: 1, overrideAccess: true })
    : payload.create({ collection: 'ai-vlog-settings', data, depth: 1, overrideAccess: true })
}

export function isPrivateR2Url(rawUrl) {
  try {
    const parsed = new URL(String(rawUrl || '').trim())
    const host = parsed.hostname.toLowerCase()
    return host === 'r2.cloudflarestorage.com' || host.endsWith('.r2.cloudflarestorage.com')
  } catch {
    return false
  }
}

export function resolvePublicMediaR2Key(media, bucket = process.env.R2_BUCKET || 'aheadterra-media') {
  if (!media || typeof media !== 'object') return ''
  const rawUrl = String(media.url || '').trim()
  if (rawUrl && isPrivateR2Url(rawUrl)) {
    try {
      const pathname = decodeURIComponent(new URL(rawUrl).pathname).replace(/^\/+/, '')
      const safeBucket = String(bucket || '').trim()
      if (safeBucket && pathname.startsWith(`${safeBucket}/`)) {
        return pathname.slice(safeBucket.length + 1)
      }
      if (pathname) return pathname
    } catch {
      // fall through to metadata key resolution
    }
  }
  const filename = String(media.filename || '').trim().replace(/^\/+/, '')
  if (!filename) return ''
  const collectionPrefix = 'aheadterra/media/public'
  const rawPrefix = String(media.prefix || '').trim().replace(/^\/+|\/+$/g, '')
  const docPrefix = rawPrefix
    ? (rawPrefix.startsWith('aheadterra/media/') ? rawPrefix : `${collectionPrefix}/${rawPrefix}`)
    : collectionPrefix
  const objectKey = String(media._objectKey || '').trim().replace(/^\/+|\/+$/g, '')
  return objectKey ? `${docPrefix}/${objectKey}/${filename}` : `${docPrefix}/${filename}`
}

function parseIpv4Octets(ip) {
  const parts = String(ip || '').trim().split('.')
  if (parts.length !== 4) return null
  const nums = []
  for (const part of parts) {
    if (!/^\d{1,3}$/.test(part)) return null
    const n = Number(part)
    if (!Number.isInteger(n) || n < 0 || n > 255) return null
    nums.push(n)
  }
  return nums
}

function isNonPublicIpv4(ip) {
  const o = parseIpv4Octets(ip)
  if (!o) return true
  const [a, b, c] = o
  if (a === 0) return true                          // 0.0.0.0/8
  if (a === 10) return true                         // 10.0.0.0/8
  if (a === 100 && b >= 64 && b <= 127) return true // 100.64.0.0/10 CGNAT
  if (a === 127) return true                        // 127.0.0.0/8 loopback
  if (a === 169 && b === 254) return true           // 169.254.0.0/16 link-local / metadata
  if (a === 172 && b >= 16 && b <= 31) return true  // 172.16.0.0/12
  if (a === 192 && b === 0 && c === 0) return true  // 192.0.0.0/24
  if (a === 192 && b === 0 && c === 2) return true  // 192.0.2.0/24 TEST-NET-1
  if (a === 192 && b === 168) return true           // 192.168.0.0/16
  if (a === 198 && (b === 18 || b === 19)) return true // 198.18.0.0/15
  if (a === 198 && b === 51 && c === 100) return true  // 198.51.100.0/24 TEST-NET-2
  if (a === 203 && b === 0 && c === 113) return true   // 203.0.113.0/24 TEST-NET-3
  if (a >= 224) return true                         // 224.0.0.0/4 multicast + 240.0.0.0/4 reserved
  return false
}

function isNonPublicIpv6(rawIp) {
  const ip = String(rawIp || '').trim().toLowerCase().replace(/^\[|\]$/g, '')
  if (!ip) return true
  if (ip === '::' || ip === '::1') return true
  const v4Dotted = ip.match(/^(?:0{1,4}:){0,4}(?:0{1,4}:)?ffff:(\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3})$/)
    || ip.match(/^::ffff:(\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3})$/)
  if (v4Dotted) return isNonPublicIpv4(v4Dotted[1])
  const v4Hex = ip.match(/^::ffff:([0-9a-f]{1,4}):([0-9a-f]{1,4})$/)
  if (v4Hex) {
    const hi = parseInt(v4Hex[1], 16)
    const lo = parseInt(v4Hex[2], 16)
    return isNonPublicIpv4(`${(hi >> 8) & 0xff}.${hi & 0xff}.${(lo >> 8) & 0xff}.${lo & 0xff}`)
  }
  const firstGroup = ip.split(':').filter(Boolean)[0] || ''
  if (/^f[cd][0-9a-f]{0,2}$/.test(firstGroup)) return true // fc00::/7 ULA
  if (/^fe[89ab][0-9a-f]?$/.test(firstGroup)) return true  // fe80::/10 link-local
  if (/^ff[0-9a-f]{0,2}$/.test(firstGroup)) return true    // ff00::/8 multicast
  if (/^2001:0?db8(?::|$)/.test(ip)) return true           // 2001:db8::/32 documentation
  const expandedCheck = ip.replace(/:/g, '')
  if (/^0+$/.test(expandedCheck) || /^0+1$/.test(expandedCheck)) return true
  return false
}

export function isSafePublicHttpsMediaUrl(rawUrl) {
  const input = String(rawUrl || '').trim()
  if (!input) return false
  let parsed
  try {
    parsed = new URL(input)
  } catch {
    return false
  }
  if (parsed.protocol !== 'https:') return false
  if (parsed.username || parsed.password) return false
  const host = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, '').replace(/\.+$/, '')
  if (!host) return false
  if (isPrivateR2Url(input)) return false
  if (host === 'localhost' || host.endsWith('.localhost') || host.endsWith('.local') || host.endsWith('.internal')) {
    return false
  }
  if (/^\d{1,3}(?:\.\d{1,3}){3}$/.test(host)) {
    return !isNonPublicIpv4(host)
  }
  if (host.includes(':')) {
    return !isNonPublicIpv6(host)
  }
  return true
}

export function hasUsableMediaFields(doc) {
  if (!doc || typeof doc !== 'object') return false
  return Boolean(
    String(doc._objectKey || '').trim()
    || String(doc.filename || '').trim()
    || String(doc.url || '').trim(),
  )
}

export async function loadBrandingPhotoDocument({
  payload,
  brandingPhoto,
  bPhotoId = '',
  jobId = '',
  logger = console,
}) {
  if (hasUsableMediaFields(brandingPhoto)) return brandingPhoto
  const id = String(bPhotoId || normalizeRelationshipId(brandingPhoto) || '').trim()
  if (!id) return null
  return payload.findByID({
    collection: 'public-media',
    id,
    depth: 0,
    overrideAccess: true,
  }).catch((lookupErr) => {
    logger?.error?.('[ai-video] branding photo lookup failed', {
      jobId,
      brandingPhotoId: id,
      error: String(lookupErr?.message || lookupErr),
    })
    return null
  })
}

export async function resolveBrandingPhotoBuffer({
  bPhotoDoc,
  bPhotoId = '',
  jobId = '',
  outputPath,
  env = process.env,
  services = {},
  logger = console,
}) {
  if (!bPhotoDoc) {
    logger?.warn?.('[ai-video] branding photo document not found', { jobId, brandingPhotoId: bPhotoId })
    return null
  }
  const sanitizeCandidate = (u) => {
    const clean = String(u || '').trim()
    if (!clean) return ''
    if (isPrivateR2Url(clean)) return clean // Authenticated R2 S3 client handles private R2 endpoints
    return isSafePublicHttpsMediaUrl(clean) ? clean : ''
  }
  const safePrimaryDoc = {
    ...bPhotoDoc,
    url: sanitizeCandidate(bPhotoDoc.url),
    thumbnailURL: sanitizeCandidate(bPhotoDoc.thumbnailURL),
    ...(bPhotoDoc.sizes && typeof bPhotoDoc.sizes === 'object' ? {
      sizes: {
        ...bPhotoDoc.sizes,
        ...(bPhotoDoc.sizes.card ? { card: { ...bPhotoDoc.sizes.card, url: sanitizeCandidate(bPhotoDoc.sizes.card.url) } } : {}),
      },
    } : {}),
  }
  const runDownloadAvatar = services?.downloadAvatarMedia || downloadAvatarMedia
  const runDownloadUrl = services?.downloadUrl || downloadUrl
  try {
    await runDownloadAvatar(safePrimaryDoc, outputPath, env, services)
    const buf = await readFile(outputPath)
    if (buf && buf.length > 0) return buf
    throw new Error('Downloaded branding photo file was empty.')
  } catch (primaryErr) {
    const publicUrl = publicMediaAssetUrl(bPhotoDoc)
    logger?.warn?.('[ai-video] branding photo primary download failed; trying public media URL fallback', {
      jobId,
      brandingPhotoId: bPhotoId || String(bPhotoDoc?.id || ''),
      hasObjectKey: Boolean(bPhotoDoc?._objectKey),
      hasFilename: Boolean(bPhotoDoc?.filename),
      publicUrl: publicUrl || '',
      error: String(primaryErr?.message || primaryErr),
    })
    if (!isSafePublicHttpsMediaUrl(publicUrl)) {
      logger?.error?.('[ai-video] branding photo fallback URL rejected (must be safe public HTTPS)', {
        jobId,
        brandingPhotoId: bPhotoId || String(bPhotoDoc?.id || ''),
        publicUrl: publicUrl || '',
      })
      return null
    }
    try {
      await runDownloadUrl(publicUrl, outputPath)
      const fallbackBuf = await readFile(outputPath)
      if (fallbackBuf && fallbackBuf.length > 0) return fallbackBuf
      throw new Error('Fallback branding photo download returned empty file.')
    } catch (fallbackErr) {
      logger?.error?.('[ai-video] branding photo fallback download failed', {
        jobId,
        brandingPhotoId: bPhotoId || String(bPhotoDoc?.id || ''),
        publicUrl,
        error: String(fallbackErr?.message || fallbackErr),
      })
      return null
    }
  }
}

export async function downloadAvatarMedia(avatar, outputPath, env = process.env, services = {}) {
  const bucket = String(env.R2_BUCKET || process.env.R2_BUCKET || '').trim()
  const hasR2 = Boolean(
    bucket
    && (env.R2_ENDPOINT || process.env.R2_ENDPOINT)
    && (env.R2_ACCESS_KEY_ID || process.env.R2_ACCESS_KEY_ID)
    && (env.R2_SECRET_ACCESS_KEY || process.env.R2_SECRET_ACCESS_KEY),
  )
  const r2Downloader = services?.downloadR2Object || downloadR2Object
  const objectKey = resolvePublicMediaR2Key(avatar, bucket || 'aheadterra-media')
  const filename = String(avatar?.filename || '').trim().replace(/^\/+/, '')
  const flatKey = filename ? `aheadterra/media/public/${filename}` : ''
  const r2Candidates = [...new Set([objectKey, flatKey].filter(Boolean))]
  let lastError
  if (hasR2 && r2Candidates.length) {
    for (const candidateKey of r2Candidates) {
      try {
        await r2Downloader(candidateKey, outputPath, env)
        return candidateKey
      } catch (error) {
        lastError = error
      }
    }
  }
  const candidates = []
  const cmsOrigin = env.NEXT_PUBLIC_CMS_URL || process.env.NEXT_PUBLIC_CMS_URL || 'https://cms.aheadterra.com'
  if (avatar?.url && !isPrivateR2Url(avatar.url)) candidates.push(avatar.url)
  if (avatar?.thumbnailURL && !isPrivateR2Url(avatar.thumbnailURL)) candidates.push(avatar.thumbnailURL)
  if (avatar?.sizes?.card?.url && !isPrivateR2Url(avatar.sizes.card.url)) candidates.push(avatar.sizes.card.url)
  if (avatar?.filename && !isPrivateR2Url(avatar?.url)) {
    candidates.push(`${cmsOrigin.replace(/\/$/, '')}/api/public-media/file/${encodeURIComponent(avatar.filename)}`)
  }
  for (const url of [...new Set(candidates.filter(Boolean))]) {
    try {
      await (services?.downloadUrl || downloadUrl)(url, outputPath)
      return url
    } catch (error) {
      lastError = error
    }
  }
  throw lastError || Object.assign(new Error('Avatar media could not be downloaded.'), { code: 'media_download_failed' })
}

export function visualMediaForTimelineScene(job, sceneIndex) {
  const timeline = Array.isArray(job?.visualTimeline)
    ? [...job.visualTimeline].sort((a, b) => Number(a.order) - Number(b.order))
    : []
  if (!timeline.length) return null
  const scenes = job?.scenes || []
  if (!Number.isInteger(sceneIndex) || sceneIndex < 0 || sceneIndex >= scenes.length) return null
  const before = scenes.slice(0, sceneIndex)
    .reduce((sum, item) => sum + (Number(item.audioDurationSec || item.estimatedDuration || 0) || 0), 0)
  const midpoint = before + (Number(scenes[sceneIndex]?.audioDurationSec || scenes[sceneIndex]?.estimatedDuration || 0) || 1) / 2
  let boundary = 0
  const item = timeline.find((entry) => {
    boundary += Number(entry.durationSeconds || 0)
    return midpoint <= boundary
  }) || timeline[timeline.length - 1]
  return item?.visualMedia?.id || item?.visualMedia || null
}

async function selectedSceneVisualAssets(payload, scene) {
  const selected = Array.isArray(scene?.selectedVisualCandidates) ? scene.selectedVisualCandidates : []
  if (!selected.length) return []
  if (selected.length !== 3) {
    throw Object.assign(new Error('A scene visual sequence must contain exactly three candidates.'), {
      code: 'scene_visual_sequence_invalid',
      status: 409,
    })
  }
  const selectedById = new Map(selected.map((item) => [String(item.candidateId || ''), item]))
  const orderedCandidates = (scene.visualCandidates || []).filter((candidate) => (
    selectedById.has(String(candidate.candidateId || ''))
  ))
  if (selectedById.size !== 3 || orderedCandidates.length !== 3) {
    throw Object.assign(new Error('A selected scene visual candidate is no longer available.'), {
      code: 'scene_visual_sequence_invalid',
      status: 409,
    })
  }

  const assets = []
  const seenMediaIds = new Set()
  for (const candidate of orderedCandidates) {
    const candidateId = String(candidate.candidateId || '')
    const selectedMedia = selectedById.get(candidateId)?.visualMedia
    const selectedMediaId = String(normalizeRelationshipId(selectedMedia) || '').trim()
    const candidateMediaId = String(normalizeRelationshipId(candidate.visualMedia) || '').trim()
    if (!selectedMediaId || selectedMediaId !== candidateMediaId || seenMediaIds.has(selectedMediaId)) {
      throw Object.assign(new Error('Selected scene visual candidates do not match their source media.'), {
        code: 'scene_visual_sequence_invalid',
        status: 409,
      })
    }
    seenMediaIds.add(selectedMediaId)
    const selectedAsset = selectedMedia && typeof selectedMedia === 'object' && selectedMedia.mimeType
      ? selectedMedia
      : candidate.visualMedia && typeof candidate.visualMedia === 'object' && candidate.visualMedia.mimeType
        ? candidate.visualMedia
        : await payload.findByID({
            collection: 'public-media',
            id: selectedMediaId,
            depth: 0,
            overrideAccess: true,
          })
    if (!selectedAsset || !String(selectedAsset.mimeType || '').startsWith('image/')) {
      throw Object.assign(new Error('Every selected scene sequence candidate must be an available image.'), {
        code: 'scene_visual_sequence_invalid',
        status: 409,
      })
    }
    assets.push(selectedAsset)
  }
  return assets
}

async function processScene(payload, job, sceneIndex, environment = process.env, services = {}) {
  const runtime = {
    synthesizeHindiAudio,
    synthesizeJobSceneAudio,
    downloadR2Object,
    uploadVideoArtifact,
    downloadAvatarMedia,
    renderLipSyncScene,
    renderAnimeScene,
    renderFaceFreeScene,
    renderVisualTimelineVideo,
    ...services,
  }
  if (!job.scenes?.[sceneIndex]) throw Object.assign(new Error('Scene not found.'), { code: 'scene_not_found' })
  const spec = videoSpec(job.videoFormat, job.durationSeconds)
  const scene = job.scenes[sceneIndex]
  const narration = String(scene.narration || '').trim()
  if (narration.length < 2) throw Object.assign(new Error('Scene narration is empty.'), { code: 'empty_scene' })
  const isHybridAvatarScene = job.videoMode === 'hybrid-face-scenes' && scene.sceneMode === 'avatar-lipsync'
  const usesFaceFreeVisual = job.videoMode === 'face-free-scenes' || (job.videoMode === 'hybrid-face-scenes' && !isHybridAvatarScene)
  const usesLipSync = job.videoMode === 'full-face-lipsync' || isHybridAvatarScene
  const selectedSequenceAssets = usesFaceFreeVisual
    ? await selectedSceneVisualAssets(payload, scene)
    : []
  const renderSceneSequence = selectedSequenceAssets.length === 3 && !(job.visualTimeline || []).length
  let visualAsset = null
  if (usesFaceFreeVisual) {
    const timelineVisual = visualMediaForTimelineScene(job, sceneIndex)
    const rawVisual = timelineVisual || scene.visualMedia
    if (rawVisual && typeof rawVisual === 'object' && (rawVisual.url || rawVisual.filename)) {
      visualAsset = rawVisual
    } else if (rawVisual) {
      const visualId = String(rawVisual?.id || rawVisual)
      visualAsset = await payload.findByID({ collection: 'public-media', id: visualId, depth: 0, overrideAccess: true }).catch(() => null)
    }

    if (!visualAsset?.url && !visualAsset?.filename && !visualAsset?.id) {
      throw Object.assign(new Error('Choose an approved PublicMedia image or MP4 for this face-free scene before rendering.'), { code: 'scene_visual_required' })
    }
  } else {
    visualAsset = await avatarForJob(payload, job)
    if (!visualAsset?.url) throw Object.assign(new Error('Choose an approved PublicMedia avatar before generating a scene.'), { code: 'avatar_required' })
  }
  let bgmAsset = null
  if (usesFaceFreeVisual && job.backgroundMusic) {
    const rawBgm = job.backgroundMusic
    if (rawBgm && typeof rawBgm === 'object' && (rawBgm.url || rawBgm.filename)) {
      bgmAsset = rawBgm
    } else {
      bgmAsset = await payload.findByID({ collection: 'public-media', id: String(rawBgm?.id || rawBgm), depth: 0, overrideAccess: true }).catch(() => null)
    }
  }
  return withVideoWorkspace(async (directory) => {
    const isVideoVisual = String(visualAsset.mimeType || '').toLowerCase() === 'video/mp4'
    const extension = isVideoVisual
      ? 'mp4'
      : visualAsset.mimeType === 'image/png'
        ? 'png'
        : visualAsset.mimeType === 'image/webp'
          ? 'webp'
          : 'jpg'
    const avatarPath = path.join(directory, `avatar.${extension}`)
    const audioPath = path.join(directory, `scene-${sceneIndex}.mp3`)
    const subtitlePath = path.join(directory, `scene-${sceneIndex}.srt`)
    const rawVideoPath = path.join(directory, `scene-${sceneIndex}-raw.mp4`)
    const outputPath = path.join(directory, `scene-${sceneIndex}.mp4`)
    await runtime.downloadAvatarMedia(visualAsset, avatarPath, environment, runtime)
    let bgmPath = ''
    if (bgmAsset) {
      const bgmExt = bgmAsset.mimeType === 'audio/wav' ? 'wav' : bgmAsset.mimeType === 'audio/mp4' ? 'm4a' : 'mp3'
      bgmPath = path.join(directory, `bgm.${bgmExt}`)
      await runtime.downloadAvatarMedia(bgmAsset, bgmPath, environment, runtime)
    }
    const speech = await synthesizeSceneSpeechForJob(job, narration, audioPath, runtime, environment, scene, subtitlePath)
    let audioKey = speech.audioKey || ''
    let subtitleKey = speech.subtitleKey || ''
    if (!speech.cached) {
      await writeFile(subtitlePath, buildSrt(speech.cues))
      const audioUpload = await runtime.uploadVideoArtifact(audioPath, 'audio/mpeg')
      const subtitleUpload = await runtime.uploadVideoArtifact(subtitlePath, 'application/x-subrip')
      audioKey = audioUpload.key
      subtitleKey = subtitleUpload.key
      if (typeof runtime.onSceneAudioReady === 'function') {
        await runtime.onSceneAudioReady({
          audioKey,
          subtitleKey,
          ttsCacheKey: speech.ttsCacheKey || '',
          ttsTimingMode: speech.timingMode || '',
        })
      }
    }
    let render
    let provider = 'anime-renderer'
    if (usesLipSync) {
      render = await runtime.renderLipSyncScene({ avatarPath, audioPath, outputPath: rawVideoPath, env: environment })
      provider = 'sadtalker'
      const lipSyncFilter = buildBurnedCaptionFilter(subtitlePath, spec)
      const burnLipSync = shouldBurnCaptionsForTargets(job) && Boolean(lipSyncFilter)
      const scale = spec.videoFormat === 'short'
        ? `scale=${spec.width}:${spec.height}:force_original_aspect_ratio=increase,crop=${spec.width}:${spec.height}${burnLipSync ? `,${lipSyncFilter}` : ''}`
        : `scale=${spec.width}:${spec.height}:force_original_aspect_ratio=decrease,pad=${spec.width}:${spec.height}:(ow-iw)/2:(oh-ih)/2:color=0x0f172a${burnLipSync ? `,${lipSyncFilter}` : ''}`
      const { spawn } = await import('node:child_process')
      const ffmpegPath = getFfmpegPath()
      await new Promise((resolve, reject) => {
        const spawnOpts = {
          stdio: ['ignore', 'ignore', 'pipe'],
          ...(burnLipSync ? { env: buildCaptionFfmpegEnv() } : {}),
        }
        const child = spawn(ffmpegPath, ['-y', '-i', rawVideoPath, '-vf', scale, '-c:v', 'libx264', '-preset', 'ultrafast', '-crf', '23', '-c:a', 'aac', '-shortest', '-movflags', '+faststart', outputPath], spawnOpts)
        let stderr = ''
        child.stderr.on('data', (chunk) => { stderr = (stderr + chunk.toString()).slice(-8000) })
        child.on('error', reject)
        child.on('close', (code) => code === 0 ? resolve() : reject(Object.assign(new Error('Lip-sync normalization failed.'), { code: 'render_failed', stderr })))
      })
      render = { path: outputPath }
    } else if (usesFaceFreeVisual) {
      provider = 'face-free-renderer'
      render = await runtime.renderFaceFreeScene({
        visualPath: avatarPath,
        isVideo: isVideoVisual,
        audioPath,
        bgmPath,
        bgmVolume: typeof job.backgroundMusicVolume === 'number' ? job.backgroundMusicVolume : 0.1,
        srtPath: subtitlePath,
        burnSubtitles: shouldBurnCaptionsForTargets(job),
        outputPath,
        spec,
      })
      if (renderSceneSequence) {
        const sequencePaths = []
        for (let index = 0; index < selectedSequenceAssets.length; index += 1) {
          const asset = selectedSequenceAssets[index]
          const extension = asset.mimeType === 'image/png'
            ? 'png'
            : asset.mimeType === 'image/webp'
              ? 'webp'
              : 'jpg'
          const candidatePath = path.join(directory, `scene-${sceneIndex}-candidate-${index + 1}.${extension}`)
          await runtime.downloadAvatarMedia(asset, candidatePath, environment, runtime)
          sequencePaths.push(candidatePath)
        }
        render = await runtime.renderVisualTimelineVideo({
          visualPaths: sequencePaths,
          audioSourcePath: outputPath,
          subtitlePath: shouldBurnCaptionsForTargets(job) && subtitleKey ? subtitlePath : '',
          outputPath,
          spec,
        })
      }
    } else {
      render = await runtime.renderAnimeScene({ avatarPath, audioPath, srtPath: subtitlePath, outputPath, spec, burnSubtitles: shouldBurnCaptionsForTargets(job) })
    }
    const videoUpload = await runtime.uploadVideoArtifact(outputPath, 'video/mp4')
    return {
      provider,
      audioKey,
      subtitleKey,
      ttsCacheKey: speech.ttsCacheKey || scene.ttsCacheKey || '',
      ttsTimingMode: speech.timingMode || scene.ttsTimingMode || '',
      videoKey: videoUpload.key,
      renderedAt: new Date().toISOString(),
      duration: render.bytes,
    }
  }, `aheadterra-video-scene-${sceneIndex}-`)
}

function collectJobMediaIds(job) {
  const ids = new Set()
  const add = (val) => {
    const id = String(val?.id || val?._id || val || '').trim()
    if (id && id !== '[object Object]') ids.add(id)
  }
  add(job?.thumbnailMedia)
  for (const item of job?.visualTimeline || []) add(item?.visualMedia)
  for (const cand of job?.primaryThumbnailCandidates || []) add(cand?.backgroundMedia)
  for (const scene of job?.scenes || []) {
    add(scene?.visualMedia)
    for (const c of scene?.visualCandidates || []) add(c?.visualMedia)
    for (const s of scene?.selectedVisualCandidates || []) add(s?.visualMedia)
  }
  return ids
}

export async function cleanupObsoleteSceneMedia(payload, currentJobId, obsoleteIds = []) {
  const uniqueIds = [...new Set((obsoleteIds || []).map((id) => String(id || '').trim()).filter(Boolean))]
  const result = {
    deletedIds: [],
    skippedReferenced: [],
    skippedUnverified: [],
    deletedCount: 0,
    skippedReferencedCount: 0,
    skippedUnverifiedCount: 0,
  }
  const finalizeResult = () => ({
    ...result,
    deletedCount: result.deletedIds.length,
    skippedReferencedCount: result.skippedReferenced.length,
    skippedUnverifiedCount: result.skippedUnverified.length,
  })
  if (!uniqueIds.length || typeof payload?.find !== 'function' || typeof payload?.delete !== 'function') {
    result.skippedUnverified.push(...uniqueIds)
    return finalizeResult()
  }

  let otherJobs = []
  try {
    const res = await payload.find({
      collection: 'ai-video-jobs',
      limit: 500,
      depth: 0,
      overrideAccess: true,
    })
    otherJobs = (res?.docs || []).filter((doc) => String(doc?.id || doc?._id || '') !== String(currentJobId))
  } catch {
    result.skippedUnverified.push(...uniqueIds)
    return finalizeResult()
  }

  const referencedElsewhere = new Set()
  for (const doc of otherJobs) {
    for (const id of collectJobMediaIds(doc)) referencedElsewhere.add(id)
  }

  for (const col of ['posts', 'video-assets']) {
    try {
      const res = await payload.find({
        collection: col,
        limit: 500,
        depth: 0,
        overrideAccess: true,
      })
      for (const doc of res?.docs || []) {
        const serialized = JSON.stringify(doc || {})
        for (const id of uniqueIds) {
          if (serialized.includes(id)) referencedElsewhere.add(id)
        }
      }
    } catch {
      // If we cannot verify references in posts / video-assets, never delete.
      result.skippedUnverified.push(...uniqueIds)
      return finalizeResult()
    }
  }

  for (const mediaId of uniqueIds) {
    if (referencedElsewhere.has(mediaId)) {
      result.skippedReferenced.push(mediaId)
      continue
    }
    try {
      const media = await payload.findByID({
        collection: 'public-media',
        id: mediaId,
        depth: 0,
        overrideAccess: true,
      })
      if (!media || media.siteKey !== 'blog-ai-scene') {
        result.skippedReferenced.push(mediaId)
        continue
      }
      await payload.delete({
        collection: 'public-media',
        id: mediaId,
        overrideAccess: true,
      })
      result.deletedIds.push(mediaId)
    } catch {
      result.skippedUnverified.push(mediaId)
    }
  }
  return finalizeResult()
}

async function createPublicMediaWithR2Fallback({
  payload,
  user,
  data,
  buffer,
  mimeType,
  filename,
  uploadPublicMediaToR2,
  headR2ObjectFn = headR2Object,
  fetchImpl = fetch,
}) {
  let createdMedia
  try {
    createdMedia = await payload.create({
      collection: 'public-media',
      user,
      overrideAccess: true,
      data: { ...data, _objectKey: '' },
      file: { data: buffer, mimetype: mimeType, name: filename, size: buffer.length },
    })
  } catch (primaryErr) {
    const uploaded = typeof uploadPublicMediaToR2 === 'function'
      ? await uploadPublicMediaToR2({ buffer, filename, contentType: mimeType }).catch(() => null)
      : null
    if (!uploaded?.key || !uploaded?.url) {
      throw primaryErr
    }
    createdMedia = await payload.create({
      collection: 'public-media',
      user,
      overrideAccess: true,
      context: { skipCloudStorage: true },
      data: {
        ...data,
        _objectKey: '',
        filename: uploaded.filename,
        mimeType,
        filesize: buffer.length,
        url: uploaded.url,
      },
    })
  }

  let verifiedUrl = publicSceneVisualUrl(createdMedia)
  const r2Verification = {
    bucket: String(process.env.R2_BUCKET || 'aheadterra-media'),
    objectKey: '',
    r2UploadStatus: 'ok',
    headObjectStatus: 'skipped',
    publicUrl: verifiedUrl,
    publicHeadStatus: null,
  }
  if (verifiedUrl.startsWith('https://media.aheadterra.com/')) {
    let objectKey = verifiedUrl.slice('https://media.aheadterra.com/'.length)
    r2Verification.objectKey = objectKey
    try {
      await headR2ObjectFn(objectKey)
      r2Verification.headObjectStatus = 'ok'
    } catch (r2Err) {
      const isNotFound = /404|NotFound|NoSuchKey/i.test(String(r2Err?.message || ''))
        || r2Err?.cause?.$metadata?.httpStatusCode === 404
        || r2Err?.cause?.name === 'NotFound'
      if (isNotFound && typeof uploadPublicMediaToR2 === 'function') {
        const directUpload = await uploadPublicMediaToR2({ buffer, filename, contentType: mimeType }).catch((upErr) => {
          r2Verification.r2UploadStatus = 'failed'
          r2Verification.headObjectStatus = `failed: ${r2Err?.message || 'object not found in R2'}`
          throw Object.assign(
            new Error(`R2 direct upload fallback failed after HeadObject 404 for ${objectKey}: ${upErr?.message || 'upload failed'}`),
            { code: 'r2_storage_verification_failed', status: 502, r2Verification },
          )
        })
        if (!directUpload?.key || !directUpload?.url) {
          r2Verification.r2UploadStatus = 'failed'
          r2Verification.headObjectStatus = `failed: ${r2Err?.message || 'object not found in R2'}`
          throw Object.assign(
            new Error(`R2 direct upload fallback returned no object key for ${objectKey}.`),
            { code: 'r2_storage_verification_failed', status: 502, r2Verification },
          )
        }
        objectKey = directUpload.key
        verifiedUrl = directUpload.url
        r2Verification.objectKey = objectKey
        r2Verification.publicUrl = verifiedUrl
        r2Verification.r2UploadStatus = 'direct_fallback_ok'
        try {
          await headR2ObjectFn(objectKey)
          r2Verification.headObjectStatus = 'ok'
        } catch (secondErr) {
          r2Verification.headObjectStatus = `failed: ${secondErr?.message || 'object not found in R2'}`
          throw Object.assign(
            new Error(`R2 HeadObject failed after direct upload for key ${objectKey}: ${secondErr?.message || 'object not found in R2'}`),
            { code: 'r2_storage_verification_failed', status: 502, r2Verification },
          )
        }
        createdMedia = await payload.update({
          collection: 'public-media',
          id: createdMedia.id,
          overrideAccess: true,
          context: { skipCloudStorage: true },
          data: {
            filename: directUpload.filename || filename,
            mimeType,
            filesize: buffer.length,
            _objectKey: '',
            url: verifiedUrl,
          },
        })
      } else {
        r2Verification.headObjectStatus = `failed: ${r2Err?.message || 'object not found in R2'}`
        throw Object.assign(
          new Error(`R2 HeadObject failed for key ${objectKey}: ${r2Err?.message || 'object not found in R2'}`),
          { code: 'r2_storage_verification_failed', status: 502, r2Verification },
        )
      }
    }
    const headRes = await fetchImpl(verifiedUrl, { method: 'HEAD' }).catch(() => null)
    r2Verification.publicHeadStatus = headRes ? headRes.status : 'network_error'
    if (!headRes || !headRes.ok) {
      throw Object.assign(
        new Error(`R2 object exists at ${objectKey}, but public delivery at ${verifiedUrl} returned HTTP ${headRes?.status || 'network_error'} (public URL, prefix, or R2 domain configuration problem).`),
        { code: 'r2_public_delivery_failed', status: 502, r2Verification },
      )
    }
  }
  if (createdMedia && typeof createdMedia === 'object') {
    createdMedia._r2Verification = r2Verification
  }
  return createdMedia
}

async function createPrimaryThumbnailCandidate({
  payload,
  user,
  job,
  concept,
  env,
  services,
  reservation = null,
  requestClaim = null,
  candidateIndex = 0,
}) {
  assertCloudflareClaimResumable(requestClaim)
  const state = cloudflareImageRequestState(requestClaim)
  if (state?.persistedCandidates?.[candidateIndex]) {
    return { candidate: state.persistedCandidates[candidateIndex], requestClaim }
  }
  let slot = reservation || null
  let providerError = null
  let providerNotSubmitted = false
  try {
    const putRecoveryObject = services.putR2RecoveryObject || ((key, obj) => putR2RecoveryObject(key, obj, env))
    const getRecoveryObject = services.getR2RecoveryObject || ((key) => getR2RecoveryObject(key, env))
    let generated = recoverCloudflareImageResult(requestClaim)
    if (!generated && (requestClaim?.duplicate || state?.recoveryR2Key)) {
      generated = await recoverCloudflareImageFromR2(requestClaim, candidateIndex, { getRecoveryObject })
    }
    if (!generated) {
      const nextCandidateIndex = Number.isInteger(state?.nextCandidateIndex)
        ? state.nextCandidateIndex
        : 0
      if (
        requestClaim?.duplicate
        && !(state?.state === 'media_persisted_pending_job_update' && nextCandidateIndex === candidateIndex)
      ) {
        throw Object.assign(new Error('The Cloudflare request outcome is unavailable for safe recovery.'), {
          code: 'cloudflare_request_duplicate',
          status: 409,
        })
      }
      const thumbDims = primaryThumbnailDimensions(job.videoFormat)
      slot = slot || await (services.reserveCloudflareImageSlot || reserveCloudflareImageSlot)(
        payload,
        job.videoFormat,
        env,
        Date.now(),
        thumbDims.width,
        thumbDims.height,
      )
      requestClaim = await updateCloudflareImageRequest(
        payload,
        requestClaim,
        'provider_submission_pending',
        { candidateIndex, recoveredResult: null },
      )
      generated = await (services.generateCloudflareSceneImage || generateCloudflareSceneImage)({
        prompt: concept.visualPrompt,
        videoFormat: job.videoFormat,
        width: thumbDims.width,
        height: thumbDims.height,
        env,
        fetchImpl: services.fetchImpl || fetch,
      })
      requestClaim = await persistCloudflareImageResultWithR2Backup(
        payload,
        requestClaim,
        generated,
        { candidateIndex },
        { putRecoveryObject },
      )
    }
    const sharedUpload = {
      uploadPublicMediaToR2: services.uploadPublicMediaR2Object,
      headR2ObjectFn: services.headR2Object,
      fetchImpl: services.fetchImpl,
    }
    const background = await createPublicMediaWithR2Fallback({
      payload,
      user,
      data: {
        altText: `Thumbnail background: ${concept.headline}`.slice(0, 180),
        caption: `Primary thumbnail background (${concept.designVariant}): ${concept.visualPrompt}`.slice(0, 400),
        siteKey: 'blog-ai-scene',
        sourceProvider: 'cloudflare-ai',
        sourceAuthor: '@cf/black-forest-labs/flux-2-klein-4b',
        sourceLicense: 'Cloudflare Workers AI Terms (FLUX.2 Klein 4B)',
        uploadedById: String(user.id),
        uploadedByEmail: String(user.email || ''),
      },
      buffer: generated.buffer,
      mimeType: generated.mimeType,
      filename: generated.filename,
      ...sharedUpload,
    })
    const composite = await composePrimaryThumbnail({
      backgroundBuffer: generated.buffer,
      headline: concept.headline,
      videoFormat: job.videoFormat,
    })
    const compositeMedia = await createPublicMediaWithR2Fallback({
      payload,
      user,
      data: {
        altText: concept.headline.slice(0, 180),
        caption: `Primary thumbnail candidate with server-rendered headline: ${concept.headline}`.slice(0, 400),
        siteKey: 'blog-ai-scene',
        sourceProvider: 'aheadterra-thumbnail-compositor',
        sourceAuthor: 'AheadTerra',
        sourceLicense: 'Generated for this AI video job',
        uploadedById: String(user.id),
        uploadedByEmail: String(user.email || ''),
      },
      buffer: composite.buffer,
      mimeType: composite.mimeType,
      filename: composite.filename,
      ...sharedUpload,
    })
    const persistedCandidate = {
      candidateId: concept.candidateId,
      headline: concept.headline,
      visualPrompt: concept.visualPrompt,
      designVariant: concept.designVariant,
      backgroundMedia: background.id,
      compositeMedia: compositeMedia.id,
      generatedAt: new Date().toISOString(),
    }
    requestClaim = await updateCloudflareImageRequest(
      payload,
      requestClaim,
      'media_persisted_pending_job_update',
      {
        persistedCandidates: {
          ...(cloudflareImageRequestState(requestClaim)?.persistedCandidates || {}),
          [candidateIndex]: persistedCandidate,
        },
        recoveredResult: null,
        candidateIndex: null,
        nextCandidateIndex: candidateIndex + 1,
      },
    )
    return { candidate: persistedCandidate, requestClaim }
  } catch (error) {
    providerError = error
    const currentState = cloudflareImageRequestState(requestClaim)
    const hasRecoverableWork = Boolean(
      currentState?.recoveredResult
      || Object.keys(currentState?.persistedCandidates || {}).length
    )
    const neverSubmitted = !requestClaim?.duplicate && currentState?.state === 'claimed_not_submitted'
    providerNotSubmitted = neverSubmitted
    if ((neverSubmitted || cloudflareReservationWasDefinitelyUnused(error)) && !hasRecoverableWork) {
      await releaseCloudflareImageRequest(payload, requestClaim)
    } else if (cloudflareReservationWasDefinitelyUnused(error) && hasRecoverableWork) {
      requestClaim = await updateCloudflareImageRequest(
        payload,
        requestClaim,
        'media_persisted_pending_job_update',
        {
          recoveredResult: null,
          candidateIndex: null,
          nextCandidateIndex: candidateIndex,
        },
      )
    }
    throw error
  } finally {
    if (providerError && (providerNotSubmitted || cloudflareReservationWasDefinitelyUnused(providerError))) {
      if (slot) await slot.release()
    }
  }
}

async function reservePrimaryThumbnailSlots({ payload, job, env, services, count }) {
  const reserve = services.reserveCloudflareImageSlot || reserveCloudflareImageSlot
  const slots = []
  const thumbDims = primaryThumbnailDimensions(job.videoFormat)
  try {
    for (let index = 0; index < count; index += 1) {
      slots.push(await reserve(payload, job.videoFormat, env, Date.now(), thumbDims.width, thumbDims.height))
    }
    return slots
  } catch (error) {
    await Promise.all(slots.map((slot) => slot.release()))
    throw error
  }
}

function normalizePrimaryCandidates(candidates) {
  return (Array.isArray(candidates) ? candidates : []).map((candidate) => ({
    ...candidate,
    backgroundMedia: candidate.backgroundMedia?.id || candidate.backgroundMedia || undefined,
    compositeMedia: candidate.compositeMedia?.id || candidate.compositeMedia || undefined,
  }))
}

async function resolveJobVoiceConfig(payload, user, languageKind) {
  if (!languageKind) return null
  if (!['hindi', 'english', 'hinglish'].includes(languageKind)) {
    throw Object.assign(new Error('Unsupported voice language kind.'), { code: 'invalid_language_kind' })
  }
  if (languageKind !== 'hinglish') {
    const defaultVoice = findAiVoice(
      'gemini',
      'gemini-3.8-flash-lite-tts',
      'Achernar',
      languageKind,
    )
    if (!defaultVoice) {
      throw Object.assign(new Error('The default Free Gemini TTS voice is not available.'), {
        code: 'invalid_voice_selection',
      })
    }
    return {
      provider: defaultVoice.provider,
      model: defaultVoice.model,
      voiceId: defaultVoice.voiceId,
      displayName: defaultVoice.displayName,
      languageCode: defaultVoice.languageCode,
      languageKind: defaultVoice.languageKind,
      gender: defaultVoice.gender,
      timingMode: 'approximate',
      lockedAt: new Date().toISOString(),
    }
  }
  const settings = await loadVlogSettings(payload, user)
  const saved = settings?.preferredVoices?.[languageKind]
  if (!saved?.provider || !saved?.model || !saved?.voiceId) {
    throw Object.assign(
      new Error(`No saved ${languageKind} voice preference found. Save a voice in Voice Studio first.`),
      { code: 'voice_preference_missing' },
    )
  }
  const verified = findAiVoice(saved.provider, saved.model, saved.voiceId, languageKind)
  if (!verified) {
    throw Object.assign(new Error('Saved voice preference is not in the official catalog.'), {
      code: 'invalid_voice_selection',
    })
  }
  return {
    provider: verified.provider,
    model: verified.model,
    voiceId: verified.voiceId,
    displayName: verified.displayName,
    languageCode: verified.languageCode,
    languageKind: verified.languageKind,
    gender: verified.gender,
    timingMode: 'approximate',
    lockedAt: new Date().toISOString(),
  }
}

function resolveExplicitVoiceSelection({
  provider,
  model,
  voiceId,
  languageKind,
  env = process.env,
}) {
  const normalizedProvider = String(provider || '').trim().toLowerCase()
  if (normalizedProvider === 'legacy-edge') {
    return null
  }
  const catalog = publicAiVoiceCatalog(env)
  const providerEntry = catalog.providers.find((item) => item.id === normalizedProvider)
  if (!providerEntry) {
    throw Object.assign(new Error('Unsupported TTS provider.'), {
      code: 'invalid_tts_provider',
      status: 400,
    })
  }
  if (!providerEntry.configured) {
    throw Object.assign(new Error(`${providerEntry.displayName} is not configured on the CMS server.`), {
      code: `${normalizedProvider}_tts_not_configured`,
      status: 503,
    })
  }
  const rawLang = String(languageKind || '').trim().toLowerCase()
  const normalizedLang = rawLang === 'hi-latn'
    ? 'hinglish'
    : rawLang === 'en-in'
      ? 'english'
      : rawLang === 'hi-in'
        ? 'hindi'
        : rawLang
  const normalizedModel = String(model || '').trim()
  const normalizedVoiceId = String(voiceId || '').trim()
  let verified = findAiVoice(normalizedProvider, normalizedModel, normalizedVoiceId, normalizedLang)
  if (!verified && normalizedLang === 'hinglish') {
    verified = findAiVoice(normalizedProvider, normalizedModel, normalizedVoiceId, 'hindi')
  }
  if (!verified) {
    throw Object.assign(new Error('Selected provider, model, voice, and language combination is not supported.'), {
      code: 'invalid_voice_selection',
      status: 400,
    })
  }
  if (verified.provider === 'gemini') {
    const usesFreeTier = verified.model === 'gemini-3.8-flash-lite-tts'
    const selectedKey = usesFreeTier ? env.GEMINI_FREE_TTS_API_KEY : env.GEMINI_API_KEY
    if (!String(selectedKey || '').trim()) {
      throw Object.assign(
        new Error(usesFreeTier
          ? 'Gemini Free-tier TTS API key is not configured.'
          : 'This Paid Gemini model requires the configured Paid TTS key.'),
        { code: usesFreeTier ? 'gemini_free_tts_not_configured' : 'gemini_paid_tts_not_configured', status: 503 },
      )
    }
  }
  return {
    provider: verified.provider,
    model: verified.model,
    voiceId: verified.voiceId,
    displayName: verified.displayName,
    languageCode: verified.languageCode,
    languageKind: verified.languageKind,
    gender: verified.gender,
    timingMode: 'approximate',
    lockedAt: new Date().toISOString(),
  }
}

function isOpeningHookScene(scene) {
  return /^Opening Hook\b/i.test(String(scene?.heading || ''))
}

export async function prependOpeningHookAudioIfNeeded({
  job,
  directory,
  r2Download = downloadR2Object,
  runConcatAudio = concatAudioFiles,
  probeDur = probeMediaDuration,
  runUploadArtifact = uploadVideoArtifact,
  env = process.env,
}) {
  const scenes = Array.isArray(job?.scenes) ? job.scenes : []
  const hookScene = scenes[0]
  const hookAudioKey = String(hookScene?.audioKey || '').trim()
  const existingCombinedKey = String(job?.combinedAudioKey || '').trim()
  if (!isOpeningHookScene(hookScene) || !hookAudioKey || !existingCombinedKey) {
    return {
      prepended: false,
      alreadyMerged: false,
      key: existingCombinedKey,
      durationSec: Number(job?.combinedAudioDurationSec || 0),
    }
  }
  const hookHash = createHash('sha256').update(hookAudioKey).digest('hex').slice(0, 12)
  const marker = `hook-merged-${hookHash}`
  if (existingCombinedKey.includes(marker)) {
    return {
      prepended: false,
      alreadyMerged: true,
      key: existingCombinedKey,
      durationSec: Number(job?.combinedAudioDurationSec || 0),
    }
  }
  if (/hook-merged-[a-f0-9]{12}/i.test(existingCombinedKey)) {
    throw Object.assign(
      new Error('Combined audio already contains a previously merged opening hook. Original unmerged narration is unavailable, so merging a different hook is blocked to prevent duplicate hook audio.'),
      { code: 'opening_hook_audio_already_merged', status: 409 },
    )
  }
  const hookPath = path.join(directory, 'hook-narration.wav')
  const origPath = path.join(directory, 'orig-combined-narration.wav')
  const mergedPath = path.join(directory, 'hook-merged-narration.wav')
  await r2Download(hookAudioKey, hookPath, env)
  await r2Download(existingCombinedKey, origPath, env)
  await runConcatAudio([hookPath, origPath], mergedPath)
  const probed = Number(await probeDur(mergedPath) || 0)
  const durationSec = probed > 0
    ? Math.round(probed * 100) / 100
    : Math.round((Number(hookScene?.audioDurationSec || 3) + Number(job?.combinedAudioDurationSec || 0)) * 100) / 100
  const mergedKey = `aheadterra/video/public/${String(job.id)}/${marker}.wav`
  const uploaded = await runUploadArtifact(mergedPath, mergedKey, 'audio/wav', env)
  const finalKey = String(uploaded?.key || mergedKey)
  return {
    prepended: true,
    alreadyMerged: false,
    key: finalKey,
    durationSec,
    localPath: mergedPath,
  }
}

export async function handleAiVideoRequest(request, { getPayload, env = process.env, services = {} }) {
  const syncServices = {
    synthesizeHindiAudio,
    synthesizeJobSceneAudio,
    downloadR2Object,
    probeMediaDuration,
    trimAudio,
    uploadVideoArtifact,
    uploadPublicMediaR2Object,
    submitSyncLabsGeneration,
    pollSyncLabsGeneration,
    downloadUrl,
    headR2Object,
    ...services,
  }
  const user = await adminUser(request)
  if (!user) return Response.json({ ok: false, reason: 'useradmin_required' }, { status: 403 })
  const body = await request.json().catch(() => null)
  const payload = await getPayload()
  try {
    if (body?.action === 'r2-media-diagnostic') {
      const candidateKeyById = {
        '6b2c24798164e81e616e68db': 'aheadterra/media/public/nasa-1798055030173.jpg',
        '6b2c4d5fc8418262906b4790': 'aheadterra/media/public/nasa-1798065497150-ebfe442e.jpg',
      }
      if (body?.jobId === '6b2c289dc2158a650cc4a18b') {
        const diagJob = await payload.findByID({ collection: 'ai-video-jobs', id: '6b2c289dc2158a650cc4a18b', depth: 1, overrideAccess: true }).catch(() => null)
        for (const sc of diagJob?.scenes || []) {
          const m = sc?.visualMedia
          const mId = String(m?.id || m || '').trim()
          const fname = String(m?.filename || '').trim().replace(/^\/+/, '')
          if (mId && fname) candidateKeyById[mId] = `aheadterra/media/public/${fname}`
        }
      }
      const allowlisted = body?.jobId === '6b2c289dc2158a650cc4a18b'
        ? Object.keys(candidateKeyById).filter((id) => id !== '6b2c24798164e81e616e68db')
        : Object.keys(candidateKeyById)
      const allowSet = new Set(allowlisted)
      const requestedIds = body?.mediaIds === undefined
        ? allowlisted
        : (Array.isArray(body.mediaIds) ? body.mediaIds.map((item) => String(item || '').trim()) : [])
      if (!requestedIds.length || requestedIds.some((id) => !allowSet.has(id))) {
        return Response.json({ ok: false, reason: 'media_id_not_allowlisted' }, { status: 400 })
      }
      const allowedImageMimes = new Set(['image/jpeg', 'image/png', 'image/webp'])
      const detectMagic = (buf) => {
        if (!buf || buf.length < 12) return ''
        if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'jpeg'
        if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return 'png'
        if (buf.subarray(0, 4).toString('ascii') === 'RIFF' && buf.subarray(8, 12).toString('ascii') === 'WEBP') return 'webp'
        return ''
      }
      const results = await withVideoWorkspace(async (dir) => {
        const out = []
        for (const id of requestedIds) {
          const objectKey = candidateKeyById[id]
          let head
          try {
            head = await (syncServices.headR2Object || headR2Object)(objectKey, env)
          } catch (err) {
            out.push({
              id,
              ok: false,
              objectKey,
              headOk: false,
              stage: 'head',
              reason: err?.code || 'media_head_failed',
              error: String(err?.cause?.Code || err?.cause?.name || err?.message || 'HeadObject failed.').slice(0, 200),
            })
            continue
          }
          const mimeType = String(head?.contentType || '').toLowerCase()
          if (!allowedImageMimes.has(mimeType)) {
            out.push({
              id,
              ok: false,
              objectKey,
              headOk: true,
              headContentType: mimeType,
              headContentLength: Number(head?.contentLength || 0),
              stage: 'head',
              reason: 'invalid_image_content_type',
            })
            continue
          }
          const destPath = path.join(dir, `${id}.img`)
          try {
            await (syncServices.downloadR2Object || downloadR2Object)(objectKey, destPath, env)
            const buf = await readFile(destPath)
            const magicFormat = detectMagic(buf)
            const valid = buf.length > 0 && Boolean(magicFormat)
            out.push({
              id,
              ok: valid,
              objectKey,
              headOk: true,
              headContentType: mimeType,
              headContentLength: Number(head?.contentLength || 0),
              bytes: buf.length,
              mimeType,
              magicFormat: magicFormat || 'unknown',
              ...(valid ? {} : { reason: 'invalid_image_bytes' }),
            })
          } catch (err) {
            out.push({
              id,
              ok: false,
              objectKey,
              headOk: true,
              headContentType: mimeType,
              headContentLength: Number(head?.contentLength || 0),
              stage: 'get',
              reason: err?.code || 'media_download_failed',
              error: String(err?.message || 'R2 GetObject failed.').slice(0, 200),
            })
          }
        }
        return out
      }, 'aheadterra-r2-diag-')
      return Response.json({
        ok: results.every((item) => item.ok),
        results,
      })
    }

    if (body?.action === 'youtube-status') {
      const connection = await findYouTubeConnection(payload, user.id)
      return Response.json({ ok: true, connection: publicYouTubeStatus(connection, env) })
    }
    if (body?.action === 'youtube-verify') {
      const connection = await findYouTubeConnection(payload, user.id)
      if (!connection) return Response.json({ ok: false, reason: 'youtube_not_connected' }, { status: 409 })
      try {
        const channel = await verifyYouTubeChannel({ refresh_token: decryptYouTubeToken(connection, env) }, env)
        const updated = await payload.update({
          collection: 'youtube-connections',
          id: connection.id,
          overrideAccess: true,
          data: { ...channel, verifiedAt: new Date().toISOString(), status: 'connected', lastError: '' },
        })
        return Response.json({ ok: true, connection: publicYouTubeStatus(updated, env) })
      } catch (error) {
        const failedConnection = await payload.update({
          collection: 'youtube-connections',
          id: connection.id,
          overrideAccess: true,
          data: { status: 'needs_reconnect', lastError: error.message },
        })
        return Response.json({
          ok: false,
          reason: error.code || 'youtube_verify_failed',
          message: error.message,
          connection: publicYouTubeStatus(failedConnection, env),
        }, { status: 502 })
      }
    }
    if (body?.action === 'telegram-status') {
      const runCheckStatus = syncServices.checkTelegramStatus || checkTelegramStatus
      const status = await runCheckStatus({ env })
      return Response.json({ ok: true, connection: status })
    }

    if (body?.action === 'pinterest-boards') {
      const connection = await findPinterestConnection(payload, user.id)
      const connectionStatus = publicPinterestStatus(connection, env)
      if (!connection || !connectionStatus.connected || !connectionStatus.verified) {
        return Response.json({
          ok: false,
          reason: 'pinterest_not_connected',
          message: 'Connect and verify your Pinterest Business account before loading boards.',
        }, { status: 409 })
      }
      try {
        const runGetValidToken = syncServices.getValidPinterestAccessToken || getValidPinterestAccessToken
        const runListBoards = syncServices.listPinterestBoards || listPinterestBoards
        const accessToken = await runGetValidToken(payload, connection, { env })
        const boards = await runListBoards(accessToken, { env })
        return Response.json({ ok: true, boards })
      } catch (boardError) {
        return Response.json({
          ok: false,
          reason: String(boardError?.code || 'pinterest_boards_lookup_failed'),
          message: String(boardError?.message || 'Could not load Pinterest boards.'),
        }, { status: boardError?.code === 'pinterest_token_refresh_failed' ? 409 : 502 })
      }
    }

    if (body?.action === 'youtube-playlists') {
      const connection = await findYouTubeConnection(payload, user.id)
      const connectionStatus = publicYouTubeStatus(connection, env)
      if (!connection || !connectionStatus.verified) {
        return Response.json({
          ok: false,
          reason: 'youtube_channel_unverified',
          message: `Connect and verify ${connectionStatus.expectedHandle} before loading playlists.`,
        }, { status: 409 })
      }
      try {
        let accessToken = ''
        if (typeof syncServices.getYouTubeAccessToken === 'function') {
          accessToken = await syncServices.getYouTubeAccessToken(connection, env)
        } else {
          const oauth = youtubeOAuthClient(env)
          oauth.setCredentials({ refresh_token: decryptYouTubeToken(connection, env) })
          accessToken = await oauth.getAccessToken().then((result) => result?.token || '')
        }
        if (!accessToken) {
          return Response.json({ ok: false, reason: 'youtube_token_unavailable', message: 'YouTube OAuth token could not be refreshed.' }, { status: 502 })
        }
        const runListPlaylists = syncServices.listYouTubePlaylists || listYouTubePlaylists
        const playlists = await runListPlaylists({ accessToken })
        return Response.json({ ok: true, playlists })
      } catch (error) {
        return Response.json({
          ok: false,
          reason: 'youtube_playlists_failed',
          message: String(error?.message || 'Could not load YouTube playlists.'),
        }, { status: 502 })
      }
    }
    if (body?.action === 'vlog-settings') {
      const settings = await loadVlogSettings(payload, user)
      return Response.json({ ok: true, settings: publicVlogSettings(settings) })
    }
    if (body?.action === 'save-personal-avatar') {
      const avatarId = String(body?.avatarId || '').trim()
      if (avatarId && !/^[a-f0-9]{24}$/i.test(avatarId)) {
        return Response.json({ ok: false, reason: 'invalid_personal_avatar' }, { status: 400 })
      }
      const settings = await saveVlogPersonalAvatar(payload, user, avatarId)
      return Response.json({ ok: true, settings: publicVlogSettings(settings) })
    }
    if (body?.action === 'save-branding-cta') {
      try {
        const settings = await saveVlogBrandingCta(payload, user, body)
        return Response.json({ ok: true, settings: publicVlogSettings(settings) })
      } catch (err) {
        return Response.json({
          ok: false,
          reason: err?.code || 'invalid_branding_cta',
          message: err?.message || 'Could not save Personal Branding & CTA settings.',
        }, { status: Number(err?.status) || 400 })
      }
    }

    if (body?.action === 'get-seo-metadata') {
      const targetPostId = String(body?.postId || '').trim()
      if (!targetPostId) {
        return Response.json({ ok: false, reason: 'missing_post', message: 'Select a Blog Post to view SEO metadata.' }, { status: 400 })
      }
      const post = await getPost(payload, targetPostId)
      if (!post) {
        return Response.json({ ok: false, reason: 'post_not_found', message: 'Blog Post not found.' }, { status: 404 })
      }
      const linkedJob = body?.jobId
        ? await payload.findByID({ collection: 'ai-video-jobs', id: String(body.jobId), depth: 0, overrideAccess: true }).catch(() => null)
        : null
      const tags = normalizeYouTubeTags(post.tags || [], { maxCount: BLOG_TAGS_MAX_ROWS })
      const youtubeDescription = String(post.youtubeDescription || '').trim()
      const uploadPreview = resolveUnifiedYouTubeMetadata({ job: linkedJob || { title: post.title, videoFormat: body?.videoFormat || 'short' }, post })
      return Response.json({
        ok: true,
        seoMetadata: {
          postId: String(post.id),
          title: String(post.title || ''),
          language: String(post.language || 'en'),
          tags,
          youtubeDescription,
          googleMetaDescription: String(post.seo?.metaDescription || post.excerpt || ''),
          uploadPreview,
        },
      })
    }

    if (body?.action === 'generate-seo-metadata') {
      const targetPostId = String(body?.postId || '').trim()
      if (!targetPostId) {
        return Response.json({ ok: false, reason: 'missing_post', message: 'Select a Blog Post to generate SEO metadata.' }, { status: 400 })
      }
      const post = await getPost(payload, targetPostId)
      if (!post) {
        return Response.json({ ok: false, reason: 'post_not_found', message: 'Blog Post not found.' }, { status: 404 })
      }
      const generated = await generateUnifiedSeoMetadata({
        title: post.title,
        content: post.content,
        language: post.language,
        excerpt: post.excerpt,
        existingSeo: post.seo,
        existingYoutubeDescription: post.youtubeDescription,
        existingTags: Array.isArray(body?.existingTags) ? body.existingTags : post.tags,
        includeShortsKeywords: body?.includeShortsKeywords !== false,
      }, { fetchImpl: syncServices.fetchImpl || fetch, env })
      return Response.json({
        ok: true,
        model: generated.model,
        tags: generated.output.tags,
        youtubeDescription: generated.output.youtubeDescription,
      })
    }

    if (body?.action === 'save-seo-metadata') {
      const targetPostId = String(body?.postId || '').trim()
      if (!targetPostId) {
        return Response.json({ ok: false, reason: 'missing_post', message: 'Select a Blog Post to save SEO metadata.' }, { status: 400 })
      }
      const post = await getPost(payload, targetPostId)
      if (!post) {
        return Response.json({ ok: false, reason: 'post_not_found', message: 'Blog Post not found.' }, { status: 404 })
      }
      const normalizedTags = normalizeYouTubeTags(body?.tags || [], { maxCount: BLOG_TAGS_MAX_ROWS })
      const normalizedDescription = normalizeYouTubeDescription(body?.youtubeDescription || '', {
        isShort: false,
        maxChars: YOUTUBE_DESCRIPTION_MAX_CHARS,
      })
      const updatedPost = await payload.update({
        collection: 'posts',
        id: post.id,
        overrideAccess: true,
        context: { skipAutoSeo: true },
        data: {
          tags: normalizedTags.map((name) => ({ name })),
          youtubeDescription: normalizedDescription,
        },
      })
      const linkedJob = body?.jobId
        ? await payload.findByID({ collection: 'ai-video-jobs', id: String(body.jobId), depth: 0, overrideAccess: true }).catch(() => null)
        : null
      const uploadPreview = resolveUnifiedYouTubeMetadata({
        job: linkedJob || { title: updatedPost.title, videoFormat: body?.videoFormat || 'short' },
        post: updatedPost,
      })
      return Response.json({
        ok: true,
        seoMetadata: {
          postId: String(updatedPost.id),
          title: String(updatedPost.title || ''),
          language: String(updatedPost.language || 'en'),
          tags: normalizedTags,
          youtubeDescription: normalizedDescription,
          googleMetaDescription: String(updatedPost.seo?.metaDescription || updatedPost.excerpt || ''),
          uploadPreview,
        },
      })
    }

    if (body?.action === 'ensure-seo-metadata') {
      const targetPostId = String(body?.postId || '').trim()
      if (!targetPostId) {
        return Response.json({ ok: true, skipped: true, reason: 'no_linked_post', seoMetadata: null })
      }
      const post = await getPost(payload, targetPostId)
      if (!post) {
        return Response.json({ ok: false, reason: 'post_not_found', message: 'Linked Blog Post not found.' }, { status: 404 })
      }
      const linkedJob = body?.jobId
        ? await payload.findByID({ collection: 'ai-video-jobs', id: String(body.jobId), depth: 0, overrideAccess: true }).catch(() => null)
        : null
      const existingTags = normalizeYouTubeTags(post.tags || [], { maxCount: BLOG_TAGS_MAX_ROWS })
      const existingDescription = String(post.youtubeDescription || '').trim()
      if (existingTags.length > 0 && existingDescription) {
        const uploadPreview = resolveUnifiedYouTubeMetadata({
          job: linkedJob || { title: post.title, videoFormat: body?.videoFormat || 'short' },
          post,
        })
        return Response.json({
          ok: true,
          skipped: true,
          generatedFields: [],
          seoMetadata: {
            postId: String(post.id),
            title: String(post.title || ''),
            language: String(post.language || 'en'),
            tags: existingTags,
            youtubeDescription: existingDescription,
            googleMetaDescription: String(post.seo?.metaDescription || post.excerpt || ''),
            uploadPreview,
          },
        })
      }
      const generated = await generateUnifiedSeoMetadata({
        title: post.title,
        content: post.content,
        language: post.language,
        excerpt: post.excerpt,
        existingSeo: post.seo,
        existingYoutubeDescription: existingDescription,
        existingTags,
        includeShortsKeywords: body?.includeShortsKeywords !== false,
      }, { fetchImpl: syncServices.fetchImpl || fetch, env })
      const finalTags = existingTags.length > 0 ? existingTags : generated.output.tags
      const finalDescription = existingDescription || generated.output.youtubeDescription
      const generatedFields = [
        ...(existingTags.length === 0 ? ['tags'] : []),
        ...(!existingDescription ? ['youtubeDescription'] : []),
      ]
      const updatedPost = await payload.update({
        collection: 'posts',
        id: post.id,
        overrideAccess: true,
        context: { skipAutoSeo: true },
        data: {
          ...(existingTags.length === 0 ? { tags: finalTags.map((name) => ({ name })) } : {}),
          ...(!existingDescription ? { youtubeDescription: finalDescription } : {}),
        },
      })
      const uploadPreview = resolveUnifiedYouTubeMetadata({
        job: linkedJob || { title: updatedPost.title, videoFormat: body?.videoFormat || 'short' },
        post: updatedPost,
      })
      return Response.json({
        ok: true,
        skipped: false,
        model: generated.model,
        generatedFields,
        seoMetadata: {
          postId: String(updatedPost.id),
          title: String(updatedPost.title || ''),
          language: String(updatedPost.language || 'en'),
          tags: finalTags,
          youtubeDescription: finalDescription,
          googleMetaDescription: String(updatedPost.seo?.metaDescription || updatedPost.excerpt || ''),
          uploadPreview,
        },
      })
    }

    if (body?.action === 'job-status') {
      const targetJobId = String(body?.jobId || '').trim()
      if (!targetJobId) {
        return Response.json({ ok: false, reason: 'invalid_job', message: 'jobId is required.' }, { status: 400 })
      }
      const doc = await payload.findByID({
        collection: 'ai-video-jobs',
        id: targetJobId,
        depth: 1,
        overrideAccess: true,
      }).catch(() => null)
      if (!doc) {
        return Response.json({ ok: false, reason: 'job_not_found', message: 'Video job not found.' }, { status: 404 })
      }
      return Response.json({ ok: true, job: publicJob(doc) })
    }

    if (body?.action === 'list') {
      const postId = String(body?.postId || '')
      const result = await payload.find({
        collection: 'ai-video-jobs',
        depth: 1,
        limit: 50,
        sort: '-updatedAt',
        where: postId ? { post: { equals: postId } } : undefined,
        overrideAccess: true,
      })
      const quotaJobs = await allVideoJobsForSyncQuota(payload)
      return Response.json({
        ok: true,
        jobs: result.docs.map(publicJob),
        syncLabsQuota: syncLabsQuotaFromJobs(quotaJobs),
        cloudflareReadiness: cloudflareImageReadiness(env),
      })
    }

    const input = safePostBody(body)
    if (body.action === 'create') {
      const briefTopic = String(body?.topic || '').replace(/\s+/g, ' ').trim().slice(0, 500)
      const post = input.postId ? await getPost(payload, input.postId) : null
      if (!post && !briefTopic) {
        return Response.json({ ok: false, reason: 'missing_topic_or_post', message: 'Provide a Topic / Brief or select a Blog Post.' }, { status: 400 })
      }
      const clientRequestId = String(body?.clientRequestId || '').trim().slice(0, 128)
      if (clientRequestId) {
        const existing = await payload.find({
          collection: 'ai-video-jobs',
          depth: 0,
          limit: 1,
          where: {
            and: [
              ...(post ? [{ post: { equals: post.id } }] : []),
              { clientRequestId: { equals: clientRequestId } },
            ],
          },
          overrideAccess: true,
        }).catch(() => ({ docs: [] }))
        if (existing?.docs?.[0]) {
          return Response.json({ ok: true, deduplicated: true, job: publicJob(existing.docs[0]) }, { status: 200 })
        }
      }
      const rawLang = String(body?.languageKind || '').trim().toLowerCase()
      const requestedLanguageKind = rawLang === 'hi-latn'
        ? 'hinglish'
        : rawLang === 'en-in'
          ? 'english'
          : rawLang === 'hi-in'
            ? 'hindi'
            : rawLang
      const requestedProvider = String(body?.voiceProvider || '').trim().toLowerCase()
      let voiceConfig = null
      if (requestedProvider) {
        voiceConfig = resolveExplicitVoiceSelection({
          provider: requestedProvider,
          model: body?.voiceModel,
          voiceId: body?.voiceId,
          languageKind: requestedLanguageKind || 'hindi',
          env,
        })
      } else if (requestedLanguageKind) {
        voiceConfig = await resolveJobVoiceConfig(payload, user, requestedLanguageKind)
      }
      const rawBgmId = String(body?.backgroundMusicId || '').trim()
      if (rawBgmId && !/^[a-f0-9]{24}$/i.test(rawBgmId)) {
        return Response.json({ ok: false, reason: 'invalid_background_music' }, { status: 400 })
      }
      const rawBgmVol = Number(body?.backgroundMusicVolume)
      const backgroundMusicVolume = Number.isFinite(rawBgmVol) ? Math.max(0, Math.min(0.5, rawBgmVol)) : 0.1
      const fallbackAvatar = input.videoMode === 'face-free-scenes'
        ? (input.avatarId || undefined)
        : (input.avatarId || post?.author?.avatar?.id || post?.author?.avatar || post?.featuredImage?.id || post?.featuredImage || undefined)
      const baseTitle = post?.title || briefTopic.slice(0, 120) || 'AI Video'
      const job = await payload.create({
        collection: 'ai-video-jobs',
        overrideAccess: true,
        data: {
          title: `${baseTitle} — ${input.videoFormat === 'short' ? 'Short' : 'Long'} video`,
          ...(post?.id ? { post: post.id } : {}),
          videoFormat: input.videoFormat,
          videoMode: input.videoMode,
          burnSubtitles: body?.burnSubtitles === false ? false : true,
          showContactBranding: body?.showContactBranding === false ? false : true,
          ...(Array.isArray(body?.publishTargets) ? {
            publishTargets: normalizePublishTargets(body.publishTargets, {
              videoFormat: input.videoFormat,
              durationSeconds: input.durationSeconds,
            }),
          } : {}),
          ...(body?.otherPlatformLabel !== undefined ? {
            otherPlatformLabel: String(body.otherPlatformLabel || '').replace(/\s+/g, ' ').trim().slice(0, 120),
          } : {}),
          ...(rawBgmId ? { backgroundMusic: rawBgmId } : {}),
          backgroundMusicVolume,
          durationSeconds: input.durationSeconds,
          ...(fallbackAvatar ? { avatar: fallbackAvatar } : {}),
          language: requestedLanguageKind === 'english' ? 'en' : 'hi',
          ...(requestedLanguageKind ? { languageKind: requestedLanguageKind } : {}),
          ...(voiceConfig ? { voiceConfig } : {}),
          ...(clientRequestId ? { clientRequestId } : {}),
          visualTimelineWorkflowVersion: 2,
          status: 'draft',
          ...await (async () => {
            const ownerSettings = await loadVlogSettings(payload, user).catch(() => null)
            const cta = normalizeBrandingCtaSettings(ownerSettings?.brandingCta || {})
            return {
              brandingCtaEnabled: body?.brandingCtaEnabled !== undefined ? Boolean(body.brandingCtaEnabled) : cta.enabled,
              brandingSpokenCtaEnabled: body?.brandingSpokenCtaEnabled !== undefined ? Boolean(body.brandingSpokenCtaEnabled) : cta.includeSpokenCta,
              brandingOnScreenCtaEnabled: body?.brandingOnScreenCtaEnabled !== undefined ? Boolean(body.brandingOnScreenCtaEnabled) : cta.includeOnScreenCta,
              brandingOutroEnabled: body?.brandingOutroEnabled !== undefined ? Boolean(body.brandingOutroEnabled) : cta.includeBrandedOutro,
              brandingOutroDurationSec: clampOutroDurationSeconds(
                body?.brandingOutroDurationSec !== undefined ? body.brandingOutroDurationSec : cta.outroDurationSeconds,
                4,
              ),
              brandingCtaText: String(body?.brandingCtaText ?? cta.defaultCtaText).trim().slice(0, 600) || DEFAULT_BRANDING_CTA_TEXT,
              brandingSpokenCtaText: String(body?.brandingSpokenCtaText ?? cta.spokenCtaText).trim().slice(0, 500) || DEFAULT_SPOKEN_CTA_TEXT,
              brandingCtaAppended: false,
              ...(cta.brandingPhotoId ? { brandingPhoto: cta.brandingPhotoId } : {}),
              ...(cta.brandingPhotoLandscapeId ? { brandingPhotoLandscape: cta.brandingPhotoLandscapeId } : {}),
            }
          })(),
        },
      })
      return Response.json({ ok: true, job: publicJob(job) }, { status: 201 })
    }

    const jobId = String(body?.jobId || '')
    if (!/^[a-f0-9]{24}$/i.test(jobId)) return Response.json({ ok: false, reason: 'invalid_job' }, { status: 400 })
    if (body.action === 'recover-legacy-finalized' && jobId !== LEGACY_FINALIZED_RECOVERY.jobId) {
      return Response.json({ ok: false, reason: 'recovery_job_not_allowed' }, { status: 403 })
    }
    let job = await payload.findByID({ collection: 'ai-video-jobs', id: jobId, depth: 1, overrideAccess: true })
    if (!job) return Response.json({ ok: false, reason: 'job_not_found' }, { status: 404 })

    if (body.action === 'update-branding-cta') {
      assertGenerationActionAvailable(job, 'updating branding and CTA settings')
      let nextPhotoId = undefined
      if (body?.brandingPhotoId !== undefined) {
        const cleanId = String(body.brandingPhotoId || '').trim()
        if (!cleanId) {
          nextPhotoId = null
        } else if (!/^[a-f0-9]{24}$/i.test(cleanId)) {
          return Response.json({ ok: false, reason: 'invalid_branding_photo', message: 'Invalid branding photo ID.' }, { status: 400 })
        } else {
          const photo = await payload.findByID({ collection: 'public-media', id: cleanId, depth: 0, overrideAccess: true }).catch(() => null)
          const mimeTypes = new Set(['image/jpeg', 'image/png', 'image/webp'])
          if (!photo || String(photo.uploadedById || '') !== String(user.id) || !mimeTypes.has(photo.mimeType)) {
            return Response.json({ ok: false, reason: 'invalid_branding_photo', message: 'Upload a JPG, PNG, or WebP branding photo owned by your account.' }, { status: 400 })
          }
          nextPhotoId = photo.id
        }
      }
      job = await payload.update({
        collection: 'ai-video-jobs',
        id: job.id,
        depth: 1,
        overrideAccess: true,
        data: {
          ...(body?.brandingCtaEnabled !== undefined ? { brandingCtaEnabled: Boolean(body.brandingCtaEnabled) } : {}),
          ...(body?.brandingSpokenCtaEnabled !== undefined ? { brandingSpokenCtaEnabled: Boolean(body.brandingSpokenCtaEnabled) } : {}),
          ...(body?.brandingOnScreenCtaEnabled !== undefined ? { brandingOnScreenCtaEnabled: Boolean(body.brandingOnScreenCtaEnabled) } : {}),
          ...(body?.brandingOutroEnabled !== undefined ? { brandingOutroEnabled: Boolean(body.brandingOutroEnabled) } : {}),
          ...(body?.brandingOutroDurationSec !== undefined ? { brandingOutroDurationSec: clampOutroDurationSeconds(body.brandingOutroDurationSec, 4) } : {}),
          ...(body?.brandingCtaText !== undefined ? { brandingCtaText: String(body.brandingCtaText || '').trim().slice(0, 600) || DEFAULT_BRANDING_CTA_TEXT } : {}),
          ...(body?.brandingSpokenCtaText !== undefined ? { brandingSpokenCtaText: String(body.brandingSpokenCtaText || '').trim().slice(0, 500) || DEFAULT_SPOKEN_CTA_TEXT } : {}),
          ...(nextPhotoId !== undefined ? { brandingPhoto: nextPhotoId } : {}),
        },
      })
      return Response.json({ ok: true, job: publicJob(job) })
    }

    if (body.action === 'create-replacement-job') {
      const postId = normalizeRelationshipId(job.post)
      const bgmId = normalizeRelationshipId(job.backgroundMusic)
      const avatarId = normalizeRelationshipId(job.avatar)
      const clonedScenes = Array.isArray(job.scenes)
        ? job.scenes.map((scene, index) => {
            const mediaId = normalizeRelationshipId(scene?.visualMedia)
            const visualCandidates = Array.isArray(scene?.visualCandidates)
              ? scene.visualCandidates
                  .map((candidate) => {
                    const candidateMediaId = normalizeRelationshipId(candidate?.visualMedia)
                    if (!candidate?.candidateId || !candidateMediaId) return null
                    return {
                      candidateId: String(candidate.candidateId),
                      visualMedia: candidateMediaId,
                      ...(candidate.visualPrompt ? { visualPrompt: String(candidate.visualPrompt).slice(0, 500) } : {}),
                    }
                  })
                  .filter(Boolean)
                  .slice(0, 3)
              : []
            const selectedVisualCandidates = Array.isArray(scene?.selectedVisualCandidates)
              ? scene.selectedVisualCandidates
                  .map((candidate) => {
                    const candidateMediaId = normalizeRelationshipId(candidate?.visualMedia)
                    if (!candidate?.candidateId || !candidateMediaId) return null
                    return {
                      candidateId: String(candidate.candidateId),
                      visualMedia: candidateMediaId,
                    }
                  })
                  .filter(Boolean)
                  .slice(0, 3)
              : []
            const estimatedDuration = Number(scene?.estimatedDuration)
            const audioDurationSec = Number(scene?.audioDurationSec)
            return {
              order: index + 1,
              heading: String(scene?.heading || `Scene ${index + 1}`).slice(0, 180),
              narration: String(scene?.narration || ''),
              ...(Number.isFinite(estimatedDuration) && estimatedDuration >= 1
                ? { estimatedDuration: Math.min(180, estimatedDuration) }
                : {}),
              visualPrompt: String(scene?.visualPrompt || '').slice(0, 1100),
              ...(scene?.overlayText ? { overlayText: String(scene.overlayText).slice(0, 120) } : {}),
              sceneMode: scene?.sceneMode || 'face-free',
              ...(mediaId ? { visualMedia: mediaId } : {}),
              ...(visualCandidates.length ? { visualCandidates } : {}),
              ...(selectedVisualCandidates.length ? { selectedVisualCandidates } : {}),
              visualApproved: Boolean(mediaId && (scene?.visualApproved !== false)),
              scriptApproved: Boolean(scene?.scriptApproved),
              audioApproved: Boolean(scene?.audioKey && scene?.audioApproved),
              ...(scene?.audioKey ? { audioKey: String(scene.audioKey) } : {}),
              ...(scene?.subtitleKey ? { subtitleKey: String(scene.subtitleKey) } : {}),
              ...(scene?.ttsCacheKey ? { ttsCacheKey: String(scene.ttsCacheKey) } : {}),
              ...(Number.isFinite(audioDurationSec) && audioDurationSec >= 0 ? { audioDurationSec } : {}),
              ...(scene?.ttsTimingMode ? { ttsTimingMode: String(scene.ttsTimingMode) } : {}),
              status: 'pending',
            }
          })
        : []
      const clonedTimeline = normalizeVisualTimeline(job.visualTimeline)
      const baseTitle = String(job.title || 'AI Video').replace(/\s*\(Replacement\)\s*$/i, '').trim()
      const replacementJob = await payload.create({
        collection: 'ai-video-jobs',
        overrideAccess: true,
        data: {
          title: `${baseTitle} (Replacement)`,
          ...(postId ? { post: postId } : {}),
          videoFormat: job.videoFormat === 'long' ? 'long' : 'short',
          videoMode: job.videoMode || 'face-free-scenes',
          burnSubtitles: job.burnSubtitles === false ? false : true,
          ...(bgmId ? { backgroundMusic: bgmId } : {}),
          backgroundMusicVolume: Number.isFinite(Number(job.backgroundMusicVolume)) ? Number(job.backgroundMusicVolume) : 0.1,
          durationSeconds: Number(job.durationSeconds) || 60,
          ...(avatarId ? { avatar: avatarId } : {}),
          language: job.language === 'en' ? 'en' : 'hi',
          ...(job.languageKind ? { languageKind: job.languageKind } : {}),
          ...(job.voiceConfig ? { voiceConfig: job.voiceConfig } : {}),
          script: String(job.script || ''),
          description: String(job.description || ''),
          tags: Array.isArray(job.tags) ? job.tags : [],
          scriptApproved: Boolean(job.script && job.scriptApproved),
          ...(job.scriptApproved ? { scriptApprovedAt: job.scriptApprovedAt || new Date().toISOString() } : {}),
          scenes: clonedScenes,
          visualTimeline: clonedTimeline,
          visualTimelineWorkflowVersion: 2,
          visualTimelineApproved: false,
          approved: false,
          approvedAt: null,
          approvedById: '',
          outputKey: '',
          outputUrl: '',
          status: clonedScenes.length ? 'script-ready' : 'draft',
        },
      })
      return Response.json({ ok: true, job: publicJob(replacementJob) }, { status: 201 })
    }

    if (body.action === 'recover-legacy-finalized') {
      const postId = String(job.post?.id || job.post || '')
      const model = payload?.db?.collections?.['ai-video-jobs']
      if (!model?.findOneAndUpdate) {
        return Response.json({ ok: false, reason: 'recovery_atomic_storage_unavailable' }, { status: 503 })
      }
      if (postId !== LEGACY_FINALIZED_RECOVERY.postId) {
        return Response.json({ ok: false, reason: 'recovery_post_mismatch' }, { status: 409 })
      }
      if (job.status !== 'uploading'
        || job.approved !== true
        || !job.approvedAt
        || job.approvedOutputKey
        || job.youtubeVideoId
        || job.youtubeUrl
        || job.uploadSessionUri
        || job.sitePublishedAt
        || job.sitePublishedPostId
        || job.sitePublishedVideoId) {
        return Response.json({ ok: false, reason: 'recovery_precondition_failed' }, { status: 409 })
      }
      if (job.outputKey !== LEGACY_FINALIZED_RECOVERY.outputKey
        || job.outputUrl !== expectedR2Url(LEGACY_FINALIZED_RECOVERY.outputKey)
        || job.subtitleKey !== LEGACY_FINALIZED_RECOVERY.subtitleKey
        || job.thumbnailKey !== LEGACY_FINALIZED_RECOVERY.thumbnailKey
        || job.thumbnailUrl !== expectedR2Url(LEGACY_FINALIZED_RECOVERY.thumbnailKey)
        || (job.scenes || []).length !== 1
        || job.scenes[0]?.status !== 'rendered'
        || job.scenes[0]?.videoKey !== LEGACY_FINALIZED_RECOVERY.sceneVideoKey
        || !job.scenes[0]?.audioKey
        || !job.scenes[0]?.subtitleKey
        || job.scenes[0]?.error) {
        return Response.json({ ok: false, reason: 'recovery_artifact_mismatch' }, { status: 409 })
      }
      const post = await getPost(payload, postId)
      if (post.status !== 'published' || (post.videos || []).length || (post.videoEmbeds || []).length) {
        return Response.json({ ok: false, reason: 'recovery_post_state_changed' }, { status: 409 })
      }
      const expectedObjects = [
        [LEGACY_FINALIZED_RECOVERY.outputKey, 'video/mp4'],
        [LEGACY_FINALIZED_RECOVERY.sceneVideoKey, 'video/mp4'],
        [LEGACY_FINALIZED_RECOVERY.subtitleKey, 'application/x-subrip'],
        [LEGACY_FINALIZED_RECOVERY.thumbnailKey, 'image/jpeg'],
      ]
      for (const [key, contentType] of expectedObjects) {
        const metadata = await syncServices.headR2Object(key, env)
        if (metadata.contentLength <= 0 || metadata.contentType !== contentType) {
          return Response.json({ ok: false, reason: 'recovery_r2_verification_failed' }, { status: 409 })
        }
      }
      const recoveredAt = new Date()
      const recovered = await model.findOneAndUpdate(
        {
          _id: job._id || job.id,
          post: post._id || post.id,
          status: 'uploading',
          approved: true,
          outputKey: LEGACY_FINALIZED_RECOVERY.outputKey,
          approvedOutputKey: { $in: [null, ''] },
          youtubeVideoId: { $in: [null, ''] },
          youtubeUrl: { $in: [null, ''] },
          uploadSessionUri: { $in: [null, ''] },
          sitePublishedAt: { $in: [null, ''] },
          sitePublishedPostId: { $in: [null, ''] },
          sitePublishedVideoId: { $in: [null, ''] },
        },
        {
          $set: {
            status: 'preview-ready',
            approved: false,
            approvedAt: null,
            approvedById: null,
            approvedOutputKey: null,
            lastError: 'Recovered verified legacy finalized preview; explicit approval is required.',
            updatedAt: recoveredAt,
          },
        },
        { new: true, lean: true },
      )
      if (!recovered) {
        return Response.json({ ok: false, reason: 'recovery_compare_and_set_failed' }, { status: 409 })
      }
      return Response.json({ ok: true, recovered: true, job: publicJob(recovered) })
    }

    if (body.action === 'script') {
      assertNoBoundSyncScenes(job)
      assertGenerationActionAvailable(job, 'generating a script')
      if (String(body?.writerKind || '').trim() === 'short' && body?.threeParagraphMode === true) {
        const requestedDuration = body?.durationSeconds !== undefined && body?.durationSeconds !== null && body?.durationSeconds !== ''
          ? Number(body.durationSeconds)
          : (Number(job.durationSeconds) || 60)
        const parsed = parseThreeParagraphShortInput(body?.topic, { durationSeconds: requestedDuration })
        const rewriteFn = syncServices.generateThreeParagraphShortRewrite || generateThreeParagraphShortRewrite
        const rewritten = await rewriteFn({
          paragraphs: parsed.paragraphs,
          durationSeconds: parsed.totalDurationSeconds,
          perSceneSeconds: parsed.perSceneSeconds,
          languageKind: String(body?.languageKind || job.languageKind || 'hindi').trim(),
          tone: String(body?.tone || '').trim(),
          targetAudience: String(body?.targetAudience || '').trim(),
          callToAction: String(body?.callToAction || '').trim(),
        }, { env, fetchImpl: syncServices.fetchImpl || fetch })
        const scenes = rewritten.output.paragraphs.map((paragraph, index) => ({
          ...paragraph,
          order: index + 1,
          // Always enforce exact original bracket overlay text without AI modification
          overlayText: parsed.paragraphs[index].overlayText,
          estimatedDuration: parsed.perSceneSeconds,
          visualPrompt: paragraph.visualPrompt || buildSceneVisualPrompt({
            heading: paragraph.heading,
            narration: paragraph.narration,
            videoFormat: job.videoFormat || 'short',
            existingPrompt: '',
          }),
        }))
        const shouldAttachShortSpoken = job.brandingCtaEnabled === true && job.brandingSpokenCtaEnabled === true
        let shortCtaAppended = false
        if (shouldAttachShortSpoken && scenes.length > 0) {
          const lastIdx = scenes.length - 1
          const shortCtaRes = appendSpokenCtaOnce(scenes[lastIdx].narration, {
            spokenCtaText: job.brandingSpokenCtaText || DEFAULT_SPOKEN_CTA_TEXT,
            publishTargets: job.publishTargets || [],
            alreadyAppended: job.brandingCtaAppended === true || scenes.some((s) => String(s.narration || '').includes('9336254564')),
          })
          if (shortCtaRes.appended) {
            scenes[lastIdx] = { ...scenes[lastIdx], narration: shortCtaRes.text }
            shortCtaAppended = true
          }
        }
        const shortScriptFinal = shortCtaAppended
          ? scenes.map((s) => s.narration).join('\n\n')
          : rewritten.output.script
        const baseTitle = rewritten.output.title
          || (parsed.paragraphs[0].overlayText
            ? `${parsed.paragraphs[0].overlayText} — Short video`
            : (job.title || 'AI Short Video'))
        job = await payload.update({
          collection: 'ai-video-jobs',
          id: job.id,
          overrideAccess: true,
          depth: 1,
          data: {
            title: String(baseTitle).slice(0, 180),
            ...(rewritten.output.description ? { description: rewritten.output.description } : {}),
            durationSeconds: parsed.totalDurationSeconds,
            script: shortScriptFinal,
            ...(shortCtaAppended ? { brandingCtaAppended: true } : {}),
            scenes,
            status: 'script-ready',
            approved: false,
            approvedAt: null,
            approvedById: null,
            approvedOutputKey: null,
            lastError: '',
          },
        })
        return Response.json({
          ok: true,
          job: publicJob(job),
          threeParagraphMode: true,
          aiRewritten: true,
          model: rewritten.model,
          generationId: rewritten.id,
          durationSeconds: parsed.totalDurationSeconds,
          perSceneDurationSeconds: parsed.perSceneSeconds,
        })
      }
      const postId = job.post ? String(job.post?.id || job.post) : ''
      const post = postId ? await getPost(payload, postId) : null
      const briefParts = [
        body?.writerKind ? `Writer Type: ${String(body.writerKind).trim()}` : '',
        body?.topic ? `Topic / Brief: ${String(body.topic).trim().slice(0, 500)}` : '',
        body?.tone ? `Tone: ${String(body.tone).trim().slice(0, 80)}` : '',
        body?.targetAudience ? `Target Audience: ${String(body.targetAudience).trim().slice(0, 200)}` : '',
        body?.keyPoints ? `Key Points to Cover:\n${String(body.keyPoints).trim().slice(0, 1200)}` : '',
        body?.callToAction && body.callToAction !== 'None' ? `Call to Action: ${String(body.callToAction).trim().slice(0, 120)}` : '',
        body?.introHook ? `Required Introduction / Hook:\n${String(body.introHook).trim().slice(0, 1000)}` : '',
        body?.sectionPlan ? `Required Section Plan:\n${String(body.sectionPlan).trim().slice(0, 3000)}` : '',
        Number.isInteger(Number(body?.targetSceneCount)) ? `Target Scene Count: ${Math.max(6, Math.min(40, Number(body.targetSceneCount)))}` : '',
        body?.visualStyle ? `Visual Style Direction: ${String(body.visualStyle).trim().slice(0, 500)}` : '',
        body?.conclusion ? `Required Conclusion / Takeaway:\n${String(body.conclusion).trim().slice(0, 1000)}` : '',
        body?.languageKind ? `Language: ${String(body.languageKind).trim().slice(0, 40)}` : '',
      ].filter(Boolean)
      const briefText = briefParts.join('\n')
      const postArticle = post ? `${post.title}\n\n${post.excerpt}\n\n${textFromLexical(post.content)}` : ''
      const article = postArticle && briefText
        ? `${postArticle}\n\nAdditional Video Brief Direction:\n${briefText}`
        : (postArticle || briefText)
      if (!article.trim()) {
        return Response.json({ ok: false, reason: 'missing_topic_or_post', message: 'Provide a Topic / Brief or select a Blog Post.' }, { status: 400 })
      }
      const claimed = await claimJobTransition(payload, job, {
        status: String(job.status),
        outputKey: { $in: [null, ''] },
      }, { status: 'rendering', lastError: '' })
      if (!claimed) {
        return Response.json({ ok: false, reason: 'video_generation_in_progress', message: 'Another request is already generating this script.' }, { status: 409 })
      }
      job = claimed
      try {
        const generated = await generateAiVideoPlan({
          article,
          videoFormat: job.videoFormat,
          durationSeconds: job.durationSeconds,
          writerKind: String(body?.writerKind || '').trim(),
          languageKind: String(body?.languageKind || job.languageKind || 'hindi').trim(),
        }, { env })
        const spec = videoSpec(job.videoFormat, job.durationSeconds)
        const shouldAttachSpoken = job.brandingCtaEnabled === true && job.brandingSpokenCtaEnabled === true
        const spokenResult = shouldAttachSpoken
          ? appendSpokenCtaOnce(generated.output.script, {
            spokenCtaText: job.brandingSpokenCtaText || DEFAULT_SPOKEN_CTA_TEXT,
            publishTargets: job.publishTargets || [],
            alreadyAppended: job.brandingCtaAppended === true,
          })
          : { text: generated.output.script, appended: false }
        const finalScriptText = spokenResult.text
        const scenes = splitVideoScenes(finalScriptText, spec, generated.output.scenes.map((scene) => scene.heading), { videoMode: job.videoMode })
        job = await payload.update({
          collection: 'ai-video-jobs',
          id: job.id,
          overrideAccess: true,
          data: {
            title: generated.output.title,
            description: generated.output.description,
            tags: generated.output.tags.map((tag) => ({ tag })),
            thumbnailPrompt: generated.output.thumbnailPrompt,
            script: finalScriptText,
            ...(spokenResult.appended ? { brandingCtaAppended: true } : {}),
            scenes: scenes.map((scene, index) => ({
              ...scene,
              heading: generated.output.scenes[index]?.heading || scene.heading,
              ...(generated.output.scenes[index]?.visualPrompt ? { visualPrompt: generated.output.scenes[index].visualPrompt } : {}),
            })),
            status: 'script-ready',
            approved: false,
            approvedAt: null,
            approvedById: null,
            approvedOutputKey: null,
            lastError: '',
          },
        })
        return Response.json({ ok: true, job: publicJob(job), generationId: generated.id, model: generated.model })
      } catch (error) {
        await payload.update({
          collection: 'ai-video-jobs',
          id: job.id,
          overrideAccess: true,
          data: {
            status: 'failed',
            lastError: `${error.code || 'script_generation_failed'}: ${error.message}`,
          },
        })
        throw error
      }
    }

    if (body.action === 'save-script') {
      assertNoBoundSyncScenes(job)
      assertGenerationActionAvailable(job, 'saving the script')
      const script = String(body?.script || '').trim().slice(0, 50000)
      const headings = Array.isArray(body?.scenes)
        ? body.scenes.map((scene) => String(scene.heading || '').slice(0, 180))
        : []
      if (script.length < 20) return Response.json({ ok: false, reason: 'script_invalid' }, { status: 400 })
      const nextScenes = splitVideoScenes(script, videoSpec(job.videoFormat, job.durationSeconds), headings, { videoMode: job.videoMode })
      const scenes = nextScenes.map((scene, index) => {
        const previous = job.scenes?.[index]
        return previous?.narration === scene.narration
          ? { ...scene, ...previous, heading: scene.heading, narration: scene.narration }
          : scene
      })
      job = await payload.update({
        collection: 'ai-video-jobs',
        id: job.id,
        overrideAccess: true,
        data: {
          script,
          scenes,
          status: 'script-ready',
          approved: false,
          approvedAt: null,
          approvedById: null,
          approvedOutputKey: null,
          lastError: '',
        },
      })
      return Response.json({ ok: true, job: publicJob(job) })
    }

    if (body.action === 'sync-labs-confirm-quota') {
      const token = randomUUID()
      const confirmedAt = new Date().toISOString()
      job = await payload.update({
        collection: 'ai-video-jobs',
        id: job.id,
        overrideAccess: true,
        data: {
          syncLabsQuotaConfirmedAt: confirmedAt,
          syncLabsQuotaConfirmedById: String(user.id),
          syncLabsQuotaConfirmationToken: token,
        },
      })
      return Response.json({
        ok: true,
        quotaConfirmationToken: token,
        expiresAt: new Date(Date.parse(confirmedAt) + SYNC_LABS_CONFIRMATION_MS).toISOString(),
      })
    }

    if (body.action === 'request-full-tts-approval') {
      const scenes = Array.isArray(job.scenes) ? job.scenes : []
      if (scenes.length < 1) {
        return Response.json({ ok: false, reason: 'scenes_required', message: 'No paragraphs available for narration.' }, { status: 400 })
      }
      const emptyScenes = scenes.map((sc, idx) => (!String(sc?.narration || '').trim() ? idx + 1 : null)).filter((n) => n !== null)
      if (emptyScenes.length > 0) {
        return Response.json({
          ok: false,
          reason: 'empty_scene',
          message: `Paragraph(s) ${emptyScenes.join(', ')} are empty. Add narration before generating audio.`,
        }, { status: 400 })
      }
      const fullNarration = scenes.map((sc) => String(sc?.narration || '').trim()).join('\n\n')
      const effectiveVoiceConfig = effectiveJobVoiceConfig(job.voiceConfig, env)
      const providerLimit = maxSingleRequestTtsChars(effectiveVoiceConfig?.provider)
      if (effectiveVoiceConfig?.provider && fullNarration.length > providerLimit) {
        return Response.json({
          ok: false,
          reason: 'full_narration_too_long',
          message: `Complete narration (${fullNarration.length} characters) exceeds ${effectiveVoiceConfig.provider}'s single-request limit (${providerLimit} characters). Shorten the script or choose a shorter duration instead of splitting into multiple TTS calls.`,
        }, { status: 400 })
      }
      const accountTier = body?.accountTier || 'unknown'
      const fullEstimate = estimateSceneTtsCost({
        voiceConfig: effectiveVoiceConfig || null,
        narration: fullNarration,
        estimatedDuration: Number(job.durationSeconds) || 0,
        accountTier,
      })
      if (!effectiveVoiceConfig?.provider) {
        return Response.json({
          ok: true,
          cached: false,
          paragraphCount: scenes.length,
          fullNarrationLength: fullNarration.length,
          fullEstimate,
          approval: null,
        })
      }
      assertSceneTtsWithinSpendCeiling(fullEstimate, env)
      const expected = buildSceneTtsApprovalContract({
        user,
        job,
        scene: {
          order: 0,
          narration: fullNarration,
          estimatedDuration: Number(job.durationSeconds) || 0,
        },
        estimate: fullEstimate,
        env,
      })
      const approval = createVoiceAuditionApproval(expected, env)
      return Response.json({
        ok: true,
        cached: false,
        paragraphCount: scenes.length,
        fullNarrationLength: fullNarration.length,
        fullEstimate,
        approval: {
          ...approval,
          requestHash: voiceAuditionRequestHash(expected),
        },
      })
    }

    if (body.action === 'generate-full-audio') {
      assertGenerationActionAvailable(job, 'generating full narration audio', ['script-ready', 'rendering', 'failed', 'lip-sync-failed'])
      const scenes = Array.isArray(job.scenes) ? job.scenes : []
      if (scenes.length < 1) {
        return Response.json({ ok: false, reason: 'scenes_required', message: 'No paragraphs available for narration.' }, { status: 400 })
      }
      const emptyScenes = scenes.map((sc, idx) => (!String(sc?.narration || '').trim() ? idx + 1 : null)).filter((n) => n !== null)
      if (emptyScenes.length > 0) {
        return Response.json({
          ok: false,
          reason: 'empty_scene',
          message: `Paragraph(s) ${emptyScenes.join(', ')} are empty. Add narration before generating audio.`,
        }, { status: 400 })
      }
      const fullNarration = scenes.map((sc) => String(sc?.narration || '').trim()).join('\n\n')
      const effectiveVoiceConfig = effectiveJobVoiceConfig(job.voiceConfig, env)
      const providerLimit = maxSingleRequestTtsChars(effectiveVoiceConfig?.provider)
      if (effectiveVoiceConfig?.provider && fullNarration.length > providerLimit) {
        return Response.json({
          ok: false,
          reason: 'full_narration_too_long',
          message: `Complete narration (${fullNarration.length} characters) exceeds ${effectiveVoiceConfig.provider}'s single-request limit (${providerLimit} characters). Shorten the script or choose a shorter duration instead of splitting into multiple TTS calls.`,
        }, { status: 400 })
      }
      if (effectiveVoiceConfig?.provider) {
        const approvalToken = String(body?.fullTtsApprovalToken || '').trim()
        if (!approvalToken) {
          return Response.json({
            ok: false,
            reason: 'full_tts_approval_required',
            message: 'Approve the complete narration TTS cost estimate before generating audio.',
          }, { status: 409 })
        }
        const fullEstimate = estimateSceneTtsCost({
          voiceConfig: effectiveVoiceConfig,
          narration: fullNarration,
          estimatedDuration: Number(job.durationSeconds) || 0,
          accountTier: body?.accountTier || 'unknown',
        })
        assertSceneTtsWithinSpendCeiling(fullEstimate, env)
        const expected = buildSceneTtsApprovalContract({
          user,
          job,
          scene: {
            order: 0,
            narration: fullNarration,
            estimatedDuration: Number(job.durationSeconds) || 0,
          },
          estimate: fullEstimate,
          env,
        })
        await consumeVoiceAuditionApproval({
          payload,
          token: approvalToken,
          expected,
          env,
        })
      }

      const previousStatus = String(job.status || 'script-ready')
      const claimedFullAudio = await claimJobTransition(payload, job, {
        status: { $in: ['script-ready', 'failed', 'lip-sync-failed'] },
      }, { status: 'rendering', lastError: '' })
      if (!claimedFullAudio) {
        return Response.json({
          ok: false,
          reason: 'full_audio_in_progress',
          message: 'Another request is already generating complete narration audio for this job.',
        }, { status: 409 })
      }
      job = claimedFullAudio

      let audioMeta
      try {
        audioMeta = await withVideoWorkspace(async (directory) => {
          const audioPath = path.join(directory, 'full-audio.wav')
          const subtitlePath = path.join(directory, 'full-subtitles.srt')
          const speech = await synthesizeSceneSpeechForJob(job, fullNarration, audioPath, syncServices, env, null, subtitlePath)
          await writeFile(subtitlePath, buildSrt(speech.cues))
          const audioUpload = await syncServices.uploadVideoArtifact(audioPath, speech.mimeType || 'audio/wav')
          const subtitleUpload = await syncServices.uploadVideoArtifact(subtitlePath, 'application/x-subrip')
          return {
            audioKey: audioUpload.key,
            subtitleKey: subtitleUpload.key,
            durationSeconds: Math.round(Number(speech.durationSeconds || 0) * 100) / 100,
          }
        }, 'aheadterra-full-audio-')
      } catch (err) {
        await payload.update({
          collection: 'ai-video-jobs',
          id: jobDocId(job),
          overrideAccess: true,
          depth: 1,
          data: {
            status: previousStatus === 'rendering' ? 'script-ready' : previousStatus,
            lastError: err?.message || 'Full narration TTS generation failed.',
          },
        }).catch(() => {})
        throw err
      }

      job = await payload.update({
        collection: 'ai-video-jobs',
        id: jobDocId(job),
        overrideAccess: true,
        depth: 1,
        data: {
          combinedAudioKey: audioMeta.audioKey,
          combinedAudioDurationSec: audioMeta.durationSeconds,
          subtitleKey: audioMeta.subtitleKey,
          status: previousStatus === 'rendering' ? 'script-ready' : previousStatus,
          lastError: '',
        },
      })
      return Response.json({
        ok: true,
        ttsCallCount: 1,
        paragraphCount: scenes.length,
        fullNarrationLength: fullNarration.length,
        combinedAudioKey: audioMeta.audioKey,
        combinedAudioUrl: `https://media.aheadterra.com/${audioMeta.audioKey}`,
        combinedAudioDurationSec: audioMeta.durationSeconds,
        job: publicJob(job),
      })
    }

    if (body.action === 'request-scene-tts-approval') {
      const index = Number(body?.sceneIndex)
      if (!Number.isInteger(index) || index < 0 || index >= (job.scenes || []).length) {
        return Response.json({ ok: false, reason: 'invalid_scene' }, { status: 400 })
      }
      const scene = job.scenes[index]
      const accountTier = body?.accountTier || 'unknown'
      const effectiveVoiceConfig = effectiveJobVoiceConfig(job.voiceConfig, env)
      const sceneEstimate = estimateSceneTtsCost({
        voiceConfig: effectiveVoiceConfig || null,
        narration: scene?.narration || '',
        estimatedDuration: scene?.estimatedDuration || 0,
        accountTier,
      })
      const jobEstimate = estimateJobTtsCost({
        voiceConfig: effectiveVoiceConfig || null,
        scenes: job.scenes || [],
        accountTier,
      })
      if (!effectiveVoiceConfig?.provider) {
        return Response.json({
          ok: true,
          cached: false,
          sceneEstimate,
          jobEstimate,
          approval: null,
        })
      }
      assertSceneTtsWithinSpendCeiling(sceneEstimate, env)
      const expected = buildSceneTtsApprovalContract({ user, job, scene, estimate: sceneEstimate, env })
      const approval = createVoiceAuditionApproval(expected, env)
      const isCached = hasCachedSceneSpeech(job, scene, env)
        || Boolean(await findReusableCachedSceneSpeech(payload, job, scene, env, syncServices))
      return Response.json({
        ok: true,
        cached: isCached,
        sceneEstimate,
        jobEstimate,
        approval: {
          ...approval,
          requestHash: voiceAuditionRequestHash(expected),
        },
      })
    }

    if (body.action === 'sync-labs-test-submit') {
      const index = Number(body?.sceneIndex)
      if (!Number.isInteger(index) || index < 0 || index >= (job.scenes || []).length) {
        return Response.json({ ok: false, reason: 'invalid_scene' }, { status: 400 })
      }
      const lockOwner = await acquireSyncLabsSubmissionLock(payload)
      if (!lockOwner) {
        return Response.json({ ok: false, reason: 'sync_submission_lock_busy' }, { status: 409 })
      }
      try {
        job = await payload.findByID({ collection: 'ai-video-jobs', id: job.id, depth: 1, overrideAccess: true })
        if (!validSyncLabsConfirmation(job, user, String(body?.quotaConfirmationToken || ''))) {
          return Response.json({ ok: false, reason: 'sync_quota_confirmation_required' }, { status: 409 })
        }
        if (job.syncLabsTest?.providerIdempotencyKey || job.syncLabsTest?.providerGenerationId) {
          return Response.json({
            ok: false,
            reason: 'sync_test_duplicate_submission',
            message: 'This job already has its one allowed Sync Labs test.',
            job: publicJob(job),
          }, { status: 409 })
        }
        const localQuota = syncLabsQuotaFromJobs(await allVideoJobsForSyncQuota(payload))
        if (localQuota.active > 0 || localQuota.localRemaining <= 0) {
          return Response.json({
            ok: false,
            reason: localQuota.active > 0 ? 'sync_concurrency_limit' : 'sync_local_quota_exhausted',
            message: localQuota.active > 0
              ? 'Another Sync Labs generation is active.'
              : 'AheadTerra has no locally tracked Sync test allowance remaining.',
            syncLabsQuota: localQuota,
          }, { status: 409 })
        }
        const sceneTtsAuth = await authorizeAndReserveSceneTts(payload, job, index, user, body, env, syncServices)
        job = await payload.update({
          collection: 'ai-video-jobs',
          id: job.id,
          overrideAccess: true,
          data: {
            syncLabsQuotaConfirmedAt: null,
            syncLabsQuotaConfirmedById: null,
            syncLabsQuotaConfirmationToken: null,
          },
        })
        try {
          job = await submitIsolatedSyncLabsTest(payload, job, index, env, syncServices, lockOwner)
        } catch (err) {
          await sceneTtsAuth.releaseSlot()
          throw err
        }
        return Response.json({ ok: true, job: publicJob(job) }, { status: 202 })
      } catch (error) {
        const status = error.code === 'sync_quota_or_payment_blocked'
          ? 402
          : (error.status && error.status >= 400 && error.status < 600 ? error.status : 502)
        return Response.json({
          ok: false,
          reason: error.code || 'sync_test_failed',
          message: error.message,
          job: publicJob(await payload.findByID({ collection: 'ai-video-jobs', id: job.id, depth: 1, overrideAccess: true })),
        }, { status })
      } finally {
        await releaseSyncLabsSubmissionLock(payload, lockOwner)
      }
    }

    if (body.action === 'sync-labs-test-reconcile') {
      const lockOwner = await acquireSyncLabsSubmissionLock(payload)
      if (!lockOwner) return Response.json({ ok: false, reason: 'sync_submission_lock_busy' }, { status: 409 })
      try {
        job = await payload.findByID({ collection: 'ai-video-jobs', id: job.id, depth: 1, overrideAccess: true })
        if (!validSyncLabsConfirmation(job, user, String(body?.quotaConfirmationToken || ''))) {
          return Response.json({ ok: false, reason: 'sync_quota_confirmation_required' }, { status: 409 })
        }
        if (job.syncLabsTest?.providerStatus !== 'SUBMISSION_UNKNOWN') {
          return Response.json({ ok: false, reason: 'sync_test_reconciliation_not_required' }, { status: 409 })
        }
        job = await reconcileIsolatedSyncLabsTest(payload, job, env, syncServices)
        return Response.json({ ok: true, job: publicJob(job) })
      } catch (error) {
        return Response.json({ ok: false, reason: error.code || 'sync_test_reconcile_failed', message: error.message }, {
          status: error.code === 'sync_quota_or_payment_blocked' ? 402 : 502,
        })
      } finally {
        await releaseSyncLabsSubmissionLock(payload, lockOwner)
      }
    }

    if (body.action === 'sync-labs-test-poll') {
      try {
        job = await pollIsolatedSyncLabsTest(payload, job, env, syncServices)
        return Response.json({ ok: true, job: publicJob(job) })
      } catch (error) {
        return Response.json({
          ok: false,
          reason: error.code || 'sync_test_poll_failed',
          message: error.message,
          job: publicJob(job),
        }, { status: 502 })
      }
    }

    if (body.action === 'sync-labs-submit') {
      const index = Number(body?.sceneIndex)
      if (!Number.isInteger(index) || index < 0 || index >= (job.scenes || []).length) {
        return Response.json({ ok: false, reason: 'invalid_scene' }, { status: 400 })
      }
      const lockOwner = await acquireSyncLabsSubmissionLock(payload)
      if (!lockOwner) {
        return Response.json({
          ok: false,
          reason: 'sync_submission_lock_busy',
          message: 'Another Sync Labs submission is being reserved. Wait and retry the same action.',
        }, { status: 409 })
      }
      try {
        job = await payload.findByID({ collection: 'ai-video-jobs', id: job.id, depth: 1, overrideAccess: true })
        if (!validSyncLabsConfirmation(job, user, String(body?.quotaConfirmationToken || ''))) {
          return Response.json({
            ok: false,
            reason: 'sync_quota_confirmation_required',
            message: 'Obtain a fresh server-issued Sync Labs quota confirmation before submitting.',
          }, { status: 409 })
        }
        const scene = job.scenes[index]
        const isReconciliation = Boolean(scene?.providerIdempotencyKey && !scene?.providerGenerationId)
        const isTerminalRetry = ['FAILED', 'REJECTED'].includes(String(scene?.providerStatus || ''))
          && Boolean(scene?.providerIdempotencyKey)
          && Boolean(scene?.providerGenerationId)
        if (scene?.provider === 'sync-labs'
          && !isReconciliation
          && !isTerminalRetry) {
          return Response.json({
            ok: false,
            reason: 'sync_duplicate_submission',
            message: 'This scene already has a Sync Labs generation. Poll the existing task or create a new scene/job.',
            job: publicJob(job),
          }, { status: 409 })
        }
        const localQuota = syncLabsQuotaFromJobs(await allVideoJobsForSyncQuota(payload))
        const allowedActive = isReconciliation ? 1 : 0
        if (localQuota.active > allowedActive) {
          return Response.json({
            ok: false,
            reason: 'sync_concurrency_limit',
            message: 'A Sync Labs generation is already active. Poll it to completion before submitting another scene.',
            syncLabsQuota: localQuota,
          }, { status: 409 })
        }
        if (localQuota.localRemaining <= 0) {
          return Response.json({
            ok: false,
            reason: 'sync_local_quota_exhausted',
            message: 'AheadTerra already tracked three Sync Labs submissions in the last 30 days. Verify provider allowance and reset only after an approved quota period.',
            syncLabsQuota: localQuota,
          }, { status: 409 })
        }
        const sceneTtsAuth = (!isReconciliation && !isTerminalRetry)
          ? await authorizeAndReserveSceneTts(payload, job, index, user, body, env, syncServices)
          : { releaseSlot: async () => {} }
        job = await payload.update({
          collection: 'ai-video-jobs',
          id: job.id,
          overrideAccess: true,
          data: {
            syncLabsQuotaConfirmedAt: null,
            syncLabsQuotaConfirmedById: null,
            syncLabsQuotaConfirmationToken: null,
          },
        })
        try {
          job = await submitSyncLabsTest(payload, job, index, env, syncServices, lockOwner)
        } catch (err) {
          await sceneTtsAuth.releaseSlot()
          throw err
        }
        return Response.json({
          ok: true,
          job: publicJob(job),
          syncLabsQuota: {
            ...localQuota,
            localUsed: localQuota.localUsed + 1,
            localRemaining: Math.max(0, localQuota.localRemaining - 1),
            providerQuotaConfirmed: true,
          },
        }, { status: 202 })
      } catch (error) {
        if (error.code === 'sync_lock_unavailable') throw error
        const status = error.code === 'sync_quota_or_payment_blocked'
          ? 402
          : (error.status && error.status >= 400 && error.status < 600 ? error.status : 502)
        return Response.json({
          ok: false,
          reason: error.code || 'sync_provider_failed',
          message: error.message,
          job: publicJob(await payload.findByID({ collection: 'ai-video-jobs', id: job.id, depth: 1, overrideAccess: true })),
        }, { status })
      } finally {
        await releaseSyncLabsSubmissionLock(payload, lockOwner)
      }
    }

    if (body.action === 'sync-labs-poll') {
      const index = Number(body?.sceneIndex)
      if (!Number.isInteger(index) || index < 0 || index >= (job.scenes || []).length) {
        return Response.json({ ok: false, reason: 'invalid_scene' }, { status: 400 })
      }
      try {
        job = await pollSyncLabsTest(payload, job, index, env, syncServices)
        return Response.json({ ok: true, job: publicJob(job) })
      } catch (error) {
        const scene = job.scenes[index]
        const canRetryR2 = error.code === 'media_download_failed'
          || error.code === 'r2_not_configured'
        if (canRetryR2) {
          const scenes = updateScene(job, index, {
            status: 'rendering',
            providerStatus: 'COMPLETED',
            providerErrorCode: error.code,
            error: `${error.code}: ${error.message}`,
          })
          job = await payload.update({
            collection: 'ai-video-jobs',
            id: job.id,
            overrideAccess: true,
            data: { scenes, status: 'rendering', lastError: scenes[index].error },
          })
        } else if (error.code === 'sync_result_expired'
          || error.code === 'sync_output_unavailable'
          || error.code === 'sync_quota_or_payment_blocked') {
          const scenes = updateScene(job, index, {
            status: 'failed',
            providerStatus: 'FAILED',
            providerErrorCode: error.code,
            error: `${error.code}: ${error.message}`,
          })
          job = await payload.update({
            collection: 'ai-video-jobs',
            id: job.id,
            overrideAccess: true,
            data: { scenes, status: 'lip-sync-failed', lastError: scenes[index].error },
          })
        }
        return Response.json({
          ok: false,
          reason: error.code || 'sync_poll_failed',
          message: error.message,
          job: publicJob(job),
        }, { status: error.code === 'sync_quota_or_payment_blocked' ? 402 : 502 })
      }
    }

    if (body.action === 'use-anime-fallback') {
      if (job.videoMode !== 'full-face-lipsync' || job.status !== 'lip-sync-failed') {
        return Response.json({ ok: false, reason: 'lip_sync_failure_required' }, { status: 409 })
      }
      const scenes = (job.scenes || []).map((scene) => ({
        ...scene,
        status: 'pending',
        provider: '',
        audioKey: '',
        subtitleKey: '',
        videoKey: '',
        error: '',
        renderedAt: null,
      }))
      job = await payload.update({
        collection: 'ai-video-jobs',
        id: job.id,
        overrideAccess: true,
        data: {
          videoMode: 'intro-outro-anime',
          provider: '',
          scenes,
          outputKey: '',
          outputUrl: '',
          subtitleKey: '',
          thumbnailKey: '',
          thumbnailUrl: '',
          approved: false,
          approvedAt: null,
          status: 'script-ready',
          lastError: '',
        },
      })
      return Response.json({ ok: true, job: publicJob(job) })
    }

    if (body.action === 'update-job-voice') {
      assertNoBoundSyncScenes(job)
      assertGenerationActionAvailable(job, 'updating voice settings', ['draft', 'script-ready', 'failed', 'lip-sync-failed'])
      if ((job.scenes || []).some((scene) => scene.status === 'rendered')) {
        return Response.json({
          ok: false,
          reason: 'rendered_scenes_exist',
          message: 'Voice settings cannot be changed after scenes are rendered. Create a new job instead.',
        }, { status: 409 })
      }
      const requestedLanguageKind = String(body?.languageKind || job.languageKind || 'hindi').trim().toLowerCase()
      const requestedProvider = String(body?.voiceProvider || '').trim().toLowerCase()
      let nextVoiceConfig = null
      try {
        nextVoiceConfig = resolveExplicitVoiceSelection({
          provider: requestedProvider,
          model: body?.voiceModel,
          voiceId: body?.voiceId,
          languageKind: requestedLanguageKind,
          env,
        })
      } catch (voiceErr) {
        return Response.json({
          ok: false,
          reason: voiceErr?.code || 'invalid_voice_selection',
          message: voiceErr?.message || 'Invalid voice selection.',
        }, { status: voiceErr?.status || 400 })
      }
      const nextLanguageKind = nextVoiceConfig?.languageKind || (requestedLanguageKind || '')
      const nextLanguage = nextLanguageKind === 'english' ? 'en' : 'hi'
      const nextScenes = (job.scenes || []).map((scene) => {
        const expectedDetails = sceneTtsCacheDetails({ ...job, voiceConfig: nextVoiceConfig }, scene, env)
        const cacheMatches = Boolean(
          expectedDetails
          && scene?.ttsCacheKey
          && scene.ttsCacheKey === expectedDetails.cacheKey,
        )
        if (cacheMatches) return scene
        return {
          ...scene,
          audioApproved: false,
          audioKey: '',
          subtitleKey: '',
          ttsCacheKey: '',
          audioDurationSec: 0,
        }
      })
      job = await payload.update({
        collection: 'ai-video-jobs',
        id: jobDocId(job),
        overrideAccess: true,
        data: {
          voiceConfig: nextVoiceConfig,
          languageKind: nextLanguageKind || undefined,
          language: nextLanguage,
          scenes: normalizeScenesForPayloadUpdate(nextScenes),
        },
      })
      return Response.json({ ok: true, job: publicJob(job) })
    }

    if (body.action === 'release-stale-primary-thumbnail-lock') {
      assertPrimaryThumbnailActionAvailable(job, 'releasing a stale thumbnail lock')
      const inspection = await inspectPrimaryThumbnailLock(payload, { jobId: job.id })
      if (!inspection.eligible) {
        return Response.json({
          ok: false,
          reason: inspection.reason || 'stale_thumbnail_lock_not_eligible',
          message: inspection.message || 'This primary thumbnail lock cannot be cleared safely.',
          lockRecovery: publicLockRecoverySummary(inspection),
          job: publicJob(job),
        }, { status: 409 })
      }
      if (body?.confirmReleaseStaleLock !== true) {
        return Response.json({
          ok: false,
          reason: 'stale_thumbnail_lock_confirmation_required',
          message: 'Confirm clearing this verified stale thumbnail lock. This will not call Cloudflare.',
          lockRecovery: publicLockRecoverySummary(inspection),
          job: publicJob(job),
        }, { status: 409 })
      }
      const released = await releaseStalePrimaryThumbnailLock(payload, { jobId: job.id })
      return Response.json({
        ok: true,
        released,
        job: publicJob(job),
      })
    }

    if (
      body.action === 'generate-primary-thumbnail'
      || body.action === 'generate-primary-thumbnails'
      || body.action === 'regenerate-primary-thumbnail'
    ) {
      assertPrimaryThumbnailActionAvailable(job, 'generating primary thumbnail')
      const isSingleGenerate = body.action === 'generate-primary-thumbnail' || body.action === 'regenerate-primary-thumbnail'
      if (job.primaryThumbnailApproved === true && body?.confirmReplaceApproved !== true) {
        return Response.json({
          ok: false,
          reason: 'approved_thumbnail_confirmation_required',
          message: 'An approved thumbnail already exists. Confirm replacement before regenerating.',
        }, { status: 409 })
      }
      if (body?.confirmedEstimatedNeurons !== true) {
        return Response.json({
          ok: false,
          reason: 'primary_thumbnail_cost_confirmation_required',
          estimatedNeurons: isSingleGenerate
            ? cloudflareImageReadiness(env).primaryCandidateNeurons
            : cloudflareImageReadiness(env).primaryThreeCandidateNeurons,
        }, { status: 409 })
      }
      if (!String(job.script || '').trim()) {
        return Response.json({ ok: false, reason: 'script_required' }, { status: 409 })
      }
      const rawCustomPrompt = body?.customPrompt !== undefined ? String(body.customPrompt || '').replace(/\s+/g, ' ').trim() : ''
      if (body?.customPrompt !== undefined && (!rawCustomPrompt || rawCustomPrompt.length > MAX_VISUAL_PROMPT_LENGTH)) {
        return Response.json({
          ok: false,
          reason: 'invalid_visual_prompt',
          message: `Visual prompt must be between 1 and ${MAX_VISUAL_PROMPT_LENGTH} characters.`,
        }, { status: 400 })
      }
      const thumbPostId = normalizeRelationshipId(job.post)
      const thumbPost = thumbPostId
        ? await payload.findByID({ collection: 'posts', id: thumbPostId, depth: 0, overrideAccess: true }).catch(() => null)
        : null
      const existing = normalizePrimaryCandidates(job.primaryThumbnailCandidates)
      const requestedIndex = body.action === 'generate-primary-thumbnail'
        ? 0
        : (body.action === 'regenerate-primary-thumbnail' ? Number(body?.candidateIndex) : null)
      if (requestedIndex !== null && (!Number.isInteger(requestedIndex) || requestedIndex < 0 || requestedIndex >= 3)) {
        return Response.json({ ok: false, reason: 'invalid_thumbnail_candidate' }, { status: 400 })
      }
      const conceptInput = {
        title: job.title,
        postTitle: thumbPost?.title || '',
        postContent: thumbPost ? extractPlainTextFromLexical(thumbPost.content) : '',
        description: job.description,
        script: job.script,
        scenes: Array.isArray(job.scenes) ? job.scenes : [],
        tags: thumbPost?.tags?.length ? thumbPost.tags : job.tags,
        videoFormat: job.videoFormat,
      }
      const concepts = isSingleGenerate
        ? [buildPrimaryThumbnailConcept({
            ...conceptInput,
            headline: body?.headline !== undefined ? String(body.headline || '') : (existing[requestedIndex]?.headline || ''),
            customPrompt: rawCustomPrompt,
          })].map((single) => {
            const list = [...existing]
            list[requestedIndex] = single
            return list
          })[0]
        : buildPrimaryThumbnailConcepts(conceptInput)
      let requestClaim
      try {
        requestClaim = await claimPrimaryThumbnailBatch(
          payload,
          job,
          concepts,
          requestedIndex,
          String(body?.cloudflareRequestId || '').trim(),
          syncServices.cloudflareIndexVerified === true,
        )
      } catch (error) {
        if (error?.code === 'cloudflare_request_duplicate') {
          const inspection = await inspectPrimaryThumbnailLock(payload, { jobId: job.id }).catch(() => null)
          return Response.json({
            ok: false,
            reason: error.code,
            message: error.message,
            ...(inspection ? { lockRecovery: publicLockRecoverySummary(inspection) } : {}),
            job: publicJob(job),
          }, { status: 409 })
        }
        throw error
      }
      const candidateCount = requestedIndex === null ? 3 : 1
      let reservations = []
      try {
        if (!requestClaim.duplicate) {
          reservations = await reservePrimaryThumbnailSlots({
            payload,
            job,
            env,
            services: syncServices,
            count: candidateCount,
          })
        }
      } catch (error) {
        await releaseCloudflareImageRequest(payload, requestClaim)
        throw error
      }
      const candidates = [...existing]
      let reservationIndex = 0
      let started = false
      try {
        for (let index = 0; index < concepts.length; index += 1) {
          if (requestedIndex !== null && index !== requestedIndex) continue
          const concept = concepts[index]
          const reservation = requestClaim?.duplicate ? null : reservations[reservationIndex++]
          started = true
          const result = await createPrimaryThumbnailCandidate({
            payload,
            user,
            job,
            concept,
            env,
            services: syncServices,
            reservation,
            requestClaim,
            candidateIndex: index,
          })
          candidates[index] = result.candidate
          requestClaim = result.requestClaim
        }
      } finally {
        await Promise.all(reservations.slice(reservationIndex).map((slot) => slot.release()))
        if (!requestClaim.duplicate && !started) {
          await releaseCloudflareImageRequest(payload, requestClaim)
        }
      }
      const nextCandidates = normalizePrimaryCandidates(candidates).slice(0, 3)
      // Preserve any existing approved thumbnail until the user explicitly approves the replacement.
      job = await payload.update({
        collection: 'ai-video-jobs',
        id: job.id,
        depth: 1,
        overrideAccess: true,
        data: {
          primaryThumbnailCandidates: nextCandidates,
          ...(job.primaryThumbnailApproved === true
            ? {}
            : {
                primaryThumbnail: null,
                primaryThumbnailHeadline: '',
                primaryThumbnailApproved: false,
                primaryThumbnailApprovedAt: null,
              }),
        },
      })
      await completeCloudflareImageRequest(payload, requestClaim)
      return Response.json({ ok: true, job: publicJob(job) })
    }

    if (body.action === 'recover-persisted-primary-thumbnails') {
      assertPrimaryThumbnailActionAvailable(job, 'recovering persisted primary thumbnails')
      const identity = primaryThumbnailActiveLockIdentity(job.id)
      let requestLockKey = String(body?.requestLockKey || '').trim()
      if (!requestLockKey) {
        const activeFound = await payload.find({
          collection: 'media-reconciliation-locks',
          limit: 1,
          where: { lockKey: { equals: identity.activeLockKey } },
          overrideAccess: true,
        })
        const activeDoc = activeFound?.docs?.[0] || null
        if (activeDoc && String(activeDoc.ownerId || '') === identity.activeOwnerId) {
          requestLockKey = String(cloudflareImageRequestState({ record: activeDoc })?.requestLockKey || '')
        }
      }
      if (!requestLockKey) {
        return Response.json({ ok: false, reason: 'recovery_lock_not_found' }, { status: 404 })
      }
      const reqFound = await payload.find({
        collection: 'media-reconciliation-locks',
        limit: 1,
        where: { lockKey: { equals: requestLockKey } },
        overrideAccess: true,
      })
      const reqDoc = reqFound?.docs?.[0] || null
      if (!reqDoc || String(reqDoc.ownerId || '') !== identity.requestOwnerId) {
        return Response.json({ ok: false, reason: 'recovery_lock_owner_mismatch' }, { status: 409 })
      }
      const reqState = cloudflareImageRequestState({ record: reqDoc })
      if (reqState?.recoveredResult) {
        return Response.json({
          ok: false,
          reason: 'recovery_pending_result_present',
          message: 'This request still has an unreconciled recoveredResult payload and cannot be marked completed.',
        }, { status: 409 })
      }
      if (reqState?.state !== 'media_persisted_pending_job_update' && reqState?.state !== 'completed') {
        return Response.json({
          ok: false,
          reason: 'recovery_state_not_supported',
          message: `Expected state media_persisted_pending_job_update or completed, found ${reqState?.state || 'unknown'}.`,
        }, { status: 409 })
      }
      const rawMap = reqState?.persistedCandidates && typeof reqState.persistedCandidates === 'object'
        ? reqState.persistedCandidates
        : {}
      const indices = Object.keys(rawMap)
        .map((k) => Number(k))
        .filter((n) => Number.isInteger(n) && n >= 0 && n < 3)
        .sort((a, b) => a - b)
      if (!indices.length) {
        return Response.json({ ok: false, reason: 'no_persisted_candidates_found' }, { status: 404 })
      }
      const verifyAttachedCandidates = (attachedList, expectedByIndex) => {
        const mismatchedIndices = []
        for (const index of indices) {
          const expected = expectedByIndex[index]
          const attached = attachedList[index]
          const attachedBg = normalizeRelationshipId(attached?.backgroundMedia)
          const attachedComp = normalizeRelationshipId(attached?.compositeMedia)
          if (
            !attached
            || !expected
            || String(attached.candidateId || '') !== String(expected.candidateId || '')
            || attachedBg !== String(expected.backgroundMedia || '')
            || !attachedComp
            || attachedComp !== String(expected.compositeMedia || '')
          ) {
            mismatchedIndices.push(index)
          }
        }
        return mismatchedIndices
      }
      const existing = normalizePrimaryCandidates(job.primaryThumbnailCandidates)
      if (reqState.state === 'completed') {
        const mismatchedIndices = verifyAttachedCandidates(existing, rawMap)
        if (mismatchedIndices.length > 0) {
          const reconciledAtMs = new Date(reqState.reconciledAt || '').getTime()
          const allSuperseded = mismatchedIndices.every((index) => {
            const attached = existing[index]
            const expected = rawMap[index]
            if (!attached || !expected) return false
            const hasMedia = Boolean(
              normalizeRelationshipId(attached.backgroundMedia)
              && normalizeRelationshipId(attached.compositeMedia),
            )
            if (!hasMedia) return false
            const attachedAtMs = new Date(attached.generatedAt || '').getTime()
            const expectedAtMs = new Date(expected.generatedAt || '').getTime()
            const baselineMs = Math.max(
              Number.isFinite(expectedAtMs) ? expectedAtMs : 0,
              Number.isFinite(reconciledAtMs) ? reconciledAtMs : 0,
            )
            return Number.isFinite(attachedAtMs) && baselineMs > 0 && attachedAtMs > baselineMs
          })
          if (!allSuperseded) {
            return Response.json({
              ok: false,
              reason: 'recovery_verification_incomplete',
              mismatchedIndices,
              message: `Already completed request could not be verified on job candidates: ${mismatchedIndices.join(', ')}.`,
            }, { status: 409 })
          }
          return Response.json({
            ok: true,
            alreadyCompleted: true,
            supersededIndices: mismatchedIndices,
            recovered: {
              count: existing.length,
              requestLockKey,
              requestState: 'completed',
              reusedCompositeIds: [],
              recompositedIndices: [],
              supersededIndices: mismatchedIndices,
              lockUntouched: true,
            },
            job: publicJob(job),
          })
        }
        return Response.json({
          ok: true,
          alreadyCompleted: true,
          recovered: {
            count: existing.length,
            requestLockKey,
            requestState: 'completed',
            reusedCompositeIds: [],
            recompositedIndices: [],
            lockUntouched: true,
          },
          job: publicJob(job),
        })
      }
      const nextList = [...existing]
      const expectedByIndex = {}
      const reusedCompositeIds = []
      const recompositedIndices = []
      const sharedUpload = {
        uploadPublicMediaToR2: syncServices.uploadPublicMediaR2Object,
        headR2ObjectFn: syncServices.headR2Object,
        fetchImpl: syncServices.fetchImpl,
      }
      for (const index of indices) {
        const entry = rawMap[index]
        if (!entry) continue
        const backgroundId = String(entry.backgroundMedia || '').trim()
        const compositeId = String(entry.compositeMedia || '').trim()
        const background = backgroundId
          ? await payload.findByID({ collection: 'public-media', id: backgroundId, depth: 0, overrideAccess: true }).catch(() => null)
          : null
        if (!background) {
          return Response.json({
            ok: false,
            reason: 'thumbnail_background_not_found',
            message: `Candidate ${index} backgroundMedia ${backgroundId || '(empty)'} was not found in public-media.`,
          }, { status: 404 })
        }
        const existingComposite = compositeId
          ? await payload.findByID({ collection: 'public-media', id: compositeId, depth: 0, overrideAccess: true }).catch(() => null)
          : null
        let finalCompositeId = existingComposite ? String(existingComposite.id) : ''
        if (finalCompositeId) {
          reusedCompositeIds.push(finalCompositeId)
        } else {
          const headline = String(entry.headline || '').replace(/\s+/g, ' ').trim().slice(0, 80)
          if (!headline) {
            return Response.json({ ok: false, reason: 'thumbnail_headline_invalid' }, { status: 400 })
          }
          const refreshed = await withVideoWorkspace(async (directory) => {
            const bgPath = `${directory}/thumbnail-background-${index}.img`
            await downloadAvatarMedia(background, bgPath, env, syncServices)
            const composite = await composePrimaryThumbnail({
              backgroundBuffer: await readFile(bgPath),
              headline,
              videoFormat: job.videoFormat || 'long',
            })
            return createPublicMediaWithR2Fallback({
              payload,
              user,
              data: {
                altText: headline.slice(0, 180),
                caption: `Primary thumbnail candidate with server-rendered headline: ${headline}`.slice(0, 400),
                siteKey: 'blog-ai-scene',
                sourceProvider: 'aheadterra-thumbnail-compositor',
                sourceAuthor: 'AheadTerra',
                sourceLicense: 'Generated for this AI video job',
                uploadedById: String(user.id),
                uploadedByEmail: String(user.email || ''),
              },
              buffer: composite.buffer,
              mimeType: composite.mimeType,
              filename: composite.filename,
              ...sharedUpload,
            })
          }, 'aheadterra-primary-thumbnail-recover-')
          finalCompositeId = String(refreshed.id)
          recompositedIndices.push(index)
        }
        const rawVisualPrompt = String(entry.visualPrompt || '').replace(/\s+/g, ' ').trim()
        const headlineForFallback = String(entry.headline || '').replace(/\s+/g, ' ').trim()
        const fallbackVisualPrompt = headlineForFallback
          ? `Recovered primary thumbnail visual for ${headlineForFallback}`
          : `Recovered primary thumbnail visual candidate ${index + 1}`
        const safeVisualPrompt = (rawVisualPrompt || fallbackVisualPrompt).slice(0, MAX_VISUAL_PROMPT_LENGTH).trim()
        nextList[index] = {
          candidateId: String(entry.candidateId || ''),
          headline: String(entry.headline || ''),
          visualPrompt: safeVisualPrompt,
          designVariant: String(entry.designVariant || ''),
          backgroundMedia: String(background.id),
          compositeMedia: finalCompositeId,
          generatedAt: entry.generatedAt || new Date().toISOString(),
        }
        expectedByIndex[index] = {
          candidateId: String(entry.candidateId || ''),
          backgroundMedia: String(background.id),
          compositeMedia: finalCompositeId,
        }
      }
      const nextCandidates = normalizePrimaryCandidates(nextList).slice(0, 3)
      // Preserve any existing approved thumbnail and keep all reconciliation locks/audit records intact.
      job = await payload.update({
        collection: 'ai-video-jobs',
        id: job.id,
        depth: 1,
        overrideAccess: true,
        data: {
          primaryThumbnailCandidates: nextCandidates,
        },
      })
      const attachedCandidates = normalizePrimaryCandidates(job.primaryThumbnailCandidates)
      const mismatchedIndices = verifyAttachedCandidates(attachedCandidates, expectedByIndex)
      if (mismatchedIndices.length > 0) {
        return Response.json({
          ok: false,
          reason: 'recovery_verification_incomplete',
          mismatchedIndices,
          message: `Recovered candidates could not be verified on job after update: ${mismatchedIndices.join(', ')}.`,
        }, { status: 409 })
      }
      // Transition only the request record to 'completed' (preserving audit fields).
      // Leave the active lock intact so release remains a separate explicit action.
      await updateCloudflareImageRequest(
        payload,
        { record: reqDoc, activeLockKey: identity.activeLockKey },
        'completed',
        {
          reconciledAt: new Date().toISOString(),
          reconciledCandidateCount: indices.length,
        },
      )
      return Response.json({
        ok: true,
        alreadyCompleted: false,
        recovered: {
          count: nextCandidates.length,
          requestLockKey,
          requestState: 'completed',
          reusedCompositeIds,
          recompositedIndices,
          lockUntouched: true,
        },
        job: publicJob(job),
      })
    }

    if (body.action === 'update-primary-thumbnail') {
      assertPrimaryThumbnailActionAvailable(job, 'updating the primary thumbnail')
      const index = Number(body?.candidateIndex)
      const candidates = normalizePrimaryCandidates(job.primaryThumbnailCandidates)
      if (!Number.isInteger(index) || index < 0 || index >= candidates.length) {
        return Response.json({ ok: false, reason: 'invalid_thumbnail_candidate' }, { status: 400 })
      }
      const headline = String(body?.headline || '').replace(/\s+/g, ' ').trim()
      if (!headline || headline.length > 80) {
        return Response.json({ ok: false, reason: 'thumbnail_headline_invalid' }, { status: 400 })
      }
      const backgroundId = String(candidates[index]?.backgroundMedia || '')
      const background = await payload.findByID({
        collection: 'public-media',
        id: backgroundId,
        depth: 0,
        overrideAccess: true,
      }).catch(() => null)
      if (!background) return Response.json({ ok: false, reason: 'thumbnail_background_not_found' }, { status: 404 })
      const refreshed = await withVideoWorkspace(async (directory) => {
        const path = `${directory}/thumbnail-background.img`
        await downloadAvatarMedia(background, path, env, syncServices)
        const composite = await composePrimaryThumbnail({ backgroundBuffer: await readFile(path), headline, videoFormat: job.videoFormat })
        return createPublicMediaWithR2Fallback({
          payload,
          user,
          data: {
            altText: headline.slice(0, 180),
            caption: `Primary thumbnail candidate with server-rendered headline: ${headline}`.slice(0, 400),
            siteKey: 'blog-ai-scene',
            sourceProvider: 'aheadterra-thumbnail-compositor',
            sourceAuthor: 'AheadTerra',
            sourceLicense: 'Generated for this AI video job',
            uploadedById: String(user.id),
            uploadedByEmail: String(user.email || ''),
          },
          buffer: composite.buffer,
          mimeType: composite.mimeType,
          filename: composite.filename,
          uploadPublicMediaToR2: syncServices.uploadPublicMediaR2Object,
          headR2ObjectFn: syncServices.headR2Object,
          fetchImpl: syncServices.fetchImpl,
        })
      }, 'aheadterra-primary-thumbnail-')
      candidates[index] = { ...candidates[index], headline, compositeMedia: refreshed.id }
      // Preserve existing approved thumbnail until the user explicitly approves the updated candidate.
      job = await payload.update({
        collection: 'ai-video-jobs',
        id: job.id,
        overrideAccess: true,
        data: {
          primaryThumbnailCandidates: candidates,
          ...(job.primaryThumbnailApproved === true
            ? {}
            : {
                primaryThumbnail: null,
                primaryThumbnailHeadline: '',
                primaryThumbnailApproved: false,
                primaryThumbnailApprovedAt: null,
              }),
        },
      })
      return Response.json({ ok: true, job: publicJob(job) })
    }

    if (body.action === 'update-visual-timeline') {
      assertNoBoundSyncScenes(job)
      if ((job.scenes || []).some((scene) => scene.status === 'rendered')) {
        return Response.json({
          ok: false,
          reason: 'rendered_scenes_exist',
          message: 'Supporting visual timeline must be selected before scene rendering.',
        }, { status: 409 })
      }
      const selected = Array.isArray(body?.visualMediaIds)
        ? [...new Set(body.visualMediaIds.map((id) => String(id || '').trim()).filter(Boolean))]
        : []
      if (selected.length > 3) {
        return Response.json({ ok: false, reason: 'supporting_visual_limit', message: 'Select zero, one, two, or three supporting visuals.' }, { status: 400 })
      }
      const visualTimeline = []
      const totalDuration = Number(job.durationSeconds || 0) || 1
      const ownedCandidateIds = new Set(supportingVisualCandidates(job).map((item) => item.id))
      for (let index = 0; index < selected.length; index += 1) {
        const id = selected[index]
        if (!/^[a-f0-9]{24}$/i.test(id)) return Response.json({ ok: false, reason: 'invalid_visual_media' }, { status: 400 })
        if (!ownedCandidateIds.has(id)) {
          return Response.json({
            ok: false,
            reason: 'visual_media_not_owned_by_job',
            message: 'Select supporting visuals only from the current job’s generated or selected scene images.',
          }, { status: 409 })
        }
        const media = await payload.findByID({ collection: 'public-media', id, depth: 0, overrideAccess: true })
        if (!media || !String(media.mimeType || '').startsWith('image/')) {
          return Response.json({ ok: false, reason: 'invalid_visual_media' }, { status: 400 })
        }
        visualTimeline.push({
          order: index,
          visualMedia: id,
          durationSeconds: selected.length === 1 ? totalDuration : totalDuration / selected.length,
        })
      }
      job = await payload.update({
        collection: 'ai-video-jobs',
        id: job.id,
        overrideAccess: true,
        data: {
          visualTimeline,
          visualTimelineWorkflowVersion: 2,
          visualTimelineApproved: false,
          visualTimelineApprovedAt: null,
          visualTimelineApprovalSignature: '',
        },
      })
      return Response.json({ ok: true, job: publicJob(job) })
    }

    if (body.action === 'approve-visual-timeline') {
      if (body?.confirmed !== true) {
        return Response.json({ ok: false, reason: 'visual_timeline_confirmation_required' }, { status: 409 })
      }
      if (!Array.isArray(body?.visualTimeline)) {
        return Response.json({ ok: false, reason: 'visual_timeline_preview_required' }, { status: 400 })
      }
      const submitted = normalizeVisualTimeline(body.visualTimeline)
      const current = normalizeVisualTimeline(job.visualTimeline)
      if (submitted.length !== current.length || visualTimelineSignature(submitted) !== visualTimelineSignature(current)) {
        return Response.json({
          ok: false,
          reason: 'visual_timeline_changed',
          message: 'Review the current image order and exact duration before approving.',
        }, { status: 409 })
      }
      const ownedCandidateIds = new Set(supportingVisualCandidates(job).map((item) => item.id))
      if (current.some((item) => item.visualMedia && !ownedCandidateIds.has(item.visualMedia))) {
        return Response.json({ ok: false, reason: 'visual_media_not_owned_by_job' }, { status: 409 })
      }
      job = await payload.update({
        collection: 'ai-video-jobs',
        id: job.id,
        overrideAccess: true,
        data: {
          visualTimelineWorkflowVersion: 2,
          visualTimelineApproved: true,
          visualTimelineApprovedAt: new Date().toISOString(),
          visualTimelineApprovalSignature: visualTimelineSignature(current),
        },
      })
      return Response.json({ ok: true, job: publicJob(job) })
    }

    if (body.action === 'generate-opening-hook') {
      assertGenerationActionAvailable(job, 'generating opening hook', ['draft', 'script-ready', 'failed', 'preview-ready'])
      const existingScenes = [...(job.scenes || [])]
      const firstIsHook = /^Opening Hook\b/i.test(String(existingScenes[0]?.heading || ''))
      if (firstIsHook && body?.replaceExistingHook !== true) {
        return Response.json({
          ok: false,
          reason: 'opening_hook_already_exists',
          message: 'An opening hook scene is already inserted as Scene 1. Confirm replacement to regenerate it.',
        }, { status: 409 })
      }
      const hookPostId = normalizeRelationshipId(job.post)
      const hookPost = hookPostId
        ? await payload.findByID({ collection: 'posts', id: hookPostId, depth: 0, overrideAccess: true }).catch(() => null)
        : null
      const generated = await generateOpeningHook({
        title: hookPost?.title || job.title || '',
        script: job.script || existingScenes.map((s) => s.narration || '').join('\n'),
        postContent: hookPost?.content || '',
        languageKind: String(job.languageKind || job.voiceConfig?.languageKind || 'hindi').trim(),
        fetchImpl: syncServices.fetchImpl || fetch,
        env,
      })
      const hookScene = {
        order: 1,
        heading: 'Opening Hook (3s)',
        narration: generated.output.narration,
        overlayText: generated.output.overlayText,
        visualPrompt: generated.output.visualPrompt,
        estimatedDuration: 3,
        sceneMode: 'face-free',
        status: 'pending',
        scriptApproved: false,
        audioApproved: false,
        visualApproved: false,
      }
      const remainingScenes = firstIsHook ? existingScenes.slice(1) : existingScenes
      const nextScenes = [hookScene, ...remainingScenes].map((scene, idx) => ({
        ...scene,
        order: idx + 1,
      }))
      job = await payload.update({
        collection: 'ai-video-jobs',
        id: job.id,
        overrideAccess: true,
        data: {
          scenes: normalizeScenesForPayloadUpdate(nextScenes),
          visualTimelineApproved: false,
          visualTimelineApprovedAt: null,
          visualTimelineApprovalSignature: '',
        },
      })
      return Response.json({
        ok: true,
        model: generated.model,
        hook: hookScene,
        job: publicJob(job),
      })
    }

    if (body.action === 'approve-primary-thumbnail') {
      assertPrimaryThumbnailActionAvailable(job, 'approving the primary thumbnail')
      const index = Number(body?.candidateIndex)
      const candidates = normalizePrimaryCandidates(job.primaryThumbnailCandidates)
      if (!Number.isInteger(index) || index < 0 || index >= candidates.length || !candidates[index]?.compositeMedia) {
        return Response.json({ ok: false, reason: 'invalid_thumbnail_candidate' }, { status: 400 })
      }
      const candidate = candidates[index]
      job = await payload.update({
        collection: 'ai-video-jobs',
        id: job.id,
        overrideAccess: true,
        data: {
          primaryThumbnail: candidate.compositeMedia,
          primaryThumbnailHeadline: String(candidate.headline || ''),
          primaryThumbnailApproved: true,
          primaryThumbnailApprovedAt: new Date().toISOString(),
        },
      })
      return Response.json({ ok: true, job: publicJob(job) })
    }

    if (body.action === 'update-publish-targets') {
      const nextTargets = Array.isArray(body?.publishTargets)
        ? normalizePublishTargets(body.publishTargets, {
            videoFormat: job.videoFormat,
            durationSeconds: job.durationSeconds,
          })
        : (Array.isArray(job.publishTargets) ? job.publishTargets : [])
      const nextOtherLabel = body?.otherPlatformLabel !== undefined
        ? String(body.otherPlatformLabel || '').replace(/\s+/g, ' ').trim().slice(0, 120)
        : String(job.otherPlatformLabel || '')
      job = await payload.update({
        collection: 'ai-video-jobs',
        id: job.id,
        overrideAccess: true,
        data: {
          publishTargets: nextTargets,
          otherPlatformLabel: nextOtherLabel,
        },
      })
      return Response.json({ ok: true, job: publicJob(job) })
    }

    if (body.action === 'update-face-free-options') {
      if ((body?.visualCandidateId !== undefined || body?.visualCandidateIds !== undefined) && body?.visualApproved === true) {
        return Response.json({
          ok: false,
          reason: 'scene_candidate_selection_and_approval_must_be_separate',
        }, { status: 400 })
      }
      assertNoBoundSyncScenes(job)
      assertGenerationActionAvailable(job, 'updating face-free scene options', ['draft', 'script-ready', 'failed', 'rendering', 'preview-ready'])
      const data = {}
      if (typeof body?.burnSubtitles === 'boolean') {
        data.burnSubtitles = body.burnSubtitles
      }
      if (typeof body?.showContactBranding === 'boolean') {
        data.showContactBranding = body.showContactBranding
      }
      if (Array.isArray(body?.publishTargets)) {
        data.publishTargets = normalizePublishTargets(body.publishTargets, {
          videoFormat: job.videoFormat,
          durationSeconds: job.durationSeconds,
        })
      }
      if (body?.otherPlatformLabel !== undefined) {
        data.otherPlatformLabel = String(body.otherPlatformLabel || '').replace(/\s+/g, ' ').trim().slice(0, 120)
      }
      if (body?.backgroundMusicId !== undefined) {
        const bgmId = String(body.backgroundMusicId || '').trim()
        if (bgmId && !/^[a-f0-9]{24}$/i.test(bgmId)) {
          return Response.json({ ok: false, reason: 'invalid_background_music' }, { status: 400 })
        }
        data.backgroundMusic = bgmId || null
      }
      if (body?.backgroundMusicVolume !== undefined) {
        const vol = Number(body.backgroundMusicVolume)
        data.backgroundMusicVolume = Number.isFinite(vol) ? Math.max(0, Math.min(0.5, vol)) : 0.1
      }
      if (body?.sceneIndex !== undefined) {
        const idx = Number(body.sceneIndex)
        if (!Number.isInteger(idx) || idx < 0 || idx >= (job.scenes || []).length) {
          return Response.json({ ok: false, reason: 'invalid_scene' }, { status: 400 })
        }
        const scenes = [...(job.scenes || [])]
        const nextScene = { ...scenes[idx] }
        if (nextScene.status === 'rendering' && (
          body?.visualCandidateIds !== undefined
          || body?.visualCandidateId !== undefined
          || body?.visualMediaId !== undefined
          || body?.sceneMode !== undefined
        )) {
          return Response.json({ ok: false, reason: 'scene_render_in_progress' }, { status: 409 })
        }
        if (body?.visualCandidateIds !== undefined) {
          if (body?.visualCandidateId !== undefined || body?.visualMediaId !== undefined) {
            return Response.json({ ok: false, reason: 'conflicting_scene_visual_selection' }, { status: 400 })
          }
          if (!Array.isArray(body.visualCandidateIds) || body.visualCandidateIds.length !== 3) {
            return Response.json({ ok: false, reason: 'invalid_scene_visual_sequence' }, { status: 400 })
          }
          const submittedIds = body.visualCandidateIds.map((id) => String(id || '').trim())
          if (submittedIds.some((id) => !id) || new Set(submittedIds).size !== 3) {
            return Response.json({ ok: false, reason: 'invalid_scene_visual_sequence' }, { status: 400 })
          }
          const candidateById = new Map((nextScene.visualCandidates || []).map((candidate) => [
            String(candidate.candidateId || ''),
            candidate,
          ]))
          const orderedCandidates = (nextScene.visualCandidates || []).filter((candidate) => (
            submittedIds.includes(String(candidate.candidateId || ''))
          ))
          if (orderedCandidates.length !== 3 || submittedIds.some((id) => !candidateById.has(id))) {
            return Response.json({ ok: false, reason: 'scene_visual_candidate_not_owned' }, { status: 409 })
          }
          const selected = orderedCandidates.map((candidate) => {
            const mediaId = String(candidate.visualMedia?.id || candidate.visualMedia || '').trim()
            return { candidateId: String(candidate.candidateId), visualMedia: mediaId }
          })
          if (selected.some((item) => !/^[a-f0-9]{24}$/i.test(item.visualMedia))
            || new Set(selected.map((item) => item.visualMedia)).size !== 3) {
            return Response.json({ ok: false, reason: 'invalid_scene_visual_candidate' }, { status: 400 })
          }
          const previousIds = (nextScene.selectedVisualCandidates || []).map((item) => String(item.candidateId || ''))
          const selectionChanged = previousIds.length !== selected.length
            || selected.some((item, index) => previousIds[index] !== item.candidateId
              || String(normalizeRelationshipId(nextScene.selectedVisualCandidates?.[index]?.visualMedia) || '') !== item.visualMedia)
          nextScene.selectedVisualCandidates = selected
          nextScene.visualMedia = selected[0].visualMedia
          const firstCandidate = orderedCandidates[0]
          nextScene.visualPrompt = String(firstCandidate.visualPrompt || nextScene.visualPrompt || '')
          if (selectionChanged) {
            nextScene.visualApproved = false
            Object.assign(nextScene, invalidateSceneVisualRender(nextScene))
          }
        }
        if (body?.visualCandidateId !== undefined) {
          if (body?.visualMediaId !== undefined) {
            return Response.json({ ok: false, reason: 'conflicting_scene_visual_selection' }, { status: 400 })
          }
          const candidateId = String(body.visualCandidateId || '').trim()
          const candidate = (nextScene.visualCandidates || []).find((item) => (
            String(item.candidateId || '') === candidateId
          ))
          if (!candidateId || !candidate) {
            return Response.json({ ok: false, reason: 'scene_visual_candidate_not_owned' }, { status: 409 })
          }
          const candidateVisualId = String(candidate.visualMedia?.id || candidate.visualMedia || '').trim()
          if (!/^[a-f0-9]{24}$/i.test(candidateVisualId)) {
            return Response.json({ ok: false, reason: 'invalid_scene_visual_candidate' }, { status: 400 })
          }
          const prevVisualId = String(nextScene.visualMedia?.id || nextScene.visualMedia || '')
          nextScene.visualMedia = candidateVisualId
          const hadSequence = Array.isArray(nextScene.selectedVisualCandidates) && nextScene.selectedVisualCandidates.length > 0
          nextScene.selectedVisualCandidates = []
          nextScene.visualPrompt = String(candidate.visualPrompt || nextScene.visualPrompt || '')
          if (candidateVisualId !== prevVisualId || hadSequence) {
            nextScene.visualApproved = false
            Object.assign(nextScene, invalidateSceneVisualRender(nextScene))
          }
        }
        if (body?.visualMediaId !== undefined) {
          const visualId = String(body.visualMediaId || '').trim()
          if (visualId && !/^[a-f0-9]{24}$/i.test(visualId)) {
            return Response.json({ ok: false, reason: 'invalid_scene_visual' }, { status: 400 })
          }
          const prevVisualId = String(nextScene.visualMedia?.id || nextScene.visualMedia || '')
          nextScene.visualMedia = visualId || null
          const hadSequence = Array.isArray(nextScene.selectedVisualCandidates) && nextScene.selectedVisualCandidates.length > 0
          nextScene.selectedVisualCandidates = []
          if (visualId !== prevVisualId || hadSequence) {
            nextScene.visualApproved = false
            Object.assign(nextScene, invalidateSceneVisualRender(nextScene))
          }
        }
        if (body?.sceneMode !== undefined) {
          const nextMode = String(body.sceneMode || '').trim()
          if (!['face-free', 'avatar-lipsync'].includes(nextMode)) {
            return Response.json({ ok: false, reason: 'invalid_scene_mode' }, { status: 400 })
          }
          if (nextMode !== String(nextScene.sceneMode || 'face-free')) {
            nextScene.visualApproved = false
            if (nextMode === 'avatar-lipsync') {
              nextScene.selectedVisualCandidates = []
            }
            Object.assign(nextScene, invalidateSceneVisualRender(nextScene))
          }
          nextScene.sceneMode = nextMode
        }
        if (body?.narration !== undefined) {
          const nextNarration = String(body.narration || '').trim()
          if (nextNarration.length < 2) {
            return Response.json({
              ok: false,
              reason: 'invalid_scene_script',
              message: 'Scene script narration cannot be empty.',
            }, { status: 400 })
          }
          if (nextNarration !== String(nextScene.narration || '').trim()) {
            nextScene.narration = nextNarration
            nextScene.estimatedDuration = estimateNarrationDuration(nextNarration)
            nextScene.scriptApproved = false
            nextScene.audioApproved = false
            nextScene.audioKey = ''
            nextScene.subtitleKey = ''
            nextScene.ttsCacheKey = ''
            nextScene.audioDurationSec = 0
            if (nextScene.status === 'rendered') {
              nextScene.status = 'pending'
              nextScene.videoKey = ''
            }
          }
        }
        if (body?.scriptApproved !== undefined) {
          nextScene.scriptApproved = Boolean(body.scriptApproved)
        }
        if (body?.audioApproved !== undefined) {
          const nextAudioApproved = Boolean(body.audioApproved)
          const hasCombinedAudio = Boolean(job?.combinedAudioKey && Number(job?.combinedAudioDurationSec || 0) > 0)
          if (nextAudioApproved && !nextScene.audioKey && !hasCombinedAudio) {
            return Response.json({
              ok: false,
              reason: 'scene_audio_required',
              message: 'Generate or reuse scene audio before approving it.',
            }, { status: 400 })
          }
          nextScene.audioApproved = nextAudioApproved
        }
        if (body?.visualApproved !== undefined) {
          const nextApproved = Boolean(body.visualApproved)
          if (nextApproved && !nextScene.visualMedia) {
            return Response.json({
              ok: false,
              reason: 'scene_visual_required',
              message: 'Select or generate a scene image before approving it.',
            }, { status: 400 })
          }
          nextScene.visualApproved = nextApproved
        }
        scenes[idx] = nextScene
        data.scenes = normalizeScenesForPayloadUpdate(scenes)
        if (body?.visualCandidateIds !== undefined || body?.visualCandidateId !== undefined || body?.visualMediaId !== undefined || body?.sceneMode !== undefined) {
          data.visualTimelineApproved = false
          data.visualTimelineApprovedAt = null
          data.visualTimelineApprovalSignature = ''
        }
      }
      job = await payload.update({
        collection: 'ai-video-jobs',
        id: job.id,
        overrideAccess: true,
        depth: 1,
        data,
      })
      return Response.json({ ok: true, job: publicJob(job) })
    }

    if (body.action === 'generate-scene-images') {
      assertNoBoundSyncScenes(job)
      assertGenerationActionAvailable(job, 'generating scene images', ['draft', 'script-ready', 'failed', 'rendering', 'preview-ready'])
      if (!['face-free-scenes', 'hybrid-face-scenes'].includes(job.videoMode)) {
        return Response.json({ ok: false, reason: 'mode_not_supported_for_scene_images' }, { status: 400 })
      }
      const scenes = [...(job.scenes || [])]
      if (!scenes.length) {
        return Response.json({ ok: false, reason: 'scenes_required' }, { status: 400 })
      }
      const targetIndex = body?.sceneIndex !== undefined ? Number(body.sceneIndex) : null
      if (targetIndex !== null && (!Number.isInteger(targetIndex) || targetIndex < 0 || targetIndex >= scenes.length)) {
        return Response.json({ ok: false, reason: 'invalid_scene' }, { status: 400 })
      }
      const generateCandidates = body?.generateCandidates === true
      const isThreeParagraphShort = job.videoFormat === 'short' && scenes.length === 3
      if (generateCandidates && isThreeParagraphShort) {
        return Response.json({
          ok: false,
          reason: 'three_paragraph_single_image_only',
          message: '3-paragraph Short jobs generate exactly 1 image per scene (3 images total), not 3 candidates per scene.',
        }, { status: 409 })
      }
      if (generateCandidates && targetIndex === null) {
        return Response.json({ ok: false, reason: 'scene_required_for_candidate_generation' }, { status: 400 })
      }
      if (generateCandidates && job.videoFormat === 'long') {
        return Response.json({
          ok: false,
          reason: 'fresh_candidates_require_short_job',
          message: 'Fresh 9:16 scene candidates require a Short (vertical) video job. Existing Long jobs remain 16:9.',
        }, { status: 409 })
      }
      if (generateCandidates && job.videoMode === 'hybrid-face-scenes' && scenes[targetIndex]?.sceneMode === 'avatar-lipsync') {
        return Response.json({ ok: false, reason: 'scene_mode_not_supported_for_candidates' }, { status: 400 })
      }
      if (generateCandidates && !isCloudflareSceneImagesEnabled(env)) {
        return Response.json({
          ok: false,
          reason: 'cloudflare_images_disabled',
          message: 'Cloudflare fresh image generation is disabled by server configuration.',
        }, { status: 503 })
      }
      const bypassCache = Boolean(body?.bypassCache)
      const replaceExisting = Boolean(body?.replaceExisting) || bypassCache

      const releaseJobLock = acquireSceneImageInFlightGuard(job.id)
      if (!releaseJobLock) {
        return Response.json({
          ok: false,
          reason: 'scene_visuals_in_progress',
          message: 'Scene visual generation is already in progress for this job.',
        }, { status: 409 })
      }

      try {
        if (generateCandidates) {
          const sourceCounts = { cache: 0, nasa: 0, wikimedia: 0, pixabay: 0, cloudflare: 0, fallback: 0 }
          let totalNeuronsEstimated = 0
          const scene = scenes[targetIndex]
          const rawManualForCandidate = String(body?.customPrompt || scene.visualPrompt || '').trim()
          const basePrompt = buildSceneVisualPrompt({
            heading: `${job.title || ''} ${scene.heading || ''}`.trim(),
            narration: scene.narration,
            videoFormat: FRESH_SCENE_CANDIDATE_SPEC.videoFormat,
            existingPrompt: rawManualForCandidate,
          })
          const compositionVariants = [
            'portrait establishing composition with the full subject and essential setting inside centered vertical safe margins',
            'portrait medium composition with the subject and key action centered, leaving safe space above and below',
            'portrait three-quarter composition with alternate subject placement while keeping all important subjects and objects in frame',
          ]
          const candidatePrompts = compositionVariants.map((variant, index) => (
            `Composition ${index + 1}: ${variant}. ${basePrompt}`.slice(0, 500)
          ))
          const reserveSlot = syncServices.reserveCloudflareImageSlot || reserveCloudflareImageSlot
          const generateImage = syncServices.generateCloudflareSceneImage || generateCloudflareSceneImage
          const slots = []
          const providerAttempts = new Set()
          const generatedImages = []
          try {
            for (let index = 0; index < 3; index += 1) {
              slots.push(await reserveSlot(
                payload,
                FRESH_SCENE_CANDIDATE_SPEC.videoFormat,
                env,
                Date.now(),
                FRESH_SCENE_CANDIDATE_SPEC.width,
                FRESH_SCENE_CANDIDATE_SPEC.height,
              ))
            }
            for (let index = 0; index < 3; index += 1) {
              providerAttempts.add(index)
              try {
                const generated = await generateImage({
                  prompt: candidatePrompts[index],
                  ...FRESH_SCENE_CANDIDATE_SPEC,
                  env,
                  fetchImpl: syncServices.fetchImpl || fetch,
                })
                generatedImages.push(generated)
                sourceCounts.cloudflare += 1
                totalNeuronsEstimated += Number(generated.estimatedNeurons || 0)
              } catch (error) {
                if (cloudflareReservationWasDefinitelyUnused(error)) {
                  await slots[index].release()
                }
                throw error
              }
            }
          } catch (error) {
            const reason = String(error?.code || 'cloudflare_image_failed')
            const message = String(error?.message || 'Cloudflare image generation failed.')
            const failedCandidateIndex = providerAttempts.size > 0 ? providerAttempts.size - 1 : null
            return Response.json({
              ok: false,
              reason,
              message,
              generatedCount: 0,
              candidateCount: 0,
              skippedCount: 0,
              sourceCounts,
              totalNeuronsEstimated,
              sceneErrors: [{ sceneIndex: targetIndex, reason, message }],
              sceneDiagnostics: [{
                sceneIndex: targetIndex,
                candidateIndex: failedCandidateIndex,
                requestId: randomUUID(),
                status: 'failed',
                cacheStatus: 'BYPASSED',
                provider: 'cloudflare-ai',
                model: '@cf/black-forest-labs/flux-2-klein-4b',
                imageBytesReceived: false,
                errorCode: reason,
                errorMessage: message,
              }],
              job: publicJob(job),
            }, {
              status: reason === 'cloudflare_daily_quota_exceeded'
                ? 429
                : (Number.isInteger(error?.status) && error.status >= 400 && error.status < 600 ? error.status : 503),
            })
          } finally {
            for (let index = 0; index < slots.length; index += 1) {
              if (!providerAttempts.has(index)) await slots[index].release()
            }
          }

          const sceneDiagnostics = []
          const visualCandidates = []
          for (let index = 0; index < generatedImages.length; index += 1) {
            const generated = generatedImages[index]
            const candidateId = randomUUID()
            const createdMedia = await createPublicMediaWithR2Fallback({
              payload,
              user,
              data: {
                altText: `${String(job.title || '').trim()} ${String(scene.heading || `Scene ${targetIndex + 1}`).trim()} candidate ${index + 1}`.trim().slice(0, 180),
                caption: `AI-generated 9:16 scene candidate ${index + 1} (Cloudflare FLUX.2 Klein 4B): ${candidatePrompts[index]}`.slice(0, 400),
                siteKey: 'blog-ai-scene',
                sourceProvider: 'cloudflare-ai',
                sourceAuthor: '@cf/black-forest-labs/flux-2-klein-4b',
                sourceLicense: 'Cloudflare Workers AI Terms (FLUX.2 Klein 4B)',
                sourceUrl: 'https://developers.cloudflare.com/workers-ai/models/flux-2-klein-4b/',
                sourceWidth: generated.width || FRESH_SCENE_CANDIDATE_SPEC.width,
                sourceHeight: generated.height || FRESH_SCENE_CANDIDATE_SPEC.height,
                uploadedById: String(user.id),
                uploadedByEmail: String(user.email || ''),
              },
              buffer: generated.buffer,
              mimeType: generated.mimeType,
              filename: generated.filename,
              uploadPublicMediaToR2: syncServices.uploadPublicMediaR2Object,
              headR2ObjectFn: syncServices.headR2Object,
              fetchImpl: syncServices.fetchImpl,
            })
            visualCandidates.push({
              candidateId,
              visualMedia: String(createdMedia.id),
              visualPrompt: candidatePrompts[index],
            })
            sceneDiagnostics.push({
              sceneIndex: targetIndex,
              candidateIndex: index,
              requestId: randomUUID(),
              status: 'success',
              cacheStatus: 'BYPASSED',
              provider: 'cloudflare-ai',
              model: generated.model || '@cf/black-forest-labs/flux-2-klein-4b',
              imageBytesReceived: Boolean(generated?.buffer?.length),
              byteSize: Number(generated?.buffer?.length || 0),
              mimeType: String(generated.mimeType || ''),
              publicMediaId: String(createdMedia.id),
              filename: String(createdMedia.filename || generated.filename || ''),
              r2Bucket: createdMedia._r2Verification?.bucket || String(env.R2_BUCKET || 'aheadterra-media'),
              r2ObjectKey: createdMedia._r2Verification?.objectKey || '',
              r2UploadStatus: createdMedia._r2Verification?.r2UploadStatus || 'ok',
              headObjectStatus: createdMedia._r2Verification?.headObjectStatus || 'ok',
              publicUrl: createdMedia._r2Verification?.publicUrl || publicSceneVisualUrl(createdMedia),
              publicHeadStatus: createdMedia._r2Verification?.publicHeadStatus ?? null,
              finalVisualMediaUrl: createdMedia._r2Verification?.publicUrl || publicSceneVisualUrl(createdMedia),
            })
          }

          // Preserve any existing approved visualMedia / selectedVisualCandidates / timeline approval unchanged;
          // store the fresh 3 candidates in visualCandidates as a separate set until explicitly selected.
          scenes[targetIndex] = { ...scene, visualCandidates }
          job = await payload.update({
            collection: 'ai-video-jobs',
            id: job.id,
            overrideAccess: true,
            depth: 1,
            data: {
              scenes: normalizeScenesForPayloadUpdate(scenes),
            },
          })
          return Response.json({
            ok: true,
            generatedCount: 1,
            candidateCount: visualCandidates.length,
            skippedCount: 0,
            sourceCounts,
            totalNeuronsEstimated,
            sceneErrors: [],
            sceneDiagnostics,
            job: publicJob(job),
          })
        }

        const usedMediaIds = new Set(scenes.map((s) => String(s.visualMedia?.id || s.visualMedia || '')).filter(Boolean))
        let generatedCount = 0
        let skippedCount = 0
        let totalNeuronsEstimated = 0
        const sourceCounts = { cache: 0, nasa: 0, wikimedia: 0, pixabay: 0, cloudflare: 0, fallback: 0 }
        const allowSkipCache = String(env.AI_VIDEO_SCENE_TEST_MODE_ENABLED || '').trim().toLowerCase() === 'true'
          && body?.skipCache === true
        const sceneErrors = []
        const sceneDiagnostics = []
        for (let i = 0; i < scenes.length; i += 1) {
          if (targetIndex !== null && i !== targetIndex) continue
          const sc = scenes[i]
          const isHybridLipSync = job.videoMode === 'hybrid-face-scenes' && sc.sceneMode === 'avatar-lipsync'
          if (isHybridLipSync || (sc.visualMedia && !replaceExisting)) {
            skippedCount += 1
            continue
          }

          const isHookScene = isOpeningHookScene(sc)
          const usePortraitThumbnailPath = isThreeParagraphShort || (job.videoFormat === 'short' && isHookScene)
          const isGeminiJob = /\b(gemini|mithun)\b|मिथुन/i.test(
            `${job.title || ''} ${(scenes || []).map((s) => `${s.heading || ''} ${s.narration || ''}`).join(' ')}`,
          )
          const sceneHeadingForPrompt = usePortraitThumbnailPath
            ? String(sc.heading || '').trim()
            : `${job.title || ''} ${sc.heading || ''}`.trim()
          const manualPromptForScene = targetIndex !== null
            ? String(body?.customPrompt || '').trim()
            : ''
          const effectiveExistingPrompt = manualPromptForScene || String(sc.visualPrompt || '').trim()
          const parsedManualPrompt = extractTrailingParentheticalOverlay(effectiveExistingPrompt)
          let prompt = usePortraitThumbnailPath
            ? ''
            : buildSceneVisualPrompt({
              heading: sceneHeadingForPrompt,
              narration: sc.narration,
              videoFormat: job.videoFormat,
              existingPrompt: parsedManualPrompt.visualPrompt,
              stylePreset: '',
              jobZodiac: isGeminiJob ? 'gemini' : '',
            })
          let scenePrompt35 = ''
          const searchQuery = buildPixabaySearchQuery({
            heading: sceneHeadingForPrompt,
            narration: sc.narration,
            existingPrompt: (bypassCache || usePortraitThumbnailPath) ? '' : sc.visualPrompt,
          })
          let chosenMediaId = ''

          const diag = {
            sceneIndex: i,
            requestId: randomUUID(),
            status: 'failed',
            cacheStatus: bypassCache ? 'BYPASSED' : 'MISS',
            cacheKey: searchQuery,
            provider: '',
            model: '',
            imageBytesReceived: false,
            byteSize: 0,
            mimeType: '',
            publicMediaId: '',
            filename: '',
            r2Bucket: String(env.R2_BUCKET || 'aheadterra-media'),
            r2ObjectKey: '',
            r2UploadStatus: 'not_started',
            r2UploadError: '',
            headObjectStatus: 'not_run',
            publicUrl: '',
            publicHeadStatus: null,
            finalVisualMediaUrl: '',
            errorCode: '',
            errorMessage: '',
          }
          // 1. Cached PublicMedia reuse (strict relevance + orientation + duration + dedupe)
          // Skip cache reuse when the scene has an explicit bracket overlayText OR on 3-paragraph Short jobs
          // so every paragraph gets its own independent fresh image.
          const hasOverlayText = Boolean(String(sc.overlayText || '').trim())
          const cachedReuse = (allowSkipCache || bypassCache || hasOverlayText || usePortraitThumbnailPath)
            ? null
            : await findReusableCachedVisual({
              payload,
              query: searchQuery,
              videoFormat: job.videoFormat,
              minDurationSeconds: Math.min(4, Number(sc.estimatedDuration || 4)),
              usedMediaIds,
            })
          if (cachedReuse?.id || cachedReuse?._id) {
            chosenMediaId = String(cachedReuse.id || cachedReuse._id)
            sourceCounts.cache += 1
            diag.status = 'success'
            diag.cacheStatus = 'HIT'
            diag.provider = String(cachedReuse.sourceProvider || 'cache')
            diag.publicMediaId = chosenMediaId
            diag.filename = String(cachedReuse.filename || '')
            diag.mimeType = String(cachedReuse.mimeType || '')
            diag.publicUrl = publicSceneVisualUrl(cachedReuse)
            diag.finalVisualMediaUrl = diag.publicUrl
          }

          // Optional Cloudflare FLUX.2 Klein 4B (OFF by default, strict Free-tier cap)
          if (!chosenMediaId && isCloudflareSceneImagesEnabled(env)) {
            let slot = null
            let generated = null
            try {
              const rawOverlay = String(sc.overlayText || '').trim()
              const overlayText = usePortraitThumbnailPath
                ? extractParenthesesText(sc.narration, rawOverlay)
                : rawOverlay
              if (usePortraitThumbnailPath) {
                const rawCustomPrompt = targetIndex !== null ? String(body?.customPrompt || '').trim() : ''
                const effectiveManualPrompt = rawCustomPrompt || String(sc?.visualPrompt || '').trim()
                const parsedPortraitManual = extractTrailingParentheticalOverlay(effectiveManualPrompt)
                if (parsedPortraitManual.visualPrompt) {
                  const normalizedManual = normalizeScenePrompt(parsedPortraitManual.visualPrompt).slice(0, 1000)
                  const constraints = []
                  if (!/\b9\s*:\s*16\b/i.test(normalizedManual)) constraints.push('vertical 9:16 portrait')
                  if (!/\bno\s+text\b/i.test(normalizedManual)) constraints.push('no text')
                  if (!/\bno\s+watermark\b/i.test(normalizedManual)) constraints.push('no watermark')
                  prompt = constraints.length
                    ? `${normalizedManual}, ${constraints.join(', ')}`
                    : normalizedManual
                  scenePrompt35 = prompt
                } else {
                  scenePrompt35 = await generateThreeParagraphScenePrompt({
                    paragraphText: sc.narration,
                    env,
                    fetchImpl: syncServices.fetchImpl || fetch,
                  })
                  prompt = scenePrompt35
                }
                slot = await (syncServices.reserveCloudflareImageSlot || reserveCloudflareImageSlot)(
                  payload,
                  job.videoFormat,
                  env,
                  Date.now(),
                  THREE_PARAGRAPH_IMAGE_WIDTH,
                  THREE_PARAGRAPH_IMAGE_HEIGHT,
                )
                generated = await generateThreeParagraphFluxImage({
                  prompt,
                  width: THREE_PARAGRAPH_IMAGE_WIDTH,
                  height: THREE_PARAGRAPH_IMAGE_HEIGHT,
                  env,
                  fetchImpl: syncServices.fetchImpl || fetch,
                })
                if (parsedPortraitManual.hasOverlay) {
                  const overlaid = await (syncServices.composeTopSceneOverlay || composeTopSceneOverlay)({
                    imageBuffer: generated.buffer,
                    overlayText: parsedPortraitManual.overlayText,
                    width: THREE_PARAGRAPH_IMAGE_WIDTH,
                    height: THREE_PARAGRAPH_IMAGE_HEIGHT,
                  })
                  const verified = await assertPortraitNineSixteenImage(overlaid.buffer)
                  generated = {
                    ...generated,
                    buffer: overlaid.buffer,
                    mimeType: overlaid.mimeType,
                    filename: overlaid.filename,
                    width: verified.width,
                    height: verified.height,
                  }
                  scenes[i] = { ...sc, overlayText: overlaid.overlayText }
                  diag.overlayText = overlaid.overlayText
                  diag.overlayLanguage = 'roman-exact'
                  diag.overlayPlacement = 'top'
                  diag.overlayMode = 'composited-manual-top'
                } else if (overlayText) {
                  const overlaid = await (syncServices.composeThumbnailTextOverlay || composeThumbnailTextOverlay)({
                    imageBuffer: generated.buffer,
                    text: overlayText,
                    width: THREE_PARAGRAPH_IMAGE_WIDTH,
                    height: THREE_PARAGRAPH_IMAGE_HEIGHT,
                  })
                  const verified = await assertPortraitNineSixteenImage(overlaid.buffer)
                  generated = {
                    ...generated,
                    buffer: overlaid.buffer,
                    mimeType: overlaid.mimeType,
                    filename: overlaid.filename,
                    width: verified.width,
                    height: verified.height,
                  }
                  scenes[i] = { ...sc, overlayText: overlaid.overlayText }
                  diag.overlayText = overlaid.overlayText
                  diag.overlayLanguage = overlaid.language || 'en'
                  diag.overlayPlacement = overlaid.placement || 'middle'
                  diag.overlayMode = 'composited-thumbnail'
                } else {
                  scenes[i] = { ...sc, overlayText: '' }
                  diag.overlayText = ''
                  diag.overlayLanguage = 'none'
                  diag.overlayPlacement = 'none'
                  diag.overlayMode = 'none'
                }
                diag.scenePrompt35 = scenePrompt35
                diag.promptModel = rawCustomPrompt ? 'custom-edited' : (effectiveManualPrompt ? 'saved-manual' : THREE_PARAGRAPH_PROMPT_MODEL)
              } else {
                slot = await (syncServices.reserveCloudflareImageSlot || reserveCloudflareImageSlot)(payload, job.videoFormat, env)
                generated = await (syncServices.generateCloudflareSceneImage || generateCloudflareSceneImage)({
                  prompt,
                  videoFormat: job.videoFormat,
                  env,
                  fetchImpl: syncServices.fetchImpl || fetch,
                })
                if (parsedManualPrompt.hasOverlay) {
                  const overlaid = await (syncServices.composeTopSceneOverlay || composeTopSceneOverlay)({
                    imageBuffer: generated.buffer,
                    overlayText: parsedManualPrompt.overlayText,
                    width: generated.width,
                    height: generated.height,
                  })
                  generated = {
                    ...generated,
                    buffer: overlaid.buffer,
                    mimeType: overlaid.mimeType,
                    filename: overlaid.filename,
                    width: overlaid.width,
                    height: overlaid.height,
                  }
                  scenes[i] = { ...sc, overlayText: overlaid.overlayText }
                  diag.overlayText = overlaid.overlayText
                  diag.overlayLanguage = 'roman-exact'
                  diag.overlayPlacement = 'top'
                  diag.overlayMode = 'composited-manual-top'
                } else if (overlayText) {
                  const overlaid = await (syncServices.composeSceneTextOverlay || composeSceneTextOverlay)({
                    imageBuffer: generated.buffer,
                    overlayText,
                    width: generated.width,
                    height: generated.height,
                  })
                  const appliedOverlay = String(overlaid.overlayText || overlayText).trim()
                  generated = {
                    ...generated,
                    buffer: overlaid.buffer,
                    mimeType: overlaid.mimeType,
                    filename: overlaid.filename,
                    width: overlaid.width,
                    height: overlaid.height,
                  }
                  scenes[i] = { ...sc, overlayText: appliedOverlay }
                  diag.overlayText = appliedOverlay
                  diag.overlayLanguage = overlaid.language || 'en'
                  diag.overlayMode = 'composited-roman'
                }
              }
              diag.provider = 'cloudflare-ai'
              diag.model = generated?.model || '@cf/black-forest-labs/flux-2-klein-4b'
              diag.imageBytesReceived = Boolean(generated?.buffer?.length)
              diag.byteSize = Number(generated?.buffer?.length || 0)
              diag.mimeType = String(generated.mimeType || '')
              diag.filename = String(generated.filename || '')
              const createdMedia = await createPublicMediaWithR2Fallback({
                payload,
                user,
                data: {
                  altText: `${String(job.title || '').trim()} ${String(sc.heading || `Scene ${i + 1}`).trim()}`.trim().slice(0, 180),
                  caption: `${overlayText ? `[${overlayText}] ` : ''}AI-generated image (Cloudflare FLUX.2 Klein 4B): ${prompt}`.slice(0, 400),
                  siteKey: 'blog-ai-scene',
                  sourceProvider: 'cloudflare-ai',
                  sourceAuthor: '@cf/black-forest-labs/flux-2-klein-4b',
                  sourceLicense: 'Cloudflare Workers AI Terms (FLUX.2 Klein 4B)',
                  sourceUrl: 'https://developers.cloudflare.com/workers-ai/models/flux-2-klein-4b/',
                  sourceWidth: generated.width,
                  sourceHeight: generated.height,
                  uploadedById: String(user.id),
                  uploadedByEmail: String(user.email || ''),
                },
                buffer: generated.buffer,
                mimeType: generated.mimeType,
                filename: generated.filename,
                uploadPublicMediaToR2: syncServices.uploadPublicMediaR2Object,
                headR2ObjectFn: syncServices.headR2Object,
                fetchImpl: syncServices.fetchImpl,
              })
              chosenMediaId = String(createdMedia.id)
              sourceCounts.cloudflare += 1
              totalNeuronsEstimated += Number(generated.estimatedNeurons || 0)
              diag.status = 'success'
              diag.publicMediaId = chosenMediaId
              diag.filename = String(createdMedia.filename || diag.filename)
              diag.r2Bucket = createdMedia._r2Verification?.bucket || diag.r2Bucket
              diag.r2ObjectKey = createdMedia._r2Verification?.objectKey || ''
              diag.r2UploadStatus = createdMedia._r2Verification?.r2UploadStatus || 'ok'
              diag.headObjectStatus = createdMedia._r2Verification?.headObjectStatus || 'ok'
              diag.publicUrl = createdMedia._r2Verification?.publicUrl || publicSceneVisualUrl(createdMedia)
              diag.publicHeadStatus = createdMedia._r2Verification?.publicHeadStatus ?? null
              diag.finalVisualMediaUrl = diag.publicUrl
              sceneDiagnostics.push(diag)
            } catch (err) {
              if (cloudflareReservationWasDefinitelyUnused(err)) {
                if (slot) await slot.release()
              }
              diag.errorCode = String(err?.code || 'cloudflare_image_failed')
              diag.errorMessage = String(err?.message || 'Cloudflare image generation failed.')
              if (err?.r2Verification) {
                diag.r2Bucket = err.r2Verification.bucket || diag.r2Bucket
                diag.r2ObjectKey = err.r2Verification.objectKey || diag.r2ObjectKey
                diag.r2UploadStatus = err.r2Verification.r2UploadStatus || 'failed'
                diag.headObjectStatus = err.r2Verification.headObjectStatus || diag.headObjectStatus
                diag.publicUrl = err.r2Verification.publicUrl || diag.publicUrl
                diag.publicHeadStatus = err.r2Verification.publicHeadStatus ?? diag.publicHeadStatus
              } else if (diag.imageBytesReceived) {
                diag.r2UploadStatus = 'failed'
                diag.r2UploadError = diag.errorMessage
              }
              sceneDiagnostics.push(diag)
              sceneErrors.push({
                sceneIndex: i,
                reason: diag.errorCode,
                message: diag.errorMessage,
              })
            }
          }

          if (!chosenMediaId) {
            if (bypassCache && !isCloudflareSceneImagesEnabled(env)) {
              const message = 'Cloudflare fresh image generation is disabled by server configuration.'
              diag.errorCode = 'cloudflare_images_disabled'
              diag.errorMessage = message
              sceneDiagnostics.push(diag)
              sceneErrors.push({ sceneIndex: i, reason: diag.errorCode, message })
            }
            const existingIdx = sceneErrors.findIndex((e) => e.sceneIndex === i)
            if (existingIdx < 0) {
              const cloudflareDisabled = !isCloudflareSceneImagesEnabled(env)
              sceneErrors.push({
                sceneIndex: i,
                reason: cloudflareDisabled ? 'cloudflare_images_disabled' : 'scene_visual_unavailable',
                message: cloudflareDisabled
                  ? 'Cloudflare fresh image generation is disabled by server configuration.'
                  : 'No verified scene visual was available for this scene.',
              })
            }
            console.warn('[ai-video] scene visual unavailable', {
              jobId: job.id,
              sceneIndex: i,
              errorCode: sceneErrors.find((error) => error.sceneIndex === i)?.reason || 'scene_visual_unavailable',
            })
            continue
          }

          if (chosenMediaId && !sceneDiagnostics.some((d) => d.sceneIndex === i)) {
            sceneDiagnostics.push(diag)
          }
          usedMediaIds.add(chosenMediaId)
          const obsoleteIds = isThreeParagraphShort
            ? [
                normalizeRelationshipId(sc.visualMedia),
                ...(Array.isArray(sc.visualCandidates) ? sc.visualCandidates.map((c) => normalizeRelationshipId(c?.visualMedia)) : []),
                ...(Array.isArray(sc.selectedVisualCandidates) ? sc.selectedVisualCandidates.map((c) => normalizeRelationshipId(c?.visualMedia)) : []),
              ].filter((id) => id && id !== chosenMediaId)
            : []
          scenes[i] = {
            ...scenes[i],
            visualPrompt: prompt,
            visualMedia: chosenMediaId,
            visualApproved: false,
            ...(isThreeParagraphShort ? { visualCandidates: [], selectedVisualCandidates: [] } : {}),
          }
          job = await payload.update({
            collection: 'ai-video-jobs',
            id: job.id,
            overrideAccess: true,
            data: {
              scenes: normalizeScenesForPayloadUpdate(scenes),
              visualTimelineApproved: false,
              visualTimelineApprovedAt: null,
              visualTimelineApprovalSignature: '',
            },
          })
          if (obsoleteIds.length > 0 && body?.deleteObsoleteMedia === true) {
            diag.cleanup = await cleanupObsoleteSceneMedia(payload, job.id, obsoleteIds)
          } else if (obsoleteIds.length > 0) {
            diag.cleanup = {
              deletedIds: [],
              skippedReferenced: [],
              skippedUnverified: obsoleteIds,
              deletedCount: 0,
              skippedReferencedCount: 0,
              skippedUnverifiedCount: obsoleteIds.length,
            }
          }
          generatedCount += 1
        }

        if (generatedCount === 0 && sceneErrors.length > 0) {
          const firstErr = sceneErrors[0]
          return Response.json({
            ok: false,
            reason: firstErr.reason,
            message: firstErr.message,
            generatedCount,
            skippedCount,
            sourceCounts,
            sceneErrors,
            job: publicJob(job),
          }, { status: firstErr.reason === 'cloudflare_daily_quota_exceeded' ? 429 : 503 })
        }

        return Response.json({
          ok: true,
          generatedCount,
          skippedCount,
          sourceCounts,
          totalNeuronsEstimated,
          sceneErrors,
          sceneDiagnostics,
          job: publicJob(job),
        })
      } finally {
        await releaseJobLock()
      }
    }

    if (body.action === 'combine-scene-audio') {
      const scenes = Array.isArray(job.scenes) ? job.scenes : []
      if (!scenes.length) {
        return Response.json({ ok: false, reason: 'scenes_required', message: 'No scenes available to combine audio.' }, { status: 400 })
      }
      const missingScenes = scenes
        .map((sc, idx) => (!sc?.audioKey || !(Number(sc?.audioDurationSec || 0) > 0) ? idx + 1 : null))
        .filter((n) => n !== null)
      if (missingScenes.length > 0) {
        return Response.json({
          ok: false,
          reason: 'scene_audio_incomplete',
          missingScenes,
          message: `Cannot combine audio: Scene(s) ${missingScenes.join(', ')} are missing valid audio or duration.`,
          job: publicJob(job),
        }, { status: 400 })
      }
      const combined = await withVideoWorkspace(async (directory) => {
        const localAudioPaths = []
        for (let idx = 0; idx < scenes.length; idx += 1) {
          const targetPath = path.join(directory, `scene-${idx + 1}.wav`)
          await syncServices.downloadR2Object(scenes[idx].audioKey, targetPath)
          localAudioPaths.push(targetPath)
        }
        const combinedPath = path.join(directory, 'combined-audio.wav')
        const result = await (syncServices.concatAudioFiles || concatAudioFiles)(localAudioPaths, combinedPath)
        const upload = await syncServices.uploadVideoArtifact(combinedPath, 'audio/wav')
        return {
          key: upload.key,
          durationSeconds: Math.round(Number(result.durationSeconds || 0) * 100) / 100,
        }
      }, 'aheadterra-combine-audio-')
      job = await payload.update({
        collection: 'ai-video-jobs',
        id: jobDocId(job),
        overrideAccess: true,
        depth: 1,
        data: {
          combinedAudioKey: combined.key,
          combinedAudioDurationSec: combined.durationSeconds,
          lastError: '',
        },
      })
      return Response.json({
        ok: true,
        combinedAudioKey: combined.key,
        combinedAudioUrl: `https://media.aheadterra.com/${combined.key}`,
        combinedAudioDurationSec: combined.durationSeconds,
        sceneOrder: scenes.map((_, idx) => idx + 1),
        job: publicJob(job),
      })
    }

    if (body.action === 'generate-scene-audio') {
      const index = Number(body?.sceneIndex)
      if (!Number.isInteger(index) || index < 0 || index >= (job.scenes || []).length) {
        return Response.json({ ok: false, reason: 'invalid_scene' }, { status: 400 })
      }
      assertGenerationActionAvailable(job, 'generating scene audio', ['script-ready', 'rendering', 'failed', 'lip-sync-failed'])
      const targetScene = job.scenes[index]
      if (targetScene?.status === 'rendering') {
        return Response.json({
          ok: false,
          reason: 'scene_render_in_progress',
          message: 'This scene is already processing.',
          job: publicJob(job),
        }, { status: 409 })
      }
      const narration = String(targetScene?.narration || '').trim()
      if (narration.length < 2) {
        return Response.json({ ok: false, reason: 'empty_scene', message: 'Scene narration is empty.' }, { status: 400 })
      }
      if (hasCachedSceneSpeech(job, targetScene, env)) {
        return Response.json({ ok: true, cached: true, job: publicJob(job) })
      }
      const sceneTtsAuth = await authorizeAndReserveSceneTts(payload, job, index, user, body, env, syncServices)
      if (sceneTtsAuth.reusableSpeech) {
        const nextScenes = [...(job.scenes || [])]
        nextScenes[index] = {
          ...nextScenes[index],
          audioKey: sceneTtsAuth.reusableSpeech.audioKey,
          subtitleKey: sceneTtsAuth.reusableSpeech.subtitleKey,
          ttsCacheKey: sceneTtsAuth.reusableSpeech.ttsCacheKey,
          ttsTimingMode: sceneTtsAuth.reusableSpeech.ttsTimingMode,
          audioApproved: false,
          error: '',
        }
        job = await payload.update({
          collection: 'ai-video-jobs',
          id: jobDocId(job),
          overrideAccess: true,
          data: {
            scenes: normalizeScenesForPayloadUpdate(nextScenes),
            lastError: '',
          },
        })
        return Response.json({
          ok: true,
          cached: true,
          audioKey: sceneTtsAuth.reusableSpeech.audioKey,
          subtitleKey: sceneTtsAuth.reusableSpeech.subtitleKey,
          ttsCacheKey: sceneTtsAuth.reusableSpeech.ttsCacheKey,
          job: publicJob(job),
        })
      }
      const previousSceneStatus = targetScene.status || 'pending'
      const previousJobStatus = job.status
      const model = payload?.db?.collections?.['ai-video-jobs']
      if (model?.findOneAndUpdate) {
        const pathPrefix = `scenes.${index}`
        job = withNormalizedJobId(await model.findOneAndUpdate(
          {
            _id: job._id || job.id,
            status: { $in: ['script-ready', 'rendering', 'failed', 'lip-sync-failed'] },
            [`${pathPrefix}.status`]: targetScene.status,
          },
          {
            $set: {
              [`${pathPrefix}.status`]: 'rendering',
              [`${pathPrefix}.error`]: '',
              lastError: '',
            },
          },
          { new: true, lean: true },
        ))
        if (!job) {
          await sceneTtsAuth.releaseSlot()
          return Response.json({
            ok: false,
            reason: 'scene_render_in_progress',
            message: 'Another request is already processing this scene.',
          }, { status: 409 })
        }
      } else {
        const busyScenes = (job.scenes || []).map((sc, idx) => (
          idx === index ? { ...sc, status: 'rendering', error: '' } : sc
        ))
        job = await payload.update({
          collection: 'ai-video-jobs',
          id: jobDocId(job),
          overrideAccess: true,
          data: { scenes: normalizeScenesForPayloadUpdate(busyScenes), lastError: '' },
        })
      }

      try {
        const speechMeta = await withVideoWorkspace(async (directory) => {
          const audioPath = path.join(directory, 'audio.wav')
          const subtitlePath = path.join(directory, 'subtitles.srt')
          const speech = await synthesizeSceneSpeechForJob(job, narration, audioPath, syncServices, env, job.scenes[index], subtitlePath)
          if (speech.cached) {
            return {
              audioKey: speech.audioKey || job.scenes[index]?.audioKey || '',
              subtitleKey: speech.subtitleKey || job.scenes[index]?.subtitleKey || '',
              ttsCacheKey: speech.ttsCacheKey || sceneTtsAuth.cacheKey || '',
              ttsTimingMode: speech.timingMode || '',
              cached: true,
            }
          }
          await writeFile(subtitlePath, buildSrt(speech.cues))
          const audioUpload = await syncServices.uploadVideoArtifact(audioPath, speech.mimeType || 'audio/wav')
          const subtitleUpload = await syncServices.uploadVideoArtifact(subtitlePath, 'application/x-subrip')
          return {
            audioKey: audioUpload.key,
            subtitleKey: subtitleUpload.key,
            ttsCacheKey: speech.ttsCacheKey || sceneTtsAuth.cacheKey || '',
            ttsTimingMode: speech.timingMode || '',
            audioDurationSec: Number(speech.durationSeconds || 0) || 0,
            cached: false,
          }
        }, `aheadterra-scene-audio-${index}-`)

        const nextScenes = [...job.scenes]
        nextScenes[index] = {
          ...nextScenes[index],
          audioKey: speechMeta.audioKey,
          subtitleKey: speechMeta.subtitleKey,
          ttsCacheKey: speechMeta.ttsCacheKey,
          ttsTimingMode: speechMeta.ttsTimingMode,
          ...(speechMeta.audioDurationSec ? { audioDurationSec: speechMeta.audioDurationSec } : {}),
          audioApproved: false,
          status: previousSceneStatus === 'rendered' ? 'rendered' : 'pending',
          error: '',
        }
        job = await payload.update({
          collection: 'ai-video-jobs',
          id: jobDocId(job),
          overrideAccess: true,
          data: {
            scenes: normalizeScenesForPayloadUpdate(nextScenes),
            status: previousJobStatus === 'failed' ? 'script-ready' : previousJobStatus,
            lastError: '',
          },
        })
        return Response.json({
          ok: true,
          cached: Boolean(speechMeta.cached),
          audioKey: speechMeta.audioKey,
          subtitleKey: speechMeta.subtitleKey,
          ttsCacheKey: speechMeta.ttsCacheKey,
          job: publicJob(job),
        })
      } catch (error) {
        await sceneTtsAuth.releaseSlot()
        const restoredScenes = [...job.scenes]
        restoredScenes[index] = {
          ...restoredScenes[index],
          status: previousSceneStatus,
          error: `${error.code || 'tts_failed'}: ${error.message}`,
        }
        job = await payload.update({
          collection: 'ai-video-jobs',
          id: jobDocId(job),
          overrideAccess: true,
          data: {
            scenes: normalizeScenesForPayloadUpdate(restoredScenes),
            lastError: `${error.code || 'tts_failed'}: ${error.message}`,
          },
        })
        return Response.json({
          ok: false,
          reason: error.code || 'tts_failed',
          message: `${error.code || 'tts_failed'}: ${error.message}`,
          job: publicJob(job),
        }, { status: error.status || 502 })
      }
    }

    if (body.action === 'render-scene') {
      const index = Number(body?.sceneIndex)
      if (!Number.isInteger(index) || index < 0 || index >= (job.scenes || []).length) {
        return Response.json({ ok: false, reason: 'invalid_scene' }, { status: 400 })
      }
      if (job.scenes[index]?.provider === 'sync-labs' && job.scenes[index]?.providerIdempotencyKey) {
        return Response.json({
          ok: false,
          reason: 'sync_job_immutable',
          message: 'This Sync Labs scene is immutable. Create a new job to use another provider or change its source media.',
          job: publicJob(job),
        }, { status: 409 })
      }
      assertGenerationActionAvailable(job, 'rendering a scene', ['script-ready', 'rendering', 'failed', 'lip-sync-failed'])
      if (job.scenes[index]?.status === 'rendering') {
        return Response.json({
          ok: false,
          reason: 'scene_render_in_progress',
          message: 'This scene is already rendering.',
          job: publicJob(job),
        }, { status: 409 })
      }
      const targetScene = job.scenes[index]
      const isFaceFreeScene = job.videoMode === 'face-free-scenes'
        || (job.videoMode === 'hybrid-face-scenes' && (targetScene?.sceneMode || 'face-free') !== 'avatar-lipsync')
      if (isFaceFreeScene && targetScene?.scriptApproved !== true) {
        return Response.json({
          ok: false,
          reason: 'scene_script_approval_required',
          message: 'Approve the scene script before rendering this face-free scene.',
          job: publicJob(job),
        }, { status: 409 })
      }
      if (isFaceFreeScene && targetScene?.audioApproved !== true) {
        return Response.json({
          ok: false,
          reason: 'scene_audio_approval_required',
          message: 'Approve the scene audio before rendering this face-free scene.',
          job: publicJob(job),
        }, { status: 409 })
      }
      if (!targetScene?.audioKey && job?.combinedAudioKey && Number(job?.combinedAudioDurationSec || 0) > 0) {
        return Response.json({
          ok: false,
          reason: 'combined_audio_per_scene_render_unsupported',
          message: 'This job uses a single combined narration audio file. Per-scene TTS rendering is blocked so separate scene audio is not generated.',
          job: publicJob(job),
        }, { status: 409 })
      }
      if (isFaceFreeScene && targetScene?.visualApproved !== true) {
        return Response.json({
          ok: false,
          reason: 'scene_visual_approval_required',
          message: 'Approve the scene image before rendering this face-free scene.',
          job: publicJob(job),
        }, { status: 409 })
      }
      const sceneTtsAuth = await authorizeAndReserveSceneTts(payload, job, index, user, body, env, syncServices)
      const renderingScenes = (job.scenes || []).map((scene, sceneIndex) => (
        sceneIndex === index ? { ...scene, status: 'rendering', error: '' } : scene
      ))
      const model = payload?.db?.collections?.['ai-video-jobs']
      if (model?.findOneAndUpdate) {
        const pathPrefix = `scenes.${index}`
        job = withNormalizedJobId(await model.findOneAndUpdate(
          {
            _id: job._id || job.id,
            status: { $in: ['script-ready', 'rendering', 'failed', 'lip-sync-failed'] },
            [`${pathPrefix}.status`]: job.scenes[index].status,
            [`${pathPrefix}.providerIdempotencyKey`]: { $in: [null, ''] },
          },
          {
            $set: {
              [`${pathPrefix}.status`]: 'rendering',
              [`${pathPrefix}.error`]: '',
              status: 'rendering',
              approved: false,
              approvedAt: null,
              approvedById: null,
              approvedOutputKey: null,
              lastError: '',
            },
          },
          { new: true, lean: true },
        ))
        if (!job) {
          return Response.json({
            ok: false,
            reason: 'scene_render_in_progress',
            message: 'Another request is already rendering this scene.',
          }, { status: 409 })
        }
      } else {
        job = await payload.update({
          collection: 'ai-video-jobs',
          id: jobDocId(job),
          overrideAccess: true,
          data: {
            scenes: renderingScenes,
            status: 'rendering',
            approved: false,
            approvedAt: null,
            approvedById: null,
            approvedOutputKey: null,
            lastError: '',
          },
        })
      }
      if (sceneTtsAuth.reusableSpeech) {
        const reused = {
          audioKey: sceneTtsAuth.reusableSpeech.audioKey,
          subtitleKey: sceneTtsAuth.reusableSpeech.subtitleKey,
          ttsCacheKey: sceneTtsAuth.reusableSpeech.ttsCacheKey,
          ttsTimingMode: sceneTtsAuth.reusableSpeech.ttsTimingMode,
        }
        const nextScenes = [...(job.scenes || [])]
        nextScenes[index] = { ...nextScenes[index], ...reused }
        job = await payload.update({
          collection: 'ai-video-jobs',
          id: jobDocId(job),
          overrideAccess: true,
          data: { scenes: normalizeScenesForPayloadUpdate(nextScenes) },
        })
      }
      let cachedSceneSpeech = null
      try {
        const rendered = await processScene(payload, job, index, env, {
          ...syncServices,
          cloudflareRequestId: String(body?.cloudflareRequestId || '').trim(),
          user,
          onSceneVisualReady: async (visualMeta) => {
            const nextScenes = [...job.scenes]
            nextScenes[index] = { ...nextScenes[index], ...visualMeta }
            job = await payload.update({
              collection: 'ai-video-jobs',
              id: jobDocId(job),
              overrideAccess: true,
              data: { scenes: normalizeScenesForPayloadUpdate(nextScenes) },
            })
          },
          onSceneAudioReady: async (speechMeta) => {
            cachedSceneSpeech = speechMeta
            const nextScenes = [...job.scenes]
            nextScenes[index] = { ...nextScenes[index], ...speechMeta }
            job = await payload.update({
              collection: 'ai-video-jobs',
              id: jobDocId(job),
              overrideAccess: true,
              data: { scenes: normalizeScenesForPayloadUpdate(nextScenes) },
            })
          },
        })
        const scenes = [...job.scenes]
        scenes[index] = { ...scenes[index], ...rendered, status: 'rendered', error: '' }
        job = await payload.update({
          collection: 'ai-video-jobs',
          id: jobDocId(job),
          overrideAccess: true,
          data: { scenes: normalizeScenesForPayloadUpdate(scenes), provider: rendered.provider, status: scenes.every((scene) => scene.status === 'rendered') ? 'preview-ready' : 'rendering' },
        })
        return Response.json({ ok: true, job: publicJob(job) })
      } catch (error) {
        if (!cachedSceneSpeech) {
          await sceneTtsAuth.releaseSlot()
        }
        const scenes = [...job.scenes]
        const isHybridAvatar = job.videoMode === 'hybrid-face-scenes' && job.scenes?.[index]?.sceneMode === 'avatar-lipsync'
        const failedProvider = (job.videoMode === 'full-face-lipsync' || isHybridAvatar)
          ? 'sadtalker'
          : job.videoMode === 'face-free-scenes' || job.videoMode === 'hybrid-face-scenes'
            ? 'face-free-renderer'
            : 'anime-renderer'
        scenes[index] = {
          ...scenes[index],
          ...(cachedSceneSpeech || {}),
          status: 'failed',
          provider: failedProvider,
          error: `${error.code || 'render_failed'}: ${error.message}`,
        }
        job = await payload.update({
          collection: 'ai-video-jobs',
          id: jobDocId(job),
          overrideAccess: true,
          data: {
            scenes: normalizeScenesForPayloadUpdate(scenes),
            provider: failedProvider,
            retryCount: Number(job.retryCount || 0) + 1,
            status: job.videoMode === 'full-face-lipsync' ? 'lip-sync-failed' : 'failed',
            lastError: `${error.code || 'render_failed'}: ${error.message}`,
          },
        })
        return Response.json({
          ok: false,
          reason: job.videoMode === 'full-face-lipsync' ? 'lip_sync_failed' : (error.code || 'render_failed'),
          message: `${error.code || 'render_failed'}: ${error.message}`,
          job: publicJob(job),
        }, { status: 502 })
      }
    }

    if (body.action === 'finalize') {
      const hasCombinedAudio = Boolean(job.combinedAudioKey && Number(job.combinedAudioDurationSec || 0) > 0)
      const allowedFinalizeStatuses = hasCombinedAudio
        ? ['script-ready', 'rendering', 'preview-ready', 'failed']
        : ['rendering', 'preview-ready', 'failed']
      assertGenerationActionAvailable(job, 'finalizing the preview', allowedFinalizeStatuses)
      if (job.outputKey) {
        return Response.json({ ok: false, reason: 'preview_already_finalized', message: 'This preview is already finalized. Create a separate job for a replacement.' }, { status: 409 })
      }
      if (!visualTimelineApprovalAllowsFinalization(job)) {
        return Response.json({
          ok: false,
          reason: 'visual_timeline_approval_required',
          message: 'Approve the exact supporting-image order and duration before final MP4 rendering.',
        }, { status: 409 })
      }
      const scenesList = Array.isArray(job.scenes) ? job.scenes : []
      const hasAllRenderedScenes = scenesList.length > 0 && scenesList.every((scene) => scene.status === 'rendered' && scene.videoKey)
      const singlePassCombinedRender = hasCombinedAudio && scenesList.length > 0 && !hasAllRenderedScenes
      if (!hasAllRenderedScenes && !singlePassCombinedRender) {
        return Response.json({ ok: false, reason: 'scenes_incomplete' }, { status: 409 })
      }
      if (singlePassCombinedRender) {
        if (scenesList.some((scene) => scene.scriptApproved !== true)) {
          return Response.json({
            ok: false,
            reason: 'scene_script_approval_required',
            message: 'Approve all scene scripts before single-pass rendering.',
          }, { status: 409 })
        }
        if (scenesList.some((scene) => scene.audioApproved !== true)) {
          return Response.json({
            ok: false,
            reason: 'scene_audio_approval_required',
            message: 'Approve the narration audio for all scenes before single-pass rendering.',
          }, { status: 409 })
        }
        if (scenesList.some((scene) => scene.visualApproved !== true || !scene.visualMedia)) {
          return Response.json({
            ok: false,
            reason: 'scene_visual_approval_required',
            message: 'Select and approve an image for every scene before single-pass rendering.',
          }, { status: 409 })
        }
      }
      const claimed = await claimJobTransition(payload, job, {
        status: { $ne: 'rendering' },
        outputKey: { $in: [null, ''] },
      }, { status: 'rendering', lastError: '' })
      if (!claimed) {
        return Response.json({ ok: false, reason: 'preview_finalization_in_progress', message: 'Another request is already finalizing this preview.' }, { status: 409 })
      }
      job = claimed
      const spec = videoSpec(job.videoFormat, job.durationSeconds)
      const r2Download = syncServices.downloadR2Object || downloadR2Object
      const mediaDownload = syncServices.downloadAvatarMedia || downloadAvatarMedia
      const probeDur = syncServices.probeMediaDuration || probeMediaDuration
      const runCombineScenes = syncServices.combineScenes || combineScenes
      const runRenderTimeline = syncServices.renderVisualTimelineVideo || renderVisualTimelineVideo
      const runReplaceAudio = syncServices.replaceVideoAudio || replaceVideoAudio
      const runUploadArtifact = syncServices.uploadVideoArtifact || uploadVideoArtifact
      const runCreateThumbnail = syncServices.createThumbnail || createThumbnail
      const runConcatAudio = syncServices.concatAudioFiles || concatAudioFiles
      let activeCombinedKey = hasCombinedAudio ? String(job.combinedAudioKey) : ''
      let activeCombinedDurationSec = hasCombinedAudio ? Number(job.combinedAudioDurationSec || 0) : 0
      let existingSubtitleKey = hasCombinedAudio ? String(job.subtitleKey || '').trim() : ''
      const executeFinalize = async () => {
      let finalized
      try {
      finalized = await withVideoWorkspace(async (directory) => {
        const output = path.join(directory, 'video.mp4')
        let fullAudioPath = path.join(directory, 'combined-narration.wav')
        if (hasCombinedAudio) {
          const mergedHook = await prependOpeningHookAudioIfNeeded({
            job,
            directory,
            r2Download,
            runConcatAudio,
            probeDur,
            runUploadArtifact,
            env,
          })
          if (mergedHook.prepended) {
            activeCombinedKey = mergedHook.key
            activeCombinedDurationSec = mergedHook.durationSec
            fullAudioPath = mergedHook.localPath
            existingSubtitleKey = ''
            job = await payload.update({
              collection: 'ai-video-jobs',
              id: job.id,
              overrideAccess: true,
              data: {
                combinedAudioKey: activeCombinedKey,
                combinedAudioDurationSec: activeCombinedDurationSec,
              },
            })
          } else {
            await r2Download(activeCombinedKey, fullAudioPath, env)
          }
        }
        const subtitle = path.join(directory, 'captions.hi.srt')
        if (existingSubtitleKey) {
          await r2Download(existingSubtitleKey, subtitle, env)
        } else {
          const subtitleRows = []
          const totalTargetSec = hasCombinedAudio
            ? Number(await probeDur(fullAudioPath) || job.combinedAudioDurationSec || job.durationSeconds || 0)
            : 0
          const rawTotalSec = scenesList.reduce((sum, sc) => sum + Number(sc.audioDurationSec || sc.estimatedDuration || 15), 0)
          let offset = 0
          for (const scene of scenesList) {
            const rawDur = Number(scene.audioDurationSec || scene.estimatedDuration || 15)
            const sceneDur = (hasCombinedAudio && totalTargetSec > 0 && rawTotalSec > 0)
              ? (rawDur / rawTotalSec) * totalTargetSec
              : rawDur
            const parts = String(scene.narration || '').split(/(?<=[।!?])\s+/).filter(Boolean)
            subtitleRows.push(...parts.map((part, sentenceIndex) => {
              const duration = Math.max(1800, Math.round(sceneDur * 1000 / Math.max(1, parts.length)))
              const start = offset + sentenceIndex * duration
              return { part, start, end: start + duration }
            }))
            offset += sceneDur * 1000
          }
          await writeFile(subtitle, buildSrt(subtitleRows))
        }

        const shouldBurnFinalCaptions = shouldBurnCaptionsForTargets(job)
        if (singlePassCombinedRender) {
          const sceneVisualPaths = []
          for (let sceneIndex = 0; sceneIndex < scenesList.length; sceneIndex += 1) {
            const scene = scenesList[sceneIndex]
            const mediaId = String(scene.visualMedia?.id || scene.visualMedia || '')
            const media = await payload.findByID({
              collection: 'public-media',
              id: mediaId,
              depth: 0,
              overrideAccess: true,
            })
            if (!media || !String(media.mimeType || '').startsWith('image/')) {
              throw Object.assign(new Error(`Selected image for scene ${sceneIndex + 1} is unavailable.`), {
                code: 'scene_visual_unavailable',
                status: 409,
              })
            }
            const extension = media.mimeType === 'image/png'
              ? 'png'
              : media.mimeType === 'image/webp'
                ? 'webp'
                : 'jpg'
            const localVisual = path.join(directory, `single-pass-scene-${sceneIndex + 1}.${extension}`)
            await mediaDownload(media, localVisual, env)
            sceneVisualPaths.push(localVisual)
          }
          const totalDuration = await probeDur(fullAudioPath)
          const rawDurations = scenesList.map((scene) => {
            const est = Number(scene.estimatedDuration || 0)
            return Number.isFinite(est) && est > 0 ? est : 1
          })
          const rawTotal = rawDurations.reduce((sum, d) => sum + d, 0)
          const visualSegments = rawDurations.map((d, idx) => ({
            visualPath: sceneVisualPaths[idx],
            durationSeconds: rawTotal > 0 ? (d / rawTotal) * totalDuration : (totalDuration / scenesList.length),
          }))
          await runRenderTimeline({
            visualSegments,
            audioSourcePath: fullAudioPath,
            subtitlePath: shouldBurnFinalCaptions ? subtitle : '',
            outputPath: output,
            spec,
          })
        } else {
          const localScenes = []
          for (let index = 0; index < scenesList.length; index += 1) {
            const local = path.join(directory, `scene-${index}.mp4`)
            await r2Download(scenesList[index].videoKey, local, env)
            localScenes.push(local)
          }
          await runCombineScenes(localScenes, output, spec)
          const finalAudioSourcePath = hasCombinedAudio ? fullAudioPath : output
          if ((job.visualTimeline || []).length) {
            const timelineVisuals = []
            for (let index = 0; index < job.visualTimeline.length; index += 1) {
              const item = job.visualTimeline[index]
              const mediaId = String(item.visualMedia?.id || item.visualMedia || '')
              const media = await payload.findByID({
                collection: 'public-media',
                id: mediaId,
                depth: 0,
                overrideAccess: true,
              })
              if (!media || !String(media.mimeType || '').startsWith('image/')) {
                throw Object.assign(new Error('A selected supporting visual is unavailable.'), {
                  code: 'visual_timeline_invalid',
                  status: 409,
                })
              }
              const localVisual = path.join(directory, `timeline-visual-${index}.img`)
              await mediaDownload(media, localVisual, env)
              timelineVisuals.push(localVisual)
            }
            const sceneSequences = []
            let hasSceneSequence = false
            for (let sceneIndex = 0; sceneIndex < scenesList.length; sceneIndex += 1) {
              const scene = scenesList[sceneIndex]
              const supportsSceneVisuals = job.videoMode === 'face-free-scenes'
                || (job.videoMode === 'hybrid-face-scenes' && scene.sceneMode !== 'avatar-lipsync')
              const assets = supportsSceneVisuals
                ? await selectedSceneVisualAssets(payload, scene)
                : []
              if (assets.length !== 3) {
                sceneSequences.push(null)
                continue
              }
              hasSceneSequence = true
              const paths = []
              for (let candidateIndex = 0; candidateIndex < assets.length; candidateIndex += 1) {
                const asset = assets[candidateIndex]
                const extension = asset.mimeType === 'image/png'
                  ? 'png'
                  : asset.mimeType === 'image/webp'
                    ? 'webp'
                    : 'jpg'
                const localVisual = path.join(directory, `timeline-scene-${sceneIndex}-candidate-${candidateIndex + 1}.${extension}`)
                await mediaDownload(asset, localVisual, env)
                paths.push(localVisual)
              }
              sceneSequences.push(paths)
            }
            if (hasSceneSequence) {
              const rawSceneDurations = await Promise.all(localScenes.map((scenePath) => probeDur(scenePath)))
              const totalDuration = await probeDur(finalAudioSourcePath)
              const rawTotal = rawSceneDurations.reduce((sum, d) => sum + d, 0)
              const sceneDurations = (hasCombinedAudio && rawTotal > 0)
                ? rawSceneDurations.map((d) => (d / rawTotal) * totalDuration)
                : rawSceneDurations
              const visualSegments = buildSceneAwareVisualSegments({
                totalDurationSeconds: totalDuration,
                globalVisualPaths: timelineVisuals,
                sceneDurations,
                sceneVisualSequences: sceneSequences,
              })
              await runRenderTimeline({
                visualSegments,
                audioSourcePath: finalAudioSourcePath,
                subtitlePath: shouldBurnFinalCaptions ? subtitle : '',
                outputPath: output,
                spec,
              })
            } else {
              await runRenderTimeline({
                visualPaths: timelineVisuals,
                audioSourcePath: finalAudioSourcePath,
                subtitlePath: shouldBurnFinalCaptions ? subtitle : '',
                outputPath: output,
                spec,
              })
            }
          } else if (hasCombinedAudio) {
            await runReplaceAudio(output, fullAudioPath, output)
          }
        }
        // Always apply the permanent contact footer (non-YouTube, mixed, and YouTube-only videos).
        // Preserve the existing optional top-right WhatsApp pill badge preference via includeBadge.
        const runApplyContactBranding = syncServices.applyContactBrandingOverlay || applyContactBrandingOverlay
        await runApplyContactBranding({
          inputPath: output,
          outputPath: output,
          spec,
          includeBadge: job.showContactBranding === true,
          includeFooter: true,
        })
        let finalOutroDurationSec = 0
        if (job.brandingCtaEnabled === true && (job.brandingOnScreenCtaEnabled === true || job.brandingOutroEnabled === true)) {
          let brandingPhotoBuffer = null
          const bPhotoId = normalizeRelationshipId(job.brandingPhoto)
          if (bPhotoId) {
            const bPhotoDoc = await loadBrandingPhotoDocument({
              payload,
              brandingPhoto: job.brandingPhoto,
              bPhotoId,
              jobId: job.id,
            })
            const photoPath = path.join(directory, 'branding-photo.bin')
            brandingPhotoBuffer = await resolveBrandingPhotoBuffer({
              bPhotoDoc,
              bPhotoId,
              jobId: job.id,
              outputPath: photoPath,
              env,
              services: syncServices,
            })
          }
          let brandingPhotoLandscapeBuffer = null
          const isLandscapeVideo = Number(spec?.width || 0) > Number(spec?.height || 0)
          const bLandscapeId = normalizeRelationshipId(job.brandingPhotoLandscape)
          if (isLandscapeVideo && bLandscapeId) {
            const bLandscapeDoc = await loadBrandingPhotoDocument({
              payload,
              brandingPhoto: job.brandingPhotoLandscape,
              bPhotoId: bLandscapeId,
              jobId: job.id,
            })
            const landscapePath = path.join(directory, 'branding-photo-landscape.bin')
            brandingPhotoLandscapeBuffer = await resolveBrandingPhotoBuffer({
              bPhotoDoc: bLandscapeDoc,
              bPhotoId: bLandscapeId,
              jobId: job.id,
              outputPath: landscapePath,
              env,
              services: syncServices,
            })
          }
          const runOutro = syncServices.appendBrandedOutroAndCta || appendBrandedOutroAndCta
          const mainDur = await (syncServices.probeMediaDuration || probeMediaDuration)(output).catch(() => Number(job.combinedAudioDurationSec || job.durationSeconds || 0))
          const outroResult = await runOutro({
            inputPath: output,
            outputPath: output,
            spec,
            mainDurationSec: Number(mainDur || 0),
            onScreenCtaEnabled: job.brandingOnScreenCtaEnabled === true,
            outroEnabled: job.brandingOutroEnabled === true,
            outroDurationSec: clampOutroDurationSeconds(job.brandingOutroDurationSec, 4),
            ctaText: String(job.brandingCtaText || DEFAULT_BRANDING_CTA_TEXT),
            publishTargets: Array.isArray(job.publishTargets) ? job.publishTargets : [],
            photoBuffer: brandingPhotoBuffer,
            landscapePhotoBuffer: brandingPhotoLandscapeBuffer,
          })
          finalOutroDurationSec = Number(outroResult?.outroDurationSec || 0)
        }
        const finalProbedDur = await (syncServices.probeMediaDuration || probeMediaDuration)(output).catch(() => 0)
        const uploadedVideo = await runUploadArtifact(output, 'video/mp4')
        const uploadedSubtitle = existingSubtitleKey
          ? { key: existingSubtitleKey }
          : await runUploadArtifact(subtitle, 'application/x-subrip')
        const thumbnail = path.join(directory, 'thumbnail.jpg')
        await runCreateThumbnail(output, thumbnail)
        const uploadedThumbnail = await runUploadArtifact(thumbnail, 'image/jpeg')
        return { uploadedVideo, uploadedSubtitle, uploadedThumbnail, finalProbedDur, finalOutroDurationSec }
      })
      } catch (err) {
        const stderrTail = String(err?.stderr || '').trim().slice(-1500)
        const baseMessage = `${err?.code || 'render_failed'}: ${err?.message || 'Final render failed.'}`
        const fullLastError = stderrTail ? `${baseMessage}\n${stderrTail}` : baseMessage
        console.error('[ai-video] finalize failed', {
          jobId: job.id,
          code: err?.code || 'render_failed',
          message: err?.message || 'Final render failed.',
          stderrTail,
        })
        job = await payload.update({
          collection: 'ai-video-jobs',
          id: job.id,
          overrideAccess: true,
          data: {
            status: 'failed',
            lastError: fullLastError.slice(0, 2000),
          },
        }).catch(() => job)
        return Response.json({
          ok: false,
          reason: err?.code || 'render_failed',
          message: fullLastError.slice(0, 2000),
          job: publicJob(job),
        }, { status: Number.isInteger(err?.status) && err.status >= 400 && err.status < 600 ? err.status : 502 })
      }
      const actualOutputDurationSec = finalized.finalProbedDur > 0
        ? Number(finalized.finalProbedDur.toFixed(2))
        : Number(job.outputDurationSec || 0)
      const durationCheck = checkOutroDurationImpact({
        mainDurationSec: actualOutputDurationSec,
        outroDurationSec: 0,
        outroEnabled: false,
        publishTargets: Array.isArray(job.publishTargets) ? job.publishTargets : [],
      })
      const durationOverrunWarnings = durationCheck.exceedingTargets.map(
        (item) => `${item.target}: final duration ${item.totalDurationSec}s exceeds ${item.limitSeconds}s limit by ${item.overBySeconds}s.`,
      )
      job = await payload.update({
        collection: 'ai-video-jobs',
        id: job.id,
        overrideAccess: true,
        data: {
          outputKey: finalized.uploadedVideo.key,
          outputUrl: finalized.uploadedVideo.url,
          ...(actualOutputDurationSec > 0 ? { outputDurationSec: actualOutputDurationSec } : {}),
          subtitleKey: finalized.uploadedSubtitle.key,
          thumbnailKey: finalized.uploadedThumbnail.key,
          thumbnailUrl: finalized.uploadedThumbnail.url,
          status: 'preview-ready',
          approved: false,
          approvedAt: null,
          approvedById: null,
          approvedOutputKey: null,
          lastError: '',
        },
      })
      return Response.json({
        ok: true,
        job: publicJob(job),
        outputDurationSec: actualOutputDurationSec,
        durationOverrunWarnings,
      })
      }
      const isLongVideo = job.videoFormat === 'long' || Number(job.durationSeconds || 0) > 180
      const longVideoWarning = isLongVideo
        ? 'Note: Vercel background execution is limited to 300 seconds. Long videos may require a durable background worker if rendering exceeds 5 minutes.'
        : ''
      if (typeof syncServices.scheduleBackground === 'function') {
        try {
          syncServices.scheduleBackground(async () => {
            try {
              await executeFinalize()
            } catch (bgErr) {
              const stderrTail = String(bgErr?.stderr || '').trim().slice(-1500)
              const baseMessage = `${bgErr?.code || 'render_failed'}: ${bgErr?.message || 'Background final render failed.'}`
              const fullLastError = stderrTail ? `${baseMessage}\n${stderrTail}` : baseMessage
              console.error('[ai-video] background finalize failed', {
                jobId: job.id,
                code: bgErr?.code || 'render_failed',
                message: bgErr?.message || 'Background final render failed.',
              })
              await payload.update({
                collection: 'ai-video-jobs',
                id: job.id,
                overrideAccess: true,
                data: {
                  status: 'failed',
                  lastError: fullLastError.slice(0, 2000),
                },
              }).catch(() => {})
            }
          })
        } catch (scheduleErr) {
          const scheduleMsg = `after_schedule_failed: ${String(scheduleErr?.message || 'Could not schedule background finalization.')}`.slice(0, 2000)
          console.error('[ai-video] finalize after() schedule failed', { jobId: job.id, message: scheduleMsg })
          job = await payload.update({
            collection: 'ai-video-jobs',
            id: job.id,
            overrideAccess: true,
            data: {
              status: 'failed',
              lastError: scheduleMsg,
            },
          }).catch(() => job)
          return Response.json({
            ok: false,
            reason: 'after_schedule_failed',
            message: scheduleMsg,
            job: publicJob(job),
          }, { status: 500 })
        }
        return Response.json({
          ok: true,
          accepted: true,
          status: 'rendering',
          job: publicJob(job),
          ...(longVideoWarning ? { longVideoWarning } : {}),
        }, { status: 202 })
      }
      return executeFinalize()
    }

    if (body.action === 'approve') {
      if (job.status !== 'preview-ready' || !job.outputUrl || !job.outputKey) {
        return Response.json({ ok: false, reason: 'preview_required' }, { status: 409 })
      }
      if (!visualTimelineApprovalAllowsFinalization(job)) {
        return Response.json({
          ok: false,
          reason: 'visual_timeline_approval_required',
          message: 'Approve the exact supporting-image order and duration before approving the final preview.',
        }, { status: 409 })
      }
      job = await payload.update({
        collection: 'ai-video-jobs',
        id: job.id,
        overrideAccess: true,
        data: {
          approved: true,
          approvedAt: new Date().toISOString(),
          approvedById: String(user.id),
          approvedOutputKey: job.outputKey,
          status: 'approved',
        },
      })
      return Response.json({ ok: true, job: publicJob(job) })
    }

    if (body.action === 'publish-to-blog') {
      const published = await publishVideoOnPost(payload, job, user)
      job = await payload.update({
        collection: 'ai-video-jobs',
        id: job.id,
        overrideAccess: true,
        data: {
          sitePublishedAt: published.video.publishedAt,
          sitePublishedPostId: String(published.post.id || published.post._id),
          sitePublishedVideoId: String(published.video.videoId),
          sitePublishedById: String(user.id),
          videoAsset: published.asset.id,
          lastError: '',
        },
      })
      return Response.json({ ok: true, job: publicJob(job), video: published.video })
    }

    if (body.action === 'apply-primary-thumbnail-to-post') {
      if (job.primaryThumbnailApproved !== true || (!job.primaryThumbnail?.id && !job.primaryThumbnail)) {
        return Response.json({ ok: false, reason: 'primary_thumbnail_approval_required' }, { status: 409 })
      }
      const postId = String(body?.postId || job.post?.id || job.post || '').trim()
      const boundPostId = String(job.post?.id || job.post || job.independentVideoPost?.id || job.independentVideoPost || '').trim()
      if (boundPostId && postId !== boundPostId) {
        return Response.json({ ok: false, reason: 'post_mismatch' }, { status: 409 })
      }
      if (!/^[a-f0-9]{24}$/i.test(postId)) {
        return Response.json({ ok: false, reason: 'invalid_post' }, { status: 400 })
      }
      if (body?.confirmed !== true) {
        return Response.json({ ok: false, reason: 'thumbnail_overwrite_confirmation_required' }, { status: 409 })
      }
      const post = await payload.findByID({ collection: 'posts', id: postId, depth: 0, overrideAccess: true })
      if (!post) return Response.json({ ok: false, reason: 'post_not_found' }, { status: 404 })
      const primaryId = String(job.primaryThumbnail?.id || job.primaryThumbnail)
      const updatedPost = await payload.update({
        collection: 'posts',
        id: postId,
        overrideAccess: true,
        data: {
          featuredImage: primaryId,
          seo: {
            ...(post.seo || {}),
            openGraphImage: primaryId,
          },
        },
      })
      return Response.json({
        ok: true,
        job: publicJob(job),
        post: {
          id: String(updatedPost.id || updatedPost._id),
          featuredImage: primaryId,
          openGraphImage: primaryId,
        },
      })
    }

    if (body.action === 'set-youtube-url') {
      if (!isCurrentVideoApproved(job)) {
        return Response.json({ ok: false, reason: 'approval_required' }, { status: 409 })
      }
      if (job.youtubeVideoId || job.youtubeUrl) {
        return Response.json({ ok: false, reason: 'youtube_video_already_set' }, { status: 409 })
      }
      const videoUrl = String(body?.youtubeUrl || '').trim()
      const videoId = parseYouTubeVideoId(videoUrl)
      if (!/^[A-Za-z0-9_-]{11}$/.test(videoId)) {
        return Response.json({ ok: false, reason: 'invalid_youtube_url' }, { status: 400 })
      }
      job = await payload.update({
        collection: 'ai-video-jobs',
        id: job.id,
        overrideAccess: true,
        data: {
          youtubeVideoId: videoId,
          youtubeUrl: `https://youtu.be/${videoId}`,
          uploadedAt: new Date().toISOString(),
          lastError: '',
        },
      })
      return Response.json({ ok: true, job: publicJob(job) })
    }

    if (body.action === 'save-video-to-library') {
      const asset = await ensureVideoAsset(payload, job, user)
      job = await payload.update({
        collection: 'ai-video-jobs',
        id: job.id,
        overrideAccess: true,
        data: { videoAsset: asset.id },
      })
      return Response.json({ ok: true, job: publicJob(job), asset })
    }

    if (body.action === 'create-video-post') {
      const asset = await ensureVideoAsset(payload, job, user)
      const post = await createIndependentVideoPost(payload, job, asset, user)
      const latestAsset = await payload.update({
        collection: 'video-assets',
        id: asset.id,
        overrideAccess: true,
        data: { independentPost: post.id },
      })
      job = await payload.update({
        collection: 'ai-video-jobs',
        id: job.id,
        overrideAccess: true,
        data: { videoAsset: latestAsset.id, independentVideoPost: post.id },
      })
      return Response.json({
        ok: true,
        job: publicJob(job),
        asset: latestAsset,
        post: { id: String(post.id), slug: post.slug, title: post.title, status: post.status },
      }, { status: post.status === 'draft' ? 201 : 200 })
    }

    if (body.action === 'upload') {
      if (job.youtubeVideoId) return Response.json({ ok: false, reason: 'already_uploaded' }, { status: 409 })
      if (!isCurrentVideoApproved(job) || !job.outputUrl) return Response.json({ ok: false, reason: 'approval_required' }, { status: 409 })
      if ((job.primaryThumbnailCandidates || []).length && job.primaryThumbnailApproved !== true) {
        return Response.json({ ok: false, reason: 'primary_thumbnail_approval_required' }, { status: 409 })
      }
      if (job.status === 'uploading') return Response.json({ ok: false, reason: 'youtube_upload_in_progress', message: 'This video upload is already in progress.' }, { status: 409 })
      const requestedPrivacyStatus = normalizeYouTubePrivacyStatus(
        body?.privacyStatus ?? job.youtubePrivacyStatus,
        normalizeYouTubePrivacyStatus(env.YOUTUBE_DEFAULT_PRIVACY, 'public'),
      )
      const requestedMadeForKids = body?.madeForKids !== undefined
        ? Boolean(body.madeForKids)
        : (typeof job.youtubeMadeForKids === 'boolean' ? job.youtubeMadeForKids : false)
      const requestedAlteredContent = body?.alteredContent !== undefined
        ? Boolean(body.alteredContent)
        : (typeof job.youtubeAlteredContent === 'boolean' ? job.youtubeAlteredContent : inferRequiresSyntheticMediaDisclosure(job))
      const requestedPlaylistId = String(body?.playlistId !== undefined ? body.playlistId : (job.youtubePlaylistId || '')).trim().slice(0, 120)
      const requestedPlaylistTitle = String(body?.playlistTitle !== undefined ? body.playlistTitle : (job.youtubePlaylistTitle || '')).trim().slice(0, 180)
      const claimed = await claimJobTransition(payload, job, {
        status: { $ne: 'uploading' },
        approved: true,
        outputKey: String(job.outputKey),
        approvedOutputKey: String(job.outputKey),
        youtubeVideoId: { $in: [null, ''] },
      }, {
        status: 'uploading',
        lastError: '',
        youtubePrivacyStatus: requestedPrivacyStatus,
        youtubeMadeForKids: requestedMadeForKids,
        youtubeAlteredContent: requestedAlteredContent,
        youtubePlaylistId: requestedPlaylistId,
        youtubePlaylistTitle: requestedPlaylistTitle,
      })
      if (!claimed) {
        return Response.json({
          ok: false,
          reason: 'youtube_upload_in_progress',
          message: 'This approved video is already being uploaded.',
        }, { status: 409 })
      }
      try {
        const connection = await findYouTubeConnection(payload, user.id)
        const connectionStatus = publicYouTubeStatus(connection, env)
        let refreshToken = env.YOUTUBE_REFRESH_TOKEN || env.GOOGLE_REFRESH_TOKEN
        if (connection && !connectionStatus.verified) {
          throw Object.assign(new Error(`Reconnect and verify ${connectionStatus.expectedHandle} before uploading.`), {
            code: 'youtube_channel_unverified',
          })
        }
        if (connection?.status === 'connected') refreshToken = decryptYouTubeToken(connection, env)
        const runUploadToYouTube = syncServices.uploadToYouTube || uploadToYouTube
        const runDownload = syncServices.downloadR2Object || downloadR2Object
        const uploaded = await withVideoWorkspace(async (directory) => {
          const file = path.join(directory, 'video.mp4')
          if (!job.outputKey) throw Object.assign(new Error('Final video object is unavailable.'), { code: 'media_download_failed' })
          await runDownload(job.outputKey, file, env)
          let subtitleContent = ''
          if (job.subtitleKey) {
            try {
              const srtPath = path.join(directory, 'captions.hi.srt')
              await runDownload(job.subtitleKey, srtPath, env)
              subtitleContent = await readFile(srtPath, 'utf8')
            } catch {
              subtitleContent = ''
            }
          }
          if (!String(subtitleContent || '').trim()) {
            subtitleContent = buildTimedHindiSrtFromJob(job)
          }
          let thumbnailUploadPath = ''
          if (job.primaryThumbnailApproved && (job.primaryThumbnail?.id || job.primaryThumbnail)) {
            const primaryId = String(job.primaryThumbnail?.id || job.primaryThumbnail)
            const primary = typeof job.primaryThumbnail === 'object'
              ? job.primaryThumbnail
              : await payload.findByID({ collection: 'public-media', id: primaryId, depth: 0, overrideAccess: true })
            if (primary) {
              thumbnailUploadPath = path.join(directory, 'primary-thumbnail.jpg')
              await downloadAvatarMedia(primary, thumbnailUploadPath, env, syncServices)
            }
          }
          const linkedPostId = normalizeRelationshipId(job.post)
          const linkedPost = linkedPostId
            ? await payload.findByID({ collection: 'posts', id: linkedPostId, depth: 0, overrideAccess: true }).catch(() => null)
            : null
          return runUploadToYouTube({
            ...job,
            youtubePrivacyStatus: requestedPrivacyStatus,
            youtubeMadeForKids: requestedMadeForKids,
            youtubeAlteredContent: requestedAlteredContent,
            youtubePlaylistId: requestedPlaylistId,
            youtubePlaylistTitle: requestedPlaylistTitle,
            subtitleContent,
            linkedPost,
            thumbnailUploadPath,
            onUploadSession: async (uploadSessionUri) => {
              await payload.update({
                collection: 'ai-video-jobs',
                id: job.id,
                overrideAccess: true,
                data: { uploadSessionUri },
              })
            },
          }, file, { ...env, YOUTUBE_REFRESH_TOKEN: refreshToken || '' })
        })
        const partialWarnings = [
          uploaded.captionError ? `Captions: ${uploaded.captionError}` : '',
          uploaded.playlistError ? `Playlist: ${uploaded.playlistError}` : '',
        ].filter(Boolean)
        job = await payload.update({
          collection: 'ai-video-jobs',
          id: job.id,
          overrideAccess: true,
          data: {
            status: 'published',
            youtubeVideoId: uploaded.videoId,
            youtubeUrl: uploaded.url,
            youtubePrivacyStatus: requestedPrivacyStatus,
            youtubePrivacyVerified: String(uploaded.privacyStatusVerified || ''),
            youtubeCaptionStatus: String(uploaded.captionStatus || 'skipped'),
            youtubePlaylistStatus: String(uploaded.playlistStatus || 'skipped'),
            uploadedAt: new Date().toISOString(),
            lastError: partialWarnings.join(' | '),
          },
        })
        let blogSync = { synced: false, skipped: true, reason: 'not_attempted' }
        try {
          blogSync = await syncYouTubeVideoToPost(payload, job, user)
        } catch (syncError) {
          blogSync = { synced: false, skipped: false, reason: String(syncError?.code || 'blog_sync_failed'), message: String(syncError?.message || 'Could not sync YouTube embed to blog post.') }
        }
        return Response.json({
          ok: true,
          job: publicJob(job),
          blogSync,
          uploadSummary: {
            videoId: uploaded.videoId,
            url: uploaded.url,
            studioEditUrl: uploaded.studioEditUrl || `https://studio.youtube.com/video/${uploaded.videoId}/edit`,
            privacyStatusRequested: uploaded.privacyStatusRequested || requestedPrivacyStatus,
            privacyStatusVerified: uploaded.privacyStatusVerified || '',
            captionStatus: uploaded.captionStatus || 'skipped',
            captionError: uploaded.captionError || '',
            playlistStatus: uploaded.playlistStatus || 'skipped',
            playlistError: uploaded.playlistError || '',
            blogSyncStatus: blogSync.synced ? 'synced' : (blogSync.reason || 'skipped'),
            relatedVideoNote: 'YouTube Data API v3 does not support setting Shorts Related Video. Open YouTube Studio → Details → Related video to attach it manually.',
          },
        })
      } catch (error) {
        if (error.code === 'youtube_thumbnail_failed' && error.videoId) {
          job = await payload.update({
            collection: 'ai-video-jobs',
            id: job.id,
            overrideAccess: true,
            data: {
              status: 'published',
              youtubeVideoId: String(error.videoId),
              youtubeUrl: String(error.url),
              youtubePrivacyVerified: String(error.privacyStatusVerified || ''),
              youtubeCaptionStatus: String(error.captionStatus || 'skipped'),
              youtubePlaylistStatus: String(error.playlistStatus || 'skipped'),
              uploadedAt: new Date().toISOString(),
              lastError: `${error.code}: ${error.message}`,
            },
          })
          try {
            await syncYouTubeVideoToPost(payload, job, user)
          } catch {}
          return Response.json({
            ok: false,
            videoUploaded: true,
            reason: error.code,
            message: error.message,
            job: publicJob(job),
          }, { status: 502 })
        }
        job = await payload.update({
          collection: 'ai-video-jobs',
          id: job.id,
          overrideAccess: true,
          data: {
            status: 'approved',
            lastError: `${error.code || 'youtube_upload_failed'}: ${error.message}`,
          },
        })
        return Response.json({
          ok: false,
          reason: error.code || 'youtube_upload_failed',
          message: error.message,
          job: publicJob(job),
        }, { status: error.code === 'youtube_not_configured' ? 503 : 502 })
      }
    }

    if (body.action === 'facebook-publish') {
      if (!isCurrentVideoApproved(job) || !job.outputUrl) {
        return Response.json({ ok: false, reason: 'approval_required', message: 'Approve the current video before publishing to Facebook Page.' }, { status: 409 })
      }
      if (resolveStoredXDurationSeconds(job) > 1200) {
        return Response.json({
          ok: false,
          reason: 'facebook_duration_exceeded',
          message: 'Facebook Page multipart/URL video publishing supports durations up to 20 minutes (1200 seconds).',
        }, { status: 409 })
      }
      if (job.facebookVideoId) {
        return Response.json({ ok: false, reason: 'facebook_already_published', message: 'This video has already been published to Facebook Page.' }, { status: 409 })
      }
      if (job.facebookPublishStatus === 'publishing') {
        return Response.json({ ok: false, reason: 'facebook_publish_in_progress', message: 'A Facebook Page publish is already in progress for this video.' }, { status: 409 })
      }
      if (job.facebookPublishStatus === 'uncertain') {
        return Response.json({ ok: false, reason: 'facebook_publish_uncertain', message: 'A previous Facebook Page publish had an uncertain outcome. Check your Facebook Page before retrying.' }, { status: 409 })
      }
      const connection = await findFacebookConnection(payload, user.id)
      const connectionStatus = publicFacebookStatus(connection, env)
      if (!connection || !connectionStatus.connected || !connectionStatus.verified) {
        return Response.json({
          ok: false,
          reason: 'facebook_not_connected',
          message: 'Connect and verify your Facebook Page before publishing.',
        }, { status: 409 })
      }
      let pageAccessToken = ''
      try {
        pageAccessToken = decryptFacebookToken({
          ciphertext: connection.pageTokenCiphertext,
          iv: connection.pageTokenIv,
          tag: connection.pageTokenTag,
        }, env)
      } catch {
        return Response.json({
          ok: false,
          reason: 'facebook_token_decrypt_failed',
          message: 'Could not read the stored Facebook Page token. Reconnect your Facebook Page and try again.',
        }, { status: 409 })
      }
      const claimed = await claimJobTransition(payload, job, {
        approved: true,
        outputKey: String(job.outputKey),
        approvedOutputKey: String(job.outputKey),
        facebookVideoId: { $in: [null, ''] },
        facebookPublishStatus: { $nin: ['publishing', 'uncertain'] },
      }, {
        facebookPublishStatus: 'publishing',
        facebookLastError: '',
      })
      if (!claimed) {
        return Response.json({
          ok: false,
          reason: 'facebook_publish_in_progress',
          message: 'This approved video is already being published to Facebook Page.',
        }, { status: 409 })
      }
      try {
        const linkedPostId = normalizeRelationshipId(job.post)
        const linkedPost = linkedPostId
          ? await payload.findByID({ collection: 'posts', id: linkedPostId, depth: 0, overrideAccess: true }).catch(() => null)
          : null
        const description = buildFacebookVideoDescription(job, linkedPost)
        let thumbnailBuffer = null
        let thumbnailMimeType = 'image/jpeg'
        if (job.primaryThumbnailApproved && (job.primaryThumbnail?.id || job.primaryThumbnail)) {
          const primaryId = String(job.primaryThumbnail?.id || job.primaryThumbnail)
          const primary = typeof job.primaryThumbnail === 'object'
            ? job.primaryThumbnail
            : await payload.findByID({ collection: 'public-media', id: primaryId, depth: 0, overrideAccess: true }).catch(() => null)
          if (primary?.url) {
            try {
              await withVideoWorkspace(async (directory) => {
                const thumbPath = path.join(directory, 'facebook-thumbnail.jpg')
                await downloadAvatarMedia(primary, thumbPath, env, syncServices)
                thumbnailBuffer = await readFile(thumbPath)
                thumbnailMimeType = String(primary.mimeType || 'image/jpeg')
              })
            } catch {
              thumbnailBuffer = null
            }
          }
        }
        const runPublishToFacebook = syncServices.publishVideoToFacebookPage || publishVideoToFacebookPage
        const published = await runPublishToFacebook({
          pageId: connection.pageId,
          pageAccessToken,
          videoUrl: String(job.outputUrl),
          title: String(job.title || '').trim(),
          description,
          thumbnailBuffer,
          thumbnailMimeType,
          env,
        })
        job = await payload.update({
          collection: 'ai-video-jobs',
          id: job.id,
          overrideAccess: true,
          data: {
            facebookVideoId: published.videoId,
            facebookPostUrl: published.postUrl,
            facebookPublishStatus: 'published',
            facebookPublishedAt: new Date().toISOString(),
            facebookLastError: published.thumbnailWarning || '',
          },
        })
        return Response.json({
          ok: true,
          job: publicJob(job),
          facebook: {
            videoId: published.videoId,
            postUrl: published.postUrl,
            thumbnailStatus: published.thumbnailStatus,
            thumbnailWarning: published.thumbnailWarning || '',
          },
        })
      } catch (publishError) {
        const safeCode = String(publishError?.code || 'facebook_publish_failed')
        const safeMessage = String(publishError?.message || 'Facebook Page publish failed.')
          .split(pageAccessToken).join('[redacted]')
          .slice(0, 500)
        job = await payload.update({
          collection: 'ai-video-jobs',
          id: job.id,
          overrideAccess: true,
          data: {
            facebookPublishStatus: publishError?.uncertain ? 'uncertain' : 'failed',
            facebookLastError: safeMessage,
          },
        })
        const status = safeCode === 'facebook_token_expired' || publishError?.uncertain ? 409 : 502
        return Response.json({
          ok: false,
          reason: safeCode,
          uncertain: Boolean(publishError?.uncertain),
          message: safeMessage,
          job: publicJob(job),
        }, { status })
      }
    }

    if (body.action === 'instagram-publish') {
      if (!isCurrentVideoApproved(job) || !job.outputUrl) {
        return Response.json({
          ok: false,
          reason: 'approval_required',
          message: 'Approve the current video before publishing to Instagram Reels.',
        }, { status: 409 })
      }
      if (resolveStoredXDurationSeconds(job) > 900) {
        return Response.json({
          ok: false,
          reason: 'instagram_duration_exceeded',
          message: 'Instagram Reels supports durations up to 15 minutes (900 seconds).',
        }, { status: 409 })
      }
      if (job.instagramMediaId) {
        return Response.json({
          ok: false,
          reason: 'instagram_already_published',
          message: 'This Short has already been published to Instagram Reels.',
        }, { status: 409 })
      }
      if (job.instagramPublishStatus === 'publishing') {
        return Response.json({
          ok: false,
          reason: 'instagram_publish_in_progress',
          message: 'An Instagram Reels publish is already in progress for this Short.',
        }, { status: 409 })
      }
      if (job.instagramPublishStatus === 'uncertain') {
        return Response.json({
          ok: false,
          reason: 'instagram_publish_uncertain',
          message: 'A previous Instagram Reels publish had an uncertain outcome. Check your Instagram account before retrying.',
        }, { status: 409 })
      }
      const connection = await findFacebookConnection(payload, user.id)
      const connectionStatus = publicFacebookStatus(connection, env)
      if (!connection || !connectionStatus.instagramConnected || !connectionStatus.instagramAccountId) {
        return Response.json({
          ok: false,
          reason: 'instagram_not_connected',
          message: 'Link an Instagram Professional account and reconnect Facebook Page with Instagram permissions before publishing.',
        }, { status: 409 })
      }
      let pageAccessToken = ''
      try {
        pageAccessToken = decryptFacebookToken({
          ciphertext: connection.pageTokenCiphertext,
          iv: connection.pageTokenIv,
          tag: connection.pageTokenTag,
        }, env)
      } catch {
        return Response.json({
          ok: false,
          reason: 'facebook_token_decrypt_failed',
          message: 'Could not read the stored Meta access token. Reconnect your Facebook Page and try again.',
        }, { status: 409 })
      }
      const claimed = await claimJobTransition(payload, job, {
        videoFormat: 'short',
        approved: true,
        outputKey: String(job.outputKey),
        approvedOutputKey: String(job.outputKey),
        instagramMediaId: { $in: [null, ''] },
        instagramPublishStatus: { $nin: ['publishing', 'uncertain'] },
      }, {
        instagramPublishStatus: 'publishing',
        instagramLastError: '',
      })
      if (!claimed) {
        return Response.json({
          ok: false,
          reason: 'instagram_publish_in_progress',
          message: 'This approved Short is already being published to Instagram Reels.',
        }, { status: 409 })
      }
      try {
        const linkedPostId = normalizeRelationshipId(job.post)
        const linkedPost = linkedPostId
          ? await payload.findByID({ collection: 'posts', id: linkedPostId, depth: 0, overrideAccess: true }).catch(() => null)
          : null
        const caption = buildInstagramReelCaption(job, linkedPost)
        let coverUrl = ''
        let coverPrepWarning = ''
        if (job.primaryThumbnailApproved === true && (job.primaryThumbnail?.id || job.primaryThumbnail)) {
          const primary = await approvedPrimaryThumbnailMedia(payload, job).catch(() => null)
          const candidateCover = publicSceneVisualUrl(primary)
          if (candidateCover && /^https:\/\//i.test(candidateCover)) {
            coverUrl = candidateCover
          } else if (candidateCover) {
            coverPrepWarning = 'Approved primary thumbnail URL is not HTTPS; publishing Reel without custom cover.'
          }
        }
        const runPublishToInstagram = syncServices.publishReelToInstagram || publishReelToInstagram
        const published = await runPublishToInstagram({
          igUserId: connectionStatus.instagramAccountId,
          pageAccessToken,
          videoUrl: String(job.outputUrl),
          coverUrl,
          caption,
          env,
          onContainerCreated: async (containerId) => {
            await payload.update({
              collection: 'ai-video-jobs',
              id: job.id,
              overrideAccess: true,
              data: { instagramContainerId: String(containerId) },
            })
          },
        })
        const instagramThumbWarning = String(published.thumbnailWarning || coverPrepWarning || '')
        const instagramThumbStatus = published.thumbnailStatus && published.thumbnailStatus !== 'skipped'
          ? published.thumbnailStatus
          : (coverPrepWarning ? 'failed' : 'skipped')
        job = await payload.update({
          collection: 'ai-video-jobs',
          id: job.id,
          overrideAccess: true,
          data: {
            instagramMediaId: published.mediaId,
            instagramContainerId: published.containerId || '',
            instagramPermalink: published.permalink || '',
            instagramPublishStatus: 'published',
            instagramPublishedAt: new Date().toISOString(),
            instagramLastError: instagramThumbWarning,
          },
        })
        return Response.json({
          ok: true,
          job: publicJob(job),
          instagram: {
            mediaId: published.mediaId,
            containerId: published.containerId,
            permalink: published.permalink || '',
            thumbnailStatus: instagramThumbStatus,
            thumbnailWarning: instagramThumbWarning,
          },
        })
      } catch (publishError) {
        const safeCode = String(publishError?.code || 'instagram_publish_failed')
        const safeMessage = String(publishError?.message || 'Instagram Reels publish failed.')
          .split(pageAccessToken).join('[redacted]')
          .slice(0, 500)
        const updateData = {
          instagramPublishStatus: publishError?.uncertain ? 'uncertain' : 'failed',
          instagramLastError: safeMessage,
        }
        if (publishError?.containerId) {
          updateData.instagramContainerId = String(publishError.containerId)
        }
        job = await payload.update({
          collection: 'ai-video-jobs',
          id: job.id,
          overrideAccess: true,
          data: updateData,
        })
        const status = safeCode === 'instagram_token_expired' || publishError?.uncertain ? 409 : 502
        return Response.json({
          ok: false,
          reason: safeCode,
          uncertain: Boolean(publishError?.uncertain),
          message: safeMessage,
          job: publicJob(job),
        }, { status })
      }
    }

    if (body.action === 'pinterest-publish') {
      const pinterestStartedAt = Date.now()
      const pinterestDeadlineMs = pinterestStartedAt + PINTEREST_PUBLISH_BUDGET_MS
      const requestedBoardId = String(body?.boardId || '').trim().slice(0, 100)
      if (!requestedBoardId) {
        return Response.json({
          ok: false,
          reason: 'pinterest_board_required',
          message: 'Select a target Pinterest board before publishing.',
        }, { status: 400 })
      }
      if (!isCurrentVideoApproved(job) || !job.outputUrl || !job.outputKey) {
        return Response.json({
          ok: false,
          reason: 'approval_required',
          message: 'Approve the current video before publishing to Pinterest.',
        }, { status: 409 })
      }
      if (resolveStoredXDurationSeconds(job) > 900) {
        return Response.json({
          ok: false,
          reason: 'pinterest_duration_exceeded',
          message: 'Pinterest Video Pins support durations up to 15 minutes (900 seconds).',
        }, { status: 409 })
      }
      if (job.pinterestPinId) {
        return Response.json({
          ok: false,
          reason: 'pinterest_already_published',
          message: 'This video has already been published to Pinterest.',
        }, { status: 409 })
      }
      if (job.pinterestPublishStatus === 'publishing') {
        return Response.json({
          ok: false,
          reason: 'pinterest_publish_in_progress',
          message: 'A Pinterest Video Pin publish is already in progress for this video.',
        }, { status: 409 })
      }
      if (job.pinterestPublishStatus === 'uncertain') {
        return Response.json({
          ok: false,
          reason: 'pinterest_publish_uncertain',
          uncertain: true,
          message: 'A previous Pinterest publish outcome is uncertain. Check your Pinterest board before retrying.',
        }, { status: 409 })
      }
      const connection = await findPinterestConnection(payload, user.id)
      const connectionStatus = publicPinterestStatus(connection, env)
      if (!connection || !connectionStatus.connected || !connectionStatus.verified) {
        return Response.json({
          ok: false,
          reason: 'pinterest_not_connected',
          message: 'Connect and verify your Pinterest Business account before publishing.',
        }, { status: 409 })
      }
      let accessToken = ''
      try {
        const runGetValidToken = syncServices.getValidPinterestAccessToken || getValidPinterestAccessToken
        accessToken = await runGetValidToken(payload, connection, { env })
      } catch (tokenError) {
        return Response.json({
          ok: false,
          reason: String(tokenError?.code || 'pinterest_token_refresh_failed'),
          message: 'Could not obtain a valid Pinterest access token. Reconnect your Pinterest account and try again.',
        }, { status: 409 })
      }
      const claimed = await claimJobTransition(payload, job, {
        approved: true,
        outputKey: String(job.outputKey),
        approvedOutputKey: String(job.outputKey),
        pinterestPinId: { $in: [null, ''] },
        pinterestPublishStatus: { $nin: ['publishing', 'uncertain'] },
      }, {
        pinterestPublishStatus: 'publishing',
        pinterestBoardId: requestedBoardId,
        pinterestLastError: '',
      })
      if (!claimed) {
        return Response.json({
          ok: false,
          reason: 'pinterest_publish_in_progress',
          message: 'This approved video is already being published to Pinterest.',
        }, { status: 409 })
      }
      try {
        const linkedPostId = normalizeRelationshipId(job.post)
        const linkedPost = linkedPostId
          ? await payload.findByID({ collection: 'posts', id: linkedPostId, depth: 0, overrideAccess: true }).catch(() => null)
          : null
        const description = buildPinterestPinDescription(job, linkedPost)
        const slug = String(linkedPost?.slug || '').trim()
        const destinationLink = slug ? `https://aheadterra.com/blog/${slug}` : 'https://aheadterra.com'
        let coverImageUrl = ''
        let pinterestThumbPrepWarning = ''
        if (job.primaryThumbnailApproved === true && (job.primaryThumbnail?.id || job.primaryThumbnail)) {
          const primary = await approvedPrimaryThumbnailMedia(payload, job).catch(() => null)
          const candidateCover = publicSceneVisualUrl(primary)
          if (candidateCover && /^https:\/\//i.test(candidateCover)) {
            coverImageUrl = candidateCover
          } else if (candidateCover) {
            pinterestThumbPrepWarning = 'Approved primary thumbnail URL is not HTTPS; publishing Video Pin without custom cover.'
          }
        }
        const runDownload = syncServices.downloadR2Object || downloadR2Object
        const runPublishToPinterest = syncServices.publishVideoPinToPinterest || publishVideoPinToPinterest

        const published = await withVideoWorkspace(async (directory) => {
          const videoPath = path.join(directory, 'pinterest-video.mp4')
          await runDownload(job.outputKey, videoPath, env)
          const videoBuffer = await readFile(videoPath)
          if (Date.now() >= pinterestDeadlineMs) {
            throw Object.assign(
              new Error('Pinterest publishing time budget expired during R2 download. POST /v5/pins was not called.'),
              { code: 'pinterest_media_register_failed', uncertain: false },
            )
          }
          return runPublishToPinterest({
            accessToken,
            boardId: requestedBoardId,
            videoBuffer,
            videoFilename: 'video.mp4',
            videoMimeType: 'video/mp4',
            title: String(job.title || '').trim(),
            description,
            link: destinationLink,
            coverImageUrl,
            env,
            deadlineMs: pinterestDeadlineMs,
            onMediaRegistered: async (mediaId) => {
              await payload.update({
                collection: 'ai-video-jobs',
                id: job.id,
                overrideAccess: true,
                data: { pinterestMediaId: String(mediaId) },
              })
            },
          })
        })
        const pinterestThumbWarning = String(published.thumbnailWarning || pinterestThumbPrepWarning || '')
        const pinterestThumbStatus = published.thumbnailStatus && published.thumbnailStatus !== 'skipped'
          ? published.thumbnailStatus
          : (pinterestThumbPrepWarning ? 'failed' : 'skipped')

        job = await payload.update({
          collection: 'ai-video-jobs',
          id: job.id,
          overrideAccess: true,
          data: {
            pinterestMediaId: published.mediaId || '',
            pinterestPinId: published.pinId,
            pinterestPinUrl: published.pinUrl || '',
            pinterestBoardId: requestedBoardId,
            pinterestPublishStatus: 'published',
            pinterestPublishedAt: new Date().toISOString(),
            pinterestLastError: pinterestThumbWarning,
          },
        })
        return Response.json({
          ok: true,
          job: publicJob(job),
          pinterest: {
            mediaId: published.mediaId,
            pinId: published.pinId,
            pinUrl: published.pinUrl || '',
            boardId: requestedBoardId,
            thumbnailStatus: pinterestThumbStatus,
            thumbnailWarning: pinterestThumbWarning,
          },
        })
      } catch (publishError) {
        const safeCode = String(publishError?.code || 'pinterest_publish_failed')
        const safeMessage = String(publishError?.message || 'Pinterest Video Pin publish failed.')
          .split(accessToken).join('[redacted]')
          .slice(0, 500)
        const updateData = {
          pinterestPublishStatus: publishError?.uncertain ? 'uncertain' : 'failed',
          pinterestLastError: safeMessage,
        }
        if (publishError?.mediaId) {
          updateData.pinterestMediaId = String(publishError.mediaId)
        }
        job = await payload.update({
          collection: 'ai-video-jobs',
          id: job.id,
          overrideAccess: true,
          data: updateData,
        })
        const status = safeCode === 'pinterest_token_expired' || publishError?.uncertain ? 409 : 502
        return Response.json({
          ok: false,
          reason: safeCode,
          uncertain: Boolean(publishError?.uncertain),
          message: safeMessage,
          job: publicJob(job),
        }, { status })
      }
    }

    if (body.action === 'telegram-publish') {
      if (!isCurrentVideoApproved(job) || !job.outputUrl || !job.outputKey) {
        return Response.json({
          ok: false,
          reason: 'approval_required',
          message: 'Approve the current video before publishing to Telegram Channel.',
        }, { status: 409 })
      }
      if (job.telegramMessageId) {
        return Response.json({
          ok: false,
          reason: 'telegram_already_published',
          message: 'This video has already been published to Telegram Channel.',
        }, { status: 409 })
      }
      if (job.telegramPublishStatus === 'publishing') {
        return Response.json({
          ok: false,
          reason: 'telegram_publish_in_progress',
          message: 'A Telegram Channel publish is already in progress for this video.',
        }, { status: 409 })
      }
      if (job.telegramPublishStatus === 'uncertain') {
        return Response.json({
          ok: false,
          reason: 'telegram_publish_uncertain',
          uncertain: true,
          message: 'A previous Telegram publish outcome is uncertain. Check your Telegram channel before retrying.',
        }, { status: 409 })
      }
      const runCheckStatus = syncServices.checkTelegramStatus || checkTelegramStatus
      const tgStatus = await runCheckStatus({ env })
      if (!tgStatus.configured) {
        return Response.json({
          ok: false,
          reason: 'telegram_not_configured',
          message: 'Telegram Bot API is not configured on the CMS.',
        }, { status: 503 })
      }
      if (!tgStatus.verified || !tgStatus.canPostMessages) {
        return Response.json({
          ok: false,
          reason: 'telegram_not_authorized',
          message: tgStatus.lastError || 'Bot must be a channel administrator with Post Messages permission.',
        }, { status: 409 })
      }
      const claimed = await claimJobTransition(payload, job, {
        approved: true,
        outputKey: String(job.outputKey),
        approvedOutputKey: String(job.outputKey),
        telegramMessageId: { $in: [null, ''] },
        telegramPublishStatus: { $nin: ['publishing', 'uncertain'] },
      }, {
        telegramPublishStatus: 'publishing',
        telegramLastError: '',
      })
      if (!claimed) {
        return Response.json({
          ok: false,
          reason: 'telegram_publish_in_progress',
          message: 'This approved video is already being published to Telegram Channel.',
        }, { status: 409 })
      }
      try {
        const linkedPostId = normalizeRelationshipId(job.post)
        const linkedPost = linkedPostId
          ? await payload.findByID({ collection: 'posts', id: linkedPostId, depth: 0, overrideAccess: true }).catch(() => null)
          : null
        const caption = buildTelegramVideoCaption(job, linkedPost)
        const runHead = syncServices.headR2Object || headR2Object
        let headInfo
        try {
          headInfo = await runHead(job.outputKey, env)
        } catch {
          throw Object.assign(
            new Error('Could not verify approved video size in R2 before Telegram upload. Try again.'),
            { code: 'telegram_r2_head_failed', uncertain: false },
          )
        }
        const knownSize = Number(headInfo?.contentLength ?? headInfo?.ContentLength ?? NaN)
        if (!Number.isFinite(knownSize) || knownSize <= 0) {
          throw Object.assign(
            new Error('Could not determine approved video size in R2 before Telegram upload. Try again.'),
            { code: 'telegram_r2_size_missing', uncertain: false },
          )
        }
        if (knownSize > TELEGRAM_MULTIPART_MAX_BYTES) {
          throw Object.assign(
            new Error('Video exceeds the 50 MB Telegram Bot API upload limit.'),
            { code: 'telegram_file_too_large', uncertain: false },
          )
        }
        let telegramThumbBuffer = null
        let telegramThumbPrepWarning = ''
        if (job.primaryThumbnailApproved === true && (job.primaryThumbnail?.id || job.primaryThumbnail)) {
          const primary = await approvedPrimaryThumbnailMedia(payload, job).catch(() => null)
          if (primary?.url) {
            try {
              await withVideoWorkspace(async (directory) => {
                const thumbPath = path.join(directory, 'telegram-thumbnail.jpg')
                await downloadAvatarMedia(primary, thumbPath, env, syncServices)
                const rawThumb = await readFile(thumbPath)
                const prepared = await prepareTelegramThumbnail(rawThumb)
                telegramThumbBuffer = prepared.buffer
              })
            } catch {
              telegramThumbBuffer = null
              telegramThumbPrepWarning = 'Could not prepare Telegram thumbnail (320×320, ≤200 KB); publishing without custom thumbnail.'
            }
          }
        }
        const runPublishToTelegram = syncServices.publishVideoToTelegram || publishVideoToTelegram
        let published
        if (knownSize > TELEGRAM_URL_UPLOAD_MAX_BYTES) {
          const runDownload = syncServices.downloadR2Object || downloadR2Object
          published = await withVideoWorkspace(async (directory) => {
            const videoPath = path.join(directory, 'telegram-video.mp4')
            await runDownload(job.outputKey, videoPath, env)
            const videoBuffer = await readFile(videoPath)
            return runPublishToTelegram({
              videoUrl: String(job.outputUrl),
              videoSizeBytes: videoBuffer.length,
              videoBuffer,
              videoFilename: 'video.mp4',
              videoMimeType: 'video/mp4',
              thumbnailBuffer: telegramThumbBuffer,
              caption,
              durationSeconds: Number(job.durationSeconds || 0),
              env,
            })
          })
        } else if (telegramThumbBuffer) {
          const runDownload = syncServices.downloadR2Object || downloadR2Object
          let videoBuffer = null
          try {
            await withVideoWorkspace(async (directory) => {
              const videoPath = path.join(directory, 'telegram-video.mp4')
              await runDownload(job.outputKey, videoPath, env)
              videoBuffer = await readFile(videoPath)
            })
          } catch {
            videoBuffer = null
          }
          published = await runPublishToTelegram({
            videoUrl: String(job.outputUrl),
            videoSizeBytes: videoBuffer ? videoBuffer.length : knownSize,
            ...(videoBuffer ? { videoBuffer, videoFilename: 'video.mp4', videoMimeType: 'video/mp4' } : {}),
            thumbnailBuffer: telegramThumbBuffer,
            caption,
            durationSeconds: Number(job.durationSeconds || 0),
            env,
          })
        } else {
          published = await runPublishToTelegram({
            videoUrl: String(job.outputUrl),
            videoSizeBytes: knownSize,
            caption,
            durationSeconds: Number(job.durationSeconds || 0),
            env,
          })
        }
        const telegramThumbWarning = String(published.thumbnailWarning || telegramThumbPrepWarning || '')
        const telegramThumbStatus = published.thumbnailStatus && published.thumbnailStatus !== 'skipped'
          ? published.thumbnailStatus
          : (telegramThumbPrepWarning ? 'failed' : 'skipped')
        job = await payload.update({
          collection: 'ai-video-jobs',
          id: job.id,
          overrideAccess: true,
          data: {
            telegramMessageId: published.messageId,
            telegramPostUrl: published.postUrl || '',
            telegramChatId: published.chatId || '',
            telegramPublishStatus: 'published',
            telegramPublishedAt: new Date().toISOString(),
            telegramLastError: telegramThumbWarning,
          },
        })
        return Response.json({
          ok: true,
          job: publicJob(job),
          telegram: {
            messageId: published.messageId,
            postUrl: published.postUrl || '',
            chatId: published.chatId || '',
            uploadMode: published.uploadMode,
            thumbnailStatus: telegramThumbStatus,
            thumbnailWarning: telegramThumbWarning,
          },
        })
      } catch (publishError) {
        const safeCode = String(publishError?.code || 'telegram_publish_failed')
        const safeMessage = sanitizeTelegramErrorMessage(
          publishError?.message || 'Telegram Channel publish failed.',
          String(env.TELEGRAM_BOT_TOKEN || ''),
        ).slice(0, 500)
        job = await payload.update({
          collection: 'ai-video-jobs',
          id: job.id,
          overrideAccess: true,
          data: {
            telegramPublishStatus: publishError?.uncertain ? 'uncertain' : 'failed',
            telegramLastError: safeMessage,
          },
        })
        const status = safeCode === 'telegram_file_too_large'
          ? 413
          : (safeCode === 'telegram_token_invalid' || publishError?.uncertain ? 409 : 502)
        return Response.json({
          ok: false,
          reason: safeCode,
          uncertain: Boolean(publishError?.uncertain),
          message: safeMessage,
          job: publicJob(job),
        }, { status })
      }
    }

    if (body.action === 'linkedin-publish') {
      if (!isCurrentVideoApproved(job) || !job.outputUrl || !job.outputKey) {
        return Response.json({
          ok: false,
          reason: 'approval_required',
          message: 'Approve the current video before publishing to LinkedIn.',
        }, { status: 409 })
      }
      if (resolveStoredXDurationSeconds(job) > 900) {
        return Response.json({
          ok: false,
          reason: 'linkedin_duration_exceeded',
          message: 'LinkedIn supports organic videos up to 15 minutes (900 seconds).',
        }, { status: 409 })
      }
      if (job.linkedinPostUrn) {
        return Response.json({
          ok: false,
          reason: 'linkedin_already_published',
          message: 'This video has already been published to LinkedIn.',
        }, { status: 409 })
      }
      if (job.linkedinPublishStatus === 'publishing') {
        return Response.json({
          ok: false,
          reason: 'linkedin_publish_in_progress',
          message: 'A LinkedIn publish is already in progress for this video.',
        }, { status: 409 })
      }
      if (job.linkedinPublishStatus === 'uncertain') {
        return Response.json({
          ok: false,
          reason: 'linkedin_publish_uncertain',
          uncertain: true,
          message: 'A previous LinkedIn publish outcome is uncertain. Check your LinkedIn profile before retrying.',
        }, { status: 409 })
      }
      const connection = await findLinkedInConnection(payload, user.id)
      const connectionStatus = publicLinkedInStatus(connection, env)
      if (!connection || !connectionStatus.connected || !connectionStatus.verified || !connectionStatus.canPublish) {
        return Response.json({
          ok: false,
          reason: 'linkedin_not_connected',
          message: 'Connect and verify your LinkedIn profile with w_member_social permission before publishing.',
        }, { status: 409 })
      }
      const claimed = await claimJobTransition(payload, job, {
        approved: true,
        outputKey: String(job.outputKey),
        approvedOutputKey: String(job.outputKey),
        linkedinPostUrn: { $in: [null, ''] },
        linkedinPublishStatus: { $nin: ['publishing', 'uncertain'] },
      }, {
        linkedinPublishStatus: 'publishing',
        linkedinLastError: '',
      })
      if (!claimed) {
        return Response.json({
          ok: false,
          reason: 'linkedin_publish_in_progress',
          message: 'This approved video is already being published to LinkedIn.',
        }, { status: 409 })
      }
      let accessToken = ''
      try {
        const runGetToken = syncServices.getValidLinkedInAccessToken || getValidLinkedInAccessToken
        accessToken = await runGetToken(payload, connection, { env })
        const linkedPostId = normalizeRelationshipId(job.post)
        const linkedPost = linkedPostId
          ? await payload.findByID({ collection: 'posts', id: linkedPostId, depth: 0, overrideAccess: true }).catch(() => null)
          : null
        const commentary = buildLinkedInPostCommentary(job, linkedPost)
        const runHead = syncServices.headR2Object || headR2Object
        let headInfo
        try {
          headInfo = await runHead(job.outputKey, env)
        } catch {
          throw Object.assign(
            new Error('Could not verify approved video size in R2 before LinkedIn upload. Try again.'),
            { code: 'linkedin_r2_head_failed', uncertain: false },
          )
        }
        const knownSize = Number(headInfo?.contentLength ?? headInfo?.ContentLength ?? NaN)
        if (!Number.isFinite(knownSize) || knownSize <= 0) {
          throw Object.assign(
            new Error('Could not determine approved video size in R2 before LinkedIn upload. Try again.'),
            { code: 'linkedin_r2_size_missing', uncertain: false },
          )
        }
        if (knownSize > LINKEDIN_MAX_VIDEO_BYTES) {
          throw Object.assign(
            new Error('Video exceeds the 200 MB LinkedIn upload safety limit.'),
            { code: 'linkedin_file_too_large', uncertain: false },
          )
        }
        let linkedinThumbBuffer = null
        let linkedinThumbMimeType = 'image/jpeg'
        let linkedinThumbPrepWarning = ''
        if (job.primaryThumbnailApproved === true && (job.primaryThumbnail?.id || job.primaryThumbnail)) {
          const primary = await approvedPrimaryThumbnailMedia(payload, job).catch(() => null)
          if (primary?.url) {
            try {
              await withVideoWorkspace(async (directory) => {
                const thumbPath = path.join(directory, 'linkedin-thumbnail.jpg')
                await downloadAvatarMedia(primary, thumbPath, env, syncServices)
                linkedinThumbBuffer = await readFile(thumbPath)
                linkedinThumbMimeType = String(primary.mimeType || 'image/jpeg')
              })
            } catch {
              linkedinThumbBuffer = null
              linkedinThumbPrepWarning = 'Could not download approved primary thumbnail for LinkedIn; publishing without custom thumbnail.'
            }
          }
        }
        const runDownload = syncServices.downloadR2Object || downloadR2Object
        const runPublishToLinkedIn = syncServices.publishVideoToLinkedIn || publishVideoToLinkedIn
        const published = await withVideoWorkspace(async (directory) => {
          const videoPath = path.join(directory, 'linkedin-video.mp4')
          await runDownload(job.outputKey, videoPath, env)
          const videoBuffer = await readFile(videoPath)
          return runPublishToLinkedIn({
            accessToken,
            authorUrn: String(connection.authorUrn),
            videoBuffer,
            thumbnailBuffer: linkedinThumbBuffer,
            thumbnailMimeType: linkedinThumbMimeType,
            commentary,
            altText: String(job.title || '').slice(0, 400),
            env,
          })
        })
        const linkedinThumbWarning = String(published.thumbnailWarning || linkedinThumbPrepWarning || '')
        const linkedinThumbStatus = published.thumbnailStatus && published.thumbnailStatus !== 'skipped'
          ? published.thumbnailStatus
          : (linkedinThumbPrepWarning ? 'failed' : 'skipped')
        job = await payload.update({
          collection: 'ai-video-jobs',
          id: job.id,
          overrideAccess: true,
          data: {
            linkedinVideoUrn: published.videoUrn,
            linkedinPostUrn: published.postUrn,
            linkedinPostUrl: published.postUrl || '',
            linkedinPublishStatus: 'published',
            linkedinPublishedAt: new Date().toISOString(),
            linkedinLastError: linkedinThumbWarning,
          },
        })
        return Response.json({
          ok: true,
          job: publicJob(job),
          linkedin: {
            videoUrn: published.videoUrn,
            postUrn: published.postUrn,
            postUrl: published.postUrl || '',
            thumbnailStatus: linkedinThumbStatus,
            thumbnailWarning: linkedinThumbWarning,
          },
        })
      } catch (publishError) {
        const safeCode = String(publishError?.code || 'linkedin_publish_failed')
        const safeMessage = sanitizeLinkedInErrorMessage(
          publishError?.message || 'LinkedIn publish failed.',
          [accessToken, env.LINKEDIN_CLIENT_SECRET],
        ).slice(0, 500)
        const updateData = {
          linkedinPublishStatus: publishError?.uncertain ? 'uncertain' : 'failed',
          linkedinLastError: safeMessage,
        }
        if (publishError?.videoUrn) {
          updateData.linkedinVideoUrn = String(publishError.videoUrn)
        }
        job = await payload.update({
          collection: 'ai-video-jobs',
          id: job.id,
          overrideAccess: true,
          data: updateData,
        })
        const status = safeCode === 'linkedin_file_too_large'
          ? 413
          : (safeCode === 'linkedin_token_expired' || publishError?.uncertain ? 409 : 502)
        return Response.json({
          ok: false,
          reason: safeCode,
          uncertain: Boolean(publishError?.uncertain),
          message: safeMessage,
          job: publicJob(job),
        }, { status })
      }
    }

    if (body.action === 'x-publish') {
      if (!isCurrentVideoApproved(job) || !job.outputUrl || !job.outputKey) {
        return Response.json({
          ok: false,
          reason: 'approval_required',
          message: 'Approve the current video before publishing to X.',
        }, { status: 409 })
      }
      const renderedDuration = resolveStoredXDurationSeconds(job)
      if (renderedDuration > X_MAX_VIDEO_DURATION_SECONDS) {
        return Response.json({
          ok: false,
          reason: 'x_video_too_long',
          message: `Video duration (${Math.round(renderedDuration)}s) exceeds the ${X_MAX_VIDEO_DURATION_SECONDS}s X limit. Automatic trimming is disabled.`,
        }, { status: 409 })
      }
      if (job.xPostId) {
        return Response.json({
          ok: false,
          reason: 'x_already_published',
          message: 'This video has already been published to X.',
        }, { status: 409 })
      }
      if (job.xPublishStatus === 'publishing') {
        return Response.json({
          ok: false,
          reason: 'x_publish_in_progress',
          message: 'An X publish is already in progress for this video.',
        }, { status: 409 })
      }
      if (job.xPublishStatus === 'uncertain') {
        return Response.json({
          ok: false,
          reason: 'x_publish_uncertain',
          uncertain: true,
          message: 'A previous X publish outcome is uncertain. Check your X profile before retrying.',
        }, { status: 409 })
      }
      const connection = await findXConnection(payload, user.id)
      const connectionStatus = publicXStatus(connection, env)
      if (!connection || !connectionStatus.connected || !connectionStatus.verified || !connectionStatus.canPublish) {
        return Response.json({
          ok: false,
          reason: 'x_not_connected',
          message: 'Connect and verify your X account with tweet.write and media scopes before publishing.',
        }, { status: 409 })
      }
      const claimed = await claimJobTransition(payload, job, {
        approved: true,
        outputKey: String(job.outputKey),
        approvedOutputKey: String(job.outputKey),
        xPostId: { $in: [null, ''] },
        xPublishStatus: { $nin: ['publishing', 'uncertain'] },
      }, {
        xPublishStatus: 'publishing',
        xLastError: '',
      })
      if (!claimed) {
        return Response.json({
          ok: false,
          reason: 'x_publish_in_progress',
          message: 'This approved video is already being published to X.',
        }, { status: 409 })
      }
      let accessToken = ''
      try {
        const runGetToken = syncServices.getValidXAccessToken || getValidXAccessToken
        accessToken = await runGetToken(payload, connection, { env })
        const linkedPostId = normalizeRelationshipId(job.post)
        const linkedPost = linkedPostId
          ? await payload.findByID({ collection: 'posts', id: linkedPostId, depth: 0, overrideAccess: true }).catch(() => null)
          : null
        const text = buildXPostText(job, linkedPost)
        const runHead = syncServices.headR2Object || headR2Object
        let headInfo
        try {
          headInfo = await runHead(job.outputKey, env)
        } catch {
          throw Object.assign(
            new Error('Could not verify approved video size in R2 before X upload. Try again.'),
            { code: 'x_r2_head_failed', uncertain: false },
          )
        }
        const knownSize = Number(headInfo?.contentLength ?? headInfo?.ContentLength ?? NaN)
        if (!Number.isFinite(knownSize) || knownSize <= 0) {
          throw Object.assign(
            new Error('Could not determine approved video size in R2 before X upload. Try again.'),
            { code: 'x_r2_size_missing', uncertain: false },
          )
        }
        if (knownSize > X_MAX_VIDEO_BYTES) {
          throw Object.assign(
            new Error('Video exceeds the 512 MB X upload limit.'),
            { code: 'x_file_too_large', uncertain: false },
          )
        }
        const runDownload = syncServices.downloadR2Object || downloadR2Object
        const runProbe = syncServices.probeMediaDuration || probeMediaDuration
        const runPublishToX = syncServices.publishVideoToX || publishVideoToX
        const published = await withVideoWorkspace(async (directory) => {
          const videoPath = path.join(directory, 'x-video.mp4')
          await runDownload(job.outputKey, videoPath, env)
          const effectiveDuration = await resolveEffectiveXDurationSeconds({
            job,
            videoPath,
            probeDurationImpl: runProbe,
          })
          if (effectiveDuration > X_MAX_VIDEO_DURATION_SECONDS) {
            throw Object.assign(
              new Error(`Video duration (${Math.round(effectiveDuration)}s) exceeds the ${X_MAX_VIDEO_DURATION_SECONDS}s X limit. Automatic trimming is disabled.`),
              { code: 'x_video_too_long', uncertain: false },
            )
          }
          const videoBuffer = await readFile(videoPath)
          return runPublishToX({
            accessToken,
            videoBuffer,
            text,
            username: String(connection.username || ''),
            durationSeconds: effectiveDuration,
            env,
          })
        })
        job = await payload.update({
          collection: 'ai-video-jobs',
          id: job.id,
          overrideAccess: true,
          data: {
            xMediaId: published.mediaId,
            xPostId: published.postId,
            xPostUrl: published.postUrl || '',
            xPublishStatus: 'published',
            xPublishedAt: new Date().toISOString(),
            xLastError: '',
          },
        })
        return Response.json({
          ok: true,
          job: publicJob(job),
          x: {
            mediaId: published.mediaId,
            postId: published.postId,
            postUrl: published.postUrl || '',
          },
        })
      } catch (publishError) {
        const safeCode = String(publishError?.code || 'x_publish_failed')
        const safeMessage = sanitizeXErrorMessage(
          publishError?.message || 'X publish failed.',
          [accessToken, env.X_CLIENT_SECRET],
        ).slice(0, 500)
        const updateData = {
          xPublishStatus: publishError?.uncertain ? 'uncertain' : 'failed',
          xLastError: safeMessage,
        }
        if (publishError?.mediaId) {
          updateData.xMediaId = String(publishError.mediaId)
        }
        job = await payload.update({
          collection: 'ai-video-jobs',
          id: job.id,
          overrideAccess: true,
          data: updateData,
        })
        const status = safeCode === 'x_file_too_large'
          ? 413
          : (safeCode === 'x_token_expired' || safeCode === 'x_video_too_long' || safeCode === 'x_duration_unknown' || publishError?.uncertain ? 409 : 502)
        return Response.json({
          ok: false,
          reason: safeCode,
          uncertain: Boolean(publishError?.uncertain),
          message: safeMessage,
          job: publicJob(job),
        }, { status })
      }
    }

    if (body.action === 'threads-publish') {
      const threadsDeadlineMs = Date.now() + THREADS_PUBLISH_BUDGET_MS
      if (!isCurrentVideoApproved(job) || !job.outputUrl || !job.outputKey) {
        return Response.json({
          ok: false,
          reason: 'approval_required',
          message: 'Approve the current video before publishing to Threads.',
        }, { status: 409 })
      }
      if (resolveStoredXDurationSeconds(job) > 300) {
        return Response.json({
          ok: false,
          reason: 'threads_duration_exceeded',
          message: 'Threads supports videos up to 5 minutes (300 seconds).',
        }, { status: 409 })
      }
      if (job.threadsPostId) {
        return Response.json({
          ok: false,
          reason: 'threads_already_published',
          message: 'This video has already been published to Threads.',
        }, { status: 409 })
      }
      if (job.threadsPublishStatus === 'publishing') {
        return Response.json({
          ok: false,
          reason: 'threads_publish_in_progress',
          message: 'A Threads publish is already in progress for this video.',
        }, { status: 409 })
      }
      if (job.threadsPublishStatus === 'uncertain') {
        return Response.json({
          ok: false,
          reason: 'threads_publish_uncertain',
          uncertain: true,
          message: 'A previous Threads publish outcome is uncertain. Check your Threads profile before retrying.',
        }, { status: 409 })
      }
      const connection = await findThreadsConnection(payload, user.id)
      const connectionStatus = publicThreadsStatus(connection, env)
      if (!connection || !connectionStatus.connected || !connectionStatus.verified) {
        return Response.json({
          ok: false,
          reason: 'threads_not_connected',
          message: 'Connect and verify your Threads account before publishing.',
        }, { status: 409 })
      }
      if (!connectionStatus.canPublish) {
        return Response.json({
          ok: false,
          reason: 'threads_publish_scope_missing',
          message: 'Threads connection is missing required threads_basic or threads_content_publish permissions. Reconnect Threads.',
        }, { status: 409 })
      }
      let accessToken = ''
      try {
        const runGetValidToken = syncServices.getValidThreadsAccessToken || getValidThreadsAccessToken
        accessToken = await runGetValidToken(payload, connection, { env })
      } catch (tokenError) {
        return Response.json({
          ok: false,
          reason: String(tokenError?.code || 'threads_token_refresh_failed'),
          message: 'Could not obtain a valid Threads access token. Reconnect your Threads account and try again.',
        }, { status: 409 })
      }
      const claimed = await claimJobTransition(payload, job, {
        approved: true,
        outputKey: String(job.outputKey),
        approvedOutputKey: String(job.outputKey),
        threadsPostId: { $in: [null, ''] },
        threadsPublishStatus: { $nin: ['publishing', 'uncertain'] },
      }, {
        threadsPublishStatus: 'publishing',
        threadsLastError: '',
      })
      if (!claimed) {
        return Response.json({
          ok: false,
          reason: 'threads_publish_in_progress',
          message: 'This approved video is already being published to Threads.',
        }, { status: 409 })
      }
      try {
        const linkedPostId = normalizeRelationshipId(job.post)
        const linkedPost = linkedPostId
          ? await payload.findByID({ collection: 'posts', id: linkedPostId, depth: 0, overrideAccess: true }).catch(() => null)
          : null
        const text = buildThreadsPostText(job, linkedPost)
        const runPublishToThreads = syncServices.publishToThreads || publishToThreads
        const published = await runPublishToThreads({
          threadsUserId: connection.threadsUserId,
          accessToken,
          mediaType: 'VIDEO',
          text,
          videoUrl: String(job.outputUrl || '').trim(),
          env,
          deadlineMs: threadsDeadlineMs,
          onContainerCreated: async (containerId) => {
            await payload.update({
              collection: 'ai-video-jobs',
              id: job.id,
              overrideAccess: true,
              data: { threadsContainerId: String(containerId) },
            })
          },
        })
        job = await payload.update({
          collection: 'ai-video-jobs',
          id: job.id,
          overrideAccess: true,
          data: {
            threadsContainerId: published.containerId || '',
            threadsPostId: published.postId,
            threadsPostUrl: published.postUrl || '',
            threadsPublishStatus: 'published',
            threadsPublishedAt: new Date().toISOString(),
            threadsLastError: '',
          },
        })
        return Response.json({
          ok: true,
          job: publicJob(job),
          threads: {
            containerId: published.containerId,
            postId: published.postId,
            postUrl: published.postUrl || '',
          },
        })
      } catch (publishError) {
        const safeCode = String(publishError?.code || 'threads_publish_failed')
        const safeMessage = String(publishError?.message || 'Threads publish failed.')
          .split(accessToken).join('[redacted]')
          .slice(0, 500)
        const updateData = {
          threadsPublishStatus: publishError?.uncertain ? 'uncertain' : 'failed',
          threadsLastError: safeMessage,
        }
        if (publishError?.containerId) {
          updateData.threadsContainerId = String(publishError.containerId)
        }
        job = await payload.update({
          collection: 'ai-video-jobs',
          id: job.id,
          overrideAccess: true,
          data: updateData,
        })
        const status = safeCode === 'threads_token_expired' || publishError?.uncertain ? 409 : 502
        return Response.json({
          ok: false,
          reason: safeCode,
          uncertain: Boolean(publishError?.uncertain),
          message: safeMessage,
          job: publicJob(job),
        }, { status })
      }
    }

    return Response.json({ ok: false, reason: 'invalid_action' }, { status: 400 })
  } catch (error) {
    const status = (Number.isInteger(error?.status) && error.status >= 400 && error.status < 600)
      ? error.status
      : (error.code === 'youtube_not_configured' || error.code === 'r2_not_configured' || error.code === 'ffmpeg_unavailable' ? 503 : 400)
    return Response.json({
      ok: false,
      reason: error.code || 'video_job_failed',
      message: error.message,
    }, { status })
  }
}
