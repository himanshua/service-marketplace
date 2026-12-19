import { NextResponse } from 'next/server'
import { GoogleGenAI } from '@google/genai'

export const runtime = 'nodejs'

function authorized(request) {
  const secret = String(process.env.AI_INTERNAL_PROXY_SECRET || '')
  return Boolean(secret) && request.headers.get('authorization') === `Bearer ${secret}`
}

function clean(value, maxLength) {
  return String(value || '').trim().slice(0, maxLength)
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
    const result = await ai.models.generateContent({
      model: clean(body.model, 100) || 'gemini-2.5-flash',
      contents: userContent,
      config: {
        systemInstruction,
        temperature: 0.6,
        maxOutputTokens: 5000,
        responseMimeType: 'application/json',
      },
    })
    const usage = result.usageMetadata || {}
    return NextResponse.json({
      choices: [{ message: { content: String(result.text || '') } }],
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
