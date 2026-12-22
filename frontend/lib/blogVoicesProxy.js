import { authorizeBlogAdmin } from './blogAdminServer.js'
import { getCmsServerEndpoints } from './cmsEndpoints.js'

const ALLOWED_ACTIONS = new Set([
  'capabilities',
  'request-approval',
  'audition',
  'cleanup-expired',
  'get-preferences',
  'save-preference',
])

const CMS_ORIGIN = getCmsServerEndpoints().origin
const VOICES_API = new URL('/api/cms-auth/ai-voices', CMS_ORIGIN).toString()

function rewriteAuditionUrl(payload) {
  if (!payload || typeof payload !== 'object' || !payload.audition?.id) return payload
  return {
    ...payload,
    audition: {
      ...payload.audition,
      audioUrl: `/api/admin/blog/voices/audio/${encodeURIComponent(String(payload.audition.id))}`,
    },
  }
}

export async function handleAdminVoicesPost(
  request,
  { authorize = authorizeBlogAdmin, fetchImpl = fetch } = {},
) {
  const authorization = await authorize(request)
  if (!authorization) {
    return Response.json({ ok: false, reason: 'useradmin_required' }, { status: 403 })
  }
  const body = await request.json().catch(() => null)
  if (!body || !ALLOWED_ACTIONS.has(body.action)) {
    return Response.json({ ok: false, reason: 'invalid_action' }, { status: 400 })
  }
  const response = await fetchImpl(VOICES_API, {
    method: 'POST',
    headers: {
      Authorization: authorization,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
    cache: 'no-store',
  }).catch(() => null)
  const payload = await response?.json?.().catch(() => ({}))
  return Response.json(
    rewriteAuditionUrl(payload) || { ok: false, reason: 'voice_service_unavailable' },
    {
      status: response?.status || 502,
      headers: { 'Cache-Control': 'no-store' },
    },
  )
}

export async function handleAdminVoiceAudioGet(
  request,
  context,
  { authorize = authorizeBlogAdmin, fetchImpl = fetch } = {},
) {
  const authorization = await authorize(request)
  if (!authorization) {
    return Response.json({ ok: false, reason: 'useradmin_required' }, { status: 403 })
  }
  const params = await Promise.resolve(context?.params || {})
  const id = String(params?.id || '').trim()
  if (!/^[a-zA-Z0-9_-]{1,80}$/.test(id)) {
    return Response.json({ ok: false, reason: 'invalid_audition_id' }, { status: 400 })
  }
  const audioApi = new URL(`/api/cms-auth/ai-voices/audio/${encodeURIComponent(id)}`, CMS_ORIGIN).toString()
  const response = await fetchImpl(audioApi, {
    method: 'GET',
    headers: { Authorization: authorization },
    cache: 'no-store',
  }).catch(() => null)

  if (!response) {
    return Response.json({ ok: false, reason: 'voice_service_unavailable' }, { status: 502 })
  }
  if (!response.ok) {
    const errPayload = await response.json().catch(() => ({ ok: false, reason: 'audition_audio_unavailable' }))
    return Response.json(errPayload, {
      status: response.status,
      headers: { 'Cache-Control': 'private, no-store' },
    })
  }
  const bytes = await response.arrayBuffer()
  return new Response(bytes, {
    status: 200,
    headers: {
      'Content-Type': response.headers.get('content-type') || 'audio/wav',
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  })
}
