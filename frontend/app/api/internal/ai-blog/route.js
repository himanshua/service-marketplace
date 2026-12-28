import { NextResponse } from 'next/server'
import { GoogleGenAI } from '@google/genai'

export const runtime = 'nodejs'

function authorized(request) {
  const secret = String(process.env.AI_INTERNAL_PROXY_SECRET || '')
  return Boolean(secret) && request.headers.get('x-aheadterra-ai-secret') === secret
}

function clean(value, maxLength) {
  return String(value || '').trim().slice(0, maxLength)
}

function isTextGenerationModel(model) {
  const name = String(model?.name || '').toLowerCase()
  return (
    name.includes('gemini')
    && !/(?:image|embedding|tts|aqa|retrieval|veo)/i.test(name)
    && Array.isArray(model?.supportedActions)
    && model.supportedActions.some((action) => String(action).toLowerCase().includes('generatecontent'))
  )
}

export async function POST(request) {
  if (!authorized(request)) {
    const configured = String(process.env.AI_INTERNAL_PROXY_SECRET || '')
    const received = String(request.headers.get('authorization') || '')
    console.warn('[AI proxy] authentication rejected', {
      configured: configured.length > 0,
      configuredLength: configured.length,
      receivedLength: received.replace(/^Bearer\s+/i, '').length,
    })
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const body = await request.json().catch(() => null)
  if (!body || !Array.isArray(body.messages) || body.messages.length > 3) {
    return NextResponse.json({ error: 'Invalid AI request' }, { status: 400 })
  }
  const apiKey = String(process.env.GEMINI_API_KEY || '')
  if (!apiKey) return NextResponse.json({ error: 'AI provider unavailable' }, { status: 503 })

  const messages = body.messages.map((message) => ({
    role: ['system', 'user'].includes(message?.role) ? message.role : 'user',
    content: clean(message?.content, 12000),
  }))
  try {
    const ai = new GoogleGenAI({ apiKey })
    const systemInstruction = messages.find((message) => message.role === 'system')?.content || ''
    const userContent = messages
      .filter((message) => message.role !== 'system')
      .map((message) => message.content)
      .join('\n\n')
    const baseConfig = {
      systemInstruction,
      temperature: 0.6,
      maxOutputTokens: 5000,
      responseMimeType: 'application/json',
    }
    const buildRequest = (modelName) => ({
      contents: userContent,
      config: modelName.includes('gemini-2.5-flash')
        ? { ...baseConfig, thinkingConfig: { thinkingBudget: 0 } }
        : baseConfig,
    })
    const requestedModel = clean(body.model, 100) || 'gemini-2.5-flash'
    let result
    let resolvedModel = requestedModel
    try {
      result = await ai.models.generateContent({ model: requestedModel, ...buildRequest(requestedModel) })
    } catch (initialError) {
      if (Number(initialError?.status || initialError?.statusCode || 0) !== 404) throw initialError
      const pager = await ai.models.list({ config: { pageSize: 100 } })
      const candidates = pager.page
        .filter(isTextGenerationModel)
        .map((model) => String(model.name || '').replace(/^models\//, ''))
        .filter(Boolean)
        .sort((left, right) => {
          const score = (name) => (name.includes('flash') ? 10 : 0) + (name.includes('2.0') ? 5 : 0) - (name.includes('preview') ? 1 : 0)
          return score(right) - score(left)
        })
        .slice(0, 5)
      let lastError = initialError
      for (const candidate of candidates) {
        try {
          result = await ai.models.generateContent({ model: candidate, ...buildRequest(candidate) })
          resolvedModel = candidate
          break
        } catch (candidateError) {
          lastError = candidateError
        }
      }
      if (!result) throw lastError
    }
    const usage = result.usageMetadata || {}
    const rawFinishReason = String(result.candidates?.[0]?.finishReason || '').trim().toUpperCase()
    const finishReason = rawFinishReason === 'MAX_TOKENS'
      ? 'length'
      : rawFinishReason
        ? rawFinishReason.toLowerCase()
        : undefined
    return NextResponse.json({
      choices: [{
        message: { content: String(result.text || '') },
        ...(finishReason ? { finish_reason: finishReason } : {}),
      }],
      model: resolvedModel,
      usage: {
        prompt_tokens: Number(usage.promptTokenCount || 0),
        completion_tokens: Number(usage.candidatesTokenCount || 0),
        total_tokens: Number(usage.totalTokenCount || 0),
      },
    }, {
      headers: { 'Cache-Control': 'no-store, max-age=0, must-revalidate' },
    })
  } catch (error) {
    const status = Number(error?.status || error?.statusCode || 0)
    console.error('[AI proxy] Gemini generation failed', {
      apiKeyConfigured: Boolean(apiKey),
      code: String(error?.code || ''),
      model: clean(body.model, 100) || 'gemini-2.5-flash',
      name: String(error?.name || ''),
      status,
    })
    return NextResponse.json(
      { error: 'AI provider request failed', status: status || 502 },
      { status: status === 429 ? 429 : 502 },
    )
  }
}
