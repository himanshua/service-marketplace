import { NextResponse } from 'next/server'

export const runtime = 'nodejs'

function authorized(request) {
  const secret = String(process.env.AI_INTERNAL_PROXY_SECRET || '')
  return Boolean(secret) && request.headers.get('authorization') === `Bearer ${secret}`
}

function clean(value, maxLength) {
  return String(value || '').trim().slice(0, maxLength)
}

export async function POST(request) {
  if (!authorized(request)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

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
  const response = await fetch('https://generativelanguage.googleapis.com/v1beta/openai/chat/completions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: clean(body.model, 100) || 'gemini-2.5-flash',
      temperature: 0.6,
      max_tokens: 5000,
      response_format: { type: 'json_object' },
      messages,
    }),
    cache: 'no-store',
  }).catch(() => null)

  if (!response) return NextResponse.json({ error: 'AI provider unavailable' }, { status: 503 })
  const payload = await response.json().catch(() => ({}))
  if (!response.ok) {
    return NextResponse.json(
      { error: 'AI provider request failed', status: response.status },
      { status: response.status === 429 ? 429 : 502 },
    )
  }
  return NextResponse.json(payload, {
    headers: { 'Cache-Control': 'no-store, max-age=0, must-revalidate' },
  })
}

