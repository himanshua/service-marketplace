export const PUBLISH_TARGET_OPTIONS = Object.freeze([
  { id: 'youtube', label: 'YouTube', status: 'Connected', autoPublish: true, formats: ['short', 'long'] },
  { id: 'aheadterra-blog', label: 'AheadTerra Blog', status: 'Connected', autoPublish: true, formats: ['short', 'long'] },
  { id: 'download-mp4', label: 'Download MP4', status: 'Connected', autoPublish: false, formats: ['short', 'long'] },
  { id: 'facebook-page', label: 'Facebook Page', status: 'Setup Required', autoPublish: false, formats: ['short', 'long'] },
  { id: 'instagram-reels', label: 'Instagram Reels', status: 'Setup Required', autoPublish: false, formats: ['short'], maxDurationSeconds: 180, warningDurationSeconds: 90, warningText: 'Reels API recommends ≤ 90s (max 180s).' },
  { id: 'pinterest-video-pin', label: 'Pinterest Video Pin', status: 'Setup Required', autoPublish: false, formats: ['short', 'long'], maxDurationSeconds: 900 },
  { id: 'whatsapp-status', label: 'WhatsApp Status (Manual Share)', status: 'Manual Share', autoPublish: false, formats: ['short'], warningDurationSeconds: 60, warningText: 'Status clips are typically ≤ 60s; split longer videos manually.' },
  { id: 'telegram-channel', label: 'Telegram Channel', status: 'Setup Required', autoPublish: false, formats: ['short', 'long'] },
  { id: 'linkedin', label: 'LinkedIn', status: 'Setup Required', autoPublish: false, formats: ['short', 'long'], maxDurationSeconds: 600 },
  { id: 'x', label: 'X', status: 'Setup Required', autoPublish: false, formats: ['short', 'long'], maxDurationSeconds: 1200 },
  { id: 'threads', label: 'Threads', status: 'Setup Required', autoPublish: false, formats: ['short'], maxDurationSeconds: 300 },
  { id: 'other', label: 'Other platform (Specify)', status: 'Manual Share', autoPublish: false, formats: ['short', 'long'] },
])

export const DEFAULT_PUBLISH_TARGETS = Object.freeze(['youtube', 'aheadterra-blog', 'download-mp4'])
export const PUBLISH_TARGET_IDS = Object.freeze(PUBLISH_TARGET_OPTIONS.map((item) => item.id))

export function evaluatePublishTarget(option, { videoFormat = 'short', durationSeconds = 60, facebookConnection = null, telegramConnection = null, linkedinConnection = null, xConnection = null, threadsConnection = null } = {}) {
  const format = videoFormat === 'long' ? 'long' : 'short'
  const duration = Number(durationSeconds || 0)
  if (!option.formats.includes(format)) {
    return {
      supported: false,
      status: 'Unsupported Format',
      reason: `${option.label} supports ${option.formats.join('/')} only (not ${format}).`,
      warning: '',
    }
  }
  if (option.maxDurationSeconds && Number.isFinite(duration) && duration > option.maxDurationSeconds) {
    return {
      supported: false,
      status: 'Unsupported Format',
      reason: `Max duration for ${option.label} is ${Math.round(option.maxDurationSeconds / 60 * 10) / 10} min (${option.maxDurationSeconds}s); current is ${duration}s.`,
      warning: '',
    }
  }
  const warning = option.warningDurationSeconds && Number.isFinite(duration) && duration > option.warningDurationSeconds
    ? option.warningText || ''
    : ''
  let status = option.status
  if (option.id === 'facebook-page' && facebookConnection) {
    if (facebookConnection.connected && facebookConnection.verified) {
      status = 'Connected'
    } else if (facebookConnection.oauthConfigured && !facebookConnection.connected) {
      status = 'Not Connected'
    } else {
      status = 'Setup Required'
    }
  } else if (option.id === 'instagram-reels' && facebookConnection) {
    const scopeSet = new Set(
      String(facebookConnection.scopes || '')
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean),
    )
    const hasInstagramScopes = scopeSet.has('instagram_basic') && scopeSet.has('instagram_content_publish')
    const hasInstagramAccount = Boolean(facebookConnection.instagramAccountId)
    const isVerifiedInstagram = Boolean(
      facebookConnection.connected
      && facebookConnection.verified
      && facebookConnection.instagramConnected
      && hasInstagramAccount
      && hasInstagramScopes,
    )
    status = isVerifiedInstagram ? 'Connected' : 'Setup Required'
  } else if (option.id === 'telegram-channel' && telegramConnection) {
    const isVerifiedTelegram = Boolean(
      telegramConnection.configured
      && telegramConnection.connected
      && telegramConnection.verified
      && telegramConnection.canPostMessages === true,
    )
    status = isVerifiedTelegram ? 'Connected' : 'Setup Required'
  } else if (option.id === 'linkedin' && linkedinConnection) {
    const isVerifiedLinkedIn = Boolean(
      linkedinConnection.connected
      && linkedinConnection.verified
      && linkedinConnection.canPublish === true,
    )
    status = isVerifiedLinkedIn ? 'Connected' : 'Setup Required'
  } else if (option.id === 'x' && xConnection) {
    const isVerifiedX = Boolean(
      xConnection.connected
      && xConnection.verified
      && xConnection.canPublish === true,
    )
    status = isVerifiedX ? 'Connected' : 'Setup Required'
  } else if (option.id === 'threads' && threadsConnection) {
    const isVerifiedThreads = Boolean(
      threadsConnection.connected
      && threadsConnection.verified
      && threadsConnection.canPublish === true,
    )
    status = isVerifiedThreads ? 'Connected' : 'Setup Required'
  }
  return {
    supported: true,
    status,
    reason: '',
    warning,
  }
}

export function normalizePublishTargetsForFormat(rawTargets, { videoFormat = 'short', durationSeconds = 60 } = {}) {
  if (!Array.isArray(rawTargets)) return []
  const allowedById = new Map(PUBLISH_TARGET_OPTIONS.map((item) => [item.id, item]))
  const seen = new Set()
  const out = []
  for (const item of rawTargets) {
    const id = String(item || '').trim().toLowerCase()
    if (!id || seen.has(id) || !allowedById.has(id)) continue
    const option = allowedById.get(id)
    if (!evaluatePublishTarget(option, { videoFormat, durationSeconds }).supported) continue
    seen.add(id)
    out.push(id)
  }
  return out
}
