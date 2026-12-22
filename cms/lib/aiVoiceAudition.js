import { createHash, createHmac, randomUUID, timingSafeEqual } from 'node:crypto'

const APPROVAL_VERSION = 'voice-audition-v1'
const DEFAULT_APPROVAL_MS = 5 * 60 * 1000

function normalizedJson(value) {
  return JSON.stringify(value, Object.keys(value).sort())
}

function sign(encoded, secret) {
  return createHmac('sha256', secret).update(encoded).digest('base64url')
}

function safeEqual(left, right) {
  const a = Buffer.from(String(left))
  const b = Buffer.from(String(right))
  return a.length === b.length && timingSafeEqual(a, b)
}

export function voiceAuditionScriptHash(script) {
  return createHash('sha256').update(String(script || '').trim()).digest('hex')
}

export function voiceAuditionCacheKey(input) {
  const contract = {
    provider: String(input?.provider || ''),
    model: String(input?.model || ''),
    voiceId: String(input?.voiceId || ''),
    languageCode: String(input?.languageCode || ''),
    languageKind: String(input?.languageKind || ''),
    gender: String(input?.gender || ''),
    scriptHash: String(input?.scriptHash || ''),
    style: String(input?.style || ''),
    pace: Number(input?.pace || 1),
    pitch: Number(input?.pitch || 0),
    temperature: input?.temperature == null ? null : Number(input.temperature),
    outputFormat: String(input?.outputFormat || 'mp3'),
  }
  return createHash('sha256').update(normalizedJson(contract)).digest('hex')
}

export function voiceAuditionR2Key(input) {
  const provider = String(input?.provider || '').replace(/[^a-z0-9_-]/gi, '')
  const model = String(input?.model || '').replace(/[^a-z0-9_.:-]/gi, '_')
  const language = String(input?.languageCode || '').replace(/[^a-z0-9_-]/gi, '')
  const key = voiceAuditionCacheKey(input)
  return `aheadterra/video/private/voice-auditions/${provider}/${model}/${language}/${key}.mp3`
}

export function createVoiceAuditionApproval(input, env = process.env, now = Date.now()) {
  const secret = String(env.TTS_AUDITION_APPROVAL_SECRET || env.PAYLOAD_SECRET || '').trim()
  if (!secret) {
    throw Object.assign(new Error('Voice audition approval signing is not configured.'), {
      code: 'voice_audition_approval_not_configured',
    })
  }
  const expiresAt = now + DEFAULT_APPROVAL_MS
  const payload = {
    version: APPROVAL_VERSION,
    approvalId: randomUUID(),
    userId: String(input?.userId || ''),
    provider: String(input?.provider || ''),
    model: String(input?.model || ''),
    voiceId: String(input?.voiceId || ''),
    languageCode: String(input?.languageCode || ''),
    languageKind: String(input?.languageKind || ''),
    gender: String(input?.gender || ''),
    scriptHash: String(input?.scriptHash || ''),
    estimatedCostUsd: Number(input?.estimatedCostUsd || 0),
    estimatedCostInr: Number(input?.estimatedCostInr || 0),
    expiresAt,
  }
  if (!payload.userId || !payload.provider || !payload.model || !payload.voiceId || !payload.scriptHash) {
    throw Object.assign(new Error('Voice audition approval is incomplete.'), {
      code: 'voice_audition_approval_invalid',
    })
  }
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url')
  return {
    token: `${encoded}.${sign(encoded, secret)}`,
    expiresAt: new Date(expiresAt).toISOString(),
  }
}

export function verifyVoiceAuditionApproval(token, expected, env = process.env, now = Date.now()) {
  const secret = String(env.TTS_AUDITION_APPROVAL_SECRET || env.PAYLOAD_SECRET || '').trim()
  if (!secret) return false
  const [encoded, signature] = String(token || '').split('.')
  if (!encoded || !signature || !safeEqual(signature, sign(encoded, secret))) return false
  let payload
  try {
    payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'))
  } catch {
    return false
  }
  return payload.version === APPROVAL_VERSION
    && payload.expiresAt > now
    && payload.userId === String(expected?.userId || '')
    && payload.provider === String(expected?.provider || '')
    && payload.model === String(expected?.model || '')
    && payload.voiceId === String(expected?.voiceId || '')
    && payload.languageCode === String(expected?.languageCode || '')
    && payload.languageKind === String(expected?.languageKind || '')
    && payload.gender === String(expected?.gender || '')
    && payload.scriptHash === String(expected?.scriptHash || '')
    && Number(payload.estimatedCostUsd) === Number(expected?.estimatedCostUsd || 0)
    && Number(payload.estimatedCostInr) === Number(expected?.estimatedCostInr || 0)
}

export function voiceAuditionStorageContract() {
  return Object.freeze({
    private: true,
    providerCalls: false,
    createAudio: false,
    approval: Object.freeze({
      oneTime: true,
      tokenBoundToUserAndRequest: true,
      replayProtection: 'future-consumption-receipt-required',
      receiptFields: ['approvalId', 'ownerId', 'consumedAt', 'expiresAt', 'requestHash'],
    }),
    keyPrefix: 'aheadterra/video/private/voice-auditions/',
    retrieval: 'authenticated-cms-only',
    fields: [
      'ownerId',
      'contentHash',
      'provider',
      'model',
      'voiceId',
      'languageCode',
      'languageKind',
      'gender',
      'scriptHash',
      'characterCount',
      'estimatedCost',
      'paidApproval',
      'audioKey',
      'audioMimeType',
      'audioDuration',
      'status',
    ],
  })
}
