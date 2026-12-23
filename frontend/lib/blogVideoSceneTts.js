export const SCENE_TTS_ERROR_MESSAGES = {
  approval_token_expired: 'Scene TTS approval token expired. Request a fresh cost estimate before continuing.',
  approval_already_consumed: 'This single-use Scene TTS approval token was already consumed. Request a new estimate.',
  approval_request_mismatch: 'Scene narration or voice settings changed after approval. Request a fresh cost estimate.',
  invalid_approval_token: 'A valid single-use Scene TTS approval token is required.',
  scene_tts_spend_ceiling_exceeded: 'Estimated scene TTS cost exceeds the configured safety spending ceiling.',
  scene_tts_rate_limit_exceeded: 'Scene TTS call limit reached for the current safety window.',
  provider_calls_disabled: 'Scene TTS provider calls are currently disabled by server configuration.',
}

export function mapSceneTtsErrorReason(reason, fallbackMessage = 'Scene TTS action failed.') {
  const code = String(reason || '').trim()
  return SCENE_TTS_ERROR_MESSAGES[code] || fallbackMessage
}

export function needsSceneTtsApproval(job, sceneIndex) {
  if (!job?.voiceConfig?.provider) return false
  const scene = job?.scenes?.[sceneIndex]
  return !(scene?.ttsCacheKey && scene?.audioKey && scene?.subtitleKey)
}

export function formatSceneTtsEstimate(estimate) {
  if (!estimate) return 'No estimate available.'
  if (estimate.provider === 'edge' || estimate.estimateStatus === 'legacy-edge') {
    return 'Legacy Edge TTS (no Gemini/Sarvam charge)'
  }
  const currency = estimate.currency === 'INR'
    ? `INR ${Number(estimate.estimatedChargeInr || 0).toFixed(2)}`
    : `$${Number(estimate.estimatedChargeUsd || 0).toFixed(5)}`
  return `${estimate.provider} (${estimate.model}) · ${Number(estimate.characterCount || 0)} chars · ~${currency}`
}

export function formatJobTtsEstimate(jobEstimate) {
  if (!jobEstimate) return ''
  if (jobEstimate.provider === 'edge') return 'Legacy Edge TTS across all scenes'
  const usd = Number(jobEstimate.totalEstimatedUsd || 0)
  const inr = Number(jobEstimate.totalEstimatedInr || 0)
  const cost = inr > 0 ? `INR ${inr.toFixed(2)}` : `$${usd.toFixed(5)}`
  return `${Number(jobEstimate.sceneCount || 0)} scenes · ${Number(jobEstimate.totalCharacters || 0)} chars · ~${cost}`
}

export function resolveSceneTtsApprovalToken({ job, sceneIndex, actionKind, pendingApproval, now = Date.now() }) {
  if (!needsSceneTtsApproval(job, sceneIndex)) {
    return { ready: true, cached: true, token: '' }
  }
  if (!pendingApproval || pendingApproval.sceneIndex !== sceneIndex || pendingApproval.actionKind !== actionKind) {
    return { ready: false, reason: 'approval_required' }
  }
  if (!pendingApproval.confirmed) {
    return { ready: false, reason: 'confirmation_required' }
  }
  const expiresAtMs = Date.parse(pendingApproval.approval?.expiresAt || '')
  if (Number.isFinite(expiresAtMs) && expiresAtMs <= now) {
    return { ready: false, reason: 'approval_token_expired' }
  }
  const token = String(pendingApproval.approval?.token || '').trim()
  if (!token) {
    return { ready: false, reason: 'invalid_approval_token' }
  }
  return { ready: true, cached: false, token }
}
