const GEMINI_AUDIO_TOKENS_PER_SECOND = 25
const GEMINI_RATES_USD_PER_MILLION = {
  'gemini-3.8-flash-lite-tts': { text: 0, audio: 0 },
  'gemini-3.8-flash-tts': { text: 0.5, audio: 9.0 },
  'gemini-2.5-flash-tts': { text: 0.5, audio: 10 },
  'gemini-2.5-flash-lite-preview-tts': { text: 0.5, audio: 10 },
  'gemini-2.5-pro-tts': { text: 1.0, audio: 20 },
}
const SARVAM_V4_INR_PER_1000_CHARACTERS = 2

function positiveNumber(value, field) {
  const parsed = Number(value)
  if (!Number.isFinite(parsed) || parsed <= 0) {
    throw Object.assign(new Error(`${field} must be positive.`), { code: 'invalid_voice_cost_input' })
  }
  return parsed
}

function roundedCurrency(value) {
  return Math.round(value * 1_000_000) / 1_000_000
}

export function estimateGeminiTtsCost({
  model = 'gemini-3.8-flash-lite-tts',
  characterCount,
  audioSeconds,
  accountTier = 'unknown',
}) {
  const characters = positiveNumber(characterCount, 'characterCount')
  const seconds = positiveNumber(audioSeconds, 'audioSeconds')
  const rates = GEMINI_RATES_USD_PER_MILLION[model] || GEMINI_RATES_USD_PER_MILLION['gemini-2.5-flash-tts']
  const estimatedTextTokens = Math.max(1, Math.ceil(characters / 4))
  const estimatedAudioTokens = Math.ceil(seconds * GEMINI_AUDIO_TOKENS_PER_SECOND)
  const referenceInputUsd = estimatedTextTokens / 1_000_000 * rates.text
  const referenceAudioUsd = estimatedAudioTokens / 1_000_000 * rates.audio
  const freeModel = model === 'gemini-3.8-flash-lite-tts'
  const billable = !freeModel && (accountTier === 'paid' || accountTier === 'unknown')
  return {
    provider: 'gemini',
    model,
    currency: 'USD',
    characterCount: characters,
    audioSeconds: seconds,
    estimatedTextTokens,
    estimatedAudioTokens,
    freeTierState: freeModel ? 'free-key' : accountTier,
    freeTierNote: freeModel
      ? 'Uses only the configured Gemini Free-tier key; paid fallback is never attempted.'
      : 'Explicit Paid Gemini selection; billed through the configured Paid key.',
    referencePaidUsd: roundedCurrency(referenceInputUsd + referenceAudioUsd),
    estimatedChargeUsd: billable ? roundedCurrency(referenceInputUsd + referenceAudioUsd) : 0,
    requiresPaidApproval: billable,
    estimateStatus: 'reference-only',
  }
}

export function estimateSarvamTtsCost({ characterCount }) {
  const characters = positiveNumber(characterCount, 'characterCount')
  const billableUnits = Math.ceil(characters / 1000)
  return {
    provider: 'sarvam',
    model: 'bulbul:v4-flash',
    currency: 'INR',
    characterCount: characters,
    billableUnits,
    ratePer1000Characters: SARVAM_V4_INR_PER_1000_CHARACTERS,
    freeTierState: 'prepaid-credits',
    freeTierNote: 'New Sarvam accounts typically receive INR 100 introductory credits; paid usage is INR 2 per 1,000 chars.',
    estimatedChargeInr: roundedCurrency(billableUnits * SARVAM_V4_INR_PER_1000_CHARACTERS),
    requiresPaidApproval: true,
    estimateStatus: 'reference-billing-may-apply-credit-rounding',
  }
}

export function estimateVoiceAuditionCost({
  provider,
  model,
  characterCount,
  audioSeconds,
  accountTier,
}) {
  if (provider === 'gemini') return estimateGeminiTtsCost({ model, characterCount, audioSeconds, accountTier })
  if (provider === 'sarvam') return estimateSarvamTtsCost({ characterCount })
  throw Object.assign(new Error('Unsupported TTS provider.'), { code: 'invalid_tts_provider' })
}

export function estimateSceneTtsCost({
  voiceConfig = null,
  narration = '',
  estimatedDuration = 0,
  accountTier = 'unknown',
}) {
  const text = String(narration || '').trim()
  const characterCount = Math.max(1, text.length)
  const audioSeconds = Number(estimatedDuration) > 0
    ? Number(estimatedDuration)
    : Math.max(1, Math.ceil(characterCount / 15))
  if (!voiceConfig?.provider) {
    return {
      provider: 'edge',
      model: 'edge-tts',
      currency: 'USD',
      characterCount: text.length,
      audioSeconds,
      freeTierState: 'legacy-edge',
      freeTierNote: 'Legacy Edge TTS path; no Gemini or Sarvam charges.',
      estimatedChargeUsd: 0,
      estimatedChargeInr: 0,
      requiresPaidApproval: false,
      estimateStatus: 'legacy-edge',
    }
  }
  return estimateVoiceAuditionCost({
    provider: voiceConfig.provider,
    model: voiceConfig.model,
    characterCount,
    audioSeconds,
    accountTier,
  })
}

export function estimateJobTtsCost({
  voiceConfig = null,
  scenes = [],
  accountTier = 'unknown',
}) {
  const list = Array.isArray(scenes) ? scenes : []
  const sceneEstimates = list.map((scene, index) => ({
    sceneIndex: index,
    ...estimateSceneTtsCost({
      voiceConfig,
      narration: scene?.narration || '',
      estimatedDuration: scene?.estimatedDuration || 0,
      accountTier,
    }),
  }))
  const totalCharacters = sceneEstimates.reduce((sum, item) => sum + Number(item.characterCount || 0), 0)
  const totalAudioSeconds = sceneEstimates.reduce((sum, item) => sum + Number(item.audioSeconds || 0), 0)
  const totalEstimatedUsd = roundedCurrency(sceneEstimates.reduce((sum, item) => sum + Number(item.estimatedChargeUsd || 0), 0))
  const totalEstimatedInr = roundedCurrency(sceneEstimates.reduce((sum, item) => sum + Number(item.estimatedChargeInr || 0), 0))
  return {
    provider: voiceConfig?.provider || 'edge',
    model: voiceConfig?.model || 'edge-tts',
    sceneCount: sceneEstimates.length,
    totalCharacters,
    totalAudioSeconds,
    totalEstimatedUsd,
    totalEstimatedInr,
    requiresPaidApproval: sceneEstimates.some((item) => item.requiresPaidApproval),
    sceneEstimates,
  }
}
