export const PUBLISH_TARGET_OPTIONS = Object.freeze([
  { id: 'youtube', label: 'YouTube', status: 'Connected', autoPublish: true, formats: ['short', 'long'] },
  { id: 'aheadterra-blog', label: 'AheadTerra Blog', status: 'Connected', autoPublish: true, formats: ['short', 'long'] },
  { id: 'download-mp4', label: 'Download MP4', status: 'Connected', autoPublish: false, formats: ['short', 'long'] },
  { id: 'facebook-page', label: 'Facebook Page', status: 'Setup Required', autoPublish: false, formats: ['short', 'long'], maxDurationSeconds: 1200 },
  { id: 'instagram-reels', label: 'Instagram Reels', status: 'Setup Required', autoPublish: false, formats: ['short', 'long'], maxDurationSeconds: 900, warningDurationSeconds: 90, warningText: 'Reels API recommends ≤ 90s (max 900s).', longFormatWarning: 'Instagram Reels recommends 9:16 vertical; 16:9 Long videos may be cropped or letterboxed.' },
  { id: 'pinterest-video-pin', label: 'Pinterest Video Pin', status: 'Setup Required', autoPublish: false, formats: ['short', 'long'], maxDurationSeconds: 900, longFormatWarning: 'Pinterest API recommends vertical/square ratios (1:1, 2:3, 3:4, 4:5, 9:16, 1:2); verify how 16:9 displays on your pin.' },
  { id: 'whatsapp-status', label: 'WhatsApp Status (Manual Share)', status: 'Manual Share', autoPublish: false, formats: ['short'], warningDurationSeconds: 60, warningText: 'Status clips are typically ≤ 60s; split longer videos manually.' },
  { id: 'telegram-channel', label: 'Telegram Channel', status: 'Setup Required', autoPublish: false, formats: ['short', 'long'] },
  { id: 'linkedin', label: 'LinkedIn', status: 'Setup Required', autoPublish: false, formats: ['short', 'long'], maxDurationSeconds: 900 },
  { id: 'x', label: 'X', status: 'Setup Required', autoPublish: false, formats: ['short', 'long'], maxDurationSeconds: 1200 },
  { id: 'threads', label: 'Threads', status: 'Setup Required', autoPublish: false, formats: ['short', 'long'], maxDurationSeconds: 300, longFormatWarning: 'Threads recommends 9:16 vertical video; 16:9 Long videos may be cropped or padded in feed.' },
  { id: 'other', label: 'Other platform (Specify)', status: 'Manual Share', autoPublish: false, formats: ['short', 'long'] },
])

export const DEFAULT_PUBLISH_TARGETS = Object.freeze(['youtube', 'aheadterra-blog', 'download-mp4'])
export const PUBLISH_TARGET_IDS = Object.freeze(PUBLISH_TARGET_OPTIONS.map((item) => item.id))

export function evaluatePublishTarget(option, { videoFormat = 'short', durationSeconds = 60, youtubeConnection = null, facebookConnection = null, pinterestConnection = null, telegramConnection = null, linkedinConnection = null, xConnection = null, threadsConnection = null } = {}) {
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
  const warningParts = []
  if (option.warningDurationSeconds && Number.isFinite(duration) && duration > option.warningDurationSeconds && option.warningText) {
    warningParts.push(option.warningText)
  }
  if (format === 'long' && option.longFormatWarning) {
    warningParts.push(option.longFormatWarning)
  }
  const warning = warningParts.join(' ')
  let status = option.status
  if (option.id === 'youtube' && youtubeConnection) {
    status = (youtubeConnection.connected && youtubeConnection.verified) ? 'Connected' : 'Setup Required'
  } else if (option.id === 'facebook-page' && facebookConnection) {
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
  } else if (option.id === 'pinterest-video-pin' && pinterestConnection) {
    status = (pinterestConnection.connected && pinterestConnection.verified) ? 'Connected' : 'Setup Required'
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

export const BATCH_MANUAL_TARGET_IDS = Object.freeze(['whatsapp-status', 'other'])

export function buildBatchPublishPlan({
  job = null,
  publishTargets = null,
  currentPostId = '',
  youtubeConnection = null,
  facebookConnection = null,
  pinterestConnection = null,
  pinterestBoardId = '',
  telegramConnection = null,
  linkedinConnection = null,
  xConnection = null,
  threadsConnection = null,
} = {}) {
  const selectedIds = Array.isArray(publishTargets)
    ? publishTargets.map((item) => String(item || '').trim().toLowerCase()).filter(Boolean)
    : (Array.isArray(job?.publishTargets) ? job.publishTargets.map((item) => String(item || '').trim().toLowerCase()).filter(Boolean) : [])
  const selectedSet = new Set(selectedIds)
  const optionsById = new Map(PUBLISH_TARGET_OPTIONS.map((item) => [item.id, item]))
  const approved = Boolean(job?.approved && job?.outputUrl)

  const willPublish = []
  const willSkip = []
  const manualShare = []

  const getLabel = (option) => {
    if (option.id === 'other' && String(job?.otherPlatformLabel || '').trim()) {
      return `${option.label}: ${String(job.otherPlatformLabel).trim()}`
    }
    return option.label
  }

  for (const id of selectedSet) {
    const option = optionsById.get(id)
    if (!option) continue
    const label = getLabel(option)

    if (BATCH_MANUAL_TARGET_IDS.includes(id)) {
      manualShare.push({ id, label, reason: 'No API publishing available — share manually.' })
      continue
    }
    if (id === 'download-mp4') {
      manualShare.push({ id, label, reason: 'Use the Download MP4 button to save locally.' })
      continue
    }

    const evalState = evaluatePublishTarget(option, {
      videoFormat: job?.videoFormat,
      durationSeconds: job?.durationSeconds,
      youtubeConnection,
      facebookConnection,
      pinterestConnection,
      telegramConnection,
      linkedinConnection,
      xConnection,
      threadsConnection,
    })

    if (!evalState.supported) {
      willSkip.push({ id, label, reason: evalState.reason || 'Unsupported format or duration.' })
      continue
    }
    if (!approved) {
      willSkip.push({ id, label, reason: 'Approve the final video preview first.' })
      continue
    }

    if (id === 'aheadterra-blog') {
      if (!currentPostId && !job?.post) {
        willSkip.push({ id, label, reason: 'No linked AheadTerra Blog Post.' })
      } else if (job?.sitePublishedAt) {
        willSkip.push({ id, label, reason: 'Already published to AheadTerra Blog.' })
      } else {
        willPublish.push({ id, label, warning: '' })
      }
      continue
    }

    if (evalState.status !== 'Connected') {
      willSkip.push({ id, label, reason: `${label} is not connected or verified.` })
      continue
    }

    if (id === 'youtube') {
      if (job?.youtubeVideoId) willSkip.push({ id, label, reason: 'Already published to YouTube.' })
      else if (job?.status === 'uploading') willSkip.push({ id, label, reason: 'YouTube upload already in progress.' })
      else willPublish.push({ id, label, warning: evalState.warning })
    } else if (id === 'facebook-page') {
      if (job?.facebookVideoId) willSkip.push({ id, label, reason: 'Already published to Facebook Page.' })
      else if (job?.facebookPublishStatus === 'publishing') willSkip.push({ id, label, reason: 'Facebook publish already in progress.' })
      else if (job?.facebookPublishStatus === 'uncertain') willSkip.push({ id, label, reason: 'Previous Facebook publish outcome is uncertain.' })
      else willPublish.push({ id, label, warning: evalState.warning })
    } else if (id === 'instagram-reels') {
      if (job?.instagramMediaId) willSkip.push({ id, label, reason: 'Already published to Instagram Reels.' })
      else if (job?.instagramPublishStatus === 'publishing') willSkip.push({ id, label, reason: 'Instagram publish already in progress.' })
      else if (job?.instagramPublishStatus === 'uncertain') willSkip.push({ id, label, reason: 'Previous Instagram publish outcome is uncertain.' })
      else willPublish.push({ id, label, warning: evalState.warning })
    } else if (id === 'pinterest-video-pin') {
      if (job?.pinterestPinId) willSkip.push({ id, label, reason: 'Already published to Pinterest.' })
      else if (job?.pinterestPublishStatus === 'publishing') willSkip.push({ id, label, reason: 'Pinterest publish already in progress.' })
      else if (job?.pinterestPublishStatus === 'uncertain') willSkip.push({ id, label, reason: 'Previous Pinterest publish outcome is uncertain.' })
      else if (!String(pinterestBoardId || '').trim()) willSkip.push({ id, label, reason: 'Select a Pinterest board before publishing.' })
      else willPublish.push({ id, label, warning: evalState.warning })
    } else if (id === 'telegram-channel') {
      if (job?.telegramMessageId) willSkip.push({ id, label, reason: 'Already published to Telegram.' })
      else if (job?.telegramPublishStatus === 'publishing') willSkip.push({ id, label, reason: 'Telegram publish already in progress.' })
      else if (job?.telegramPublishStatus === 'uncertain') willSkip.push({ id, label, reason: 'Previous Telegram publish outcome is uncertain.' })
      else willPublish.push({ id, label, warning: evalState.warning })
    } else if (id === 'linkedin') {
      if (job?.linkedinPostUrn) willSkip.push({ id, label, reason: 'Already published to LinkedIn.' })
      else if (job?.linkedinPublishStatus === 'publishing') willSkip.push({ id, label, reason: 'LinkedIn publish already in progress.' })
      else if (job?.linkedinPublishStatus === 'uncertain') willSkip.push({ id, label, reason: 'Previous LinkedIn publish outcome is uncertain.' })
      else willPublish.push({ id, label, warning: evalState.warning })
    } else if (id === 'x') {
      if (job?.xPostId) willSkip.push({ id, label, reason: 'Already published to X.' })
      else if (job?.xPublishStatus === 'publishing') willSkip.push({ id, label, reason: 'X publish already in progress.' })
      else if (job?.xPublishStatus === 'uncertain') willSkip.push({ id, label, reason: 'Previous X publish outcome is uncertain.' })
      else willPublish.push({ id, label, warning: evalState.warning })
    } else if (id === 'threads') {
      if (job?.threadsPostId) willSkip.push({ id, label, reason: 'Already published to Threads.' })
      else if (job?.threadsPublishStatus === 'publishing') willSkip.push({ id, label, reason: 'Threads publish already in progress.' })
      else if (job?.threadsPublishStatus === 'uncertain') willSkip.push({ id, label, reason: 'Previous Threads publish outcome is uncertain.' })
      else willPublish.push({ id, label, warning: evalState.warning })
    }
  }

  return { willPublish, willSkip, manualShare }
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
