const GEMINI_AUDIO_TOKENS_PER_SECOND = 25
const GEMINI_RATES_USD_PER_MILLION = {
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
  model = 'gemini-2.5-flash-tts',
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
  const billable = accountTier === 'paid' || accountTier === 'unknown'
  return {
    provider: 'gemini',
    model,
    currency: 'USD',
    characterCount: characters,
    audioSeconds: seconds,
    estimatedTextTokens,
    estimatedAudioTokens,
    freeTierState: accountTier,
    freeTierNote: 'Google AI Studio free-tier TTS availability is project-specific; never assumed.',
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
