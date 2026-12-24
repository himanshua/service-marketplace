import { validateIncomingMedia } from './mediaValidation.js'

export const CLOUDFLARE_FLUX_KLEIN_4B_MODEL = '@cf/black-forest-labs/flux-2-klein-4b'
const NEURONS_PER_512_OUTPUT_TILE = 26.05
const MAX_SAFE_FREE_DAILY_NEURONS = 9000
const DEFAULT_SAFE_FREE_DAILY_NEURONS = 9000
const DEFAULT_TIMEOUT_MS = 45_000

export function isCloudflareSceneImagesEnabled(env = process.env) {
  return String(env.CLOUDFLARE_SCENE_IMAGES_ENABLED || '').trim().toLowerCase() === 'true'
}

export function cloudflareAccountId(env = process.env) {
  return String(env.CLOUDFLARE_ACCOUNT_ID || env.R2_ACCOUNT_ID || '').trim()
}

export function cloudflareDailyNeuronLimit(env = process.env) {
  const configured = Number(env.CLOUDFLARE_DAILY_NEURON_LIMIT)
  if (!Number.isFinite(configured) || configured <= 0) return DEFAULT_SAFE_FREE_DAILY_NEURONS
  return Math.min(MAX_SAFE_FREE_DAILY_NEURONS, Math.floor(configured))
}

export function cloudflareImageDimensions(videoFormat) {
  return videoFormat === 'long'
    ? { width: 1024, height: 576 }
    : { width: 576, height: 1024 }
}

export function estimateFluxKlein4bNeurons(videoFormat) {
  const { width, height } = cloudflareImageDimensions(videoFormat)
  const tiles = Math.ceil(width / 512) * Math.ceil(height / 512)
  return Math.ceil(tiles * NEURONS_PER_512_OUTPUT_TILE)
}

export function buildSceneVisualPrompt({ heading = '', narration = '', videoFormat = 'short', existingPrompt = '' } = {}) {
  const cleanExisting = String(existingPrompt || '').replace(/\s+/g, ' ').trim().slice(0, 400)
  const framing = videoFormat === 'long'
    ? 'cinematic widescreen 16:9 composition, atmospheric lighting, no text, no watermark, no human face'
    : 'vertical 9:16 portrait composition, atmospheric lighting, no text, no watermark, no human face'
  if (cleanExisting) return `${cleanExisting}, ${framing}`.slice(0, 500)
  const topic = String(heading || narration || 'cosmic stars and spiritual temple atmosphere')
    .replace(/[^\p{L}\p{N}\s,.-]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 240)
  return `Symbolic cinematic illustration representing: ${topic}, ${framing}`.slice(0, 500)
}

function utcDayKey(now = Date.now()) {
  return new Date(now).toISOString().slice(0, 10)
}

export async function cleanupExpiredCloudflareImageSlots(payload, now = Date.now()) {
  const model = payload?.db?.collections?.['media-reconciliation-locks']
  const cutoff = new Date(now)
  if (typeof model?.deleteMany === 'function') {
    const res = await model.deleteMany({
      lockKey: { $regex: '^cf-ai-img-slot:' },
      expiresAt: { $lte: cutoff },
    }).catch(() => null)
    return Number(res?.deletedCount || 0)
  }
  return 0
}

export async function reserveCloudflareImageSlot(payload, videoFormat, env = process.env, now = Date.now()) {
  const neuronsPerImage = estimateFluxKlein4bNeurons(videoFormat)
  const dailyLimit = cloudflareDailyNeuronLimit(env)
  const maxSlots = Math.floor(dailyLimit / neuronsPerImage)
  if (maxSlots < 1) {
    throw Object.assign(new Error('Cloudflare daily Free-tier Neuron cap is too low for image generation.'), {
      code: 'cloudflare_daily_quota_exceeded',
      status: 429,
    })
  }
  await cleanupExpiredCloudflareImageSlots(payload, now)
  const day = utcDayKey(now)
  const expiresAt = new Date(Date.UTC(
    new Date(now).getUTCFullYear(),
    new Date(now).getUTCMonth(),
    new Date(now).getUTCDate() + 1,
    0, 5, 0,
  )).toISOString()

  for (let slot = 0; slot < maxSlots; slot += 1) {
    const lockKey = `cf-ai-img-slot:${day}:${slot}`
    try {
      const created = await payload.create({
        collection: 'media-reconciliation-locks',
        overrideAccess: true,
        data: {
          lockKey,
          ownerId: 'cloudflare-workers-ai',
          expiresAt,
        },
      })
      let released = false
      return {
        slot,
        neuronsReserved: neuronsPerImage,
        dailyLimit,
        async release() {
          if (released || !created?.id) return
          released = true
          await payload.delete({
            collection: 'media-reconciliation-locks',
            id: created.id,
            overrideAccess: true,
          }).catch(() => {})
        },
      }
    } catch (error) {
      const msg = String(error?.message || '')
      const isDuplicateLockKey = error?.code === 11000
        || /duplicate key|E11000|unique/i.test(msg)
        || (error?.name === 'ValidationError' && /lockKey/i.test(msg))
        || (Array.isArray(error?.data?.errors) && error.data.errors.some((e) => e?.path === 'lockKey'))
      if (isDuplicateLockKey) continue
      throw error
    }
  }

  throw Object.assign(
    new Error(`Cloudflare Free-tier daily image quota (${dailyLimit} Neurons) reached. Wait until 00:00 UTC; paid billing is never used.`),
    { code: 'cloudflare_daily_quota_exceeded', status: 429 },
  )
}

export function cloudflareImageReadiness(env = process.env) {
  return {
    enabled: isCloudflareSceneImagesEnabled(env),
    accountConfigured: Boolean(cloudflareAccountId(env)),
    tokenConfigured: Boolean(String(env.CLOUDFLARE_AI_API_TOKEN || env.CLOUDFLARE_API_TOKEN || '').trim()),
    model: CLOUDFLARE_FLUX_KLEIN_4B_MODEL,
    dailyNeuronCap: cloudflareDailyNeuronLimit(env),
  }
}

export async function generateCloudflareSceneImage({
  prompt,
  videoFormat = 'short',
  env = process.env,
  fetchImpl = fetch,
  timeoutMs = DEFAULT_TIMEOUT_MS,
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
  const { width, height } = cloudflareImageDimensions(videoFormat)
  const cleanPrompt = String(prompt || '').trim().slice(0, 500)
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
    response = await fetchImpl(
      `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(accountId)}/ai/run/${CLOUDFLARE_FLUX_KLEIN_4B_MODEL}`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiToken}`,
        },
        body: form,
        signal: controller.signal,
      },
    )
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
    const errBody = await response.json().catch(() => null)
    const firstErr = Array.isArray(errBody?.errors) ? errBody.errors[0] : null
    const cfCode = firstErr?.code !== undefined ? ` [${firstErr.code}]` : ''
    const cfMsg = firstErr?.message ? `: ${String(firstErr.message).slice(0, 240)}` : ''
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

  return {
    buffer,
    mimeType,
    filename,
    width,
    height,
    model: CLOUDFLARE_FLUX_KLEIN_4B_MODEL,
    estimatedNeurons: estimateFluxKlein4bNeurons(videoFormat),
  }
}
