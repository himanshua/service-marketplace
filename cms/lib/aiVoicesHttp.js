import { findAiVoice, publicAiVoiceCatalog } from './aiVoiceCatalog.js'
import { estimateVoiceAuditionCost } from './aiVoiceCost.js'
import {
  assertAuditionWithinSpendCeiling,
  auditionExpiryIso,
  checkPrivateAuditionStorageHealth,
  cleanupExpiredVoiceAuditions,
  consumeVoiceAuditionApproval,
  createVoiceAuditionApproval,
  getPrivateAuditionAudio,
  privateAuditionR2,
  releaseVoiceAuditionWindowSlot,
  reserveVoiceAuditionWindowSlot,
  uploadPrivateAuditionAudio,
  voiceAuditionCacheKey,
  voiceAuditionR2Key,
  voiceAuditionRequestHash,
  voiceAuditionScriptHash,
  voiceAuditionStorageContract,
} from './aiVoiceAudition.js'
import { authenticateAheadTerraJwt, getAheadTerraToken } from './aheadterraAuth.js'
import { isVideoSceneTtsEnabled, isVoiceAuditionsEnabled, synthesizeVoiceAudition } from './aiVoiceProviders.js'

const MAX_AUDITION_SCRIPT_CHARS = 5000
const VOICE_LANGUAGE_KINDS = ['hindi', 'english', 'hinglish']

function sanitizeVoicePreference(slot) {
  if (!slot || !slot.provider || !slot.model || !slot.voiceId) return null
  return {
    provider: String(slot.provider),
    model: String(slot.model),
    voiceId: String(slot.voiceId),
    displayName: String(slot.displayName || slot.voiceId),
    languageCode: String(slot.languageCode || ''),
    languageKind: String(slot.languageKind || ''),
    gender: String(slot.gender || ''),
    updatedAt: slot.updatedAt || '',
  }
}

function sanitizePreferredVoices(preferredVoices) {
  const source = preferredVoices && typeof preferredVoices === 'object' ? preferredVoices : {}
  return {
    hindi: sanitizeVoicePreference(source.hindi),
    english: sanitizeVoicePreference(source.english),
    hinglish: sanitizeVoicePreference(source.hinglish),
  }
}

async function loadOwnerVlogSettings(payload, userId) {
  if (!payload || typeof payload.find !== 'function') {
    throw Object.assign(new Error('Voice preference storage is unavailable.'), {
      code: 'audition_storage_unavailable',
      status: 503,
    })
  }
  const result = await payload.find({
    collection: 'ai-vlog-settings',
    overrideAccess: true,
    depth: 0,
    limit: 1,
    where: { ownerId: { equals: String(userId) } },
  })
  return result?.docs?.[0] || null
}

async function adminUser(request, env) {
  const auth = await authenticateAheadTerraJwt({
    token: getAheadTerraToken(request.headers),
    apiUrl: env.AHEADTERRA_API_URL || 'https://service-marketplace-backend.onrender.com',
  })
  return auth.ok && auth.user?.role === 'useradmin' ? auth.user : null
}

function publicAudition(doc) {
  return {
    id: String(doc.id || doc._id || ''),
    provider: doc.provider,
    model: doc.model,
    voiceId: doc.voiceId,
    languageCode: doc.languageCode,
    languageKind: doc.languageKind,
    gender: doc.gender,
    characterCount: doc.characterCount,
    estimatedCostUsd: Number(doc.estimatedCostUsd || 0),
    estimatedCostInr: Number(doc.estimatedCostInr || 0),
    audioMimeType: doc.audioMimeType,
    audioSizeBytes: Number(doc.audioSizeBytes || 0),
    audioDurationSeconds: doc.audioDurationSeconds ?? null,
    expiresAt: doc.expiresAt,
    audioUrl: `/api/cms-auth/ai-voices/audio/${encodeURIComponent(String(doc.id || doc._id || ''))}`,
  }
}

async function findOwnedCachedAudition({ payload, ownerId, contentHash, now }) {
  if (!payload || typeof payload.find !== 'function') return null
  const result = await payload.find({
    collection: 'ai-voice-auditions',
    overrideAccess: true,
    limit: 1,
    where: {
      and: [
        { ownerId: { equals: String(ownerId) } },
        { contentHash: { equals: String(contentHash) } },
        { status: { equals: 'ready' } },
        { expiresAt: { greater_than: new Date(now).toISOString() } },
      ],
    },
  })
  const doc = result?.docs?.[0] || null
  if (!doc || String(doc.ownerId) !== String(ownerId)) return null
  return doc
}

function validateAuditionInput(body) {
  const script = String(body?.script || '').trim()
  if (!script) {
    throw Object.assign(new Error('Audition script is required.'), { code: 'empty_audition_script', status: 400 })
  }
  if (script.length > MAX_AUDITION_SCRIPT_CHARS) {
    throw Object.assign(new Error(`Audition script exceeds ${MAX_AUDITION_SCRIPT_CHARS} characters.`), {
      code: 'audition_script_too_long',
      status: 400,
    })
  }
  const voice = findAiVoice(body?.provider, body?.model, body?.voiceId, body?.languageKind)
  if (!voice) {
    throw Object.assign(new Error('Selected voice was not found in the official catalog.'), {
      code: 'invalid_voice_selection',
      status: 400,
    })
  }
  if (voice.provider === 'sarvam' && script.length > 2500) {
    throw Object.assign(new Error('Sarvam REST TTS supports at most 2,500 characters per audition.'), {
      code: 'sarvam_tts_script_too_long',
      status: 400,
    })
  }
  const audioSeconds = Number(body?.audioSeconds) > 0
    ? Number(body.audioSeconds)
    : Math.max(1, Math.ceil(script.length / 15))
  const scriptHash = voiceAuditionScriptHash(script)
  const cacheInput = {
    provider: voice.provider,
    model: voice.model,
    voiceId: voice.voiceId,
    languageCode: voice.languageCode,
    languageKind: voice.languageKind,
    gender: voice.gender,
    scriptHash,
    style: body?.style || voice.style || '',
    pace: Number(body?.pace || 1),
    pitch: Number(body?.pitch || 0),
    temperature: body?.temperature == null ? null : Number(body.temperature),
    outputFormat: voice.provider === 'gemini' ? 'wav' : 'wav',
  }
  return { script, voice, audioSeconds, scriptHash, cacheInput }
}

function isPrivateBucketConfigured(env) {
  const priv = String(env.R2_PRIVATE_BUCKET || '').trim()
  const pub = String(env.R2_BUCKET || '').trim()
  return Boolean(priv && (!pub || priv !== pub))
}

export async function handleAiVoicesRequest(
  request,
  { getPayload, env = process.env, fetchImpl = fetch, storage, now = Date.now() } = {},
) {
  const user = await adminUser(request, env)
  if (!user) return Response.json({ ok: false, reason: 'useradmin_required' }, { status: 403 })
  const body = await request.json().catch(() => null)
  if (!body || typeof body.action !== 'string') {
    return Response.json({ ok: false, reason: 'invalid_action' }, { status: 400 })
  }

  try {
    if (body.action === 'capabilities') {
      const auditionsEnabled = isVoiceAuditionsEnabled(env)
      const sceneTtsEnabled = isVideoSceneTtsEnabled(env)
      const catalog = publicAiVoiceCatalog(env)
      const geminiTtsConfigured = catalog.providers.find((provider) => provider.id === 'gemini')?.configured === true
      const sarvamTtsConfigured = catalog.providers.find((provider) => provider.id === 'sarvam')?.configured === true
      return Response.json({
        ok: true,
        capabilities: {
          geminiTtsConfigured,
          sarvamTtsConfigured,
          providerCallsEnabled: auditionsEnabled,
          auditionsEnabled,
          sceneTtsEnabled,
          audioGenerationEnabled: auditionsEnabled,
          edgeFallbackEnabled: false,
          privateBucketConfigured: isPrivateBucketConfigured(env),
        },
        catalog,
        estimateExamples: {
          gemini: estimateVoiceAuditionCost({
            provider: 'gemini',
            characterCount: 500,
            audioSeconds: 30,
            accountTier: 'unknown',
          }),
          sarvam: estimateVoiceAuditionCost({
            provider: 'sarvam',
            characterCount: 500,
          }),
        },
        storageContract: voiceAuditionStorageContract(),
      }, { headers: { 'Cache-Control': 'no-store' } })
    }

    if (body.action === 'request-approval') {
      const { script, voice, audioSeconds, scriptHash, cacheInput } = validateAuditionInput(body)
      const estimate = estimateVoiceAuditionCost({
        provider: voice.provider,
        model: voice.model,
        characterCount: script.length,
        audioSeconds,
        accountTier: body?.accountTier || 'unknown',
      })
      const expected = {
        userId: String(user.id),
        provider: voice.provider,
        model: voice.model,
        voiceId: voice.voiceId,
        languageCode: voice.languageCode,
        languageKind: voice.languageKind,
        gender: voice.gender,
        scriptHash,
        estimatedCostUsd: Number(estimate.estimatedChargeUsd || 0),
        estimatedCostInr: Number(estimate.estimatedChargeInr || 0),
      }
      const approval = createVoiceAuditionApproval(expected, env, now)
      const payload = typeof getPayload === 'function' ? await getPayload() : null
      const contentHash = voiceAuditionCacheKey(cacheInput)
      const cached = await findOwnedCachedAudition({ payload, ownerId: user.id, contentHash, now })
      return Response.json({
        ok: true,
        cached: Boolean(cached),
        audition: cached ? publicAudition(cached) : null,
        estimate,
        freeTierNote: estimate.freeTierNote,
        approval: {
          ...approval,
          requestHash: voiceAuditionRequestHash(expected),
        },
      }, { headers: { 'Cache-Control': 'no-store' } })
    }

    if (body.action === 'audition') {
      if (!isVoiceAuditionsEnabled(env)) {
        return Response.json({
          ok: false,
          reason: 'provider_calls_disabled',
          message: 'AI voice auditions are disabled by server configuration.',
        }, { status: 503, headers: { 'Cache-Control': 'no-store' } })
      }
      const { script, voice, audioSeconds, scriptHash, cacheInput } = validateAuditionInput(body)
      const payload = typeof getPayload === 'function' ? await getPayload() : null
      if (!payload) {
        return Response.json({ ok: false, reason: 'audition_storage_unavailable' }, { status: 503 })
      }
      const contentHash = voiceAuditionCacheKey(cacheInput)
      const cached = await findOwnedCachedAudition({ payload, ownerId: user.id, contentHash, now })
      if (cached) {
        return Response.json({
          ok: true,
          cached: true,
          audition: publicAudition(cached),
        }, { headers: { 'Cache-Control': 'no-store' } })
      }

      if (!storage) privateAuditionR2(env)

      const estimate = estimateVoiceAuditionCost({
        provider: voice.provider,
        model: voice.model,
        characterCount: script.length,
        audioSeconds,
        accountTier: body?.accountTier || 'unknown',
      })
      assertAuditionWithinSpendCeiling(estimate, env)

      const expected = {
        userId: String(user.id),
        provider: voice.provider,
        model: voice.model,
        voiceId: voice.voiceId,
        languageCode: voice.languageCode,
        languageKind: voice.languageKind,
        gender: voice.gender,
        scriptHash,
        estimatedCostUsd: Number(estimate.estimatedChargeUsd || 0),
        estimatedCostInr: Number(estimate.estimatedChargeInr || 0),
      }
      const slot = await reserveVoiceAuditionWindowSlot({
        payload,
        userId: user.id,
        provider: voice.provider,
        model: voice.model,
        voiceId: voice.voiceId,
        env,
        now,
      })

      let approvalId
      let synthesized
      try {
        ;({ approvalId } = await consumeVoiceAuditionApproval({
          payload,
          token: body.approvalToken,
          expected,
          env,
          now,
        }))
        synthesized = await synthesizeVoiceAudition({
          provider: voice.provider,
          model: voice.model,
          voiceId: voice.voiceId,
          languageCode: voice.languageCode,
          script,
          style: cacheInput.style,
          pace: cacheInput.pace,
          pitch: cacheInput.pitch,
          temperature: cacheInput.temperature,
          allowProviderCall: true,
          env,
          fetchImpl,
        })
      } catch (error) {
        await releaseVoiceAuditionWindowSlot({ payload, slot })
        throw error
      }
      const audioKey = voiceAuditionR2Key(cacheInput)
      const uploaded = await uploadPrivateAuditionAudio({
        key: audioKey,
        body: synthesized.audioBuffer,
        contentType: synthesized.mimeType,
        env,
        storage,
      })
      const created = await payload.create({
        collection: 'ai-voice-auditions',
        overrideAccess: true,
        data: {
          ownerId: String(user.id),
          contentHash,
          provider: voice.provider,
          model: voice.model,
          voiceId: voice.voiceId,
          languageCode: voice.languageCode,
          languageKind: voice.languageKind,
          gender: voice.gender,
          scriptHash,
          characterCount: script.length,
          estimatedCostUsd: expected.estimatedCostUsd,
          estimatedCostInr: expected.estimatedCostInr,
          approvalId,
          bucket: uploaded.bucket,
          audioKey: uploaded.key,
          audioMimeType: synthesized.mimeType,
          audioSizeBytes: synthesized.audioBuffer.length,
          audioDurationSeconds: audioSeconds,
          status: 'ready',
          expiresAt: auditionExpiryIso(now, env),
        },
      })
      return Response.json({
        ok: true,
        cached: false,
        audition: publicAudition(created),
      }, { headers: { 'Cache-Control': 'no-store' } })
    }

    if (body.action === 'get-preferences') {
      const payload = typeof getPayload === 'function' ? await getPayload() : null
      const settings = await loadOwnerVlogSettings(payload, user.id)
      return Response.json({
        ok: true,
        preferredVoices: sanitizePreferredVoices(settings?.preferredVoices),
      }, { headers: { 'Cache-Control': 'no-store' } })
    }

    if (body.action === 'save-preference') {
      const voice = findAiVoice(body?.provider, body?.model, body?.voiceId, body?.languageKind)
      if (!voice || !VOICE_LANGUAGE_KINDS.includes(voice.languageKind)) {
        return Response.json({
          ok: false,
          reason: 'invalid_voice_selection',
          message: 'Selected voice was not found in the official catalog.',
        }, { status: 400, headers: { 'Cache-Control': 'no-store' } })
      }
      const payload = typeof getPayload === 'function' ? await getPayload() : null
      const existing = await loadOwnerVlogSettings(payload, user.id)
      const nextPreferredVoices = {
        ...sanitizePreferredVoices(existing?.preferredVoices),
        [voice.languageKind]: {
          provider: voice.provider,
          model: voice.model,
          voiceId: voice.voiceId,
          displayName: voice.displayName,
          languageCode: voice.languageCode,
          languageKind: voice.languageKind,
          gender: voice.gender,
          updatedAt: new Date(now).toISOString(),
        },
      }
      const storedPreferredVoices = Object.fromEntries(
        Object.entries(nextPreferredVoices).filter(([, slot]) => slot !== null),
      )
      const saved = existing
        ? await payload.update({
            collection: 'ai-vlog-settings',
            id: existing.id,
            overrideAccess: true,
            data: { preferredVoices: storedPreferredVoices },
          })
        : await payload.create({
            collection: 'ai-vlog-settings',
            overrideAccess: true,
            data: {
              ownerId: String(user.id),
              ownerEmail: String(user.email || ''),
              preferredVoices: storedPreferredVoices,
            },
          })
      return Response.json({
        ok: true,
        preferredVoices: sanitizePreferredVoices(saved?.preferredVoices || nextPreferredVoices),
      }, { headers: { 'Cache-Control': 'no-store' } })
    }

    if (body.action === 'cleanup-expired') {
      const payload = typeof getPayload === 'function' ? await getPayload() : null
      const result = await cleanupExpiredVoiceAuditions({
        payload,
        ownerId: String(user.id),
        env,
        storage,
        now,
      })
      return Response.json({ ok: true, ...result }, { headers: { 'Cache-Control': 'no-store' } })
    }

    return Response.json({ ok: false, reason: 'invalid_action' }, { status: 400 })
  } catch (error) {
    return Response.json({
      ok: false,
      reason: error?.code || 'ai_voices_error',
      message: error?.message || 'AI voice request failed.',
    }, { status: error?.status || 500, headers: { 'Cache-Control': 'no-store' } })
  }
}

export async function handleAiVoicesAudioRequest(
  request,
  context,
  { getPayload, env = process.env, storage, now = Date.now() } = {},
) {
  const user = await adminUser(request, env)
  if (!user) return Response.json({ ok: false, reason: 'useradmin_required' }, { status: 403 })
  const params = await Promise.resolve(context?.params || {})
  const id = String(params?.id || '').trim()
  if (!id) return Response.json({ ok: false, reason: 'audition_id_required' }, { status: 400 })

  const payload = typeof getPayload === 'function' ? await getPayload() : null
  if (!payload || typeof payload.findByID !== 'function') {
    return Response.json({ ok: false, reason: 'audition_storage_unavailable' }, { status: 503 })
  }
  const doc = await payload.findByID({
    collection: 'ai-voice-auditions',
    id,
    overrideAccess: true,
  }).catch(() => null)
  if (!doc || String(doc.ownerId) !== String(user.id)) {
    return Response.json({ ok: false, reason: 'audition_not_found' }, { status: 404 })
  }
  if (doc.status !== 'ready' || new Date(doc.expiresAt).getTime() <= now) {
    return Response.json({ ok: false, reason: 'audition_expired' }, { status: 410 })
  }
  try {
    const bytes = await getPrivateAuditionAudio({
      key: doc.audioKey,
      bucket: doc.bucket,
      env,
      storage,
    })
    return new Response(bytes, {
      status: 200,
      headers: {
        'Content-Type': doc.audioMimeType || 'audio/wav',
        'Cache-Control': 'private, no-store',
        'X-Content-Type-Options': 'nosniff',
      },
    })
  } catch (error) {
    return Response.json({
      ok: false,
      reason: error?.code || 'audition_audio_unavailable',
      message: error?.message || 'Private audition audio could not be loaded.',
    }, { status: error?.status || 500, headers: { 'Cache-Control': 'no-store' } })
  }
}

export async function handleAiVoicesStorageHealthRequest(
  request,
  { env = process.env, storage } = {},
) {
  const user = await adminUser(request, env)
  if (!user) {
    return Response.json(
      { ok: false, status: 'failed', reason: 'useradmin_required' },
      { status: 403, headers: { 'Cache-Control': 'no-store' } },
    )
  }
  const result = await checkPrivateAuditionStorageHealth({ env, storage })
  return Response.json(result.body, {
    status: result.httpStatus,
    headers: { 'Cache-Control': 'no-store' },
  })
}
