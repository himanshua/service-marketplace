const GEMINI_AUDIO_TOKENS_PER_SECOND = 25
const GEMINI_FLASH_TEXT_USD_PER_MILLION = 0.5
const GEMINI_FLASH_AUDIO_USD_PER_MILLION = 10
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
  characterCount,
  audioSeconds,
  accountTier = 'unknown',
}) {
  const characters = positiveNumber(characterCount, 'characterCount')
  const seconds = positiveNumber(audioSeconds, 'audioSeconds')
  const estimatedTextTokens = Math.max(1, Math.ceil(characters / 4))
  const estimatedAudioTokens = Math.ceil(seconds * GEMINI_AUDIO_TOKENS_PER_SECOND)
  const referenceInputUsd = estimatedTextTokens / 1_000_000 * GEMINI_FLASH_TEXT_USD_PER_MILLION
  const referenceAudioUsd = estimatedAudioTokens / 1_000_000 * GEMINI_FLASH_AUDIO_USD_PER_MILLION
  const billable = accountTier === 'paid' || accountTier === 'unknown'
  return {
    provider: 'gemini',
    model: 'gemini-2.5-flash-tts',
    currency: 'USD',
    characterCount: characters,
    audioSeconds: seconds,
    estimatedTextTokens,
    estimatedAudioTokens,
    freeTierState: accountTier,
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
    estimatedChargeInr: roundedCurrency(billableUnits * SARVAM_V4_INR_PER_1000_CHARACTERS),
    requiresPaidApproval: true,
    estimateStatus: 'reference-billing-may-apply-credit-rounding',
  }
}

export function estimateVoiceAuditionCost({
  provider,
  characterCount,
  audioSeconds,
  accountTier,
}) {
  if (provider === 'gemini') return estimateGeminiTtsCost({ characterCount, audioSeconds, accountTier })
  if (provider === 'sarvam') return estimateSarvamTtsCost({ characterCount })
  throw Object.assign(new Error('Unsupported TTS provider.'), { code: 'invalid_tts_provider' })
}
