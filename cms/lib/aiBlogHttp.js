import { authenticateAheadTerraJwt, canCreateDraft, getAheadTerraToken } from './aheadterraAuth.js'
import {
  generateAiBlogContent,
  generateAiPageContent,
  normalizeAiBlogOutput,
  saveAiPrivateDraft,
  validateAiBlogInput,
  validateAiPageInput,
} from './aiBlog.js'
import { randomUUID } from 'node:crypto'

const CLIENT_ERRORS = new Map([
  ['invalid_json', 400], ['invalid_action', 400], ['invalid_site', 400], ['invalid_draft', 400],
  ['invalid_page_action', 400], ['page_admin_required', 403],
  ['featured_image_required', 400], ['invalid_provider_output', 502], ['ai_not_configured', 503],
  ['ai_unavailable', 503], ['ai_provider_failed', 502], ['ai_rate_limited', 429], ['rate_limited', 429],
])

async function authenticate(request, authenticateImpl) {
  const token = getAheadTerraToken(request.headers)
  const result = await authenticateImpl({
    token,
    apiUrl: process.env.AHEADTERRA_API_URL || 'https://service-marketplace-backend.onrender.com',
  })
  if (!result.ok || !result.user || !canCreateDraft(result.user.role)) return null
  return result.user
}

function isAllowedOrigin(request) {
  const origin = request.headers.get('origin')
  if (!origin) return true
  try {
    const url = new URL(origin)
    return (
      (url.protocol === 'https:' && (
        url.hostname === 'aheadterra.com'
        || url.hostname.endsWith('.aheadterra.com')
      ))
      || (url.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(url.hostname))
    )
  } catch {
    return false
  }
}

async function checkRateLimit(payload, userId, limit = 20) {
  const result = await payload.find({
    collection: 'ai-blog-runs',
    overrideAccess: true,
    where: {
      and: [
        { requestedById: { equals: String(userId) } },
        { createdAt: { greater_than: new Date(Date.now() - 60 * 60 * 1000).toISOString() } },
      ],
    },
    limit: 1,
    depth: 0,
  })
  if (result.totalDocs >= limit) throw Object.assign(new Error('AI generation limit reached. Try again in one hour.'), { code: 'rate_limited' })
}

export async function handleAiBlogRequest(request, {
  getPayload,
  authenticateImpl = authenticateAheadTerraJwt,
  generateImpl = generateAiBlogContent,
  generatePageImpl = generateAiPageContent,
}) {
  if (!isAllowedOrigin(request)) return Response.json({ ok: false, reason: 'forbidden_origin' }, { status: 403 })
  const user = await authenticate(request, authenticateImpl)
  if (!user) return Response.json({ ok: false, reason: 'unauthorized' }, { status: 401 })
  const body = await request.json().catch(() => null)
  if (!body) return Response.json({ ok: false, reason: 'invalid_json' }, { status: 400 })

  let payload
  let input
  let generation
  const pageRequest = body?.kind === 'page'
  const requestId = randomUUID()
  try {
    payload = await getPayload()
    if (pageRequest && user.role !== 'useradmin') {
      throw Object.assign(new Error('Only an administrator can generate page edit proposals.'), { code: 'page_admin_required' })
    }
    input = pageRequest ? validateAiPageInput(body) : validateAiBlogInput(body)
    if (body.saveAsDraft === true && body.generated?.draft && body.generationId) {
      generation = {
        id: String(body.generationId).slice(0, 100),
        model: String(body.model || process.env.AI_BLOG_MODEL || 'gpt-4o-mini').slice(0, 120),
        output: normalizeAiBlogOutput(body.generated, input),
        usage: { inputTokens: 0, outputTokens: 0, totalTokens: 0 },
      }
    } else {
      await checkRateLimit(payload, user.id)
      generation = await (pageRequest ? generatePageImpl(input) : generateImpl(input))
    }
    await payload.create({
      collection: 'ai-blog-runs',
      overrideAccess: true,
      data: {
        generationId: generation.id,
        action: pageRequest ? `page_${input.operation}` : input.action,
        siteKey: input.siteKey,
        status: 'success',
        model: generation.model,
        inputTokens: generation.usage?.inputTokens || 0,
        outputTokens: generation.usage?.outputTokens || 0,
        totalTokens: generation.usage?.totalTokens || 0,
        requestedById: String(user.id),
        requestedByEmail: String(user.email),
      },
    })
    if (!pageRequest && body.saveAsDraft === true) {
      const post = await saveAiPrivateDraft(payload, user, { ...body, siteKey: input.siteKey }, {
        ...generation.output,
        generationId: generation.id,
        model: generation.model,
      })
      return Response.json({ ok: true, generated: generation.output, post, savedAsDraft: true }, {
        headers: { 'Cache-Control': 'no-store' },
      })
    }

    return Response.json({
      ok: true,
      generated: generation.output,
      generationId: generation.id,
      model: generation.model,
    }, { headers: { 'Cache-Control': 'no-store' } })
  } catch (error) {
    if (payload && input) {
      await payload.create({
        collection: 'ai-blog-runs',
        overrideAccess: true,
        data: {
          generationId: generation?.id || requestId,
          action: body?.kind === 'page' ? `page_${input.operation}` : input.action,
          siteKey: input.siteKey,
          status: 'failed',
          model: generation?.model || process.env.AI_BLOG_MODEL || 'gpt-4o-mini',
          requestedById: String(user.id),
          requestedByEmail: String(user.email),
          errorCode: error?.code || 'ai_blog_failed',
        },
      }).catch(() => null)
    }
    const status = CLIENT_ERRORS.get(error?.code) || 500
    if (error?.code?.startsWith('ai_')) {
      let providerHost = ''
      try { providerHost = process.env.AI_INTERNAL_PROXY_URL ? new URL(process.env.AI_INTERNAL_PROXY_URL).host : '' } catch {}
      console.error('[AI Blog] provider request failed', {
        bypassConfigured: Boolean(process.env.AI_VERCEL_AUTOMATION_BYPASS_SECRET),
        bypassLength: String(process.env.AI_VERCEL_AUTOMATION_BYPASS_SECRET || '').length,
        code: error.code,
        providerHost,
        status: error.status || status,
      })
    } else if (status === 500) {
      console.error('[AI Blog] request failed', error)
    }
    return Response.json({
      ok: false,
      reason: CLIENT_ERRORS.has(error?.code) ? error.code : 'ai_blog_failed',
      message: status === 500 ? 'Unable to complete AI blog generation.' : error.message,
    }, { status, headers: { 'Cache-Control': 'no-store' } })
  }
}
