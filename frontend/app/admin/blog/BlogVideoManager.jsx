"use client"

import { useEffect, useRef, useState } from 'react'
import { getBrowserAheadTerraJwt, getCmsEndpoints } from '../../../lib/cmsEndpoints'
import { normalizeEditorError, uploadPublicMedia, validatePublicMediaImageSize } from '../../../lib/mediaUpload'
import {
  formatJobTtsEstimate,
  formatSceneTtsEstimate,
  mapSceneTtsErrorReason,
  needsSceneTtsApproval,
  resolveSceneTtsApprovalToken,
} from '../../../lib/blogVideoSceneTts'
import { filterCatalogModels, filterCatalogVoices, listCatalogProviders } from '../../../lib/blogVoiceStudioState'
import AiVideoWriterModal from './AiVideoWriterModal'
import {
  PUBLISH_TARGET_OPTIONS,
  buildBatchPublishPlan,
  evaluatePublishTarget,
  normalizePublishTargetsForFormat,
} from '../../../lib/publishTargets'
import BlogVoiceStudio from './BlogVoiceStudio'
import UnifiedSeoModal from './UnifiedSeoModal'
import PersonalBrandingCtaPanel from './PersonalBrandingCtaPanel'

const FALLBACK_VOICE_CATALOG = {
  providers: [
    {
      id: 'gemini',
      displayName: 'Google Gemini TTS',
      configured: true,
      models: [
        { id: 'gemini-3.8-flash-lite-tts', displayName: 'Gemini 3.8 Flash-Lite TTS (Free)' },
        { id: 'gemini-3.8-flash-tts', displayName: 'Gemini 3.8 Flash TTS (Paid)' },
        { id: 'gemini-2.5-flash-tts', displayName: 'Gemini 2.5 Flash TTS (Paid)' },
        { id: 'gemini-2.5-pro-tts', displayName: 'Gemini 2.5 Pro TTS (Paid)' },
      ],
      languages: [
        { code: 'hi-IN', kind: 'hindi' },
        { code: 'en-IN', kind: 'english' },
      ],
      voices: [
        { provider: 'gemini', model: 'gemini-3.8-flash-lite-tts', voiceId: 'Achernar', displayName: 'Achernar', languageCode: 'hi-IN', languageKind: 'hindi', gender: 'female' },
        { provider: 'gemini', model: 'gemini-3.8-flash-lite-tts', voiceId: 'Achernar', displayName: 'Achernar', languageCode: 'en-IN', languageKind: 'english', gender: 'female' },
        { provider: 'gemini', model: 'gemini-3.8-flash-tts', voiceId: 'Achernar', displayName: 'Achernar', languageCode: 'hi-IN', languageKind: 'hindi', gender: 'female' },
        { provider: 'gemini', model: 'gemini-3.8-flash-tts', voiceId: 'Achernar', displayName: 'Achernar', languageCode: 'en-IN', languageKind: 'english', gender: 'female' },
        { provider: 'gemini', model: 'gemini-2.5-flash-tts', voiceId: 'Achernar', displayName: 'Achernar', languageCode: 'hi-IN', languageKind: 'hindi', gender: 'female' },
      ],
    },
    {
      id: 'sarvam',
      displayName: 'Sarvam Bulbul V4',
      configured: true,
      models: [
        { id: 'bulbul:v4-flash', displayName: 'Bulbul V4 Flash' },
      ],
      languages: [
        { code: 'hi-IN', kind: 'hindi' },
        { code: 'en-IN', kind: 'english' },
        { code: 'hi-IN', kind: 'hinglish' },
      ],
      voices: [
        { provider: 'sarvam', model: 'bulbul:v4-flash', voiceId: 'roopa_hi_narration', displayName: 'Roopa', languageCode: 'hi-IN', languageKind: 'hindi', gender: 'female' },
        { provider: 'sarvam', model: 'bulbul:v4-flash', voiceId: 'anand_hi_documentary', displayName: 'Anand', languageCode: 'hi-IN', languageKind: 'hindi', gender: 'male' },
      ],
    },
  ],
}

const ZODIAC_MATCH_ALIASES = [
  ['aries', 'mesh', 'मेष', 'ram'],
  ['taurus', 'vrish', 'वृषभ', 'bull'],
  ['gemini', 'mithun', 'मिथुन'],
  ['cancer', 'kark', 'कर्क'],
  ['leo', 'singh', 'सिंह', 'lion'],
  ['virgo', 'kanya', 'कन्या'],
  ['libra', 'tula', 'तुला'],
  ['scorpio', 'vrishchik', 'वृश्चिक'],
  ['sagittarius', 'dhanu', 'धनु'],
  ['capricorn', 'makar', 'मकर'],
  ['aquarius', 'kumbh', 'कुंभ'],
  ['pisces', 'meen', 'मीन'],
]

function escapeRegexForZodiac(value) {
  return String(value || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function detectJobZodiac(value) {
  const text = String(value || '').toLowerCase()
  let identity = ''
  let firstMatch = Number.POSITIVE_INFINITY
  for (const aliases of ZODIAC_MATCH_ALIASES) {
    for (const alias of aliases) {
      const re = new RegExp(`(^|[^\\p{L}\\p{N}])${escapeRegexForZodiac(alias.toLowerCase())}([^\\p{L}\\p{N}]|$)`, 'u')
      const match = re.exec(text)
      if (match && match.index < firstMatch) {
        identity = aliases[0]
        firstMatch = match.index
      }
    }
  }
  return identity
}

function mediaMatchesJobZodiac(item, job, sceneVisualMediaId = '') {
  if (sceneVisualMediaId && String(item?.id || '') === String(sceneVisualMediaId)) return true
  const jobText = `${job?.title || ''} ${(job?.scenes || []).map((s) => `${s?.heading || ''} ${s?.narration || ''}`).join(' ')}`
  const requestedZodiac = detectJobZodiac(jobText)
  if (!requestedZodiac) return true
  const hay = `${item?.altText || ''} ${item?.caption || ''} ${item?.filename || ''}`.toLowerCase()
  const mediaZodiac = detectJobZodiac(hay)
  if (mediaZodiac && mediaZodiac !== requestedZodiac) return false
  const marsMedia = /(^|[^\p{L}\p{N}])(mars|mangal|मंगल)([^\p{L}\p{N}]|$)/u.test(hay)
  const marsRequested = /(^|[^\p{L}\p{N}])(mars|mangal|मंगल)([^\p{L}\p{N}]|$)/u.test(jobText.toLowerCase())
  if (marsMedia && !marsRequested && requestedZodiac !== 'aries' && requestedZodiac !== 'scorpio') return false
  return true
}

const DURATIONS = {
  short: [24, 60, 90, 120, 180],
  long: [300, 480, 600, 900, 1200],
}
const PRIMARY_THUMBNAIL_REQUEST_TIMEOUT_MS = 180_000

const ERROR_MESSAGES = {
  approved_output_immutable: 'This output is already approved. Create a separate job to generate another video.',
  generation_not_ready: 'This job is not in a generation-ready state.',
  preview_required: 'A finalized preview and permanent output are required.',
  approval_required: 'Approve the current preview before using this action.',
  video_generation_in_progress: 'Scene generation is already in progress.',
  youtube_upload_in_progress: 'A YouTube upload is already in progress.',
  youtube_not_configured: 'YouTube upload credentials are not configured on the CMS.',
  youtube_not_connected: 'Connect and verify the expected YouTube channel first.',
  youtube_channel_mismatch: 'The connected Google account does not own the expected AheadTerra channel.',
  youtube_channel_unverified: 'Reconnect and verify @himanshutiwari8855 before uploading.',
  approval_token_expired: 'Scene TTS approval token expired. Request a fresh cost estimate before continuing.',
  approval_already_consumed: 'This single-use Scene TTS approval token was already consumed. Request a new estimate.',
  approval_request_mismatch: 'Scene narration or voice settings changed after approval. Request a fresh cost estimate.',
  invalid_approval_token: 'A valid single-use Scene TTS approval token is required.',
  scene_tts_spend_ceiling_exceeded: 'Estimated scene TTS cost exceeds the configured safety spending ceiling.',
  scene_tts_rate_limit_exceeded: 'Scene TTS call limit reached for the current safety window.',
  provider_calls_disabled: 'Scene TTS provider calls are currently disabled by server configuration.',
  scene_visual_approval_required: 'Approve each face-free scene image before rendering.',
  scene_visual_required: 'Select or generate a scene image before approving it.',
}

function buildDefaultThumbnailPrompt(job) {
  if (!job) return ''
  const isShort = job.videoFormat !== 'long'
  const aspectLabel = isShort ? 'vertical 9:16 portrait' : 'modern 16:9 widescreen'
  const title = String(job.title || '').replace(/\s*#Shorts\b/gi, '').replace(/\s+/g, ' ').trim().slice(0, 120)
  const sceneThemes = (Array.isArray(job.scenes) ? job.scenes : [])
    .slice(0, 3)
    .map((s) => String(s?.overlayText || s?.heading || '').replace(/\s+/g, ' ').trim())
    .filter(Boolean)
    .join(', ')
  const scriptSnippet = String(job.script || (job.scenes || []).map((s) => s?.narration || '').join(' '))
    .replace(/\[[^\]]*\]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 700)
  const base = [title, sceneThemes ? `Key themes: ${sceneThemes}` : '', scriptSnippet].filter(Boolean).join('. ').slice(0, 1100)
  if (!base) return ''
  return `Premium photorealistic YouTube thumbnail background about: ${base}. Bright natural lighting, expressive focal subject, high contrast, ${aspectLabel} composition, clean negative space for typography, no text, no letters, no watermark.`.slice(0, 1600)
}

function postLanguageLabel(postItem, jobItem = null) {
  const lang = String(postItem?.language || '').toLowerCase()
  if (lang === 'hi') return 'Hindi'
  if (lang === 'en') return 'English'
  const kind = String(jobItem?.languageKind || '').toLowerCase()
  if (kind === 'english') return 'English'
  if (kind === 'hinglish') return 'Hinglish'
  if (kind === 'hindi') return 'Hindi'
  return 'Hindi'
}

function isValidHttpsMediaUrl(rawUrl) {
  try {
    const parsed = new URL(String(rawUrl || '').trim())
    return parsed.protocol === 'https:' && Boolean(parsed.hostname)
  } catch {
    return false
  }
}

export default function BlogVideoManager({ post = null, posts = [], onClose, mode = 'modal' }) {
  const isPageMode = mode === 'page'
  const [selectedPost, setSelectedPost] = useState(post || null)
  const [availablePosts, setAvailablePosts] = useState(() => (Array.isArray(posts) && posts.length ? posts : (post ? [post] : [])))
  const [postSearch, setPostSearch] = useState('')
  const [postPage, setPostPage] = useState(1)
  const [postTotalPages, setPostTotalPages] = useState(1)
  const [loadingPosts, setLoadingPosts] = useState(false)
  const [videoFormat, setVideoFormat] = useState('short')
  const [videoMode, setVideoMode] = useState('full-face-lipsync')
  const [burnSubtitles, setBurnSubtitles] = useState(true)
  const [showContactBranding, setShowContactBranding] = useState(true)
  const [otherPlatformLabelDraft, setOtherPlatformLabelDraft] = useState('')
  const [backgroundMusicId, setBackgroundMusicId] = useState('')
  const [backgroundMusicVolume, setBackgroundMusicVolume] = useState(0.1)
  const [queueState, setQueueState] = useState('idle')
  const [durationSeconds, setDurationSeconds] = useState(60)
  const [voiceCatalog, setVoiceCatalog] = useState(FALLBACK_VOICE_CATALOG)
  const [voiceProvider, setVoiceProvider] = useState('')
  const [voiceModel, setVoiceModel] = useState('')
  const [voiceId, setVoiceId] = useState('')
  const [voiceLanguageKind, setVoiceLanguageKind] = useState('')
  const [jobVoiceProvider, setJobVoiceProvider] = useState('gemini')
  const [jobVoiceModel, setJobVoiceModel] = useState('gemini-3.8-flash-lite-tts')
  const [jobVoiceLanguageKind, setJobVoiceLanguageKind] = useState('hindi')
  const [jobVoiceId, setJobVoiceId] = useState('Achernar')
  const [avatarId, setAvatarId] = useState('')
  const [personalAvatar, setPersonalAvatar] = useState(null)
  const [brandingCtaSettings, setBrandingCtaSettings] = useState(null)
  const [media, setMedia] = useState([])
  const [jobs, setJobs] = useState([])
  const [active, setActive] = useState(null)
  const [script, setScript] = useState('')
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')
  const [working, setWorking] = useState('')
  const [actionFeedback, setActionFeedback] = useState({})
  const [syncQuotaConfirmed, setSyncQuotaConfirmed] = useState(false)
  const [syncLabsQuota, setSyncLabsQuota] = useState(null)
  const [sceneTtsApproval, setSceneTtsApproval] = useState(null)
  const [sceneImageErrors, setSceneImageErrors] = useState([])
  const [sceneImageDiagnostics, setSceneImageDiagnostics] = useState({})
  const [bulkAudioState, setBulkAudioState] = useState({ running: false, current: 0, total: 0, errors: {} })
  const [bulkActionState, setBulkActionState] = useState({ key: '', running: false, current: 0, total: 0, label: '', errors: {} })
  const [copiedDiagScene, setCopiedDiagScene] = useState(null)
  const [youtubeConnection, setYoutubeConnection] = useState({ connected: false, verified: false })
  const [facebookConnection, setFacebookConnection] = useState({ connected: false, verified: false, oauthConfigured: false })
  const [facebookFeedback, setFacebookFeedback] = useState(null)
  const [facebookBusy, setFacebookBusy] = useState(false)
  const [pinterestConnection, setPinterestConnection] = useState({ connected: false, verified: false, oauthConfigured: false })
  const [pinterestBoards, setPinterestBoards] = useState([])
  const [pinterestBoardId, setPinterestBoardId] = useState('')
  const [pinterestFeedback, setPinterestFeedback] = useState(null)
  const [pinterestBusy, setPinterestBusy] = useState(false)
  const [telegramConnection, setTelegramConnection] = useState({ configured: false, connected: false, verified: false, canPostMessages: false })
  const [linkedinConnection, setLinkedinConnection] = useState({ connected: false, verified: false, oauthConfigured: false, canPublish: false })
  const [linkedinFeedback, setLinkedinFeedback] = useState(null)
  const [linkedinBusy, setLinkedinBusy] = useState(false)
  const [xConnection, setXConnection] = useState({ connected: false, verified: false, oauthConfigured: false, canPublish: false })
  const [xFeedback, setXFeedback] = useState(null)
  const [xBusy, setXBusy] = useState(false)
  const [threadsConnection, setThreadsConnection] = useState({ connected: false, verified: false, oauthConfigured: false, canPublish: false })
  const [threadsFeedback, setThreadsFeedback] = useState(null)
  const [threadsBusy, setThreadsBusy] = useState(false)
  const [threadsHistory, setThreadsHistory] = useState([])
  const [threadsHistoryLoading, setThreadsHistoryLoading] = useState(false)
  const [threadsConfirmOpen, setThreadsConfirmOpen] = useState(false)
  const [batchPublishModalOpen, setBatchPublishModalOpen] = useState(false)
  const [batchPublishRunning, setBatchPublishRunning] = useState(false)
  const batchPublishInFlightRef = useRef(false)
  const finalizePollTimerRef = useRef(null)
  const finalizePollCancelledRef = useRef(false)
  const stopFinalizePolling = () => {
    finalizePollCancelledRef.current = true
    if (finalizePollTimerRef.current) {
      clearTimeout(finalizePollTimerRef.current)
      finalizePollTimerRef.current = null
    }
  }
  const [batchPublishRows, setBatchPublishRows] = useState([])
  useEffect(() => {
    setThreadsConfirmOpen(false)
    setBatchPublishModalOpen(false)
    setBatchPublishRows([])
    stopFinalizePolling()
  }, [active?.id])
  useEffect(() => () => stopFinalizePolling(), [])
  useEffect(() => {
    if ((!threadsConfirmOpen && !batchPublishModalOpen) || typeof window === 'undefined') return undefined
    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        setThreadsConfirmOpen(false)
        if (!batchPublishRunning) setBatchPublishModalOpen(false)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [threadsConfirmOpen, batchPublishModalOpen, batchPublishRunning])
  const [youtubeUrlInput, setYoutubeUrlInput] = useState('')
  const [youtubePrivacyStatus, setYoutubePrivacyStatus] = useState('public')
  const [youtubeMadeForKids, setYoutubeMadeForKids] = useState(false)
  const [youtubeAlteredContent, setYoutubeAlteredContent] = useState(false)
  const [youtubePlaylistId, setYoutubePlaylistId] = useState('')
  const [youtubePlaylistTitle, setYoutubePlaylistTitle] = useState('')
  const [youtubePlaylists, setYoutubePlaylists] = useState([])
  const [youtubePlaylistsError, setYoutubePlaylistsError] = useState('')
  const [youtubeUploadSummary, setYoutubeUploadSummary] = useState(null)
  const [editingSceneScript, setEditingSceneScript] = useState(null)
  const [activeWriter, setActiveWriter] = useState('')
  const [cloudflareReadiness, setCloudflareReadiness] = useState(null)
  const [primaryHeadlineDrafts, setPrimaryHeadlineDrafts] = useState({})
  const [primaryPromptDraft, setPrimaryPromptDraft] = useState('')
  const [primaryThumbnailRequestStates, setPrimaryThumbnailRequestStates] = useState({})
  const [supportingVisualIds, setSupportingVisualIds] = useState([])
  const [scenePromptDrafts, setScenePromptDrafts] = useState({})
  const [sceneImageUpdateStatus, setSceneImageUpdateStatus] = useState({})
  const [sceneImageUpdateMessage, setSceneImageUpdateMessage] = useState({})
  const [seoModalOpen, setSeoModalOpen] = useState(false)
  const [uploadSeoPreview, setUploadSeoPreview] = useState(null)
  const avatarInput = useRef(null)
  const queuePauseRef = useRef(false)
  const primaryThumbnailRequestsInFlightRef = useRef(new Set())
  const pendingPrimaryThumbnailRequestIdsRef = useRef({})
  const sceneImageUpdateInFlightRef = useRef(new Set())
  const bulkAudioInFlightRef = useRef(false)
  const bulkActionInFlightRef = useRef(false)
  const activeJobRef = useRef(active)
  activeJobRef.current = active

  useEffect(() => {
    setScenePromptDrafts({})
    setSceneImageUpdateStatus({})
    setSceneImageUpdateMessage({})
    setUploadSeoPreview(null)
    setYoutubeUploadSummary(null)
    setPrimaryPromptDraft(
      String(active?.primaryThumbnailCandidates?.[0]?.visualPrompt || '').trim()
      || buildDefaultThumbnailPrompt(active),
    )
    const readSavedPrefs = () => {
      try {
        const raw = typeof window !== 'undefined' && window.localStorage
          ? window.localStorage.getItem('aheadterra_youtube_upload_prefs_v1')
          : ''
        return raw ? JSON.parse(raw) : {}
      } catch {
        return {}
      }
    }
    const saved = readSavedPrefs()
    const requiresSynthetic = (job) => {
      const mode = String(job?.videoMode || '').trim()
      if (mode === 'full-face-lipsync' || mode === 'hybrid-face-scenes') return true
      const scenes = Array.isArray(job?.scenes) ? job.scenes : []
      return scenes.some((scene) => scene?.sceneMode === 'avatar-lipsync' || scene?.provider === 'sync-labs')
    }
    const defaultAltered = requiresSynthetic(active)
    setYoutubePrivacyStatus(active?.youtubePrivacyStatus || saved?.privacyStatus || 'public')
    setYoutubeMadeForKids(
      typeof active?.youtubeMadeForKids === 'boolean' && active?.youtubeVideoId
        ? active.youtubeMadeForKids
        : (typeof saved?.madeForKids === 'boolean' ? saved.madeForKids : false),
    )
    setYoutubeAlteredContent(
      active?.youtubeVideoId
        ? Boolean(active.youtubeAlteredContent)
        : (defaultAltered || Boolean(active?.youtubeAlteredContent)),
    )
    setYoutubePlaylistId(String(active?.youtubePlaylistId || saved?.playlistId || ''))
    setYoutubePlaylistTitle(String(active?.youtubePlaylistTitle || saved?.playlistTitle || ''))
    if (!active?.id || !active?.postId) return
    let cancelled = false
    request({
      action: 'get-seo-metadata',
      postId: active.postId,
      jobId: active.id,
      videoFormat: active.videoFormat || 'short',
    }).then((payload) => {
      if (!cancelled && payload?.seoMetadata?.uploadPreview) {
        setUploadSeoPreview(payload.seoMetadata.uploadPreview)
      }
    }).catch(() => {})
    return () => { cancelled = true }
  }, [active?.id])

  const token = () => getBrowserAheadTerraJwt()
  const request = async (body, { signal } = {}) => {
    const response = await fetch('/api/admin/blog/videos', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token()}`,
      },
      body: JSON.stringify(body),
      cache: 'no-store',
      signal,
    })
    const payload = await response.json().catch(() => ({}))
    if (!response.ok || !payload?.ok) {
      const operationError = new Error(payload?.message || ERROR_MESSAGES[payload?.reason] || payload?.reason || 'Video operation failed.')
      operationError.payload = payload
      if (payload?.job) operationError.job = payload.job
      if (payload?.connection) operationError.connection = payload.connection
      throw operationError
    }
    return payload
  }

  useEffect(() => {
    const postFilter = post?.id ? { postId: post.id } : {}
    Promise.all([
      request({ action: 'list', ...postFilter }),
      request({ action: 'vlog-settings' }),
      request({ action: 'youtube-status' }),
      fetch('/api/admin/blog/facebook', { headers: { Authorization: `Bearer ${token()}` }, cache: 'no-store' })
        .then((response) => response.ok ? response.json() : null)
        .catch(() => null),
      fetch('/api/admin/blog/pinterest', { headers: { Authorization: `Bearer ${token()}` }, cache: 'no-store' })
        .then((response) => response.ok ? response.json() : null)
        .catch(() => null),
      fetch('/api/admin/blog/linkedin', { headers: { Authorization: `Bearer ${token()}` }, cache: 'no-store' })
        .then((response) => response.ok ? response.json() : null)
        .catch(() => null),
      fetch('/api/admin/blog/x', { headers: { Authorization: `Bearer ${token()}` }, cache: 'no-store' })
        .then((response) => response.ok ? response.json() : null)
        .catch(() => null),
      fetch('/api/admin/blog/threads', { headers: { Authorization: `Bearer ${token()}` }, cache: 'no-store' })
        .then((response) => response.ok ? response.json() : null)
        .catch(() => null),
      request({ action: 'telegram-status' }).catch(() => null),
      fetch('/api/website-content/media', { headers: { Authorization: `Bearer ${token()}` }, cache: 'no-store' })
        .then((response) => response.ok ? response.json() : { docs: [] }),
      fetch('/api/admin/blog/voices', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token()}` },
        body: JSON.stringify({ action: 'capabilities' }),
        cache: 'no-store',
      }).then((response) => response.ok ? response.json() : null).catch(() => null),
      !post?.id
        ? fetch('/api/admin/blog?page=1', { headers: { Authorization: `Bearer ${token()}` }, cache: 'no-store' })
          .then((response) => response.ok ? response.json() : { docs: [] })
          .catch(() => ({ docs: [] }))
        : Promise.resolve(null),
    ]).then(([video, vlog, youtube, facebook, pinterest, linkedin, xAccount, threadsAccount, telegram, images, voiceCaps, blogList]) => {
      if (voiceCaps?.catalog?.providers?.length) {
        setVoiceCatalog(voiceCaps.catalog)
      }
      const loadedJobs = video.jobs || []
      setJobs(loadedJobs)
      if (post?.id) {
        const postJobs = loadedJobs.filter((item) => !item.postId || item.postId === post.id)
        const firstJob = postJobs[0] || null
        setActive(firstJob)
        setScript(firstJob?.script || '')
        syncJobVoiceDraft(firstJob)
      } else {
        setActive(null)
        setScript('')
      }
      if (blogList?.docs?.length) {
        setAvailablePosts((prev) => {
          const byId = new Map(prev.map((item) => [item.id, item]))
          for (const item of blogList.docs) byId.set(item.id, item)
          return Array.from(byId.values())
        })
        setPostPage(Number(blogList.page || 1))
        setPostTotalPages(Number(blogList.totalPages || 1))
      }
      setSyncLabsQuota(video.syncLabsQuota || null)
      setCloudflareReadiness(video.cloudflareReadiness || null)
      setYoutubeConnection(youtube.connection || { connected: false, verified: false })
      if (facebook?.connection) {
        setFacebookConnection(facebook.connection)
      }
      if (pinterest?.connection) {
        setPinterestConnection(pinterest.connection)
      }
      if (linkedin?.connection) {
        setLinkedinConnection(linkedin.connection)
      }
      if (xAccount?.connection) {
        setXConnection(xAccount.connection)
      }
      if (threadsAccount?.connection) {
        setThreadsConnection(threadsAccount.connection)
      }
      if (telegram?.connection) {
        setTelegramConnection(telegram.connection)
      }
      setPersonalAvatar(vlog.settings?.personalAvatar || null)
      setAvatarId(String(vlog.settings?.personalAvatar?.id || ''))
      setBrandingCtaSettings(vlog.settings?.brandingCta || null)
      setMedia(images.docs || [])
    }).catch((loadError) => setError(loadError.message))
  }, [post?.id]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (typeof window === 'undefined' || !window.location?.search) return
    const params = new URLSearchParams(window.location.search)
    const fbResult = params.get('facebook')
    if (fbResult === 'connected') {
      setFacebookFeedback({ type: 'success', text: 'Facebook Page connected successfully.' })
    } else if (fbResult === 'error') {
      const reason = String(params.get('reason') || 'unknown_error').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64)
      setFacebookFeedback({ type: 'error', text: `Facebook Page connection failed (${reason || 'unknown_error'}).` })
    }
    const pinResult = params.get('pinterest')
    if (pinResult === 'connected') {
      setPinterestFeedback({ type: 'success', text: 'Pinterest account connected successfully.' })
    } else if (pinResult === 'error') {
      const reason = String(params.get('reason') || 'unknown_error').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64)
      setPinterestFeedback({ type: 'error', text: `Pinterest connection failed (${reason || 'unknown_error'}).` })
    }
    const liResult = params.get('linkedin')
    if (liResult === 'connected') {
      setLinkedinFeedback({ type: 'success', text: 'LinkedIn profile connected successfully.' })
    } else if (liResult === 'error') {
      const reason = String(params.get('reason') || 'unknown_error').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64)
      setLinkedinFeedback({ type: 'error', text: `LinkedIn connection failed (${reason || 'unknown_error'}).` })
    }
    const xResult = params.get('x')
    if (xResult === 'connected') {
      setXFeedback({ type: 'success', text: 'X account connected successfully.' })
    } else if (xResult === 'error') {
      const reason = String(params.get('reason') || 'unknown_error').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64)
      setXFeedback({ type: 'error', text: `X connection failed (${reason || 'unknown_error'}).` })
    }
    const threadsResult = params.get('threads')
    if (threadsResult === 'connected') {
      setThreadsFeedback({ type: 'success', text: 'Threads account connected successfully.' })
    } else if (threadsResult === 'error') {
      const reason = String(params.get('reason') || 'unknown_error').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64)
      setThreadsFeedback({ type: 'error', text: `Threads connection failed (${reason || 'unknown_error'}).` })
    }
  }, [])

  const loadPinterestBoards = async () => {
    setPinterestBusy(true)
    setPinterestFeedback(null)
    try {
      const result = await perform('Load Pinterest boards', {
        action: 'pinterest-boards',
        postId: currentPostId,
        jobId: active?.id || '',
      })
      const items = Array.isArray(result?.boards) ? result.boards : []
      setPinterestBoards(items)
      if (!pinterestBoardId && items[0]?.id) setPinterestBoardId(String(items[0].id))
      if (!items.length) {
        setPinterestFeedback({ type: 'error', text: 'No Pinterest boards found. Create a board in Pinterest first.' })
      }
    } catch (loadError) {
      setPinterestFeedback({ type: 'error', text: loadError?.message || 'Failed to load Pinterest boards.' })
    } finally {
      setPinterestBusy(false)
    }
  }

  const disconnectPinterestAccount = async () => {
    const label = pinterestConnection.username ? `@${pinterestConnection.username}` : 'this Pinterest account'
    const confirmed = typeof window !== 'undefined' && typeof window.confirm === 'function'
      ? window.confirm(`Disconnect ${label} from AheadTerra?`)
      : false
    if (!confirmed) return
    setPinterestBusy(true)
    setPinterestFeedback(null)
    try {
      const response = await fetch('/api/admin/blog/pinterest', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token()}`,
        },
        body: JSON.stringify({ action: 'disconnect' }),
        cache: 'no-store',
      })
      const payload = await response.json().catch(() => ({}))
      if (!response.ok || !payload?.ok) {
        setPinterestFeedback({
          type: 'error',
          text: payload?.message || payload?.reason || 'Failed to disconnect Pinterest account.',
        })
        return
      }
      setPinterestConnection({
        hasConnection: false,
        connected: false,
        verified: false,
        oauthConfigured: Boolean(pinterestConnection.oauthConfigured),
        username: '',
      })
      setPinterestBoards([])
      setPinterestBoardId('')
      setPinterestFeedback({ type: 'success', text: 'Pinterest account disconnected.' })
    } catch (disconnectError) {
      setPinterestFeedback({
        type: 'error',
        text: disconnectError?.message || 'Failed to disconnect Pinterest account.',
      })
    } finally {
      setPinterestBusy(false)
    }
  }

  const disconnectLinkedInProfile = async () => {
    const label = linkedinConnection.displayName || 'this LinkedIn profile'
    const confirmed = typeof window !== 'undefined' && typeof window.confirm === 'function'
      ? window.confirm(`Disconnect ${label} from AheadTerra?`)
      : false
    if (!confirmed) return
    setLinkedinBusy(true)
    setLinkedinFeedback(null)
    try {
      const response = await fetch('/api/admin/blog/linkedin', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token()}`,
        },
        body: JSON.stringify({ action: 'disconnect' }),
        cache: 'no-store',
      })
      const payload = await response.json().catch(() => ({}))
      if (!response.ok || !payload?.ok) {
        setLinkedinFeedback({
          type: 'error',
          text: payload?.message || payload?.reason || 'Failed to disconnect LinkedIn profile.',
        })
        return
      }
      setLinkedinConnection({
        hasConnection: false,
        connected: false,
        verified: false,
        oauthConfigured: Boolean(linkedinConnection.oauthConfigured),
        displayName: '',
        authorUrn: '',
        canPublish: false,
      })
      setLinkedinFeedback({ type: 'success', text: 'LinkedIn profile disconnected.' })
    } catch (disconnectError) {
      setLinkedinFeedback({
        type: 'error',
        text: disconnectError?.message || 'Failed to disconnect LinkedIn profile.',
      })
    } finally {
      setLinkedinBusy(false)
    }
  }

  const disconnectXAccount = async () => {
    const label = xConnection.username ? `@${xConnection.username}` : 'this X account'
    const confirmed = typeof window !== 'undefined' && typeof window.confirm === 'function'
      ? window.confirm(`Disconnect ${label} from AheadTerra?`)
      : false
    if (!confirmed) return
    setXBusy(true)
    setXFeedback(null)
    try {
      const response = await fetch('/api/admin/blog/x', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token()}`,
        },
        body: JSON.stringify({ action: 'disconnect' }),
        cache: 'no-store',
      })
      const payload = await response.json().catch(() => ({}))
      if (!response.ok || !payload?.ok) {
        setXFeedback({
          type: 'error',
          text: payload?.message || payload?.reason || 'Failed to disconnect X account.',
        })
        return
      }
      setXConnection({
        hasConnection: false,
        connected: false,
        verified: false,
        oauthConfigured: Boolean(xConnection.oauthConfigured),
        username: '',
        displayName: '',
        canPublish: false,
      })
      setXFeedback({ type: 'success', text: 'X account disconnected.' })
    } catch (disconnectError) {
      setXFeedback({
        type: 'error',
        text: disconnectError?.message || 'Failed to disconnect X account.',
      })
    } finally {
      setXBusy(false)
    }
  }

  const loadThreadsHistory = async () => {
    setThreadsHistoryLoading(true)
    setThreadsFeedback(null)
    try {
      const response = await fetch('/api/admin/blog/threads?view=posts', {
        headers: { Authorization: `Bearer ${token()}` },
        cache: 'no-store',
      })
      const payload = await response.json().catch(() => ({}))
      if (!response.ok || !payload?.ok) {
        setThreadsFeedback({
          type: 'error',
          text: payload?.message || payload?.reason || 'Failed to load Threads post history.',
        })
        return
      }
      setThreadsHistory(Array.isArray(payload.posts) ? payload.posts : [])
      setThreadsFeedback({ type: 'success', text: 'Loaded private Threads post history.' })
    } catch (loadErr) {
      setThreadsFeedback({
        type: 'error',
        text: loadErr?.message || 'Failed to load Threads post history.',
      })
    } finally {
      setThreadsHistoryLoading(false)
    }
  }

  const disconnectThreadsAccount = async () => {
    const label = threadsConnection.username ? `@${threadsConnection.username}` : 'this Threads account'
    const confirmed = typeof window !== 'undefined' && typeof window.confirm === 'function'
      ? window.confirm(`Disconnect ${label} from AheadTerra?`)
      : false
    if (!confirmed) return
    setThreadsBusy(true)
    setThreadsFeedback(null)
    try {
      const response = await fetch('/api/admin/blog/threads', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token()}`,
        },
        body: JSON.stringify({ action: 'disconnect' }),
        cache: 'no-store',
      })
      const payload = await response.json().catch(() => ({}))
      if (!response.ok || !payload?.ok) {
        setThreadsFeedback({
          type: 'error',
          text: payload?.message || payload?.reason || 'Failed to disconnect Threads account.',
        })
        return
      }
      setThreadsConnection({
        hasConnection: false,
        connected: false,
        verified: false,
        oauthConfigured: Boolean(threadsConnection.oauthConfigured),
        username: '',
        displayName: '',
        canPublish: false,
      })
      setThreadsHistory([])
      setThreadsFeedback({ type: 'success', text: 'Threads account disconnected.' })
    } catch (disconnectError) {
      setThreadsFeedback({
        type: 'error',
        text: disconnectError?.message || 'Failed to disconnect Threads account.',
      })
    } finally {
      setThreadsBusy(false)
    }
  }

  const disconnectFacebookPage = async () => {
    const pageLabel = facebookConnection.pageName || facebookConnection.pageId || 'this Facebook Page'
    const confirmed = typeof window !== 'undefined' && typeof window.confirm === 'function'
      ? window.confirm(`Disconnect ${pageLabel} from AheadTerra?`)
      : false
    if (!confirmed) return
    setFacebookBusy(true)
    setFacebookFeedback(null)
    try {
      const response = await fetch('/api/admin/blog/facebook', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token()}`,
        },
        body: JSON.stringify({ action: 'disconnect' }),
        cache: 'no-store',
      })
      const payload = await response.json().catch(() => ({}))
      if (!response.ok || !payload?.ok) {
        setFacebookFeedback({
          type: 'error',
          text: payload?.message || payload?.reason || 'Failed to disconnect Facebook Page.',
        })
        return
      }
      setFacebookConnection({
        hasConnection: false,
        connected: false,
        verified: false,
        oauthConfigured: Boolean(facebookConnection.oauthConfigured),
        pageId: '',
        pageName: '',
      })
      setFacebookFeedback({ type: 'success', text: 'Facebook Page disconnected.' })
    } catch (disconnectError) {
      setFacebookFeedback({
        type: 'error',
        text: disconnectError?.message || 'Failed to disconnect Facebook Page.',
      })
    } finally {
      setFacebookBusy(false)
    }
  }

  const currentPostId = selectedPost?.id || active?.postId || ''

  const resolvePostForJob = (job) => {
    if (!job) return null
    if (selectedPost && (!job.postId || selectedPost.id === job.postId)) return selectedPost
    return availablePosts.find((item) => item.id === job.postId) || {
      id: job.postId,
      title: job.title || job.postId || 'Untitled Blog Post',
      language: job.languageKind === 'english' ? 'en' : 'hi',
    }
  }

  const selectBlogPost = (nextPostId) => {
    const nextPost = availablePosts.find((item) => item.id === nextPostId) || null
    setSelectedPost(nextPost)
    setSceneTtsApproval(null)
    setSceneImageErrors([])
    setScenePromptDrafts({})
    setSceneImageUpdateStatus({})
    setSceneImageUpdateMessage({})
    setError('')
    setStatus('')
    if (!nextPost) {
      setActive(null)
      setScript('')
      return
    }
    const matching = jobs.filter((item) => item.postId === nextPost.id)
    setActive(matching[0] || null)
    setScript(matching[0]?.script || '')
  }

  const fetchBlogPostsPage = async ({ nextPage = 1, query = postSearch, append = false } = {}) => {
    setLoadingPosts(true)
    setError('')
    try {
      const params = new URLSearchParams({ page: String(nextPage) })
      const trimmed = String(query || '').trim()
      if (trimmed) params.set('search', trimmed)
      const response = await fetch(`/api/admin/blog?${params.toString()}`, {
        headers: { Authorization: `Bearer ${token()}` },
        cache: 'no-store',
      })
      const payload = await response.json().catch(() => ({}))
      if (!response.ok || !payload?.ok) {
        throw new Error(payload?.message || 'Unable to search Blog posts.')
      }
      const docs = Array.isArray(payload.docs) ? payload.docs : []
      setAvailablePosts((prev) => {
        if (!append) return docs
        const byId = new Map(prev.map((item) => [item.id, item]))
        for (const item of docs) byId.set(item.id, item)
        return Array.from(byId.values())
      })
      setPostPage(Number(payload.page || nextPage))
      setPostTotalPages(Number(payload.totalPages || 1))
    } catch (searchError) {
      setError(searchError?.message || 'Unable to search Blog posts.')
    } finally {
      setLoadingPosts(false)
    }
  }

  const selectablePosts = selectedPost && !availablePosts.some((item) => item.id === selectedPost.id)
    ? [selectedPost, ...availablePosts]
    : availablePosts

  const selectJobFromList = (job) => {
    const matched = resolvePostForJob(job)
    if (matched?.id) setSelectedPost(matched)
    updateActive(job)
  }

  const syncJobVoiceDraft = (job) => {
    if (job?.voiceConfig?.provider) {
      setJobVoiceProvider(job.voiceConfig.provider)
      setJobVoiceModel(job.voiceConfig.model || '')
      setJobVoiceLanguageKind(job.voiceConfig.languageKind || 'hindi')
      setJobVoiceId(job.voiceConfig.voiceId || '')
    } else if (job) {
      setJobVoiceProvider('legacy-edge')
      setJobVoiceModel('')
      setJobVoiceLanguageKind('hindi')
      setJobVoiceId('')
    }
  }

  const updateActive = (job) => {
    setActive(job)
    setScript(job.script || '')
    setOtherPlatformLabelDraft(String(job.otherPlatformLabel || ''))
    setSceneTtsApproval(null)
    setSceneImageErrors([])
    setPrimaryHeadlineDrafts(Object.fromEntries(
      (job.primaryThumbnailCandidates || []).map((candidate, index) => [index, candidate.headline || '']),
    ))
    setSupportingVisualIds((job.visualTimeline || []).map((item) => item.visualMediaId || item.visualMedia || '').filter(Boolean))
    syncJobVoiceDraft(job)
    setJobs((items) => [job, ...items.filter((item) => item.id !== job.id)])
  }

  const perform = async (label, body) => {
    const actionKey = body.action
    setWorking(label)
    setError('')
    setStatus('')
    setActionFeedback((items) => ({ ...items, [actionKey]: { state: 'working', message: `${label}…` } }))
    try {
      const payload = await request(body)
      if (payload.job) updateActive(payload.job)
      const message = payload?.message || `${label} completed.`
      setStatus(message)
      setActionFeedback((items) => ({ ...items, [actionKey]: { state: 'success', message } }))
      return payload
    } catch (operationError) {
      if (operationError.job) updateActive(operationError.job)
      if (operationError.connection) setYoutubeConnection(operationError.connection)
      if (Array.isArray(operationError.payload?.sceneDiagnostics) && operationError.payload.sceneDiagnostics.length > 0) {
        setSceneImageDiagnostics((prev) => {
          const next = { ...prev }
          for (const item of operationError.payload.sceneDiagnostics) {
            if (Number.isInteger(item?.sceneIndex)) next[item.sceneIndex] = item
          }
          return next
        })
      } else if (actionKey === 'generate-scene-images' && Number.isInteger(body?.sceneIndex)) {
        setSceneImageDiagnostics((prev) => ({
          ...prev,
          [body.sceneIndex]: {
            sceneIndex: body.sceneIndex,
            status: 'failed',
            cacheStatus: body.bypassCache ? 'BYPASSED' : 'UNKNOWN',
            errorCode: operationError.payload?.reason || 'request_failed',
            errorMessage: operationError.message || 'Scene image generation failed without structured backend diagnostics.',
            rawPayload: operationError.payload || null,
          },
        }))
      }
      setError(operationError.message)
      setActionFeedback((items) => ({ ...items, [actionKey]: { state: 'error', message: operationError.message } }))
      return null
    } finally {
      setWorking('')
    }
  }

  const generatePrimaryThumbnails = async () => {
    const job = active
    const jobId = String(job?.id || '')
    if (!jobId || ['uploading', 'rendering'].includes(job.status) || primaryThumbnailRequestsInFlightRef.current.has(jobId)) return

    const editedPrompt = String(primaryPromptDraft || '').replace(/\s+/g, ' ').trim()
    if (editedPrompt.length > 1600) {
      setPrimaryThumbnailRequestStates((states) => ({
        ...states,
        [jobId]: { status: 'error', message: 'Visual prompt must be 1600 characters or fewer.' },
      }))
      return
    }

    const estimate = Number(cloudflareReadiness?.primaryCandidateNeurons || 105)
    const hasExisting = Boolean(job.primaryThumbnailCandidates?.[0]?.compositeMediaUrl)
    const aspectLabel = job.videoFormat === 'long' ? '16:9' : '9:16'
    if (!window.confirm(`${hasExisting ? 'Regenerate' : 'Generate'} 1 Cloudflare ${aspectLabel} thumbnail for approximately ${estimate} Neurons? This uses the Free-tier quota only.`)) return

    const confirmReplaceApproved = activeJobRef.current?.primaryThumbnailApproved === true
      ? window.confirm('An approved thumbnail already exists. Generate a replacement preview? Your current approved thumbnail stays intact until you explicitly approve the new one.')
      : false
    if (activeJobRef.current?.primaryThumbnailApproved === true && !confirmReplaceApproved) {
      setPrimaryThumbnailRequestStates((states) => {
        const next = { ...states }
        delete next[jobId]
        return next
      })
      return
    }

    primaryThumbnailRequestsInFlightRef.current.add(jobId)
    setPrimaryThumbnailRequestStates((states) => ({
      ...states,
      [jobId]: { status: 'working', message: hasExisting ? 'Regenerating thumbnail…' : 'Generating thumbnail…' },
    }))
    await new Promise((resolve) => setTimeout(resolve, 0))
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), PRIMARY_THUMBNAIL_REQUEST_TIMEOUT_MS)

    const saveReturnedJob = (returnedJob) => {
      if (String(activeJobRef.current?.id || '') === jobId) {
        updateActive(returnedJob)
      } else {
        setJobs((items) => [returnedJob, ...items.filter((item) => item.id !== returnedJob.id)])
      }
    }

    const headlineDraft = primaryHeadlineDrafts[0] !== undefined ? String(primaryHeadlineDrafts[0] || '') : undefined
    const requestSignature = JSON.stringify({
      prompt: editedPrompt,
      headline: headlineDraft ?? String(job.primaryThumbnailCandidates?.[0]?.headline || ''),
    })
    const existingPending = pendingPrimaryThumbnailRequestIdsRef.current[jobId]
    const cloudflareRequestId = existingPending?.signature === requestSignature && existingPending?.requestId
      ? existingPending.requestId
      : (globalThis.crypto?.randomUUID?.() || String(Date.now()))
    pendingPrimaryThumbnailRequestIdsRef.current[jobId] = {
      requestId: cloudflareRequestId,
      signature: requestSignature,
    }

    try {
      const payload = await request({
        action: 'generate-primary-thumbnail',
        postId: currentPostId,
        jobId,
        candidateIndex: 0,
        ...(editedPrompt ? { customPrompt: editedPrompt } : {}),
        ...(headlineDraft !== undefined ? { headline: headlineDraft } : {}),
        confirmedEstimatedNeurons: true,
        ...(confirmReplaceApproved ? { confirmReplaceApproved: true } : {}),
        cloudflareRequestId,
      }, { signal: controller.signal })

      const returnedJob = payload.job
      const candidates = returnedJob?.primaryThumbnailCandidates
      if (
        String(returnedJob?.id || '') !== jobId
        || !Array.isArray(candidates)
        || !candidates[0]?.compositeMediaUrl
      ) {
        throw new Error('Thumbnail generation did not return a valid image. Refresh this job before retrying.')
      }

      delete pendingPrimaryThumbnailRequestIdsRef.current[jobId]
      saveReturnedJob(returnedJob)
      setPrimaryPromptDraft(String(candidates[0]?.visualPrompt || editedPrompt))
      setPrimaryThumbnailRequestStates((states) => ({
        ...states,
        [jobId]: { status: 'success', message: 'Thumbnail ready. Review and click Approve Thumbnail to finalize.' },
      }))
    } catch (requestError) {
      if (requestError.job && String(requestError.job.id || '') === jobId) {
        saveReturnedJob(requestError.job)
      }
      const message = requestError.name === 'AbortError'
        ? 'Thumbnail generation timed out. Previous thumbnail and approval were preserved.'
        : requestError.message || 'Thumbnail generation failed. Previous thumbnail and approval were preserved.'
      const lockRecovery = requestError.payload?.lockRecovery || null
      setPrimaryThumbnailRequestStates((states) => ({
        ...states,
        [jobId]: { status: 'error', message, ...(lockRecovery ? { lockRecovery } : {}) },
      }))
    } finally {
      clearTimeout(timeoutId)
      primaryThumbnailRequestsInFlightRef.current.delete(jobId)
    }
  }

  const releaseStaleThumbnailLock = async () => {
    const job = active
    const jobId = String(job?.id || '')
    if (!jobId || ['uploading', 'rendering'].includes(job.status) || primaryThumbnailRequestsInFlightRef.current.has(jobId)) return
    const lockRecovery = primaryThumbnailRequestStates[jobId]?.lockRecovery
    if (!lockRecovery?.eligible) return
    if (!window.confirm('Clear this verified stale primary thumbnail lock? No Cloudflare request will be sent and no Neurons will be used. You can generate a new thumbnail afterwards.')) return

    primaryThumbnailRequestsInFlightRef.current.add(jobId)
    setPrimaryThumbnailRequestStates((states) => ({
      ...states,
      [jobId]: { status: 'working', message: 'Clearing verified stale thumbnail lock…' },
    }))
    try {
      const payload = await request({
        action: 'release-stale-primary-thumbnail-lock',
        postId: currentPostId,
        jobId,
        confirmReleaseStaleLock: true,
      })
      if (payload?.job && String(payload.job.id || '') === jobId) {
        updateActive(payload.job)
      }
      setPrimaryThumbnailRequestStates((states) => ({
        ...states,
        [jobId]: { status: 'success', message: 'Stale thumbnail lock cleared. Click Generate Thumbnail when you are ready.' },
      }))
    } catch (requestError) {
      const message = requestError.message || 'Could not clear the stale thumbnail lock.'
      const nextRecovery = requestError.payload?.lockRecovery || null
      setPrimaryThumbnailRequestStates((states) => ({
        ...states,
        [jobId]: { status: 'error', message, ...(nextRecovery ? { lockRecovery: nextRecovery } : {}) },
      }))
    } finally {
      primaryThumbnailRequestsInFlightRef.current.delete(jobId)
    }
  }

  useEffect(() => {
    if (active?.syncLabsTest
      && ['PENDING', 'PROCESSING'].includes(String(active.syncLabsTest.providerStatus || '').toUpperCase())
      && !working) {
      const timer = window.setTimeout(() => {
        perform('Poll 15-second Sync Labs Test', {
          action: 'sync-labs-test-poll',
          postId: currentPostId,
          jobId: active.id,
          videoFormat: active.videoFormat,
          videoMode: active.videoMode,
          durationSeconds: active.durationSeconds,
        })
      }, 5000)
      return () => window.clearTimeout(timer)
    }
    const sceneIndex = (active?.scenes || []).findIndex((scene) => (
      scene.provider === 'sync-labs'
      && (
        ['PENDING', 'PROCESSING'].includes(String(scene.providerStatus || '').toUpperCase())
        || (scene.providerStatus === 'SUBMISSION_UNKNOWN' && scene.providerGenerationId)
      )
    ))
    if (sceneIndex < 0 || !active?.id || working) return undefined
    const timer = window.setTimeout(() => {
      perform(`Poll Sync Labs scene ${sceneIndex + 1}`, {
        action: 'sync-labs-poll',
        postId: currentPostId,
        jobId: active.id,
        sceneIndex,
        videoFormat: active.videoFormat,
        videoMode: active.videoMode,
        durationSeconds: active.durationSeconds,
      })
    }, 5000)
    return () => window.clearTimeout(timer)
  }, [active?.id, active?.updatedAt, active?.scenes, working]) // eslint-disable-line react-hooks/exhaustive-deps

  const createJob = async () => {
    if (working) return
    if (!selectedPost?.id) {
      setError('Select an existing Blog Post before creating a new video.')
      return
    }
    const clientRequestId = typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `req-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
    const payload = await perform('Create video job', {
      action: 'create',
      postId: selectedPost.id,
      clientRequestId,
      videoFormat,
      videoMode,
      burnSubtitles,
      showContactBranding,
      ...(backgroundMusicId ? { backgroundMusicId, backgroundMusicVolume } : {}),
      durationSeconds,
      avatarId,
      ...(voiceProvider ? { voiceProvider, voiceModel, voiceId } : {}),
      ...(voiceLanguageKind ? { languageKind: voiceLanguageKind } : {}),
    })
    if (payload?.job) updateActive(payload.job)
  }

  const runAiVideoWriter = async ({ writerKind, topic, tone, targetAudience, keyPoints, callToAction, threeParagraphMode, introHook, sectionPlan, targetSceneCount, visualStyle, conclusion, videoFormat: fmt, durationSeconds: dur, languageKind: lang, voiceProvider: prov, voiceModel: mod, voiceId: vid, showContactBranding: writerContactBranding, publishTargets: writerPublishTargets, otherPlatformLabel: writerOtherPlatformLabel }) => {
    const cleanTopic = String(topic || '').trim()
    if (working || (!selectedPost?.id && !cleanTopic)) return
    const clientRequestId = `writer-${writerKind}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
    const resolvedContactBranding = typeof writerContactBranding === 'boolean' ? writerContactBranding : showContactBranding
    const resolvedPublishTargets = Array.isArray(writerPublishTargets)
      ? normalizePublishTargetsForFormat(writerPublishTargets, { videoFormat: fmt, durationSeconds: dur })
      : []
    const created = await perform(`Create ${writerKind} video job`, {
      action: 'create',
      ...(selectedPost?.id ? { postId: selectedPost.id } : {}),
      ...(cleanTopic ? { topic: cleanTopic } : {}),
      clientRequestId,
      videoFormat: fmt,
      videoMode: 'face-free-scenes',
      burnSubtitles: true,
      showContactBranding: Boolean(resolvedContactBranding),
      publishTargets: resolvedPublishTargets,
      ...(resolvedPublishTargets.includes('other') && writerOtherPlatformLabel ? { otherPlatformLabel: String(writerOtherPlatformLabel).trim() } : {}),
      durationSeconds: dur,
      voiceProvider: prov,
      voiceModel: mod,
      voiceId: vid,
      languageKind: lang,
    })
    if (!created?.job) return
    const scripted = await perform('Generate AI script', {
      action: 'script',
      ...(selectedPost?.id ? { postId: selectedPost.id } : {}),
      jobId: created.job.id,
      writerKind,
      topic: cleanTopic,
      tone,
      targetAudience,
      keyPoints,
      callToAction,
      ...(threeParagraphMode ? { threeParagraphMode: true } : {}),
      ...(writerKind === 'long' ? { introHook, sectionPlan, targetSceneCount, visualStyle, conclusion } : {}),
      languageKind: lang,
      videoFormat: fmt,
      videoMode: 'face-free-scenes',
      durationSeconds: dur,
    })
    if (!scripted?.job) return
    setActiveWriter('')
    if (scripted?.job?.script && !scripted?.threeParagraphMode && !threeParagraphMode) {
      await perform('Prepare scenes', {
        action: 'save-script',
        ...(selectedPost?.id ? { postId: selectedPost.id } : {}),
        jobId: created.job.id,
        script: scripted.job.script,
        videoFormat: fmt,
        videoMode: 'face-free-scenes',
        durationSeconds: dur,
      })
    }
  }

  const uploadPersonalAvatar = async (event) => {
    const file = event.target.files?.[0]
    if (!file) return
    const allowedTypes = new Set(['image/jpeg', 'image/png', 'image/webp'])
    const validation = validatePublicMediaImageSize(file)
    if (!allowedTypes.has(file.type) || validation) {
      setError(validation || 'Choose a JPG, PNG or WebP personal avatar.')
      event.target.value = ''
      return
    }
    setWorking('Upload My Avatar Photo')
    setError('')
    setStatus('')
    try {
      const uploaded = await uploadPublicMedia({
        file,
        altText: `My Personal Avatar - ${file.name}`,
        siteKey: 'vlog',
        token: token(),
      })
      if (!uploaded.ok || !uploaded.doc?.id) throw new Error(normalizeEditorError(uploaded.error, 'Avatar upload failed.'))
      const saved = await request({ action: 'save-personal-avatar', avatarId: String(uploaded.doc.id) })
      setPersonalAvatar(saved.settings?.personalAvatar || null)
      setAvatarId(String(uploaded.doc.id))
      setStatus('My Avatar Photo uploaded and saved.')
    } catch (uploadError) {
      setError(uploadError.message)
    } finally {
      setWorking('')
      event.target.value = ''
    }
  }

  const removePersonalAvatar = async () => {
    setWorking('Remove My Avatar Photo')
    setError('')
    setStatus('')
    try {
      const saved = await request({ action: 'save-personal-avatar', avatarId: '' })
      setPersonalAvatar(saved.settings?.personalAvatar || null)
      if (avatarId === personalAvatar?.id) setAvatarId('')
      setStatus('My Avatar Photo removed.')
    } catch (removeError) {
      setError(removeError.message)
    } finally {
      setWorking('')
    }
  }

  const saveBrandingCtaSettings = async (nextSettings) => {
    setWorking('Save Branding & CTA')
    setError('')
    setStatus('')
    try {
      const saved = await request({ action: 'save-branding-cta', ...nextSettings })
      setBrandingCtaSettings(saved.settings?.brandingCta || null)
      setStatus('Personal Branding & CTA settings saved.')
    } catch (saveError) {
      setError(saveError.message)
    } finally {
      setWorking('')
    }
  }

  const uploadBrandingPhoto = async (event) => {
    const file = event.target.files?.[0]
    if (!file) return
    const allowedTypes = new Set(['image/jpeg', 'image/png', 'image/webp'])
    const validation = validatePublicMediaImageSize(file)
    if (!allowedTypes.has(file.type) || validation) {
      setError(validation || 'Choose a JPG, PNG or WebP branding photo.')
      event.target.value = ''
      return
    }
    setWorking('Upload Branding Photo')
    setError('')
    setStatus('')
    try {
      const uploaded = await uploadPublicMedia({
        file,
        altText: `Personal Branding Photo - ${file.name}`,
        siteKey: 'aheadterra',
        token: token(),
      })
      if (!uploaded.ok || !uploaded.doc?.id) throw new Error(normalizeEditorError(uploaded.error, 'Branding photo upload failed.'))
      const saved = await request({ action: 'save-branding-cta', brandingPhotoId: String(uploaded.doc.id) })
      setBrandingCtaSettings(saved.settings?.brandingCta || null)
      setStatus('Personal Branding photo uploaded and saved.')
    } catch (uploadError) {
      setError(uploadError.message)
    } finally {
      setWorking('')
      event.target.value = ''
    }
  }

  const removeBrandingPhoto = async () => {
    setWorking('Remove Branding Photo')
    setError('')
    setStatus('')
    try {
      const saved = await request({ action: 'save-branding-cta', brandingPhotoId: '' })
      setBrandingCtaSettings(saved.settings?.brandingCta || null)
      setStatus('Personal Branding photo removed.')
    } catch (removeError) {
      setError(removeError.message)
    } finally {
      setWorking('')
    }
  }

  const uploadLandscapeBrandingPhoto = async (event) => {
    const file = event.target.files?.[0]
    if (!file) return
    const allowedTypes = new Set(['image/jpeg', 'image/png', 'image/webp'])
    const validation = validatePublicMediaImageSize(file)
    if (!allowedTypes.has(file.type) || validation) {
      setError(validation || 'Choose a JPG, PNG or WebP landscape branding photo.')
      event.target.value = ''
      return
    }
    setWorking('Upload Landscape Branding Photo')
    setError('')
    setStatus('')
    try {
      const uploaded = await uploadPublicMedia({
        file,
        altText: `Landscape Branding Photo - ${file.name}`,
        siteKey: 'aheadterra',
        token: token(),
      })
      if (!uploaded.ok || !uploaded.doc?.id) throw new Error(normalizeEditorError(uploaded.error, 'Landscape branding photo upload failed.'))
      const saved = await request({ action: 'save-branding-cta', brandingPhotoLandscapeId: String(uploaded.doc.id) })
      setBrandingCtaSettings(saved.settings?.brandingCta || null)
      setStatus('Landscape Branding photo uploaded and saved.')
    } catch (uploadError) {
      setError(uploadError.message)
    } finally {
      setWorking('')
      event.target.value = ''
    }
  }

  const removeLandscapeBrandingPhoto = async () => {
    setWorking('Remove Landscape Branding Photo')
    setError('')
    setStatus('')
    try {
      const saved = await request({ action: 'save-branding-cta', brandingPhotoLandscapeId: '' })
      setBrandingCtaSettings(saved.settings?.brandingCta || null)
      setStatus('Landscape Branding photo removed.')
    } catch (removeError) {
      setError(removeError.message)
    } finally {
      setWorking('')
    }
  }

  const formatSceneSourceLabel = (provider) => {
    const key = String(provider || '').toLowerCase()
    if (key === 'nasa') return 'NASA'
    if (key === 'wikimedia') return 'Wikimedia'
    if (key === 'pixabay') return 'Pixabay'
    if (key === 'cloudflare-ai' || key === 'cloudflare-flux' || key === 'cloudflare' || key === 'ai-generated') return 'AI-generated'
    return provider ? String(provider) : ''
  }

  const isFaceFreeScenePendingImageApproval = (job, scene) => {
    if (!job || !scene) return false
    const isFaceFree = job.videoMode === 'face-free-scenes'
      || (job.videoMode === 'hybrid-face-scenes' && (scene.sceneMode || 'face-free') !== 'avatar-lipsync')
    return isFaceFree && (!scene.scriptApproved || !scene.audioApproved || !scene.visualApproved)
  }

  const scenePendingApprovalReason = (job, scene) => {
    if (!job || !scene) return ''
    const isFaceFree = job.videoMode === 'face-free-scenes'
      || (job.videoMode === 'hybrid-face-scenes' && (scene.sceneMode || 'face-free') !== 'avatar-lipsync')
    if (!isFaceFree) return ''
    const missing = []
    if (!scene.scriptApproved) missing.push('script')
    if (!scene.audioApproved) missing.push('audio')
    if (!scene.visualApproved) missing.push('image')
    if (!missing.length) return ''
    return `Approve scene ${missing.join(', ')} before rendering.`
  }

  const visualTimelineDraftIsSaved = (job = active, ids = supportingVisualIds) => {
    const saved = (job?.visualTimeline || [])
      .slice()
      .sort((a, b) => Number(a.order) - Number(b.order))
      .map((item) => String(item.visualMediaId || item.visualMedia || ''))
      .filter(Boolean)
    return JSON.stringify(saved) === JSON.stringify((ids || []).map(String))
  }

  const generateSceneAudio = async (sceneIndex) => {
    if (!active) return { ok: false, error: 'No active video job.' }
    const auth = await ensureSceneTtsReady(sceneIndex, 'generate-scene-audio')
    if (!auth.ready) return { ok: false, error: 'TTS approval required before generating audio.' }
    setSceneTtsApproval(null)
    const payload = await perform(`Generate Scene ${sceneIndex + 1} Audio`, {
      action: 'generate-scene-audio',
      postId: currentPostId,
      jobId: active.id,
      sceneIndex,
      videoFormat: active.videoFormat,
      videoMode: active.videoMode,
      durationSeconds: active.durationSeconds,
      ...(auth.token ? { sceneTtsApprovalToken: auth.token } : {}),
    })
    if (!payload) {
      return { ok: false, error: `Scene ${sceneIndex + 1} audio generation failed.` }
    }
    return { ok: true, job: payload.job }
  }

  const isThreeParagraphJob = (job) => {
    const scenes = Array.isArray(job?.scenes) ? job.scenes : []
    const hasOpeningHookFirst = /^Opening Hook\b/i.test(String(scenes[0]?.heading || ''))
    const matchesSceneCount = scenes.length === 3 || (scenes.length === 4 && hasOpeningHookFirst)
    return (
      matchesSceneCount
      && ['face-free-scenes', 'hybrid-face-scenes'].includes(job.videoMode || 'face-free-scenes')
    )
  }

  const isValidSceneAudio = (scene) => (
    Boolean(scene?.audioKey && scene?.audioUrl && Number(scene?.audioDurationSec || 0) > 0)
  )

  const generateAllAudio = async (approvedToken = '') => {
    if (!active || bulkAudioInFlightRef.current || bulkAudioState.running || working || active.approved) return
    const scenes = active.scenes || []
    if (!scenes.length) return
    if (!approvedToken && active.combinedAudioUrl && Number(active.combinedAudioDurationSec || 0) > 0) return

    bulkAudioInFlightRef.current = true
    setBulkAudioState({
      running: true,
      current: 1,
      total: 1,
      errors: {},
    })
    try {
      let token = approvedToken
      if (!token && active.voiceConfig?.provider) {
        const approvalRes = await request({
          action: 'request-full-tts-approval',
          postId: currentPostId,
          jobId: active.id,
          videoFormat: active.videoFormat,
          videoMode: active.videoMode,
          durationSeconds: active.durationSeconds,
        })
        if (approvalRes?.approval?.token) {
          setSceneTtsApproval({
            isFullNarration: true,
            actionKind: 'generate-full-audio',
            paragraphCount: approvalRes.paragraphCount || scenes.length,
            fullNarrationLength: approvalRes.fullNarrationLength || 0,
            fullEstimate: approvalRes.fullEstimate,
            approval: approvalRes.approval,
            confirmed: false,
          })
          setError('')
          return
        }
      }
      setSceneTtsApproval(null)
      const res = await request({
        action: 'generate-full-audio',
        postId: currentPostId,
        jobId: active.id,
        videoFormat: active.videoFormat,
        videoMode: active.videoMode,
        durationSeconds: active.durationSeconds,
        ...(token ? { fullTtsApprovalToken: token } : {}),
      })
      if (res?.job) updateActive(res.job)
      if (!res?.combinedAudioUrl || !(Number(res?.combinedAudioDurationSec || 0) > 0)) {
        throw new Error('Complete narration audio could not be verified.')
      }
      setError('')
      setStatus(`Complete ${res.paragraphCount || scenes.length}-paragraph narration generated in 1 TTS call (${Number(res.combinedAudioDurationSec).toFixed(1)}s).`)
    } catch (err) {
      if (err?.job) updateActive(err.job)
      setError(err?.message || 'Complete narration TTS generation failed.')
      setBulkAudioState({
        running: false,
        current: 0,
        total: 0,
        errors: { 0: err?.message || 'Complete narration TTS generation failed.' },
      })
      return
    } finally {
      bulkAudioInFlightRef.current = false
      setBulkAudioState((prev) => ({
        ...prev,
        running: false,
        current: 0,
        total: 0,
      }))
    }
  }

  const runBulkSceneAction = async ({ key, label, indices, execute }) => {
    if (!active || bulkActionInFlightRef.current || bulkActionState.running || bulkAudioState.running || working || active.approved) return
    const list = (indices || []).filter((i) => Number.isInteger(i) && i >= 0 && i < (active.scenes || []).length)
    if (!list.length) return
    bulkActionInFlightRef.current = true
    const nextErrors = { ...(bulkActionState.key === key ? bulkActionState.errors : {}) }
    let successCount = 0
    try {
      for (let step = 0; step < list.length; step += 1) {
        const sceneIndex = list[step]
        setBulkActionState({
          key,
          running: true,
          current: step + 1,
          total: list.length,
          label,
          errors: { ...nextErrors },
        })
        try {
          const res = await execute(sceneIndex)
          if (res?.job) updateActive(res.job)
          delete nextErrors[sceneIndex]
          successCount += 1
        } catch (err) {
          if (err?.job) updateActive(err.job)
          nextErrors[sceneIndex] = err?.message || `Scene ${sceneIndex + 1} failed.`
        }
      }
      const failedIndices = Object.keys(nextErrors)
      if (failedIndices.length > 0) {
        setError(`${label}: completed ${successCount}/${list.length} scenes. Failed scenes: ${failedIndices.map((i) => Number(i) + 1).join(', ')}.`)
      } else {
        setError('')
        setStatus(`${label}: completed ${successCount}/${list.length} scenes.`)
      }
    } finally {
      bulkActionInFlightRef.current = false
      setBulkActionState({
        key: Object.keys(nextErrors).length ? key : '',
        running: false,
        current: 0,
        total: 0,
        label,
        errors: nextErrors,
      })
    }
  }

  const approveAllScripts = (targetIndices = null) => {
    const scenes = active?.scenes || []
    const indices = Array.isArray(targetIndices)
      ? targetIndices
      : scenes.map((s, idx) => (s.scriptApproved ? null : idx)).filter((idx) => idx !== null)
    return runBulkSceneAction({
      key: 'approve-all-scripts',
      label: 'Approve All Scripts',
      indices,
      execute: (sceneIndex) => request({
        action: 'update-face-free-options',
        postId: currentPostId,
        jobId: active.id,
        sceneIndex,
        scriptApproved: true,
      }),
    })
  }

  const approveAllAudio = (targetIndices = null) => {
    const scenes = active?.scenes || []
    const indices = Array.isArray(targetIndices)
      ? targetIndices
      : scenes.map((s, idx) => (s.audioApproved ? null : idx)).filter((idx) => idx !== null)
    return runBulkSceneAction({
      key: 'approve-all-audio',
      label: 'Approve All Audio',
      indices,
      execute: (sceneIndex) => request({
        action: 'update-face-free-options',
        postId: currentPostId,
        jobId: active.id,
        sceneIndex,
        audioApproved: true,
      }),
    })
  }

  const generateAllVisuals = (targetIndices = null) => {
    const scenes = active?.scenes || []
    const indices = Array.isArray(targetIndices)
      ? targetIndices
      : scenes.map((s, idx) => (s.visualMediaId ? null : idx)).filter((idx) => idx !== null)
    return runBulkSceneAction({
      key: 'generate-all-visuals',
      label: 'Find/Generate All Visuals',
      indices,
      execute: (sceneIndex) => request({
        action: 'generate-scene-images',
        postId: currentPostId,
        jobId: active.id,
        sceneIndex,
        replaceExisting: false,
      }),
    })
  }

  const generateAllFreshCandidates = (targetIndices = null) => {
    const scenes = active?.scenes || []
    const indices = Array.isArray(targetIndices)
      ? targetIndices
      : scenes.map((_, idx) => idx)
    return runBulkSceneAction({
      key: 'generate-all-fresh-images',
      label: 'Generate 3 Fresh 9:16 Images (1 per Scene)',
      indices,
      execute: (sceneIndex) => request({
        action: 'generate-scene-images',
        postId: currentPostId,
        jobId: active.id,
        sceneIndex,
        replaceExisting: true,
        bypassCache: true,
        generateCandidates: false,
      }),
    })
  }

  const approveAllImages = (targetIndices = null) => {
    const scenes = active?.scenes || []
    const indices = Array.isArray(targetIndices)
      ? targetIndices
      : scenes.map((s, idx) => (s.visualApproved ? null : idx)).filter((idx) => idx !== null)
    return runBulkSceneAction({
      key: 'approve-all-images',
      label: 'Approve All Images',
      indices,
      execute: (sceneIndex) => request({
        action: 'update-face-free-options',
        postId: currentPostId,
        jobId: active.id,
        sceneIndex,
        visualApproved: true,
      }),
    })
  }

  const generateOpeningHookWithMedia = async () => {
    if (!active || working) return
    const hookDisabledReason = disabledReason('generate-opening-hook')
    if (hookDisabledReason) {
      setError(hookDisabledReason)
      return
    }
    const firstIsHook = /^Opening Hook\b/i.test(String(active.scenes?.[0]?.heading || ''))
    const replaceExistingHook = firstIsHook
      ? window.confirm('An Opening Hook (3s) already exists as Scene 1. Replace it?')
      : false
    if (firstIsHook && !replaceExistingHook) return

    // Step 1: Generate & insert truthful Hindi 3s Opening Hook as Scene 1
    const hookResult = await perform(firstIsHook ? 'Regenerate 3s Opening Hook' : 'Generate 3s Opening Hook', {
      action: 'generate-opening-hook',
      postId: currentPostId,
      jobId: active.id,
      ...(replaceExistingHook ? { replaceExistingHook: true } : {}),
    })
    if (!hookResult?.ok || !hookResult?.job) return
    const hookJob = hookResult.job
    const hookPrompt = String(hookResult.hook?.visualPrompt || hookJob.scenes?.[0]?.visualPrompt || '').trim()

    // Step 2: Automatically generate Scene 1 (Hook) visual via existing Cloudflare FLUX workflow
    const visualResult = await perform('Generate Opening Hook visual', {
      action: 'generate-scene-images',
      postId: currentPostId,
      jobId: hookJob.id,
      sceneIndex: 0,
      replaceExisting: true,
      bypassCache: true,
      generateCandidates: false,
      ...(hookPrompt ? { customPrompt: hookPrompt } : {}),
    })
    const latestJob = visualResult?.job || hookJob

    // Step 3: Trigger Scene 1 (Hook) TTS audio using the exact same selected voiceConfig
    // and existing cost-approval safeguard (never bypassing TTS approval).
    if (latestJob.voiceConfig?.provider && needsSceneTtsApproval(latestJob, 0)) {
      setStatus('Opening Hook scene and visual ready. Approve TTS cost below to generate synchronized hook audio.')
      await requestSceneTtsApproval(0, 'generate-scene-audio')
      return
    }
    await generateSceneAudio(0)
  }

  const updateSingleSceneImage = async (sceneIndex) => {
    if (!active || active.approved) return
    const lockKey = `${active.id}:${sceneIndex}`
    if (sceneImageUpdateInFlightRef.current.has(lockKey)) return
    const scene = (active.scenes || [])[sceneIndex]
    const draftPrompt = String(
      Object.prototype.hasOwnProperty.call(scenePromptDrafts, sceneIndex)
        ? scenePromptDrafts[sceneIndex]
        : (scene?.visualPrompt || ''),
    ).trim()
    if (!draftPrompt) {
      setSceneImageUpdateStatus((prev) => ({ ...prev, [sceneIndex]: 'error' }))
      setSceneImageUpdateMessage((prev) => ({ ...prev, [sceneIndex]: 'Enter a visual description before updating the image.' }))
      return
    }
    sceneImageUpdateInFlightRef.current.add(lockKey)
    setSceneImageUpdateStatus((prev) => ({ ...prev, [sceneIndex]: 'loading' }))
    setSceneImageUpdateMessage((prev) => ({ ...prev, [sceneIndex]: `Updating Scene ${sceneIndex + 1} image…` }))
    try {
      const payload = await request({
        action: 'generate-scene-images',
        postId: currentPostId,
        jobId: active.id,
        sceneIndex,
        replaceExisting: true,
        bypassCache: true,
        generateCandidates: false,
        customPrompt: draftPrompt,
      })
      if (Array.isArray(payload?.sceneDiagnostics)) {
        setSceneImageDiagnostics((prev) => {
          const next = { ...prev }
          for (const item of payload.sceneDiagnostics) {
            if (Number.isInteger(item?.sceneIndex)) next[item.sceneIndex] = item
          }
          return next
        })
      }
      const errors = Array.isArray(payload?.sceneErrors) ? payload.sceneErrors : []
      if (Number(payload?.generatedCount || 0) < 1 || errors.length > 0) {
        const errMsg = errors[0]?.message || 'Image update failed. Previous image was kept unchanged.'
        setSceneImageUpdateStatus((prev) => ({ ...prev, [sceneIndex]: 'error' }))
        setSceneImageUpdateMessage((prev) => ({ ...prev, [sceneIndex]: errMsg }))
        return
      }
      if (payload?.job) {
        setActive(payload.job)
        setJobs((prev) => prev.map((item) => (item.id === payload.job.id ? payload.job : item)))
        const updatedPrompt = String(payload.job.scenes?.[sceneIndex]?.visualPrompt || draftPrompt)
        setScenePromptDrafts((prev) => ({ ...prev, [sceneIndex]: updatedPrompt }))
      }
      setSceneImageUpdateStatus((prev) => ({ ...prev, [sceneIndex]: 'success' }))
      setSceneImageUpdateMessage((prev) => ({
        ...prev,
        [sceneIndex]: `Scene ${sceneIndex + 1} image updated (576×1024). Re-approve before rendering.`,
      }))
    } catch (err) {
      setSceneImageUpdateStatus((prev) => ({ ...prev, [sceneIndex]: 'error' }))
      setSceneImageUpdateMessage((prev) => ({
        ...prev,
        [sceneIndex]: err?.message || 'Image update failed. Previous image was kept unchanged.',
      }))
    } finally {
      sceneImageUpdateInFlightRef.current.delete(lockKey)
    }
  }

  const generateSceneImages = async (sceneIndex = null, replaceExisting = false, bypassCache = false) => {
    if (!active) return
    setSceneImageErrors([])
    const payload = await perform(
      sceneIndex !== null
        ? (bypassCache ? `Generate 3 fresh 9:16 candidates for Scene ${sceneIndex + 1}` : `Find visual for Scene ${sceneIndex + 1}`)
        : 'Generate Scene Images',
      {
        action: 'generate-scene-images',
        postId: currentPostId,
        jobId: active.id,
        ...(sceneIndex !== null ? {
          sceneIndex,
          replaceExisting,
          ...(bypassCache ? { bypassCache: true, generateCandidates: true } : {}),
        } : {}),
      },
    )
    if (!payload) return
    if (Array.isArray(payload.sceneDiagnostics)) {
      setSceneImageDiagnostics((prev) => {
        const next = { ...prev }
        for (const item of payload.sceneDiagnostics) {
          if (Number.isInteger(item?.sceneIndex)) next[item.sceneIndex] = item
        }
        return next
      })
    }
    const errors = Array.isArray(payload.sceneErrors) ? payload.sceneErrors : []
    setSceneImageErrors(errors)
    const counts = payload.sourceCounts && typeof payload.sourceCounts === 'object'
      ? Object.entries(payload.sourceCounts)
        .filter(([, count]) => Number(count) > 0)
        .map(([src, count]) => `${formatSceneSourceLabel(src) || src}: ${count}`)
        .join(', ')
      : ''
    const summaryParts = [
      Number(payload.candidateCount) === 3
        ? `Generated 3 fresh 9:16 candidates for Scene ${(Number(sceneIndex) || 0) + 1}`
        : `Generated ${Number(payload.generatedCount || 0)} scene visual(s)`,
      Number(payload.skippedCount || 0) > 0 ? `${Number(payload.skippedCount)} preserved` : '',
      counts ? `Sources (${counts})` : '',
      errors.length > 0 ? `${errors.length} scene(s) failed` : '',
    ].filter(Boolean)
    const summary = `${summaryParts.join(' · ')}.`
    setStatus(summary)
    setActionFeedback((items) => ({
      ...items,
      'generate-scene-images': {
        state: errors.length > 0 && Number(payload.generatedCount || 0) === 0 ? 'error' : 'success',
        message: summary,
      },
    }))
  }

  const requestSceneTtsApproval = async (sceneIndex, actionKind) => {
    if (!active) return null
    const result = await perform('Estimate scene TTS cost', {
      action: 'request-scene-tts-approval',
      postId: currentPostId,
      jobId: active.id,
      sceneIndex,
      videoFormat: active.videoFormat,
      videoMode: active.videoMode,
      durationSeconds: active.durationSeconds,
    })
    if (!result?.ok) return null
    const nextApproval = {
      sceneIndex,
      actionKind,
      cached: Boolean(result.cached),
      sceneEstimate: result.sceneEstimate || null,
      jobEstimate: result.jobEstimate || null,
      approval: result.approval || null,
      confirmed: false,
    }
    setSceneTtsApproval(nextApproval)
    setStatus(result.cached
      ? `Cached TTS audio found for Scene ${sceneIndex + 1} — no new provider charge.`
      : `Scene ${sceneIndex + 1} TTS estimate ready. Confirm cost before generating.`)
    return nextApproval
  }

  const ensureSceneTtsReady = async (sceneIndex, actionKind) => {
    if (!active || !needsSceneTtsApproval(active, sceneIndex)) return { ready: true, token: '' }
    const resolved = resolveSceneTtsApprovalToken({
      job: active,
      sceneIndex,
      actionKind,
      pendingApproval: sceneTtsApproval,
    })
    if (resolved.ready) return resolved
    if (resolved.reason === 'approval_token_expired') {
      setSceneTtsApproval(null)
      setError(mapSceneTtsErrorReason('approval_token_expired'))
      return { ready: false, token: '' }
    }
    if (resolved.reason === 'confirmation_required') {
      setError('Check the Scene TTS cost confirmation box before continuing.')
      return { ready: false, token: '' }
    }
    await requestSceneTtsApproval(sceneIndex, actionKind)
    return { ready: false, token: '' }
  }

  const renderSingleScene = async (sceneIndex) => {
    if (!active) return
    if (isFaceFreeScenePendingImageApproval(active, active.scenes?.[sceneIndex])) {
      setError(`Approve Scene ${sceneIndex + 1} image before rendering.`)
      return
    }
    const auth = await ensureSceneTtsReady(sceneIndex, 'render-scene')
    if (!auth.ready) return
    setSceneTtsApproval(null)
    await perform(`Regenerate scene ${sceneIndex + 1}`, {
      action: 'render-scene',
      postId: currentPostId,
      jobId: active.id,
      sceneIndex,
      videoFormat: active.videoFormat,
      videoMode: active.videoMode,
      durationSeconds: active.durationSeconds,
      cloudflareRequestId: globalThis.crypto?.randomUUID?.() || String(Date.now()),
      ...(auth.token ? { sceneTtsApprovalToken: auth.token } : {}),
    })
  }

  const runBatchPublish = async (plan) => {
    if (!active || batchPublishInFlightRef.current || batchPublishRunning || working || !plan?.willPublish?.length) return
    batchPublishInFlightRef.current = true
    setBatchPublishModalOpen(false)
    setBatchPublishRunning(true)
    const initialRows = [
      ...plan.willPublish.map((item) => ({ id: item.id, label: item.label, status: 'pending', message: '', url: '' })),
      ...plan.willSkip.map((item) => ({ id: item.id, label: item.label, status: 'skipped', message: item.reason, url: '' })),
      ...plan.manualShare.map((item) => ({ id: item.id, label: item.label, status: 'manual', message: item.reason, url: '' })),
    ]
    setBatchPublishRows(initialRows)
    const updateRow = (id, patch) => {
      setBatchPublishRows((prev) => prev.map((row) => (row.id === id ? { ...row, ...patch } : row)))
    }
    try {
      for (const item of plan.willPublish) {
        updateRow(item.id, { status: 'publishing', message: 'Publishing…' })
        try {
          let payload = null
          let label = `Publish to ${item.label}`
          if (item.id === 'youtube') {
            label = 'Upload to YouTube'
            payload = {
              action: 'upload',
              postId: currentPostId,
              jobId: active.id,
              videoFormat: active.videoFormat,
              videoMode: active.videoMode,
              durationSeconds: active.durationSeconds,
              privacyStatus: youtubePrivacyStatus || 'public',
              madeForKids: Boolean(youtubeMadeForKids),
              alteredContent: Boolean(youtubeAlteredContent),
              playlistId: String(youtubePlaylistId || '').trim(),
              playlistTitle: String(youtubePlaylistTitle || '').trim(),
            }
          } else if (item.id === 'aheadterra-blog') {
            label = 'Publish to AheadTerra Blog'
            payload = {
              action: 'publish-to-blog',
              postId: currentPostId,
              jobId: active.id,
              videoFormat: active.videoFormat,
              videoMode: active.videoMode,
              durationSeconds: active.durationSeconds,
            }
          } else if (item.id === 'facebook-page') {
            payload = { action: 'facebook-publish', postId: currentPostId, jobId: active.id }
          } else if (item.id === 'instagram-reels') {
            payload = { action: 'instagram-publish', postId: currentPostId, jobId: active.id }
          } else if (item.id === 'pinterest-video-pin') {
            payload = { action: 'pinterest-publish', postId: currentPostId, jobId: active.id, boardId: pinterestBoardId }
          } else if (item.id === 'telegram-channel') {
            payload = { action: 'telegram-publish', postId: currentPostId, jobId: active.id }
          } else if (item.id === 'linkedin') {
            payload = { action: 'linkedin-publish', postId: currentPostId, jobId: active.id }
          } else if (item.id === 'x') {
            payload = { action: 'x-publish', postId: currentPostId, jobId: active.id }
          } else if (item.id === 'threads') {
            payload = { action: 'threads-publish', postId: currentPostId, jobId: active.id }
          }
          if (!payload) {
            updateRow(item.id, { status: 'skipped', message: 'No publish handler available.' })
            continue
          }
          const result = await perform(label, payload)
          if (result?.ok) {
            if (result?.uploadSummary) setYoutubeUploadSummary(result.uploadSummary)
            const publishedUrl = String(
              result?.uploadSummary?.url
              || result?.facebook?.postUrl
              || result?.instagram?.permalink
              || result?.pinterest?.pinUrl
              || result?.telegram?.postUrl
              || result?.linkedin?.postUrl
              || result?.x?.postUrl
              || result?.threads?.postUrl
              || result?.job?.youtubeUrl
              || '',
            )
            const warning = String(
              result?.facebook?.thumbnailWarning
              || result?.instagram?.thumbnailWarning
              || result?.pinterest?.thumbnailWarning
              || result?.telegram?.thumbnailWarning
              || result?.linkedin?.thumbnailWarning
              || '',
            )
            updateRow(item.id, { status: 'published', message: warning || 'Published successfully.', url: publishedUrl })
          } else {
            updateRow(item.id, {
              status: 'failed',
              message: String(result?.message || result?.reason || 'Publish failed.'),
              url: '',
            })
          }
        } catch (err) {
          updateRow(item.id, {
            status: 'failed',
            message: String(err?.message || 'Publish failed.'),
            url: '',
          })
        }
      }
    } finally {
      batchPublishInFlightRef.current = false
      setBatchPublishRunning(false)
    }
  }

  const runSceneQueue = async (seedJob = active) => {
    if (!seedJob?.scenes?.length) return
    if (!visualTimelineDraftIsSaved(seedJob)) {
      setError('Save the current supporting-image selection before rendering.')
      return
    }
    if (!seedJob.visualTimelineApproved) {
      setError('Approve the exact supporting-image timeline before rendering the final MP4.')
      setStatus('Review the 0, 1 or 2-image arrangement below, then approve it before rendering.')
      return
    }
    if (seedJob.scenes.some((scene) => scene.status !== 'rendered' && isFaceFreeScenePendingImageApproval(seedJob, scene))) {
      setError('Approve each face-free scene image before rendering.')
      return
    }
    queuePauseRef.current = false
    setQueueState('running')
    let current = seedJob
    const linkedPostId = current.postId || currentPostId
    if (linkedPostId) {
      const seoResult = await perform('Ensure Unified SEO Metadata', {
        action: 'ensure-seo-metadata',
        postId: linkedPostId,
        jobId: current.id,
        videoFormat: current.videoFormat || 'short',
      })
      if (!seoResult?.ok) {
        setQueueState('idle')
        setError((prev) => prev || 'Could not generate Unified SEO metadata. Video generation was stopped.')
        return
      }
      if (seoResult?.seoMetadata?.uploadPreview) {
        setUploadSeoPreview(seoResult.seoMetadata.uploadPreview)
      }
    }
    const hasCombinedAudio = Boolean(current.combinedAudioUrl && Number(current.combinedAudioDurationSec || 0) > 0)
    if (!hasCombinedAudio) {
      if (current.voiceConfig?.provider && current.scenes?.some((scene, idx) => scene.status !== 'rendered' && needsSceneTtsApproval(current, idx))) {
        setQueueState('idle')
        await requestSceneTtsApproval(0, 'render-scene')
        return
      }
      for (let index = 0; index < current.scenes.length; index += 1) {
        if (queuePauseRef.current) {
          setQueueState('paused')
          setStatus(`Queue paused before scene ${index + 1}. Completed scenes are preserved.`)
          return
        }
        const scene = current.scenes[index]
        if (scene?.status === 'rendered' && scene?.videoKey) continue
        const rendered = await perform(`Render scene ${index + 1} of ${current.scenes.length}`, {
          action: 'render-scene',
          postId: currentPostId,
          jobId: current.id,
          sceneIndex: index,
          videoFormat: current.videoFormat,
          videoMode: current.videoMode,
          durationSeconds: current.durationSeconds,
          cloudflareRequestId: globalThis.crypto?.randomUUID?.() || String(Date.now()),
          avatarId,
        })
        if (!rendered?.job) {
          setQueueState('paused')
          return
        }
        current = rendered.job
      }
    }
    if (queuePauseRef.current) {
      setQueueState('paused')
      return
    }
    const pollFinalizeStatus = (jobId, attempt = 0) => {
      if (finalizePollTimerRef.current) {
        clearTimeout(finalizePollTimerRef.current)
        finalizePollTimerRef.current = null
      }
      if (attempt === 0) {
        finalizePollCancelledRef.current = false
      }
      if (finalizePollCancelledRef.current) return
      const MAX_FINALIZE_POLLS = 85
      const FINALIZE_POLL_INTERVAL_MS = 4000
      if (attempt >= MAX_FINALIZE_POLLS) {
        setQueueState('idle')
        setError('Final rendering is still running or exceeded the 5-minute Vercel limit. Refresh the page to check the latest job status before retrying.')
        return
      }
      finalizePollTimerRef.current = setTimeout(async () => {
        if (finalizePollCancelledRef.current) return
        try {
          const polled = await request({ action: 'job-status', jobId })
          if (finalizePollCancelledRef.current) return
          const polledJob = polled?.job
          if (polledJob) updateActive(polledJob)
          if (polledJob?.status === 'preview-ready' && polledJob?.outputUrl) {
            stopFinalizePolling()
            setQueueState('idle')
            setError('')
            setStatus('Preview video is ready. Review and click Approve preview.')
            return
          }
          if (polledJob?.status === 'failed') {
            stopFinalizePolling()
            setQueueState('idle')
            setError(polledJob.lastError || 'Final video rendering failed.')
            return
          }
        } catch {
          // Keep polling quietly on transient network hiccups until cap is reached.
        }
        if (finalizePollCancelledRef.current) return
        pollFinalizeStatus(jobId, attempt + 1)
      }, FINALIZE_POLL_INTERVAL_MS)
    }

    const finalizeResult = await perform('Finalize preview', {
      action: 'finalize',
      postId: currentPostId,
      jobId: current.id,
      videoFormat: current.videoFormat,
      videoMode: current.videoMode,
      durationSeconds: current.durationSeconds,
    })
    if (finalizeResult?.accepted === true || finalizeResult?.job?.status === 'rendering') {
      const warningSuffix = finalizeResult?.longVideoWarning ? ` ${finalizeResult.longVideoWarning}` : ''
      setStatus(`Finalizing video in background… Checking status every 4 seconds.${warningSuffix}`)
      pollFinalizeStatus(current.id, 0)
      return
    }
    setQueueState('idle')
  }

  const pauseSceneQueue = () => {
    queuePauseRef.current = true
    setQueueState('paused')
  }

  const saveAndRender = async () => {
    if (!active) return
    const saved = await perform('Save script', {
      action: 'save-script',
      postId: currentPostId,
      jobId: active.id,
      script,
      videoFormat: active.videoFormat,
      videoMode: active.videoMode,
      durationSeconds: active.durationSeconds,
      avatarId,
    })
    if (!saved?.job) return
    if (saved.job.scenes?.some((scene) => scene.status !== 'rendered' && isFaceFreeScenePendingImageApproval(saved.job, scene))) {
      setStatus('Scenes saved. Select, preview, and approve each face-free scene image before rendering.')
      return
    }
    await runSceneQueue(saved.job)
  }

  const runSyncLabsTest = async (sceneIndex) => {
    if (!active) return
    const selectedScene = active.scenes?.[sceneIndex]
    const isRetry = Boolean(
      selectedScene?.provider === 'sync-labs'
      && selectedScene?.providerIdempotencyKey
      && !selectedScene?.providerGenerationId,
    ) || ['FAILED', 'REJECTED'].includes(String(selectedScene?.providerStatus || ''))
    let sceneTtsToken = ''
    if (!isRetry) {
      const auth = await ensureSceneTtsReady(sceneIndex, 'sync-labs-submit')
      if (!auth.ready) return
      sceneTtsToken = auth.token
      setSceneTtsApproval(null)
      const saved = await perform('Save script for Sync Labs Test', {
        action: 'save-script',
        postId: currentPostId,
        jobId: active.id,
        script,
        videoFormat: active.videoFormat,
        videoMode: active.videoMode,
        durationSeconds: active.durationSeconds,
        avatarId,
      })
      if (!saved?.job) return
    }
    const confirmation = await perform('Confirm Sync Labs free quota', {
      action: 'sync-labs-confirm-quota',
      postId: currentPostId,
      jobId: active.id,
      videoFormat: active.videoFormat,
      videoMode: active.videoMode,
      durationSeconds: active.durationSeconds,
    })
    if (!confirmation?.quotaConfirmationToken) return
    const submitted = await perform('Submit Sync Labs Test', {
      action: 'sync-labs-submit',
      postId: currentPostId,
      jobId: active.id,
      sceneIndex,
      quotaConfirmationToken: confirmation.quotaConfirmationToken,
      ...(sceneTtsToken ? { sceneTtsApprovalToken: sceneTtsToken } : {}),
      videoFormat: active.videoFormat,
      videoMode: active.videoMode,
      durationSeconds: active.durationSeconds,
      avatarId,
    })
    if (submitted?.syncLabsQuota) setSyncLabsQuota(submitted.syncLabsQuota)
    setSyncQuotaConfirmed(false)
  }

  const runIsolatedSyncLabsTest = async (sceneIndex) => {
    if (!active) return
    const auth = await ensureSceneTtsReady(sceneIndex, 'sync-labs-test-submit')
    if (!auth.ready) return
    setSceneTtsApproval(null)
    const confirmation = await perform('Confirm Sync Labs free quota', {
      action: 'sync-labs-confirm-quota',
      postId: currentPostId,
      jobId: active.id,
      videoFormat: active.videoFormat,
      videoMode: active.videoMode,
      durationSeconds: active.durationSeconds,
    })
    if (!confirmation?.quotaConfirmationToken) return
    const submitted = await perform('Submit 15-second Sync Labs Test', {
      action: 'sync-labs-test-submit',
      postId: currentPostId,
      jobId: active.id,
      sceneIndex,
      quotaConfirmationToken: confirmation.quotaConfirmationToken,
      ...(auth.token ? { sceneTtsApprovalToken: auth.token } : {}),
      videoFormat: active.videoFormat,
      videoMode: active.videoMode,
      durationSeconds: active.durationSeconds,
    })
    if (submitted?.syncLabsQuota) setSyncLabsQuota(submitted.syncLabsQuota)
    setSyncQuotaConfirmed(false)
  }

  const disabledReason = (action) => {
    if (working) return `${working} is in progress.`
    if (!active) return 'Select or create a video job.'
    if (action === 'script') return active.actions?.generateScript === false || ['rendering', 'uploading', 'approved', 'published'].includes(active.status)
      ? `Cannot change the script while the job is ${active.status}.`
      : ''
    if (action === 'save-script') return active.actions?.generateScenes === false || !script.trim()
      ? (script.trim() ? `Cannot generate scenes while the job is ${active.status}.` : 'Enter or generate a Hindi script first.')
      : ''
    if (action === 'approve') return active.status !== 'preview-ready' || !active.outputUrl
      ? 'A finalized preview is required before approval.'
      : ''
    if (action === 'publish-to-blog') return !active.approved
      ? 'Approve the current outputKey-bound preview first.'
      : (active.sitePublishedAt ? 'This video is already published on the associated Blog Post.' : '')
    if (action === 'save-video-to-library') return active.approved ? '' : 'Approve the current video output first.'
    if (action === 'create-video-post') return !active.approved
      ? 'Approve the current video output first.'
      : (active.independentVideoPostId ? 'An independent draft Post already exists.' : '')
    if (action === 'upload') {
      if (active.youtubeVideoId) return 'This approved video has already been uploaded to YouTube.'
      if (!active.approved) return 'Approve the current video output first.'
      if (active.status === 'uploading') return 'A YouTube upload is already in progress.'
      if (!youtubeConnection.uploadReady) return 'Connect and verify @himanshutiwari8855, and ensure CMS YouTube upload credentials are configured.'
      return ''
    }
    if (action === 'youtube-verify') return youtubeConnection.hasConnection || youtubeConnection.connected
      ? ''
      : 'Connect the YouTube channel first.'
    if (action === 'render-pending-scenes') {
      if (!visualTimelineDraftIsSaved(active)) {
        return 'Save the current supporting-image selection before rendering.'
      }
      if (!active.visualTimelineApproved) {
        return 'Approve the exact visual arrangement before rendering the final MP4.'
      }
      if ((active.scenes || []).some((scene) => scene.status !== 'rendered' && isFaceFreeScenePendingImageApproval(active, scene))) {
        return 'Approve each face-free scene image before rendering.'
      }
      return ''
    }
    if (action === 'generate-opening-hook') {
      if (active.approved) return 'Approved video is locked. Create a new video job to add or change the 3s Opening Hook.'
      if (active.outputUrl || active.outputKey) return 'A finalized preview already exists. Create a new video job to add or change the 3s Opening Hook.'
      if (['rendering', 'uploading', 'published'].includes(active.status)) return `Cannot change the Opening Hook while the job is ${active.status}.`
      return ''
    }
    if (action === 'regenerate-scene') {
      if (['uploading', 'rendering'].includes(active.status)) {
        return `Cannot regenerate a scene while the job is ${active.status}.`
      }
      if (active.outputUrl) {
        return 'Create a separate job to generate a replacement output.'
      }
      return ''
    }
    return ''
  }

  const feedback = (action) => {
    const item = actionFeedback[action]
    if (!item) return null
    return <small className={`blog-video-action-message ${item.state}`} role={item.state === 'error' ? 'alert' : 'status'}>{item.message}</small>
  }

  const primaryThumbnailRequestState = primaryThumbnailRequestStates[String(active?.id || '')]
  const isGeneratingPrimaryThumbnails = primaryThumbnailRequestState?.status === 'working'

  return (
    <div
      className={isPageMode ? 'blog-video-page' : 'blog-video-overlay'}
      {...(isPageMode ? {} : { role: 'dialog', 'aria-modal': 'true' })}
      aria-labelledby="blog-video-title"
    >
      <section className={isPageMode ? 'blog-video-shell blog-video-shell-page' : 'blog-video-shell'}>
        <header>
          <div>
            <strong id="blog-video-title">AI Video Studio</strong>
            <div className="blog-video-selected-post" role="status" aria-label="Selected Blog Post">
              {selectedPost ? (
                <>
                  <strong>Selected Blog Post: {selectedPost.title}</strong>
                  <span>Language: {postLanguageLabel(selectedPost, active)}</span>
                </>
              ) : (
                <span>No Blog Post selected — select an existing Blog Post or video job below.</span>
              )}
            </div>
          </div>
          {isPageMode ? (
            <a className="blog-video-back-link" href="/admin/blog">← Back to Blog Admin</a>
          ) : (
            <button type="button" onClick={onClose}>Close</button>
          )}
        </header>
        <div className="blog-video-grid">
          <aside>
            <section className="blog-video-vlog-settings" id="vlog-settings" aria-labelledby="vlog-settings-title">
              <p>Vlog settings</p>
              <h2 id="vlog-settings-title">My Avatar Photo</h2>
              <p className="blog-video-settings-copy">Use this dedicated selection for future video-avatar workflows. It is not a Blog, Print or product image.</p>
              {personalAvatar ? (
                <>
                  <img src={personalAvatar.thumbnailUrl || personalAvatar.url} alt={personalAvatar.altText || 'My Personal Avatar'} />
                  <strong>{personalAvatar.altText || personalAvatar.filename}</strong>
                </>
              ) : <p className="blog-video-avatar-empty">No personal avatar saved.</p>}
              <input ref={avatarInput} className="blog-video-avatar-input" type="file" accept="image/jpeg,image/png,image/webp" onChange={uploadPersonalAvatar} disabled={Boolean(working)} aria-label="Upload My Avatar Photo" />
              <div className="blog-video-settings-actions">
                <button type="button" disabled={Boolean(working)} onClick={() => avatarInput.current?.click()}>{personalAvatar ? 'Change' : 'Upload photo'}</button>
                {personalAvatar ? <button type="button" disabled={Boolean(working)} onClick={removePersonalAvatar}>Remove</button> : null}
              </div>
            </section>
            <PersonalBrandingCtaPanel
              key={JSON.stringify(brandingCtaSettings || {})}
              settings={brandingCtaSettings}
              working={working}
              onSaveSettings={saveBrandingCtaSettings}
              onUploadPhoto={uploadBrandingPhoto}
              onRemovePhoto={removeBrandingPhoto}
              onUploadLandscapePhoto={uploadLandscapeBrandingPhoto}
              onRemoveLandscapePhoto={removeLandscapeBrandingPhoto}
              previewTargets={active?.publishTargets || []}
            />
            <h2>Create New Video</h2>
            {!post?.id ? (
              <div className="blog-video-post-search">
                <label>Search Blog Posts
                  <div className="blog-video-youtube-url">
                    <input
                      type="search"
                      aria-label="Search Blog Posts by title"
                      value={postSearch}
                      placeholder="Search Hindi or English post title…"
                      onChange={(event) => setPostSearch(event.target.value)}
                    />
                    <button type="button" disabled={loadingPosts || Boolean(working)} onClick={() => fetchBlogPostsPage({ nextPage: 1, query: postSearch, append: false })}>
                      {loadingPosts ? 'Searching…' : 'Search'}
                    </button>
                  </div>
                </label>
                {postPage < postTotalPages ? (
                  <button type="button" disabled={loadingPosts || Boolean(working)} onClick={() => fetchBlogPostsPage({ nextPage: postPage + 1, query: postSearch, append: true })}>
                    Load more posts (page {postPage + 1} of {postTotalPages})
                  </button>
                ) : null}
              </div>
            ) : null}
            <label>Blog Post
              <select
                aria-label="Select Blog Post for new video"
                value={selectedPost?.id || ''}
                disabled={Boolean(post?.id)}
                onChange={(event) => selectBlogPost(event.target.value)}
              >
                <option value="">Select an existing Blog Post…</option>
                {selectablePosts.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.title} ({postLanguageLabel(item)})
                  </option>
                ))}
              </select>
            </label>
            {selectedPost ? (
              <div className="blog-video-post-confirm" role="status">
                <strong>Confirm Blog Post</strong>
                <span>{selectedPost.title}</span>
                <small>Language: {postLanguageLabel(selectedPost)}</small>
              </div>
            ) : (
              <p className="blog-video-settings-copy">Select an existing Blog Post above before creating a new video.</p>
            )}
            <label>Format<select value={videoFormat} onChange={(event) => { setVideoFormat(event.target.value); setDurationSeconds(DURATIONS[event.target.value][1] || DURATIONS[event.target.value][0]) }}><option value="short">Short — 9:16</option><option value="long">Long — 16:9</option></select></label>
            <label>Mode<select value={videoMode} onChange={(event) => {
              const nextMode = event.target.value
              setVideoMode(nextMode)
              if (nextMode === 'face-free-scenes' && !voiceProvider) {
                setVoiceProvider('gemini')
                setVoiceModel('gemini-3.8-flash-lite-tts')
                setVoiceLanguageKind('hindi')
                setVoiceId('Achernar')
              }
            }}><option value="full-face-lipsync">Full-face lip-sync</option><option value="intro-outro-anime">Anime intro/outro</option><option value="face-free-scenes">Face-free scenes</option><option value="hybrid-face-scenes">Face + Scenes (Hybrid)</option></select></label>
            <label>Target duration<select value={durationSeconds} onChange={(event) => setDurationSeconds(Number(event.target.value))}>{DURATIONS[videoFormat].map((duration) => <option key={duration} value={duration}>{duration < 120 ? `${duration} seconds` : `${duration / 60} minutes`}</option>)}</select></label>
            <label>TTS Provider
              <select
                aria-label="TTS Provider"
                value={voiceProvider || 'legacy-edge'}
                onChange={(event) => {
                  const nextProv = event.target.value
                  if (nextProv === 'legacy-edge') {
                    setVoiceProvider('legacy-edge')
                    setVoiceModel('')
                    setVoiceId('')
                    setVoiceLanguageKind('')
                    return
                  }
                  const models = filterCatalogModels(voiceCatalog, nextProv)
                  const nextModel = nextProv === 'gemini' ? (models.find((m) => m.id === 'gemini-3.8-flash-lite-tts')?.id || models[0]?.id || '') : (models[0]?.id || '')
                  const nextLang = voiceLanguageKind || 'hindi'
                  const voices = filterCatalogVoices(voiceCatalog, { providerFilter: nextProv, modelFilter: nextModel, languageKind: nextLang })
                  const nextVoice = (nextProv === 'gemini' ? voices.find((v) => v.voiceId === 'Achernar') : voices[0]) || voices[0]
                  setVoiceProvider(nextProv)
                  setVoiceModel(nextModel)
                  setVoiceLanguageKind(nextVoice?.languageKind || nextLang)
                  setVoiceId(nextVoice?.voiceId || '')
                }}
              >
                <option value="legacy-edge">Legacy Hindi (Edge explicit)</option>
                {listCatalogProviders(voiceCatalog).map((prov) => (
                  <option key={prov.id} value={prov.id} disabled={!prov.configured}>
                    {prov.displayName}{!prov.configured ? ` (${prov.disabledReason})` : ''}
                  </option>
                ))}
              </select>
            </label>
            {voiceProvider && voiceProvider !== 'legacy-edge' ? (
              <>
                <label>TTS Model
                  <select
                    aria-label="TTS Model"
                    value={voiceModel}
                    onChange={(event) => {
                      const nextModel = event.target.value
                      const voices = filterCatalogVoices(voiceCatalog, { providerFilter: voiceProvider, modelFilter: nextModel, languageKind: voiceLanguageKind || 'hindi' })
                      const nextVoice = (voiceProvider === 'gemini' ? voices.find((v) => v.voiceId === 'Achernar') : voices[0]) || voices[0]
                      setVoiceModel(nextModel)
                      setVoiceId(nextVoice?.voiceId || '')
                    }}
                  >
                    {filterCatalogModels(voiceCatalog, voiceProvider).map((mod) => (
                      <option key={mod.id} value={mod.id}>{mod.displayName || mod.id} ({mod.id})</option>
                    ))}
                  </select>
                </label>
                <label>Voice language
                  <select
                    aria-label="Voice language"
                    value={voiceLanguageKind || 'hindi'}
                    onChange={(event) => {
                      const nextLang = event.target.value
                      const voices = filterCatalogVoices(voiceCatalog, { providerFilter: voiceProvider, modelFilter: voiceModel, languageKind: nextLang })
                      const nextVoice = (voiceProvider === 'gemini' ? voices.find((v) => v.voiceId === 'Achernar') : voices[0]) || voices[0]
                      setVoiceLanguageKind(nextLang)
                      setVoiceId(nextVoice?.voiceId || '')
                    }}
                  >
                    <option value="hindi">Hindi (hi-IN)</option>
                    <option value="english">English (en-IN)</option>
                    {voiceProvider === 'sarvam' ? <option value="hinglish">Hinglish (hi-IN)</option> : null}
                  </select>
                </label>
                <label>Voice
                  <select aria-label="TTS Voice" value={voiceId} onChange={(event) => setVoiceId(event.target.value)}>
                    {filterCatalogVoices(voiceCatalog, { providerFilter: voiceProvider, modelFilter: voiceModel, languageKind: voiceLanguageKind || 'hindi' }).map((v) => (
                      <option key={v.key} value={v.voiceId}>{v.displayName} ({v.gender})</option>
                    ))}
                  </select>
                </label>
              </>
            ) : (
              <label>Voice language<select value={voiceLanguageKind} onChange={(event) => setVoiceLanguageKind(event.target.value)}><option value="">Legacy Hindi (Edge default)</option><option value="hindi">Hindi (Saved Voice)</option><option value="english">English (Saved Voice)</option><option value="hinglish">Hinglish (Saved Voice)</option></select></label>
            )}
            <label>Avatar / Default Visual<select aria-label="Avatar / Default Visual" value={avatarId} onChange={(event) => setAvatarId(event.target.value)}><option value="">{videoMode === 'face-free-scenes' ? 'Choose per scene (or optional fallback)' : 'Use post author avatar or featured image'}</option>{personalAvatar ? <option value={personalAvatar.id}>My Personal Avatar</option> : null}{media.filter((item) => item.siteKey === 'vlog').map((item) => <option key={item.id} value={item.id}>{item.altText || item.filename}</option>)}</select></label>
            <label className="blog-video-inline-check"><input type="checkbox" checked={showContactBranding} onChange={(event) => setShowContactBranding(event.target.checked)} /> Show WhatsApp Contact Branding (+91 93362 54564)</label>
            {(videoMode === 'face-free-scenes' || videoMode === 'hybrid-face-scenes') ? (
              <>
                <label className="blog-video-inline-check"><input type="checkbox" checked={burnSubtitles} onChange={(event) => setBurnSubtitles(event.target.checked)} /> Burn subtitles into scenes</label>
                <label>Background music (optional)<select value={backgroundMusicId} onChange={(event) => setBackgroundMusicId(event.target.value)}><option value="">None (OFF by default)</option>{media.filter((item) => String(item.mimeType || '').startsWith('audio/')).map((item) => <option key={item.id} value={item.id}>{item.altText || item.filename}</option>)}</select></label>
                {backgroundMusicId ? <label>Music volume ({backgroundMusicVolume.toFixed(2)})<input type="range" min="0.02" max="0.30" step="0.02" value={backgroundMusicVolume} onChange={(event) => setBackgroundMusicVolume(Number(event.target.value))} /></label> : null}
              </>
            ) : null}
            <button type="button" disabled={Boolean(working) || !selectedPost?.id} onClick={createJob}>Create New Video</button>
            <div className="blog-video-writer-launchers">
              <button type="button" disabled={Boolean(working)} onClick={() => setActiveWriter('vlog')}>Open AI Vlog Writer</button>
              <button type="button" disabled={Boolean(working)} onClick={() => setActiveWriter('short')}>Open AI Short Writer</button>
              <button type="button" disabled={Boolean(working)} onClick={() => setActiveWriter('long')}>Open AI Long Writer</button>
            </div>
            {cloudflareReadiness ? (
              <p className="blog-video-settings-copy" role="status">
                Cloudflare AI Images: {cloudflareReadiness.enabled ? 'Enabled' : 'Disabled'} · Token: {cloudflareReadiness.tokenConfigured ? 'Configured' : 'Missing'} · 3 thumbnails ≈ {cloudflareReadiness.primaryThreeCandidateNeurons || 313} Neurons · Free-only cap: {cloudflareReadiness.dailyNeuronCap} Neurons/day
              </p>
            ) : null}
            <h2>{selectedPost ? 'Jobs for Selected Post' : 'All Video Jobs'}</h2>
            {selectedPost && jobs.some((job) => job.postId === selectedPost.id) ? (
              <p className="blog-video-settings-copy">This post already has video job(s) below. Select one or click Create New Video to add another.</p>
            ) : null}
            <div className="blog-video-history">
              {(selectedPost ? jobs.filter((job) => !job.postId || job.postId === selectedPost.id) : jobs).map((job) => {
                const jobPost = resolvePostForJob(job)
                return (
                <article className={active?.id === job.id ? 'active' : ''} key={job.id}>
                  <button type="button" onClick={() => selectJobFromList(job)}>
                    <strong>{jobPost?.title || job.title}</strong>
                    <span>{postLanguageLabel(jobPost, job)} · {job.status} · {job.videoFormat === 'long' ? 'Long (16:9)' : 'Short (9:16)'} · {new Date(job.updatedAt || job.createdAt).toLocaleDateString('en-IN')}</span>
                    <span>{job.provider?.startsWith('anime-fallback:') ? 'Anime fallback (legacy)' : job.videoMode} · {job.provider || 'provider pending'}</span>
                  </button>
                  {job.outputUrl ? (
                    <div className="blog-video-history-links">
                      <a href={job.outputUrl} target="_blank" rel="noopener noreferrer" aria-label={`Preview ${job.title || `${job.videoFormat} video`}`}>Preview</a>
                      <a href={job.outputUrl} download={job.id ? `aheadterra-${job.videoFormat}-video-${job.id}.mp4` : undefined} aria-label={`Download ${job.title || `${job.videoFormat} video`}`}>Download</a>
                    </div>
                  ) : null}
                </article>
                )
              })}
            </div>
          </aside>
          <main>
            {!active ? (
              <section className="blog-video-empty-state" aria-label="AI video next action">
                <p className="blog-video-empty-kicker">Start with AI</p>
                <h2>Create a Short with the AI Writer</h2>
                <p>Open the existing AI Short Writer to turn a brief into a new 9:16 video workflow. You do not need to select or create a video job first.</p>
                <div className="blog-video-empty-actions">
                  <button
                    className="blog-video-primary-action"
                    type="button"
                    disabled={Boolean(working)}
                    onClick={() => setActiveWriter('short')}
                  >
                    Open AI Short Writer
                  </button>
                  <button
                    className="blog-video-long-action"
                    type="button"
                    disabled={Boolean(working)}
                    onClick={() => setActiveWriter('long')}
                  >
                    Open AI Long Writer
                  </button>
                </div>
                <small>Or select an existing job from the left to continue its workflow.</small>
              </section>
            ) : (
              <>
                <div className="blog-video-actions">
                  <div className="blog-video-action-control">
                    <button type="button" disabled={Boolean(disabledReason('script'))} title={disabledReason('script') || undefined} onClick={() => perform('Generate Hindi script', { action: 'script', postId: currentPostId, jobId: active.id, videoFormat: active.videoFormat, videoMode: active.videoMode, durationSeconds: active.durationSeconds })}>Generate Hindi script</button>
                    {disabledReason('script') ? <small className="blog-video-disabled-reason">{disabledReason('script')}</small> : feedback('script')}
                  </div>
                  <div className="blog-video-action-control">
                    <button type="button" disabled={Boolean(disabledReason('save-script'))} title={disabledReason('save-script') || undefined} onClick={saveAndRender}>Generate video scenes</button>
                    {disabledReason('save-script') ? <small className="blog-video-disabled-reason">{disabledReason('save-script')}</small> : feedback('save-script') || feedback('render-scene') || feedback('finalize')}
                  </div>
                  {isThreeParagraphJob(active) ? (() => {
                    const scenes = active.scenes || []
                    const busy = Boolean(working) || bulkAudioState.running || bulkActionState.running
                    const hasFinalizedOutput = Boolean(active.approved || active.outputUrl || active.outputKey)
                    const allScriptsApproved = scenes.every((s) => Boolean(s.scriptApproved))
                    const hasCombinedAudio = Boolean(active.combinedAudioUrl && Number(active.combinedAudioDurationSec || 0) > 0)
                    const allAudioReady = hasCombinedAudio || scenes.every((s) => isValidSceneAudio(s))
                    const allAudioApproved = scenes.every((s) => Boolean(s.audioApproved))
                    const allVisualsReady = scenes.every((s) => Boolean(s.visualMediaId))
                    const allVisualsApproved = scenes.every((s) => Boolean(s.visualApproved))
                    const audioFailedEntries = Object.entries(bulkAudioState.errors || {})
                    const actionFailedEntries = Object.entries(bulkActionState.errors || {})
                    const renderDisabledReason = disabledReason('render-pending-scenes')
                    const activeProgress = bulkAudioState.running
                      ? `Generating audio: Scene ${bulkAudioState.current}/${bulkAudioState.total}…`
                      : (bulkActionState.running
                          ? `${bulkActionState.label}: Scene ${bulkActionState.current}/${bulkActionState.total}…`
                          : '')
                    return (
                      <section className="blog-video-bulk-panel" aria-label="3-Scene Bulk Actions">
                        <strong>3-Scene One-Click Controls</strong>
                        <div className="blog-video-bulk-buttons">
                          <button
                            type="button"
                            disabled={busy || active.approved || allScriptsApproved}
                            onClick={() => approveAllScripts()}
                          >
                            {allScriptsApproved ? 'All Scripts Approved' : 'Approve All Scripts'}
                          </button>
                          <button
                            type="button"
                            disabled={busy || active.approved || !allScriptsApproved || allAudioReady}
                            title={!allScriptsApproved ? `Approve all ${scenes.length} scripts first.` : undefined}
                            onClick={() => generateAllAudio()}
                          >
                            {bulkAudioState.running
                              ? `Generating audio ${bulkAudioState.current}/${bulkAudioState.total}…`
                              : (allAudioReady ? 'All Audio Generated' : 'Generate All Audio')}
                          </button>
                          <button
                            type="button"
                            disabled={busy || active.approved || !allAudioReady || allAudioApproved}
                            title={!allAudioReady ? `Generate audio for all ${scenes.length} scenes first.` : undefined}
                            onClick={() => approveAllAudio()}
                          >
                            {allAudioApproved ? 'All Audio Approved' : 'Approve All Audio'}
                          </button>
                          <button
                            type="button"
                            disabled={busy || hasFinalizedOutput || !allScriptsApproved || allVisualsReady}
                            title={!allScriptsApproved ? `Approve all ${scenes.length} scripts first.` : (hasFinalizedOutput ? 'Create a replacement job to generate new visuals.' : undefined)}
                            onClick={() => generateAllVisuals()}
                          >
                            {allVisualsReady ? 'All Visuals Ready' : 'Find/Generate All Visuals'}
                          </button>
                          <button
                            type="button"
                            disabled={busy || hasFinalizedOutput || active.videoFormat === 'long'}
                            title={hasFinalizedOutput ? 'This job already has a finalized video output. Click Create Replacement Job to generate fresh 9:16 images safely.' : (active.videoFormat === 'long' ? 'Fresh 9:16 images require a Short (vertical) job.' : undefined)}
                            onClick={() => generateAllFreshCandidates()}
                          >
                            Generate {scenes.length} Fresh 9:16 Images (1 per Scene)
                          </button>
                          <button
                            type="button"
                            disabled={busy || active.approved || !allVisualsReady || allVisualsApproved}
                            title={!allVisualsReady ? `Generate or select visuals for all ${scenes.length} scenes first.` : undefined}
                            onClick={() => approveAllImages()}
                          >
                            {allVisualsApproved ? 'All Images Approved' : 'Approve All Images'}
                          </button>
                          <button
                            type="button"
                            disabled={busy || Boolean(renderDisabledReason)}
                            title={renderDisabledReason || undefined}
                            onClick={() => runSceneQueue(active)}
                          >
                            Render Complete Video
                          </button>
                        </div>
                        {active.combinedAudioUrl ? (
                          <div className="blog-video-combined-audio" aria-label="Combined 3-scene audio preview">
                            <small>Combined audio (Scene 1 → {scenes.length === 4 ? '2 → 3 → 4' : '2 → 3'}) · Total duration: <strong>{Number(active.combinedAudioDurationSec || 0).toFixed(1)}s</strong></small>
                            <audio controls preload="metadata" src={active.combinedAudioUrl} aria-label="Combined 3-scene audio" />
                          </div>
                        ) : null}
                        {activeProgress ? (
                          <small className="blog-video-action-message working" role="status">
                            {activeProgress}
                          </small>
                        ) : null}
                        {audioFailedEntries.map(([idxStr, message]) => {
                          const idx = Number(idxStr)
                          return (
                            <div key={`bulk-audio-err-${idx}`} className="blog-video-bulk-retry">
                              <small className="blog-video-action-message error" role="alert">
                                Scene {idx + 1}: {message}
                              </small>
                              <button
                                type="button"
                                disabled={busy || active.approved}
                                onClick={() => generateAllAudio()}
                              >
                                Retry Full Audio
                              </button>
                            </div>
                          )
                        })}
                        {actionFailedEntries.map(([idxStr, message]) => {
                          const idx = Number(idxStr)
                          const retryFn = bulkActionState.key === 'approve-all-scripts'
                            ? () => approveAllScripts([idx])
                            : bulkActionState.key === 'approve-all-audio'
                              ? () => approveAllAudio([idx])
                              : bulkActionState.key === 'generate-all-visuals'
                                ? () => generateAllVisuals([idx])
                                : bulkActionState.key === 'generate-all-fresh-candidates'
                                  ? () => generateAllFreshCandidates([idx])
                                  : () => approveAllImages([idx])
                          return (
                            <div key={`bulk-act-err-${bulkActionState.key}-${idx}`} className="blog-video-bulk-retry">
                              <small className="blog-video-action-message error" role="alert">
                                Scene {idx + 1}: {message}
                              </small>
                              <button
                                type="button"
                                disabled={busy || active.approved}
                                onClick={retryFn}
                              >
                                Retry Scene {idx + 1}
                              </button>
                            </div>
                          )
                        })}
                      </section>
                    )
                  })() : null}
                  {['face-free-scenes', 'hybrid-face-scenes'].includes(active.videoMode) && (active.scenes || []).some((scene) => !scene.visualMediaId && !(active.videoMode === 'hybrid-face-scenes' && scene.sceneMode === 'avatar-lipsync')) ? (
                    <div className="blog-video-action-control">
                      <button type="button" disabled={Boolean(working) || active.approved} onClick={() => generateSceneImages()}>Generate Scene Images</button>
                      {feedback('generate-scene-images')}
                    </div>
                  ) : null}
                  {Boolean(active.approved || active.outputUrl || active.outputKey) ? (
                    <div className="blog-video-action-control">
                      <button
                        type="button"
                        disabled={Boolean(working)}
                        onClick={() => perform('Create Replacement Job', { action: 'create-replacement-job', jobId: active.id })}
                      >
                        Create Replacement Job
                      </button>
                      {feedback('create-replacement-job')}
                    </div>
                  ) : null}
                  {sceneImageErrors.length > 0 ? (
                    <ul className="blog-video-scene-errors">
                      {sceneImageErrors.map((item) => (
                        <li key={`scene-img-err-${item.sceneIndex}`}>
                          Scene {Number(item.sceneIndex) + 1}: {item.reason || 'Visual generation failed.'}
                        </li>
                      ))}
                    </ul>
                  ) : null}
                  {(active.scenes || []).some((scene) => scene.status !== 'rendered' || !scene.videoKey) ? (
                    <div className="blog-video-action-control">
                      {queueState === 'running' ? (
                        <button type="button" onClick={pauseSceneQueue}>Pause queue</button>
                      ) : (
                        <>
                          <button type="button" disabled={Boolean(working) || Boolean(disabledReason('render-pending-scenes'))} title={disabledReason('render-pending-scenes') || undefined} onClick={() => runSceneQueue(active)}>{queueState === 'paused' ? 'Resume queue' : 'Render pending scenes'}</button>
                          {disabledReason('render-pending-scenes') ? <small className="blog-video-disabled-reason">{disabledReason('render-pending-scenes')}</small> : null}
                        </>
                      )}
                    </div>
                  ) : null}
                  {active.status === 'lip-sync-failed' && active.videoMode === 'full-face-lipsync' ? <button type="button" disabled={Boolean(working)} onClick={() => perform('Use Anime Fallback', { action: 'use-anime-fallback', postId: currentPostId, jobId: active.id, videoFormat: active.videoFormat, videoMode: active.videoMode, durationSeconds: active.durationSeconds })}>Use Anime Fallback</button> : null}
                  <div className="blog-video-action-control">
                    <button type="button" disabled={Boolean(disabledReason('approve'))} title={disabledReason('approve') || undefined} onClick={() => perform('Approve video', { action: 'approve', postId: currentPostId, jobId: active.id, videoFormat: active.videoFormat, videoMode: active.videoMode, durationSeconds: active.durationSeconds })}>Approve preview</button>
                    {disabledReason('approve') ? <small className="blog-video-disabled-reason">{disabledReason('approve')}</small> : feedback('approve')}
                  </div>
                  <div className="blog-video-action-control">
                    <button type="button" disabled={Boolean(disabledReason('publish-to-blog'))} title={disabledReason('publish-to-blog') || undefined} onClick={() => perform('Publish on AheadTerra', { action: 'publish-to-blog', postId: currentPostId, jobId: active.id, videoFormat: active.videoFormat, videoMode: active.videoMode, durationSeconds: active.durationSeconds })}>{active.sitePublishedAt ? 'Published on AheadTerra' : 'Publish on AheadTerra'}</button>
                    {disabledReason('publish-to-blog') ? <small className="blog-video-disabled-reason">{disabledReason('publish-to-blog')}</small> : feedback('publish-to-blog')}
                  </div>
                  <div className="blog-video-action-control">
                    <button type="button" disabled={Boolean(disabledReason('save-video-to-library'))} title={disabledReason('save-video-to-library') || undefined} onClick={() => perform('Save to Video Library', { action: 'save-video-to-library', postId: currentPostId, jobId: active.id, videoFormat: active.videoFormat, videoMode: active.videoMode, durationSeconds: active.durationSeconds })}>Save to Video Library</button>
                    {disabledReason('save-video-to-library') ? <small className="blog-video-disabled-reason">{disabledReason('save-video-to-library')}</small> : feedback('save-video-to-library')}
                  </div>
                  <div className="blog-video-action-control">
                    <button type="button" disabled={Boolean(disabledReason('create-video-post'))} title={disabledReason('create-video-post') || undefined} onClick={() => perform('Create Draft Video Post', { action: 'create-video-post', postId: currentPostId, jobId: active.id, videoFormat: active.videoFormat, videoMode: active.videoMode, durationSeconds: active.durationSeconds })}>{active.independentVideoPostId ? 'Video Post draft created' : 'Create Draft Video Post'}</button>
                    {disabledReason('create-video-post') ? <small className="blog-video-disabled-reason">{disabledReason('create-video-post')}</small> : feedback('create-video-post')}
                  </div>
                  <div className="blog-video-action-control">
                    <button
                      type="button"
                      disabled={Boolean(disabledReason('upload'))}
                      title={disabledReason('upload') || undefined}
                      onClick={async () => {
                        const visibilityLabel = String(youtubePrivacyStatus || 'public').toUpperCase()
                        const audienceLabel = youtubeMadeForKids ? 'Made for Kids' : 'Not Made for Kids'
                        const syntheticLabel = youtubeAlteredContent ? 'Yes (disclosed)' : 'No'
                        const playlistLabel = youtubePlaylistTitle || youtubePlaylistId || 'None'
                        const confirmMessage = [
                          `Confirm YouTube Upload`,
                          ``,
                          `Visibility: ${visibilityLabel}${visibilityLabel === 'PUBLIC' ? ' — This video will become PUBLIC immediately after upload.' : ''}`,
                          `Audience: ${audienceLabel}`,
                          `Altered / Synthetic Content: ${syntheticLabel}`,
                          `Hindi Captions: Automatic SRT upload (if supported by OAuth scope)`,
                          `Playlist: ${playlistLabel}`,
                          ``,
                          `Proceed with uploading to YouTube?`,
                        ].join('\n')
                        if (!window.confirm(confirmMessage)) return
                        const result = await perform('Upload to YouTube', {
                          action: 'upload',
                          postId: currentPostId,
                          jobId: active.id,
                          videoFormat: active.videoFormat,
                          videoMode: active.videoMode,
                          durationSeconds: active.durationSeconds,
                          privacyStatus: youtubePrivacyStatus || 'public',
                          madeForKids: Boolean(youtubeMadeForKids),
                          alteredContent: Boolean(youtubeAlteredContent),
                          playlistId: String(youtubePlaylistId || '').trim(),
                          playlistTitle: String(youtubePlaylistTitle || '').trim(),
                        })
                        if (result?.uploadSummary) setYoutubeUploadSummary(result.uploadSummary)
                      }}
                    >
                      Upload to YouTube
                    </button>
                    {disabledReason('upload') ? <small className="blog-video-disabled-reason">{disabledReason('upload')}</small> : feedback('upload')}
                  </div>
                </div>
                <p className="blog-video-workflow-note">AheadTerra publication embeds the approved R2 video on this Blog Post. YouTube upload is separate and requires its own manual action.</p>
                {active.voiceConfig?.provider ? (
                  <p className="blog-video-workflow-note" role="status">
                    Locked Voice: <strong>{active.voiceConfig.displayName || active.voiceConfig.voiceId}</strong> ({active.voiceConfig.gender}) · {active.voiceConfig.provider} · {active.voiceConfig.model} · {active.voiceConfig.languageKind} · subtitles: {active.voiceConfig.timingMode || 'approximate'}
                  </p>
                ) : (
                  <p className="blog-video-workflow-note" role="status">
                    Voice: Legacy Edge ({active.languageKind || 'hi-IN'})
                  </p>
                )}
                <label className="blog-video-inline-check">
                  <input
                    type="checkbox"
                    aria-label="Job WhatsApp Contact Branding"
                    checked={active.showContactBranding === true}
                    disabled={Boolean(working) || active.approved || ['uploading', 'approved', 'published'].includes(active.status)}
                    onChange={(event) => perform('Update contact branding', {
                      action: 'update-face-free-options',
                      postId: currentPostId,
                      jobId: active.id,
                      showContactBranding: event.target.checked,
                    })}
                  />
                  Show WhatsApp Contact Branding (+91 93362 54564)
                </label>
                <div style={{ marginTop: 8, padding: 8, borderRadius: 8, border: '1px solid #cbd5e1', background: '#f8fafc', fontSize: 12 }}>
                  <div style={{ fontWeight: 700, marginBottom: 4 }}>Job Branding &amp; Outro Controls</div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                      <input
                        type="checkbox"
                        checked={active.brandingCtaEnabled === true}
                        disabled={Boolean(working) || !active.generationEditable}
                        onChange={(event) => perform('Update branding CTA', {
                          action: 'update-branding-cta',
                          jobId: active.id,
                          brandingCtaEnabled: event.target.checked,
                        })}
                      />
                      Enable CTA &amp; Outro
                    </label>
                    <label style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                      <input
                        type="checkbox"
                        checked={active.brandingOnScreenCtaEnabled === true}
                        disabled={Boolean(working) || !active.generationEditable || active.brandingCtaEnabled !== true}
                        onChange={(event) => perform('Update on-screen CTA', {
                          action: 'update-branding-cta',
                          jobId: active.id,
                          brandingOnScreenCtaEnabled: event.target.checked,
                        })}
                      />
                      On-screen CTA
                    </label>
                    <label style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                      <input
                        type="checkbox"
                        checked={active.brandingOutroEnabled === true}
                        disabled={Boolean(working) || !active.generationEditable || active.brandingCtaEnabled !== true}
                        onChange={(event) => perform('Update outro', {
                          action: 'update-branding-cta',
                          jobId: active.id,
                          brandingOutroEnabled: event.target.checked,
                        })}
                      />
                      Branded Outro ({active.brandingOutroDurationSec || 4}s)
                    </label>
                  </div>
                  {active.brandingCtaEnabled && active.brandingOutroEnabled ? (
                    <div style={{ marginTop: 4, color: '#475569' }}>
                      Estimated final duration with outro: <strong>{Math.round(Number(active.combinedAudioDurationSec || active.durationSeconds || 0) + Number(active.brandingOutroDurationSec || 4))}s</strong>
                      {(() => {
                        const est = Math.round(Number(active.combinedAudioDurationSec || active.durationSeconds || 0) + Number(active.brandingOutroDurationSec || 4))
                        const t = Array.isArray(active.publishTargets) ? active.publishTargets : []
                        const over = []
                        if (t.includes('threads') && est > 300) over.push('Threads (300s)')
                        if (t.includes('instagram-reels') && est > 900) over.push('Instagram (900s)')
                        if (t.includes('pinterest-video-pin') && est > 900) over.push('Pinterest (900s)')
                        if (t.includes('linkedin') && est > 900) over.push('LinkedIn (900s)')
                        if (t.includes('facebook-page') && est > 1200) over.push('Facebook (1200s)')
                        if (t.includes('x') && est > 1200) over.push('X (1200s)')
                        return over.length ? <span style={{ color: '#b91c1c', marginLeft: 8 }}>Exceeds limit: {over.join(', ')}</span> : null
                      })()}
                    </div>
                  ) : null}
                </div>
                <fieldset className="blog-video-sync-test" aria-label="Job Publish Targets">
                  <legend style={{ fontWeight: 750, fontSize: 12 }}>Where do you want to publish? (Saved Targets)</legend>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(190px, 1fr))', gap: 6 }}>
                    {PUBLISH_TARGET_OPTIONS.map((option) => {
                      const savedList = Array.isArray(active.publishTargets) ? active.publishTargets : []
                      const evalState = evaluatePublishTarget(option, {
                        videoFormat: active.videoFormat,
                        durationSeconds: active.durationSeconds,
                        youtubeConnection,
                        facebookConnection,
                        pinterestConnection,
                        telegramConnection,
                        linkedinConnection,
                        xConnection,
                        threadsConnection,
                      })
                      const checked = savedList.includes(option.id)
                      return (
                        <label
                          key={option.id}
                          style={{ display: 'flex', alignItems: 'flex-start', gap: 6, fontSize: 12, opacity: evalState.supported ? 1 : 0.6 }}
                          title={evalState.reason || undefined}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            disabled={Boolean(working) || !evalState.supported}
                            onChange={(event) => {
                              const nextRaw = event.target.checked
                                ? [...new Set([...savedList, option.id])]
                                : savedList.filter((id) => id !== option.id)
                              const next = normalizePublishTargetsForFormat(nextRaw, {
                                videoFormat: active.videoFormat,
                                durationSeconds: active.durationSeconds,
                              })
                              void perform('Update publish targets', {
                                action: 'update-publish-targets',
                                postId: currentPostId,
                                jobId: active.id,
                                publishTargets: next,
                                otherPlatformLabel: next.includes('other') ? String(active.otherPlatformLabel || '') : '',
                              })
                            }}
                          />
                          <span>
                            {option.label} <small style={{ color: evalState.supported ? '#475569' : '#991b1b' }}>({evalState.status})</small>
                          </span>
                        </label>
                      )
                    })}
                  </div>
                  {(Array.isArray(active.publishTargets) && active.publishTargets.includes('other')) ? (
                    <div className="blog-video-scene-actions" style={{ alignItems: 'center', marginTop: 4 }}>
                      <input
                        type="text"
                        aria-label="Other platform label"
                        maxLength={120}
                        value={otherPlatformLabelDraft}
                        disabled={Boolean(working)}
                        placeholder="Specify other platform"
                        onChange={(event) => setOtherPlatformLabelDraft(event.target.value)}
                      />
                      <button
                        type="button"
                        disabled={Boolean(working)}
                        onClick={() => void perform('Save other platform label', {
                          action: 'update-publish-targets',
                          postId: currentPostId,
                          jobId: active.id,
                          publishTargets: Array.isArray(active.publishTargets) ? active.publishTargets : [],
                          otherPlatformLabel: String(otherPlatformLabelDraft || '').replace(/\s+/g, ' ').trim().slice(0, 120),
                        })}
                      >
                        Save
                      </button>
                    </div>
                  ) : null}
                  {(() => {
                    const batchPlan = buildBatchPublishPlan({
                      job: active,
                      publishTargets: Array.isArray(active.publishTargets) ? active.publishTargets : [],
                      currentPostId,
                      youtubeConnection,
                      facebookConnection,
                      pinterestConnection,
                      pinterestBoardId,
                      telegramConnection,
                      linkedinConnection,
                      xConnection,
                      threadsConnection,
                    })
                    const hasAnySelection = batchPlan.willPublish.length > 0 || batchPlan.willSkip.length > 0 || batchPlan.manualShare.length > 0
                    return (
                      <div style={{ marginTop: 10, display: 'grid', gap: 8 }}>
                        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
                          <button
                            type="button"
                            disabled={Boolean(working) || batchPublishRunning || !active.approved || !active.outputUrl || !hasAnySelection}
                            onClick={() => setBatchPublishModalOpen(true)}
                          >
                            {batchPublishRunning ? 'Publishing to Selected Platforms…' : 'Publish to Selected Platforms'}
                          </button>
                          <small style={{ color: '#475569' }}>
                            Ready: {batchPlan.willPublish.length} · Skip: {batchPlan.willSkip.length} · Manual: {batchPlan.manualShare.length}
                          </small>
                        </div>
                        {batchPublishRows.length > 0 ? (
                          <div aria-label="Batch publish status" style={{ border: '1px solid #cbd5e1', borderRadius: 8, padding: 8, background: '#f8fafc', display: 'grid', gap: 4 }}>
                            {batchPublishRows.map((row) => (
                              <div key={row.id} style={{ fontSize: 12, display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
                                <strong>{row.label}:</strong>
                                <span style={{ textTransform: 'capitalize', fontWeight: 600, color: row.status === 'published' ? '#166534' : row.status === 'failed' ? '#991b1b' : row.status === 'manual' ? '#92400e' : '#334155' }}>
                                  {row.status === 'manual' ? 'Manual Sharing' : row.status}
                                </span>
                                {row.message ? <span style={{ color: '#475569' }}>— {row.message}</span> : null}
                                {row.url ? <a href={row.url} target="_blank" rel="noreferrer">View post</a> : null}
                              </div>
                            ))}
                          </div>
                        ) : null}
                        {batchPublishModalOpen ? (
                          <div
                            role="dialog"
                            aria-modal="true"
                            aria-labelledby="batch-publish-dialog-title"
                            style={{ position: 'fixed', inset: 0, zIndex: 9999, background: 'rgba(15, 23, 42, 0.55)', display: 'grid', placeItems: 'center', padding: 16 }}
                          >
                            <section style={{ width: '100%', maxWidth: 520, background: '#fff', borderRadius: 12, padding: 20, display: 'grid', gap: 12, boxShadow: '0 20px 50px rgba(0,0,0,0.25)' }}>
                              <strong id="batch-publish-dialog-title" style={{ fontSize: 16 }}>Confirm Publish to Selected Platforms</strong>
                              <div>
                                <div style={{ fontWeight: 700, fontSize: 12, color: '#166534' }}>Will Publish ({batchPlan.willPublish.length})</div>
                                {batchPlan.willPublish.length > 0 ? (
                                  <ul style={{ margin: '4px 0 0 18px', fontSize: 12 }}>
                                    {batchPlan.willPublish.map((item) => (
                                      <li key={item.id}>{item.label}{item.warning ? ` (${item.warning})` : ''}</li>
                                    ))}
                                  </ul>
                                ) : <small>None ready to publish.</small>}
                              </div>
                              {batchPlan.willSkip.length > 0 ? (
                                <div>
                                  <div style={{ fontWeight: 700, fontSize: 12, color: '#475569' }}>Will Skip ({batchPlan.willSkip.length})</div>
                                  <ul style={{ margin: '4px 0 0 18px', fontSize: 12 }}>
                                    {batchPlan.willSkip.map((item) => (
                                      <li key={item.id}>{item.label} — {item.reason}</li>
                                    ))}
                                  </ul>
                                </div>
                              ) : null}
                              {batchPlan.manualShare.length > 0 ? (
                                <div>
                                  <div style={{ fontWeight: 700, fontSize: 12, color: '#92400e' }}>Manual Sharing ({batchPlan.manualShare.length})</div>
                                  <ul style={{ margin: '4px 0 0 18px', fontSize: 12 }}>
                                    {batchPlan.manualShare.map((item) => (
                                      <li key={item.id}>{item.label} — {item.reason}</li>
                                    ))}
                                  </ul>
                                </div>
                              ) : null}
                              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 4 }}>
                                <button type="button" onClick={() => setBatchPublishModalOpen(false)}>Cancel</button>
                                <button
                                  type="button"
                                  disabled={batchPlan.willPublish.length === 0}
                                  onClick={() => { void runBatchPublish(batchPlan) }}
                                >
                                  Confirm &amp; Publish ({batchPlan.willPublish.length})
                                </button>
                              </div>
                            </section>
                          </div>
                        ) : null}
                      </div>
                    )
                  })()}
                </fieldset>
                {!active.approved && !['rendering', 'uploading', 'approved', 'published'].includes(active.status) && !(active.scenes || []).some((scene) => scene.status === 'rendered') ? (
                  <section className="blog-video-sync-test" aria-label="Job TTS Voice Settings">
                    <strong>Job TTS Voice Settings (Provider / Model / Voice)</strong>
                    <div className="blog-video-scene-actions">
                      <label>Provider
                        <select
                          aria-label="Job TTS Provider"
                          value={jobVoiceProvider}
                          disabled={Boolean(working)}
                          onChange={(event) => {
                            const nextProv = event.target.value
                            if (nextProv === 'legacy-edge') {
                              setJobVoiceProvider('legacy-edge')
                              setJobVoiceModel('')
                              setJobVoiceId('')
                              setJobVoiceLanguageKind('hindi')
                              return
                            }
                            const models = filterCatalogModels(voiceCatalog, nextProv)
                            const nextModel = nextProv === 'gemini' ? (models.find((m) => m.id === 'gemini-3.8-flash-lite-tts')?.id || models[0]?.id || '') : (models[0]?.id || '')
                            const nextLang = jobVoiceLanguageKind || 'hindi'
                            const voices = filterCatalogVoices(voiceCatalog, { providerFilter: nextProv, modelFilter: nextModel, languageKind: nextLang })
                            const nextVoice = (nextProv === 'gemini' ? voices.find((v) => v.voiceId === 'Achernar') : voices[0]) || voices[0]
                            setJobVoiceProvider(nextProv)
                            setJobVoiceModel(nextModel)
                            setJobVoiceLanguageKind(nextVoice?.languageKind || nextLang)
                            setJobVoiceId(nextVoice?.voiceId || '')
                          }}
                        >
                          <option value="legacy-edge">Legacy Hindi (Edge)</option>
                          {listCatalogProviders(voiceCatalog).map((prov) => (
                            <option key={prov.id} value={prov.id} disabled={!prov.configured}>
                              {prov.displayName}{!prov.configured ? ` (${prov.disabledReason})` : ''}
                            </option>
                          ))}
                        </select>
                      </label>
                      {jobVoiceProvider !== 'legacy-edge' ? (
                        <>
                          <label>Model
                            <select
                              aria-label="Job TTS Model"
                              value={jobVoiceModel}
                              disabled={Boolean(working)}
                              onChange={(event) => {
                                const nextModel = event.target.value
                                const voices = filterCatalogVoices(voiceCatalog, { providerFilter: jobVoiceProvider, modelFilter: nextModel, languageKind: jobVoiceLanguageKind || 'hindi' })
                                const nextVoice = (jobVoiceProvider === 'gemini' ? voices.find((v) => v.voiceId === 'Achernar') : voices[0]) || voices[0]
                                setJobVoiceModel(nextModel)
                                setJobVoiceId(nextVoice?.voiceId || '')
                              }}
                            >
                              {filterCatalogModels(voiceCatalog, jobVoiceProvider).map((mod) => (
                                <option key={mod.id} value={mod.id}>{mod.displayName || mod.id}</option>
                              ))}
                            </select>
                          </label>
                          <label>Language
                            <select
                              aria-label="Job TTS Language"
                              value={jobVoiceLanguageKind}
                              disabled={Boolean(working)}
                              onChange={(event) => {
                                const nextLang = event.target.value
                                const voices = filterCatalogVoices(voiceCatalog, { providerFilter: jobVoiceProvider, modelFilter: jobVoiceModel, languageKind: nextLang })
                                const nextVoice = (jobVoiceProvider === 'gemini' ? voices.find((v) => v.voiceId === 'Achernar') : voices[0]) || voices[0]
                                setJobVoiceLanguageKind(nextLang)
                                setVoiceId(nextVoice?.voiceId || '')
                                setJobVoiceId(nextVoice?.voiceId || '')
                              }}
                            >
                              <option value="hindi">Hindi (hi-IN)</option>
                              <option value="english">English (en-IN)</option>
                              {jobVoiceProvider === 'sarvam' ? <option value="hinglish">Hinglish (hi-IN)</option> : null}
                            </select>
                          </label>
                          <label>Voice
                            <select aria-label="Job TTS Voice" value={jobVoiceId} disabled={Boolean(working)} onChange={(event) => setJobVoiceId(event.target.value)}>
                              {filterCatalogVoices(voiceCatalog, { providerFilter: jobVoiceProvider, modelFilter: jobVoiceModel, languageKind: jobVoiceLanguageKind || 'hindi' }).map((v) => (
                                <option key={v.key} value={v.voiceId}>{v.displayName} ({v.gender})</option>
                              ))}
                            </select>
                          </label>
                        </>
                      ) : null}
                      <button
                        type="button"
                        disabled={Boolean(working)}
                        onClick={() => perform('Save Voice Settings', {
                          action: 'update-job-voice',
                          postId: currentPostId,
                          jobId: active.id,
                          voiceProvider: jobVoiceProvider,
                          voiceModel: jobVoiceModel,
                          voiceId: jobVoiceId,
                          languageKind: jobVoiceLanguageKind,
                        })}
                      >
                        Save Voice Settings
                      </button>
                    </div>
                  </section>
                ) : null}
                {sceneTtsApproval ? (
                  <section className="blog-video-sync-test" role="region" aria-label={sceneTtsApproval.isFullNarration ? 'Complete narration TTS cost approval' : 'Scene TTS cost approval'}>
                    <strong>
                      {sceneTtsApproval.isFullNarration
                        ? `Complete ${sceneTtsApproval.paragraphCount || 3}-Paragraph Narration TTS Cost Approval`
                        : `Scene ${sceneTtsApproval.sceneIndex + 1} TTS Cost Approval (${sceneTtsApproval.actionKind})`}
                    </strong>
                    {sceneTtsApproval.isFullNarration ? (
                      <>
                        <span>All {sceneTtsApproval.paragraphCount || 3} paragraphs combined into 1 TTS request ({sceneTtsApproval.fullNarrationLength || 0} characters).</span>
                        <span>Complete narration estimate: {formatSceneTtsEstimate(sceneTtsApproval.fullEstimate)}</span>
                      </>
                    ) : (
                      <>
                        <span>Per-scene estimate: {formatSceneTtsEstimate(sceneTtsApproval.sceneEstimate)}</span>
                        <span>Per-job estimate: {formatJobTtsEstimate(sceneTtsApproval.jobEstimate)}</span>
                      </>
                    )}
                    <label className="blog-video-sync-confirm">
                      <input
                        type="checkbox"
                        checked={Boolean(sceneTtsApproval.confirmed)}
                        onChange={(event) => setSceneTtsApproval((prev) => (prev ? { ...prev, confirmed: event.target.checked } : prev))}
                      />
                      {sceneTtsApproval.isFullNarration
                        ? 'I approve this complete narration TTS cost estimate (single TTS call).'
                        : 'I approve this estimated Scene TTS cost and single-use approval token.'}
                    </label>
                    <div className="blog-video-scene-actions">
                      <button
                        type="button"
                        disabled={Boolean(working) || !sceneTtsApproval.confirmed}
                        onClick={() => {
                          if (sceneTtsApproval.isFullNarration) return generateAllAudio(sceneTtsApproval.approval?.token || '')
                          if (sceneTtsApproval.actionKind === 'sync-labs-test-submit') return runIsolatedSyncLabsTest(sceneTtsApproval.sceneIndex)
                          if (sceneTtsApproval.actionKind === 'sync-labs-submit') return runSyncLabsTest(sceneTtsApproval.sceneIndex)
                          if (sceneTtsApproval.actionKind === 'generate-all-audio') return generateAllAudio(sceneTtsApproval.pendingBulkIndices || [sceneTtsApproval.sceneIndex])
                          if (sceneTtsApproval.actionKind === 'generate-scene-audio') return generateSceneAudio(sceneTtsApproval.sceneIndex)
                          return renderSingleScene(sceneTtsApproval.sceneIndex)
                        }}
                      >
                        {sceneTtsApproval.isFullNarration
                          ? `Confirm & Generate Full Audio (1 TTS Call)`
                          : `Confirm & Run Scene ${sceneTtsApproval.sceneIndex + 1}`}
                      </button>
                      <button type="button" disabled={Boolean(working)} onClick={() => setSceneTtsApproval(null)}>Cancel</button>
                    </div>
                  </section>
                ) : null}
                <BlogVoiceStudio />
                <section className="blog-video-youtube">
                  <strong>YouTube connection</strong>
                  {youtubeConnection.connected ? (
                    <span>{youtubeConnection.verified ? 'Verified' : 'Connected'} · {youtubeConnection.channelHandle || youtubeConnection.channelTitle || youtubeConnection.channelId}</span>
                  ) : <span>Not connected.</span>}
                  <div className="blog-video-settings-actions">
                    <a className="blog-video-link-button" href={`${getCmsEndpoints().origin}/api/cms-auth/youtube/connect`}>Connect YouTube</a>
                    <button type="button" disabled={Boolean(disabledReason('youtube-verify'))} title={disabledReason('youtube-verify') || undefined} onClick={async () => {
                      const result = await perform('Verify YouTube channel', { action: 'youtube-verify', postId: currentPostId, jobId: active.id, videoFormat: active.videoFormat, videoMode: active.videoMode, durationSeconds: active.durationSeconds })
                      if (result?.connection) setYoutubeConnection(result.connection)
                    }}>Verify Channel</button>
                    {disabledReason('youtube-verify') ? <small className="blog-video-disabled-reason">{disabledReason('youtube-verify')}</small> : feedback('youtube-verify')}
                  </div>
                  {active.approved && !active.youtubeUrl ? (
                    <div className="blog-video-youtube-url">
                      <input type="url" value={youtubeUrlInput} onChange={(event) => setYoutubeUrlInput(event.target.value)} placeholder="Existing https://youtu.be/... URL" aria-label="Existing YouTube video URL" />
                      <button type="button" disabled={Boolean(working) || !youtubeUrlInput.trim()} onClick={async () => {
                        const result = await perform('Attach existing YouTube URL', { action: 'set-youtube-url', postId: currentPostId, jobId: active.id, youtubeUrl: youtubeUrlInput, videoFormat: active.videoFormat, videoMode: active.videoMode, durationSeconds: active.durationSeconds })
                        if (result?.job) setYoutubeUrlInput('')
                      }}>Save URL</button>
                    </div>
                  ) : null}
                  <div className="blog-video-settings-actions" style={{ flexDirection: 'column', alignItems: 'flex-start' }}>
                    <button
                      type="button"
                      disabled={Boolean(working) || Boolean(disabledReason('generate-opening-hook'))}
                      title={disabledReason('generate-opening-hook') || undefined}
                      onClick={generateOpeningHookWithMedia}
                    >
                      {/^Opening Hook\b/i.test(String(active.scenes?.[0]?.heading || '')) ? 'Regenerate 3s Opening Hook' : 'Generate 3s Opening Hook'}
                    </button>
                    {disabledReason('generate-opening-hook') ? <small className="blog-video-disabled-reason">{disabledReason('generate-opening-hook')}</small> : null}
                  </div>
                  {currentPostId ? (
                    <div className="blog-video-seo-preview" aria-label="YouTube upload metadata preview">
                      <div className="blog-video-settings-actions">
                        <strong>YouTube Upload Metadata ({active.videoFormat === 'short' ? 'Short' : 'Video'})</strong>
                        <button type="button" onClick={() => setSeoModalOpen(true)}>Edit Unified SEO</button>
                      </div>
                      {uploadSeoPreview ? (
                        <>
                          <small><strong>Title:</strong> {uploadSeoPreview.title}</small>
                          <small><strong>Description ({String(uploadSeoPreview.description || '').length}/5000, source: {uploadSeoPreview.descriptionSource}):</strong> {String(uploadSeoPreview.description || '').slice(0, 180) || '—'}{String(uploadSeoPreview.description || '').length > 180 ? '…' : ''}</small>
                          <small><strong>Tags ({(uploadSeoPreview.tags || []).length}, source: {uploadSeoPreview.tagsSource}):</strong> {(uploadSeoPreview.tags || []).join(', ') || '—'}</small>
                        </>
                      ) : (
                        <small>Approved Blog Post tags &amp; YouTube description are used automatically on upload.</small>
                      )}
                    </div>
                  ) : null}
                  {!active.youtubeVideoId ? (
                    <div className="blog-video-seo-preview" aria-label="YouTube upload settings">
                      <strong>YouTube Upload Settings</strong>
                      <div className="blog-video-scene-actions">
                        <label>Visibility
                          <select
                            aria-label="YouTube visibility"
                            value={youtubePrivacyStatus}
                            disabled={Boolean(working)}
                            onChange={(event) => {
                              const nextPrivacy = event.target.value
                              setYoutubePrivacyStatus(nextPrivacy)
                              try {
                                const raw = window.localStorage.getItem('aheadterra_youtube_upload_prefs_v1')
                                const prev = raw ? JSON.parse(raw) : {}
                                window.localStorage.setItem('aheadterra_youtube_upload_prefs_v1', JSON.stringify({ ...prev, privacyStatus: nextPrivacy }))
                              } catch {}
                            }}
                          >
                            <option value="public">Public (default)</option>
                            <option value="unlisted">Unlisted</option>
                            <option value="private">Private</option>
                          </select>
                        </label>
                        <label>Audience
                          <select
                            aria-label="YouTube audience"
                            value={youtubeMadeForKids ? 'kids' : 'not-kids'}
                            disabled={Boolean(working)}
                            onChange={(event) => {
                              const nextKids = event.target.value === 'kids'
                              setYoutubeMadeForKids(nextKids)
                              try {
                                const raw = window.localStorage.getItem('aheadterra_youtube_upload_prefs_v1')
                                const prev = raw ? JSON.parse(raw) : {}
                                window.localStorage.setItem('aheadterra_youtube_upload_prefs_v1', JSON.stringify({ ...prev, madeForKids: nextKids }))
                              } catch {}
                            }}
                          >
                            <option value="not-kids">Not Made for Kids</option>
                            <option value="kids">Made for Kids</option>
                          </select>
                        </label>
                      </div>
                      <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12 }}>
                        <input
                          type="checkbox"
                          checked={Boolean(youtubeAlteredContent)}
                          disabled={Boolean(working)}
                          onChange={(event) => setYoutubeAlteredContent(event.target.checked)}
                        />
                        Altered or synthetic content (auto-selected Yes only for realistic AI avatar/lip-sync; editable before upload)
                      </label>
                      <div className="blog-video-scene-actions">
                        <label>Playlist
                          <select
                            aria-label="YouTube playlist"
                            value={youtubePlaylistId}
                            disabled={Boolean(working)}
                            onChange={(event) => {
                              const nextId = event.target.value
                              const match = youtubePlaylists.find((item) => item.id === nextId)
                              const nextTitle = match?.title || ''
                              setYoutubePlaylistId(nextId)
                              setYoutubePlaylistTitle(nextTitle)
                              try {
                                const raw = window.localStorage.getItem('aheadterra_youtube_upload_prefs_v1')
                                const prev = raw ? JSON.parse(raw) : {}
                                window.localStorage.setItem('aheadterra_youtube_upload_prefs_v1', JSON.stringify({ ...prev, playlistId: nextId, playlistTitle: nextTitle }))
                              } catch {}
                            }}
                          >
                            <option value="">None</option>
                            {youtubePlaylists.map((pl) => (
                              <option key={pl.id} value={pl.id}>{pl.title} ({pl.itemCount})</option>
                            ))}
                            {youtubePlaylistId && !youtubePlaylists.some((pl) => pl.id === youtubePlaylistId) ? (
                              <option value={youtubePlaylistId}>{youtubePlaylistTitle || youtubePlaylistId}</option>
                            ) : null}
                          </select>
                        </label>
                        <button
                          type="button"
                          disabled={Boolean(working) || !youtubeConnection.verified}
                          onClick={async () => {
                            setYoutubePlaylistsError('')
                            try {
                              const result = await request({ action: 'youtube-playlists' })
                              setYoutubePlaylists(Array.isArray(result?.playlists) ? result.playlists : [])
                            } catch (err) {
                              setYoutubePlaylistsError(err.message || 'Could not load playlists.')
                            }
                          }}
                        >
                          Load Playlists
                        </button>
                      </div>
                      {youtubePlaylistsError ? <small className="blog-video-error">{youtubePlaylistsError}</small> : null}
                      <small>Hindi SRT captions are uploaded automatically when available. Reconnect YouTube once if upgrading from an older OAuth token without <code>youtube.force-ssl</code>.</small>
                    </div>
                  ) : null}
                </section>
                <section className="blog-video-youtube" aria-label="Facebook Page connection">
                  <strong>Facebook Page connection</strong>
                  {facebookConnection.connected ? (
                    <span>{facebookConnection.verified ? 'Verified' : 'Connected'} · {facebookConnection.pageName || facebookConnection.pageId}</span>
                  ) : (
                    <span>{facebookConnection.oauthConfigured ? 'Not connected.' : 'Setup required.'}</span>
                  )}
                  <div className="blog-video-settings-actions">
                    {facebookConnection.connected ? (
                      <>
                        {facebookConnection.verified && active ? (
                          <button
                            type="button"
                            disabled={Boolean(working) || facebookBusy || !active.approved || !active.outputUrl || Boolean(active.facebookVideoId) || active.facebookPublishStatus === 'publishing'}
                            onClick={() => {
                              const pageLabel = facebookConnection.pageName || facebookConnection.pageId || 'Facebook Page'
                              const confirmed = typeof window !== 'undefined' && typeof window.confirm === 'function'
                                ? window.confirm(`Publish "${active.title || 'this approved video'}" to Facebook Page "${pageLabel}"?`)
                                : false
                              if (!confirmed) return
                              void perform('Publish to Facebook Page', {
                                action: 'facebook-publish',
                                postId: currentPostId,
                                jobId: active.id,
                              })
                            }}
                          >
                            {active.facebookVideoId
                              ? 'Published to Facebook Page'
                              : active.facebookPublishStatus === 'publishing'
                                ? 'Publishing to Facebook…'
                                : 'Publish to Facebook Page'}
                          </button>
                        ) : null}
                        <button
                          type="button"
                          disabled={Boolean(working) || facebookBusy}
                          onClick={disconnectFacebookPage}
                        >
                          {facebookBusy ? 'Disconnecting…' : 'Disconnect Facebook Page'}
                        </button>
                      </>
                    ) : (
                      <a className="blog-video-link-button" href={`${getCmsEndpoints().origin}/api/cms-auth/facebook/connect`}>Connect Facebook Page</a>
                    )}
                  </div>
                  {active?.facebookPostUrl ? (
                    <small className="blog-video-success">
                      Facebook: <a href={active.facebookPostUrl} target="_blank" rel="noopener noreferrer">{active.facebookPostUrl}</a>
                    </small>
                  ) : null}
                  {active?.facebookLastError ? (
                    <small className="blog-video-error" role="alert">{active.facebookLastError}</small>
                  ) : null}
                  {facebookConnection.connected ? (
                    <>
                      <span>
                        Instagram Reels: {facebookConnection.instagramConnected
                          ? `@${facebookConnection.instagramUsername || facebookConnection.instagramAccountId}`
                          : 'Not linked or reconnect required.'}
                      </span>
                      {facebookConnection.instagramConnected && active && active.videoFormat === 'short' ? (
                        <div className="blog-video-settings-actions">
                          <button
                            type="button"
                            disabled={Boolean(working) || facebookBusy || !active.approved || !active.outputUrl || Boolean(active.instagramMediaId) || active.instagramPublishStatus === 'publishing'}
                            onClick={() => {
                              const igLabel = facebookConnection.instagramUsername ? `@${facebookConnection.instagramUsername}` : facebookConnection.instagramAccountId
                              const confirmed = typeof window !== 'undefined' && typeof window.confirm === 'function'
                                ? window.confirm(`Publish "${active.title || 'this approved Short'}" to Instagram Reels (${igLabel})?`)
                                : false
                              if (!confirmed) return
                              void perform('Publish to Instagram Reels', {
                                action: 'instagram-publish',
                                postId: currentPostId,
                                jobId: active.id,
                              })
                            }}
                          >
                            {active.instagramMediaId
                              ? 'Published to Instagram Reels'
                              : active.instagramPublishStatus === 'publishing'
                                ? 'Publishing to Instagram…'
                                : 'Publish to Instagram Reels'}
                          </button>
                        </div>
                      ) : null}
                      {active?.instagramPermalink ? (
                        <small className="blog-video-success">
                          Instagram: <a href={active.instagramPermalink} target="_blank" rel="noopener noreferrer">{active.instagramPermalink}</a>
                        </small>
                      ) : null}
                      {active?.instagramLastError ? (
                        <small className="blog-video-error" role="alert">{active.instagramLastError}</small>
                      ) : null}
                    </>
                  ) : null}
                  {facebookFeedback ? (
                    <small className={facebookFeedback.type === 'success' ? 'blog-video-success' : 'blog-video-error'} role={facebookFeedback.type === 'error' ? 'alert' : 'status'}>
                      {facebookFeedback.text}
                    </small>
                  ) : null}
                  <small className="blog-video-disabled-reason">Auto-publishing to Facebook Page is not enabled yet.</small>
                </section>
                <section className="blog-video-youtube" aria-label="Pinterest connection">
                  <strong>Pinterest Video Pin connection</strong>
                  {pinterestConnection.connected ? (
                    <span>{pinterestConnection.verified ? 'Verified' : 'Connected'} · @{pinterestConnection.username || 'pinterest'}</span>
                  ) : (
                    <span>{pinterestConnection.oauthConfigured ? 'Not connected.' : 'Setup required (Pinterest app approval pending).'}</span>
                  )}
                  <div className="blog-video-settings-actions">
                    {pinterestConnection.connected ? (
                      <>
                        <button
                          type="button"
                          disabled={Boolean(working) || pinterestBusy}
                          onClick={loadPinterestBoards}
                        >
                          {pinterestBusy ? 'Loading…' : 'Load Pinterest Boards'}
                        </button>
                        {pinterestConnection.verified && active ? (
                          <button
                            type="button"
                            disabled={Boolean(working) || pinterestBusy || !active.approved || !active.outputUrl || !pinterestBoardId || Boolean(active.pinterestPinId) || active.pinterestPublishStatus === 'publishing' || active.pinterestPublishStatus === 'uncertain'}
                            onClick={() => {
                              const boardName = pinterestBoards.find((b) => String(b.id) === String(pinterestBoardId))?.name || pinterestBoardId
                              const confirmed = typeof window !== 'undefined' && typeof window.confirm === 'function'
                                ? window.confirm(`Publish "${active.title || 'this approved video'}" as a Pinterest Video Pin to board "${boardName}"?`)
                                : false
                              if (!confirmed) return
                              void perform('Publish to Pinterest Video Pin', {
                                action: 'pinterest-publish',
                                postId: currentPostId,
                                jobId: active.id,
                                boardId: pinterestBoardId,
                              })
                            }}
                          >
                            {active.pinterestPinId
                              ? 'Published to Pinterest'
                              : active.pinterestPublishStatus === 'publishing'
                                ? 'Publishing to Pinterest…'
                                : active.pinterestPublishStatus === 'uncertain'
                                  ? 'Verify Pinterest Board'
                                  : 'Publish to Pinterest Video Pin'}
                          </button>
                        ) : null}
                        <button
                          type="button"
                          disabled={Boolean(working) || pinterestBusy}
                          onClick={disconnectPinterestAccount}
                        >
                          Disconnect Pinterest
                        </button>
                      </>
                    ) : (
                      <a className="blog-video-link-button" href={`${getCmsEndpoints().origin}/api/cms-auth/pinterest/connect`}>Connect Pinterest</a>
                    )}
                  </div>
                  {pinterestConnection.connected && pinterestBoards.length > 0 ? (
                    <label>
                      Target Pinterest Board
                      <select
                        aria-label="Target Pinterest Board"
                        value={pinterestBoardId}
                        disabled={Boolean(working) || pinterestBusy}
                        onChange={(event) => setPinterestBoardId(event.target.value)}
                      >
                        <option value="">Select a board…</option>
                        {pinterestBoards.map((board) => (
                          <option key={board.id} value={board.id}>
                            {board.name} ({board.privacy})
                          </option>
                        ))}
                      </select>
                    </label>
                  ) : null}
                  {active?.pinterestPinUrl ? (
                    <small className="blog-video-success">
                      Pinterest: <a href={active.pinterestPinUrl} target="_blank" rel="noopener noreferrer">{active.pinterestPinUrl}</a>
                    </small>
                  ) : null}
                  {active?.pinterestPublishStatus === 'uncertain' ? (
                    <small className="blog-video-error" role="alert">
                      Previous Pinterest publish outcome is uncertain. Check your Pinterest board before any retry to avoid duplicate Pins.
                    </small>
                  ) : null}
                  {active?.pinterestLastError ? (
                    <small className="blog-video-error" role="alert">{active.pinterestLastError}</small>
                  ) : null}
                  {pinterestFeedback ? (
                    <small className={pinterestFeedback.type === 'success' ? 'blog-video-success' : 'blog-video-error'} role={pinterestFeedback.type === 'error' ? 'alert' : 'status'}>
                      {pinterestFeedback.text}
                    </small>
                  ) : null}
                  <small className="blog-video-disabled-reason">Auto-publishing to Pinterest is not enabled yet. Note: Pinterest Trial access cannot publish live public Pins until Standard access is approved.</small>
                </section>
                <section className="blog-video-youtube" aria-label="Telegram Channel connection">
                  <strong>Telegram Channel</strong>
                  {telegramConnection.configured ? (
                    <span>
                      {telegramConnection.verified
                        ? `Verified · ${telegramConnection.channelTitle || (telegramConnection.channelUsername ? `@${telegramConnection.channelUsername}` : telegramConnection.channelId)}`
                        : (telegramConnection.lastError || 'Configured, verification required.')}
                    </span>
                  ) : (
                    <span>Setup required (configure TELEGRAM_BOT_TOKEN and TELEGRAM_CHANNEL_ID on CMS).</span>
                  )}
                  {telegramConnection.verified && active ? (
                    <div className="blog-video-settings-actions">
                      <button
                        type="button"
                        disabled={Boolean(working) || !active.approved || !active.outputUrl || Boolean(active.telegramMessageId) || active.telegramPublishStatus === 'publishing' || active.telegramPublishStatus === 'uncertain'}
                        onClick={() => {
                          const targetLabel = telegramConnection.channelTitle || (telegramConnection.channelUsername ? `@${telegramConnection.channelUsername}` : 'Telegram Channel')
                          const confirmed = typeof window !== 'undefined' && typeof window.confirm === 'function'
                            ? window.confirm(`Publish "${active.title || 'this approved video'}" to Telegram Channel "${targetLabel}"?`)
                            : false
                          if (!confirmed) return
                          void perform('Publish to Telegram Channel', {
                            action: 'telegram-publish',
                            postId: currentPostId,
                            jobId: active.id,
                          })
                        }}
                      >
                        {active.telegramMessageId
                          ? 'Published to Telegram Channel'
                          : active.telegramPublishStatus === 'publishing'
                            ? 'Publishing to Telegram…'
                            : active.telegramPublishStatus === 'uncertain'
                              ? 'Verify Telegram Channel'
                              : 'Publish to Telegram Channel'}
                      </button>
                    </div>
                  ) : null}
                  {active?.telegramPostUrl ? (
                    <small className="blog-video-success">
                      Telegram: <a href={active.telegramPostUrl} target="_blank" rel="noopener noreferrer">{active.telegramPostUrl}</a>
                    </small>
                  ) : null}
                  {active?.telegramPublishStatus === 'uncertain' ? (
                    <small className="blog-video-error" role="alert">
                      Previous Telegram publish outcome is uncertain. Check your Telegram channel before any retry to avoid duplicate posts.
                    </small>
                  ) : null}
                  {active?.telegramLastError ? (
                    <small className="blog-video-error" role="alert">{active.telegramLastError}</small>
                  ) : null}
                  <small className="blog-video-disabled-reason">Auto-publishing to Telegram Channel is not enabled yet.</small>
                </section>
                <section className="blog-video-youtube-card">
                  <strong>LinkedIn Profile</strong>
                  {linkedinConnection.connected ? (
                    <span>{linkedinConnection.verified ? 'Verified' : 'Connected'} · {linkedinConnection.displayName || 'LinkedIn Member'}</span>
                  ) : (
                    <span>{linkedinConnection.oauthConfigured ? 'Not connected.' : 'Setup required (configure LinkedIn OAuth env vars).'}</span>
                  )}
                  {linkedinFeedback ? (
                    <small className={linkedinFeedback.type === 'error' ? 'blog-video-error' : 'blog-video-success'} role="status">
                      {linkedinFeedback.text}
                    </small>
                  ) : null}
                  <div className="blog-video-actions">
                    {linkedinConnection.connected ? (
                      <>
                        {linkedinConnection.verified && linkedinConnection.canPublish && active ? (
                          <button
                            type="button"
                            disabled={
                              linkedinBusy
                              || Boolean(working)
                              || !active.approved
                              || !active.outputUrl
                              || Boolean(active.linkedinPostUrn)
                              || active.linkedinPublishStatus === 'publishing'
                              || active.linkedinPublishStatus === 'uncertain'
                            }
                            onClick={() => {
                              const label = linkedinConnection.displayName || 'your LinkedIn profile'
                              const confirmed = typeof window !== 'undefined' && typeof window.confirm === 'function'
                                ? window.confirm(`Publish "${active.title || 'this approved video'}" to LinkedIn profile "${label}"?`)
                                : false
                              if (!confirmed) return
                              void perform('Publish to LinkedIn', {
                                action: 'linkedin-publish',
                                postId: currentPostId,
                                jobId: active.id,
                              })
                            }}
                          >
                            {active.linkedinPostUrn
                              ? 'Published to LinkedIn'
                              : active.linkedinPublishStatus === 'publishing'
                                ? 'Publishing to LinkedIn…'
                                : active.linkedinPublishStatus === 'uncertain'
                                  ? 'Verify LinkedIn Profile'
                                  : 'Publish to LinkedIn'}
                          </button>
                        ) : null}
                        <button
                          type="button"
                          disabled={linkedinBusy || Boolean(working)}
                          onClick={disconnectLinkedInProfile}
                        >
                          Disconnect LinkedIn
                        </button>
                      </>
                    ) : (
                      <a className="blog-video-link-button" href={`${getCmsEndpoints().origin}/api/cms-auth/linkedin/connect`}>Connect LinkedIn Profile</a>
                    )}
                  </div>
                  {active?.linkedinPostUrl ? (
                    <small className="blog-video-success">
                      LinkedIn: <a href={active.linkedinPostUrl} target="_blank" rel="noopener noreferrer">{active.linkedinPostUrl}</a>
                    </small>
                  ) : null}
                  {active?.linkedinPublishStatus === 'uncertain' ? (
                    <small className="blog-video-error" role="alert">
                      Previous LinkedIn publish outcome is uncertain. Check your LinkedIn profile before any retry to avoid duplicate posts.
                    </small>
                  ) : null}
                  {active?.linkedinLastError ? (
                    <small className="blog-video-error" role="alert">{active.linkedinLastError}</small>
                  ) : null}
                  <small className="blog-video-disabled-reason">Personal profile only. Auto-publishing to LinkedIn is not enabled yet.</small>
                </section>
                <section className="blog-video-youtube-card">
                  <strong>X (Twitter)</strong>
                  {xConnection.connected ? (
                    <span>{xConnection.verified ? 'Verified' : 'Connected'} · @{xConnection.username || 'x'}</span>
                  ) : (
                    <span>{xConnection.oauthConfigured ? 'Not connected.' : 'Setup required (configure X OAuth env vars).'}</span>
                  )}
                  {xFeedback ? (
                    <small className={xFeedback.type === 'error' ? 'blog-video-error' : 'blog-video-success'} role="status">
                      {xFeedback.text}
                    </small>
                  ) : null}
                  <div className="blog-video-actions">
                    {xConnection.connected ? (
                      <>
                        {xConnection.verified && xConnection.canPublish && active ? (
                          <button
                            type="button"
                            disabled={
                              xBusy
                              || Boolean(working)
                              || !active.approved
                              || !active.outputUrl
                              || Boolean(active.xPostId)
                              || active.xPublishStatus === 'publishing'
                              || active.xPublishStatus === 'uncertain'
                              || Number(active.outputDurationSec || active.combinedAudioDurationSec || active.durationSeconds || 0) > 1200
                            }
                            onClick={() => {
                              const label = xConnection.username ? `@${xConnection.username}` : 'your X account'
                              const confirmed = typeof window !== 'undefined' && typeof window.confirm === 'function'
                                ? window.confirm(`Publish "${active.title || 'this approved video'}" to X (${label})?`)
                                : false
                              if (!confirmed) return
                              void perform('Publish to X', {
                                action: 'x-publish',
                                postId: currentPostId,
                                jobId: active.id,
                              })
                            }}
                          >
                            {active.xPostId
                              ? 'Published to X'
                              : active.xPublishStatus === 'publishing'
                                ? 'Publishing to X…'
                                : active.xPublishStatus === 'uncertain'
                                  ? 'Verify X Profile'
                                  : 'Publish to X'}
                          </button>
                        ) : null}
                        <button
                          type="button"
                          disabled={xBusy || Boolean(working)}
                          onClick={disconnectXAccount}
                        >
                          Disconnect X
                        </button>
                      </>
                    ) : (
                      <a className="blog-video-link-button" href={`${getCmsEndpoints().origin}/api/cms-auth/x/connect`}>Connect X Account</a>
                    )}
                  </div>
                  {active?.xPostUrl ? (
                    <small className="blog-video-success">
                      X: <a href={active.xPostUrl} target="_blank" rel="noopener noreferrer">{active.xPostUrl}</a>
                    </small>
                  ) : null}
                  {active?.xPublishStatus === 'uncertain' ? (
                    <small className="blog-video-error" role="alert">
                      Previous X publish outcome is uncertain. Check your X profile before any retry to avoid duplicate posts.
                    </small>
                  ) : null}
                  {active?.xLastError ? (
                    <small className="blog-video-error" role="alert">{active.xLastError}</small>
                  ) : null}
                  <small className="blog-video-disabled-reason">Manual publishing only (max 20 min / 1200s; no auto-trimming). Auto-publishing to X is not enabled yet.</small>
                </section>
                <section className="blog-video-youtube-card">
                  <strong>Threads</strong>
                  {threadsConnection.connected ? (
                    <span>{threadsConnection.verified ? 'Verified' : 'Connected'} · @{threadsConnection.username || 'threads'}</span>
                  ) : (
                    <span>{threadsConnection.oauthConfigured ? 'Not connected.' : 'Setup required (configure Threads OAuth env vars).'}</span>
                  )}
                  {threadsFeedback ? (
                    <small className={threadsFeedback.type === 'error' ? 'blog-video-error' : 'blog-video-success'} role="status">
                      {threadsFeedback.text}
                    </small>
                  ) : null}
                  <div className="blog-video-actions">
                    {threadsConnection.connected ? (
                      <>
                        {threadsConnection.verified && threadsConnection.canPublish && active ? (
                          <button
                            type="button"
                            disabled={
                              threadsBusy
                              || Boolean(working)
                              || !active.approved
                              || active.videoFormat !== 'short'
                              || !isValidHttpsMediaUrl(active.outputUrl)
                              || Boolean(active.threadsPostId)
                              || active.threadsPublishStatus === 'publishing'
                              || active.threadsPublishStatus === 'uncertain'
                              || Number(active.durationSeconds || 0) > 300
                            }
                            onClick={() => {
                              if (!isValidHttpsMediaUrl(active.outputUrl)) {
                                setThreadsFeedback({
                                  type: 'error',
                                  text: 'No valid HTTPS rendered video URL is available for this job. Threads VIDEO publishing is blocked.',
                                })
                                return
                              }
                              setThreadsFeedback(null)
                              setThreadsConfirmOpen(true)
                            }}
                          >
                            {active.threadsPostId
                              ? 'Published to Threads'
                              : active.threadsPublishStatus === 'publishing'
                                ? 'Publishing to Threads…'
                                : active.threadsPublishStatus === 'uncertain'
                                  ? 'Verify Threads Profile'
                                  : 'Publish to Threads'}
                          </button>
                        ) : null}
                        <button
                          type="button"
                          disabled={threadsBusy || threadsHistoryLoading || Boolean(working)}
                          onClick={loadThreadsHistory}
                        >
                          {threadsHistoryLoading ? 'Loading History…' : 'Load My Threads Posts'}
                        </button>
                        <button
                          type="button"
                          disabled={threadsBusy || Boolean(working)}
                          onClick={disconnectThreadsAccount}
                        >
                          Disconnect Threads
                        </button>
                      </>
                    ) : (
                      <a className="blog-video-link-button" href={`${getCmsEndpoints().origin}/api/cms-auth/threads/connect`}>Connect Threads Account</a>
                    )}
                  </div>
                  {active && !isValidHttpsMediaUrl(active.outputUrl) ? (
                    <small className="blog-video-error" role="alert">
                      No valid HTTPS rendered video URL is available for this job. Threads VIDEO publishing is blocked.
                    </small>
                  ) : null}
                  {threadsConfirmOpen && active && threadsConnection.connected && threadsConnection.verified && threadsConnection.canPublish ? (
                    <div
                      role="dialog"
                      aria-modal="true"
                      aria-labelledby="threads-confirm-title"
                      style={{
                        position: 'fixed',
                        inset: 0,
                        zIndex: 1200,
                        background: 'rgba(15, 23, 42, 0.72)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        padding: '16px',
                      }}
                    >
                      <div
                        style={{
                          width: '100%',
                          maxWidth: '520px',
                          background: '#fff',
                          color: '#0f172a',
                          borderRadius: '12px',
                          padding: '20px',
                          boxShadow: '0 20px 50px rgba(0,0,0,0.35)',
                          display: 'grid',
                          gap: '12px',
                        }}
                      >
                        <strong id="threads-confirm-title" style={{ fontSize: '18px' }}>Confirm Publish to Threads</strong>
                        {isValidHttpsMediaUrl(active.outputUrl) ? (
                          <video
                            src={active.outputUrl}
                            controls
                            playsInline
                            preload="metadata"
                            style={{ width: '100%', maxHeight: '300px', borderRadius: '8px', background: '#000' }}
                          />
                        ) : (
                          <small className="blog-video-error" role="alert">
                            No valid HTTPS rendered video URL is available for this job. Threads VIDEO publishing is blocked.
                          </small>
                        )}
                        <div style={{ display: 'grid', gap: '4px', fontSize: '14px' }}>
                          <div><strong>Title:</strong> {active.title || 'Untitled video'}</div>
                          <div><strong>Media Type:</strong> VIDEO</div>
                          <div><strong>Destination:</strong> @{threadsConnection.username || 'threads'}</div>
                        </div>
                        <div className="blog-video-actions" style={{ justifyContent: 'flex-end' }}>
                          <button
                            type="button"
                            disabled={threadsBusy || Boolean(working)}
                            onClick={() => setThreadsConfirmOpen(false)}
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            disabled={
                              threadsBusy
                              || Boolean(working)
                              || !isValidHttpsMediaUrl(active.outputUrl)
                              || !active.approved
                              || active.videoFormat !== 'short'
                              || Boolean(active.threadsPostId)
                              || active.threadsPublishStatus === 'publishing'
                              || active.threadsPublishStatus === 'uncertain'
                              || Number(active.durationSeconds || 0) > 300
                            }
                            onClick={() => {
                              setThreadsConfirmOpen(false)
                              void perform('Publish to Threads', {
                                action: 'threads-publish',
                                postId: currentPostId,
                                jobId: active.id,
                              })
                            }}
                          >
                            Confirm &amp; Publish to Threads
                          </button>
                        </div>
                      </div>
                    </div>
                  ) : null}
                  {active?.threadsPostUrl ? (
                    <small className="blog-video-success">
                      Threads: <a href={active.threadsPostUrl} target="_blank" rel="noopener noreferrer">{active.threadsPostUrl}</a>
                    </small>
                  ) : null}
                  {active?.threadsPublishStatus === 'uncertain' ? (
                    <small className="blog-video-error" role="alert">
                      Previous Threads publish outcome is uncertain. Check your Threads profile before any retry to avoid duplicate posts.
                    </small>
                  ) : null}
                  {active?.threadsLastError ? (
                    <small className="blog-video-error" role="alert">{active.threadsLastError}</small>
                  ) : null}
                  {threadsHistory.length > 0 ? (
                    <div className="blog-video-disabled-reason">
                      <strong>My Recent Threads Posts ({threadsHistory.length})</strong>
                      <ul>
                        {threadsHistory.slice(0, 5).map((item) => (
                          <li key={item.id}>
                            {item.permalink ? (
                              <a href={item.permalink} target="_blank" rel="noopener noreferrer">{item.text || item.mediaType || item.id}</a>
                            ) : (
                              <span>{item.text || item.mediaType || item.id}</span>
                            )}
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : null}
                  <small className="blog-video-disabled-reason">Manual publishing only (Short videos up to 5 min / 300s). Auto-publishing to Threads is not enabled yet.</small>
                </section>
                <label>Hindi script<textarea rows={12} value={script} onChange={(event) => setScript(event.target.value)} /></label>
                <section className="blog-video-sync-test">
                  <strong>Sync Labs Test</strong>
                  <span>Explicit 15-second `sync-3` test only. Output is watermarked on the free plan and does not replace SadTalker.</span>
                  <span>AheadTerra tracked usage: {syncLabsQuota ? `${syncLabsQuota.localUsed}/${syncLabsQuota.localLimit} in a conservative 30-day window` : 'unknown'}.</span>
                  <label className="blog-video-sync-confirm">
                    <input type="checkbox" checked={syncQuotaConfirmed} onChange={(event) => setSyncQuotaConfirmed(event.target.checked)} />
                    I verified this Sync Labs account still has an available free generation and no other account use should exceed the remaining allowance.
                  </label>
                  {active.syncLabsTest ? (
                    <article className="blog-video-sync-artifact">
                      <strong>{active.syncLabsTest.label || '15-second Sync Labs Test'}</strong>
                      <span>{active.syncLabsTest.providerStatus || 'pending'} · {Number(active.syncLabsTest.trimmedDuration || 0).toFixed(1)}s</span>
                      {active.syncLabsTest.providerStatus === 'SUBMISSION_UNKNOWN' ? <button type="button" disabled={Boolean(working) || !syncQuotaConfirmed} onClick={async () => {
                        const confirmation = await perform('Confirm Sync test recovery', { action: 'sync-labs-confirm-quota', postId: currentPostId, jobId: active.id, videoFormat: active.videoFormat, videoMode: active.videoMode, durationSeconds: active.durationSeconds })
                        if (confirmation?.quotaConfirmationToken) await perform('Recover 15-second Sync Labs Test', { action: 'sync-labs-test-reconcile', postId: currentPostId, jobId: active.id, quotaConfirmationToken: confirmation.quotaConfirmationToken, videoFormat: active.videoFormat, videoMode: active.videoMode, durationSeconds: active.durationSeconds })
                      }}>Recover existing test</button> : null}
                      {active.syncLabsTest.providerGenerationId && ['PENDING', 'PROCESSING'].includes(active.syncLabsTest.providerStatus) ? <button type="button" disabled={Boolean(working)} onClick={() => perform('Poll 15-second Sync Labs Test', { action: 'sync-labs-test-poll', postId: currentPostId, jobId: active.id, videoFormat: active.videoFormat, videoMode: active.videoMode, durationSeconds: active.durationSeconds })}>Poll test</button> : null}
                      {active.syncLabsTest.providerStatus === 'COMPLETED' && !active.syncLabsTest.outputUrl ? <button type="button" disabled={Boolean(working)} onClick={() => perform('Retry Sync test R2 copy', { action: 'sync-labs-test-poll', postId: currentPostId, jobId: active.id, videoFormat: active.videoFormat, videoMode: active.videoMode, durationSeconds: active.durationSeconds })}>Retry R2 copy</button> : null}
                      {active.syncLabsTest.outputUrl ? <video controls preload="metadata" src={active.syncLabsTest.outputUrl}>15-second Sync Labs Test preview</video> : null}
                      {active.syncLabsTest.error ? <p className="blog-video-error">{active.syncLabsTest.error}</p> : null}
                    </article>
                  ) : null}
                </section>
                <section className="blog-video-visual-workflow" aria-label="Primary thumbnail and supporting images">
                  <div className="blog-video-visual-heading">
                    <div>
                      <strong>Primary YouTube Thumbnail ({active.videoFormat === 'long' ? '16:9' : '9:16 Short'})</strong>
                      <span>Generates exactly one {active.videoFormat === 'long' ? '16:9' : '9:16 vertical'} cover per click. Headline text is composited separately by AheadTerra so it stays editable without calling Cloudflare.</span>
                    </div>
                  </div>
                  {primaryThumbnailRequestState ? (
                    <div
                      className={`blog-video-action-message ${primaryThumbnailRequestState.status}`}
                      role={primaryThumbnailRequestState.status === 'error' ? 'alert' : 'status'}
                      aria-live="polite"
                    >
                      <p>
                        {isGeneratingPrimaryThumbnails
                          ? <><span className="blog-video-generation-spinner" aria-hidden="true" />{primaryThumbnailRequestState.message || 'Generating thumbnail…'}</>
                          : primaryThumbnailRequestState.message}
                      </p>
                      {primaryThumbnailRequestState.status === 'error' && primaryThumbnailRequestState.lockRecovery?.eligible ? (
                        <button
                          type="button"
                          disabled={Boolean(working) || isGeneratingPrimaryThumbnails || ['uploading', 'rendering'].includes(active.status)}
                          onClick={(event) => {
                            event.preventDefault()
                            void releaseStaleThumbnailLock()
                          }}
                        >
                          Clear Stale Thumbnail Lock
                        </button>
                      ) : null}
                    </div>
                  ) : null}
                  {(() => {
                    const candidate = (active.primaryThumbnailCandidates || [])[0] || null
                    const previewUrl = candidate?.compositeMediaUrl || active.primaryThumbnailUrl || ''
                    const locked = Boolean(working) || isGeneratingPrimaryThumbnails || ['uploading', 'rendering'].includes(active.status)
                    const isThisApproved = Boolean(
                      candidate?.compositeMediaId
                      && candidate.compositeMediaId === active.primaryThumbnailId
                      && active.primaryThumbnailApproved,
                    )
                    return (
                      <div className={active.videoFormat === 'long' ? 'blog-video-single-thumbnail-editor is-long' : 'blog-video-single-thumbnail-editor is-short'}>
                        <div className="blog-video-single-thumbnail-preview">
                          {previewUrl ? (
                            <img src={previewUrl} alt={candidate?.headline || active.primaryThumbnailHeadline || 'Primary YouTube thumbnail preview'} />
                          ) : (
                            <div className="blog-video-single-thumbnail-empty">No {active.videoFormat === 'long' ? '16:9' : '9:16'} thumbnail generated yet.</div>
                          )}
                          {active.primaryThumbnailApproved ? (
                            <small className="blog-video-success">Approved thumbnail preserved until a replacement is explicitly approved.</small>
                          ) : null}
                        </div>
                        <div className="blog-video-single-thumbnail-controls">
                          <label>
                            Visual Prompt ({primaryPromptDraft.length}/1600)
                            <textarea
                              aria-label="Primary thumbnail visual prompt"
                              rows={4}
                              maxLength={1600}
                              value={primaryPromptDraft}
                              disabled={locked}
                              placeholder="Optional custom 16:9 visual prompt. Leave blank to auto-build from post and script."
                              onChange={(event) => setPrimaryPromptDraft(event.target.value)}
                            />
                          </label>
                          <label>
                            Editable Headline
                            <input
                              type="text"
                              maxLength={80}
                              value={primaryHeadlineDrafts[0] ?? candidate?.headline ?? active.primaryThumbnailHeadline ?? ''}
                              disabled={locked}
                              onChange={(event) => setPrimaryHeadlineDrafts((drafts) => ({ ...drafts, 0: event.target.value }))}
                            />
                          </label>
                          <div className="blog-video-scene-actions">
                            <button
                              type="button"
                              disabled={locked}
                              aria-busy={isGeneratingPrimaryThumbnails}
                              onClick={(event) => {
                                event.preventDefault()
                                void generatePrimaryThumbnails()
                              }}
                            >
                              {isGeneratingPrimaryThumbnails
                                ? <><span className="blog-video-generation-spinner" aria-hidden="true" />Generating…</>
                                : candidate?.compositeMediaUrl ? 'Regenerate' : 'Generate Thumbnail'}
                            </button>
                            <button
                              type="button"
                              disabled={locked || (!candidate?.backgroundMediaId && !candidate?.compositeMediaId)}
                              onClick={() => perform('Update thumbnail headline', {
                                action: 'update-primary-thumbnail',
                                postId: currentPostId,
                                jobId: active.id,
                                candidateIndex: 0,
                                headline: primaryHeadlineDrafts[0] ?? candidate?.headline ?? '',
                              })}
                            >
                              Apply Headline
                            </button>
                            <button
                              type="button"
                              disabled={locked || !candidate?.compositeMediaId || isThisApproved}
                              onClick={() => perform('Approve primary thumbnail', {
                                action: 'approve-primary-thumbnail',
                                postId: currentPostId,
                                jobId: active.id,
                                candidateIndex: 0,
                              })}
                            >
                              {isThisApproved ? 'Thumbnail Approved' : 'Approve Thumbnail'}
                            </button>
                          </div>
                        </div>
                      </div>
                    )
                  })()}
                  {active.primaryThumbnailUrl ? (
                    <div className="blog-video-primary-preview">
                      <strong>Approved primary preview</strong>
                      <img src={active.primaryThumbnailUrl} alt={active.primaryThumbnailHeadline || 'Approved primary thumbnail'} />
                      {(active.postId || active.independentVideoPostId) ? (
                        <button
                          type="button"
                          disabled={Boolean(working) || isGeneratingPrimaryThumbnails || !active.primaryThumbnailApproved}
                          onClick={() => {
                            const targetPostId = active.postId || active.independentVideoPostId
                            if (!window.confirm('Replace this Blog Post Featured Image and Open Graph image with the approved primary thumbnail?')) return
                            perform('Apply primary thumbnail to Blog Post', {
                              action: 'apply-primary-thumbnail-to-post',
                              jobId: active.id,
                              postId: targetPostId,
                              confirmed: true,
                            })
                          }}
                        >
                          Apply to Blog Featured + OG Image
                        </button>
                      ) : null}
                    </div>
                  ) : null}
                  <div className="blog-video-supporting-picker">
                    <strong>Supporting Video Images</strong>
                    <span>Select one, two, or all three job-specific candidates. Selected images divide the video evenly.</span>
                    <div className="blog-video-supporting-options">
                      {(active.supportingVisualCandidates || []).map((item) => {
                        const checked = supportingVisualIds.includes(String(item.id))
                        return <label key={item.id}>
                          <input
                            type="checkbox"
                            checked={checked}
                            disabled={Boolean(working) || active.approved || (!checked && supportingVisualIds.length >= 3)}
                            onChange={(event) => setSupportingVisualIds((ids) => event.target.checked
                              ? [...ids, String(item.id)].slice(0, 3)
                              : ids.filter((id) => id !== String(item.id)))}
                          />
                          <span>{item.sceneHeading || item.altText || item.filename}</span>
                        </label>
                      })}
                      {!(active.supportingVisualCandidates || []).length ? <small>No job-specific scene images are available yet. Generate or select scene visuals first.</small> : null}
                    </div>
                    <button type="button" disabled={Boolean(working) || active.approved} onClick={() => perform('Save supporting visual timeline', {
                      action: 'update-visual-timeline',
                      postId: currentPostId,
                      jobId: active.id,
                      visualMediaIds: supportingVisualIds,
                    })}>Save Visual Timeline</button>
                    <small>{supportingVisualIds.length === 0
                      ? 'No supporting image: existing per-scene visuals remain.'
                      : `${Math.round(100 / supportingVisualIds.length)}% of video per selected image (${(Number(active.durationSeconds || 0) / supportingVisualIds.length).toFixed(1)}s each)`}</small>
                    <div className="blog-video-timeline-preview" aria-label="Supporting visual arrangement preview">
                      <strong>Final visual arrangement</strong>
                      {supportingVisualIds.length === 0 ? (
                        <span>0 selected supporting images · keep the individually approved per-scene visuals.</span>
                      ) : supportingVisualIds.map((id, index) => {
                        const candidate = (active.supportingVisualCandidates || []).find((item) => String(item.id) === String(id))
                        const duration = Number(active.durationSeconds || 0) / supportingVisualIds.length
                        return <div key={id}>
                          <span>#{index + 1}</span>
                          {candidate?.url ? <img src={candidate.url} alt={candidate.altText || `Supporting visual ${index + 1}`} /> : null}
                          <span>{candidate?.sceneHeading || candidate?.altText || id}</span>
                          <small>{index * duration}s–{(index + 1) * duration}s</small>
                        </div>
                      })}
                    </div>
                    <button
                      type="button"
                      disabled={Boolean(working) || active.approved || !visualTimelineDraftIsSaved(active) || active.visualTimelineApproved}
                      onClick={() => {
                        const duration = Number(active.durationSeconds || 0)
                        const visualTimeline = supportingVisualIds.map((visualMedia, order) => ({
                          order,
                          visualMedia,
                          durationSeconds: supportingVisualIds.length ? (supportingVisualIds.length === 1 ? duration : duration / supportingVisualIds.length) : 0,
                        }))
                        if (!window.confirm('Approve this exact image order and duration for the final MP4?')) return
                        perform('Approve supporting visual timeline', {
                          action: 'approve-visual-timeline',
                          postId: currentPostId,
                          jobId: active.id,
                          confirmed: true,
                          visualTimeline,
                        })
                      }}
                    >
                      {!visualTimelineDraftIsSaved(active)
                        ? 'Save Arrangement First'
                        : active.visualTimelineApproved
                          ? 'Visual Arrangement Approved'
                          : 'Approve Visual Arrangement'}
                    </button>
                  </div>
                </section>
                <div className="blog-video-scenes">
                  {(active.scenes || []).map((scene, index) => <article key={`${scene.order}-${index}`}>
                    <strong>{scene.heading}</strong>
                    <span>Scene {index + 1} · {scene.status} · {scene.audioDurationSec ? `${Number(scene.audioDurationSec).toFixed(1)}s audio` : `${scene.estimatedDuration || 0}s est.`} · {scene.provider || 'pending'}{scene.providerStatus ? ` · ${scene.providerStatus}` : ''}{active.voiceConfig?.displayName ? ` · ${active.voiceConfig.displayName}` : ''}</span>
                    {scene.overlayText ? <span className="blog-video-overlay-badge">Scene {index + 1} headline text: <strong>{scene.overlayText}</strong></span> : null}
                    {isThreeParagraphJob(active) ? (
                      <div className="blog-video-scene-image-editor" aria-label={`Scene ${index + 1} Image Editor`}>
                        {scene.visualMediaUrl ? (
                          <div className="blog-video-scene-image-preview">
                            <img src={scene.visualMediaUrl} alt={`Scene ${index + 1}${scene.overlayText ? ` — ${scene.overlayText}` : ''}`} />
                          </div>
                        ) : null}
                        <div className="blog-video-scene-prompt-panel">
                          <label htmlFor={`scene-prompt-editor-${index}`}>Scene {index + 1} Image Prompt</label>
                          <textarea
                            id={`scene-prompt-editor-${index}`}
                            rows={5}
                            aria-label={`Scene ${index + 1} image prompt`}
                            disabled={Boolean(working) || active.approved || sceneImageUpdateStatus[index] === 'loading'}
                            value={Object.prototype.hasOwnProperty.call(scenePromptDrafts, index) ? scenePromptDrafts[index] : (scene.visualPrompt || '')}
                            onChange={(event) => setScenePromptDrafts((prev) => ({ ...prev, [index]: event.target.value }))}
                            placeholder="Describe the 9:16 portrait scene visual..."
                          />
                          <div className="blog-video-scene-actions">
                            <button
                              type="button"
                              disabled={
                                Boolean(working)
                                || active.approved
                                || sceneImageUpdateStatus[index] === 'loading'
                                || !String(Object.prototype.hasOwnProperty.call(scenePromptDrafts, index) ? scenePromptDrafts[index] : (scene.visualPrompt || '')).trim()
                              }
                              onClick={() => updateSingleSceneImage(index)}
                            >
                              {sceneImageUpdateStatus[index] === 'loading' ? `Updating Scene ${index + 1}…` : 'Update Image'}
                            </button>
                            <button
                              type="button"
                              disabled={Boolean(working) || active.approved || sceneImageUpdateStatus[index] === 'loading'}
                              onClick={() => {
                                setScenePromptDrafts((prev) => ({ ...prev, [index]: scene.visualPrompt || '' }))
                                setSceneImageUpdateStatus((prev) => ({ ...prev, [index]: 'idle' }))
                                setSceneImageUpdateMessage((prev) => ({ ...prev, [index]: '' }))
                              }}
                            >
                              Reset Description
                            </button>
                          </div>
                          {sceneImageUpdateMessage[index] ? (
                            <p
                              className={sceneImageUpdateStatus[index] === 'error' ? 'blog-video-error' : sceneImageUpdateStatus[index] === 'success' ? 'blog-video-success' : ''}
                              role={sceneImageUpdateStatus[index] === 'error' ? 'alert' : 'status'}
                            >
                              {sceneImageUpdateMessage[index]}
                            </p>
                          ) : null}
                        </div>
                      </div>
                    ) : scene.visualMediaUrl ? (
                      <div className="blog-video-scene-image-preview">
                        <img src={scene.visualMediaUrl} alt={`Scene ${index + 1}${scene.overlayText ? ` — ${scene.overlayText}` : ''}`} />
                      </div>
                    ) : null}
                    {scene.providerGenerationId ? <span>Provider task: {scene.providerGenerationId}</span> : null}
                    {editingSceneScript?.index === index ? (
                      <div className="blog-video-scene-script-edit">
                        <textarea
                          rows={4}
                          aria-label={`Edit Scene ${index + 1} script`}
                          value={editingSceneScript.text}
                          onChange={(event) => setEditingSceneScript({ index, text: event.target.value })}
                        />
                        <div className="blog-video-scene-actions">
                          <button
                            type="button"
                            disabled={Boolean(working) || !editingSceneScript.text.trim()}
                            onClick={async () => {
                              const saved = await perform(`Save Scene ${index + 1} script`, {
                                action: 'update-face-free-options',
                                postId: currentPostId,
                                jobId: active.id,
                                sceneIndex: index,
                                narration: editingSceneScript.text,
                              })
                              if (saved?.job) setEditingSceneScript(null)
                            }}
                          >
                            Save Script
                          </button>
                          <button type="button" disabled={Boolean(working)} onClick={() => setEditingSceneScript(null)}>Cancel</button>
                        </div>
                      </div>
                    ) : (
                      <p>{scene.narration}</p>
                    )}
                    {(active.videoMode === 'face-free-scenes' || (active.videoMode === 'hybrid-face-scenes' && scene.sceneMode !== 'avatar-lipsync')) ? (
                      <div className="blog-video-scene-actions">
                        <button type="button" disabled={Boolean(working) || active.approved} onClick={() => setEditingSceneScript({ index, text: scene.narration || '' })}>Edit Script</button>
                        {!isThreeParagraphJob(active) ? (
                          <>
                            <button
                              type="button"
                              disabled={Boolean(working) || active.approved || Boolean(scene.scriptApproved)}
                              onClick={() => perform(`Approve Scene ${index + 1} script`, {
                                action: 'update-face-free-options',
                                postId: currentPostId,
                                jobId: active.id,
                                sceneIndex: index,
                                scriptApproved: true,
                              })}
                            >
                              {scene.scriptApproved ? 'Script Approved' : 'Approve Script'}
                            </button>
                            <button type="button" disabled={Boolean(working) || active.approved} onClick={() => generateSceneAudio(index)}>
                              {scene.audioKey || scene.audioUrl ? 'Regenerate Audio' : 'Generate Audio'}
                            </button>
                            <button
                              type="button"
                              disabled={Boolean(working) || active.approved || !scene.audioKey || Boolean(scene.audioApproved)}
                              onClick={() => perform(`Approve Scene ${index + 1} audio`, {
                                action: 'update-face-free-options',
                                postId: currentPostId,
                                jobId: active.id,
                                sceneIndex: index,
                                audioApproved: true,
                              })}
                            >
                              {scene.audioApproved ? 'Audio Approved' : 'Approve Audio'}
                            </button>
                          </>
                        ) : null}
                      </div>
                    ) : null}
                    {scene.audioUrl ? (
                      <audio controls preload="metadata" src={scene.audioUrl} aria-label={`Scene ${index + 1} audio preview`} />
                    ) : null}
                    {!isThreeParagraphJob(active) && scene.visualPrompt ? <small>Visual prompt: {scene.visualPrompt}</small> : null}
                    {active.videoMode === 'hybrid-face-scenes' ? (
                      <label>Scene {index + 1} type
                        <select
                          value={scene.sceneMode || 'face-free'}
                          disabled={Boolean(working) || active.approved}
                          onChange={(event) => perform(`Set scene ${index + 1} mode`, {
                            action: 'update-face-free-options',
                            postId: currentPostId,
                            jobId: active.id,
                            sceneIndex: index,
                            sceneMode: event.target.value,
                          })}
                        >
                          <option value="face-free">Face-free visual</option>
                          <option value="avatar-lipsync">Avatar lip-sync</option>
                        </select>
                      </label>
                    ) : null}
                    {(active.videoMode === 'face-free-scenes' || (active.videoMode === 'hybrid-face-scenes' && scene.sceneMode !== 'avatar-lipsync')) ? (
                      <>
                        <label>Scene {index + 1} visual (Image / MP4)
                          <select
                            value={scene.visualMediaId || ''}
                            disabled={Boolean(working) || active.approved}
                            onChange={(event) => perform(`Set scene ${index + 1} visual`, {
                              action: 'update-face-free-options',
                              postId: currentPostId,
                              jobId: active.id,
                              sceneIndex: index,
                              visualMediaId: event.target.value,
                            })}
                          >
                            <option value="">Select verified visual or auto-generate</option>
                            {media.filter((item) => {
                              const mime = String(item.mimeType || '')
                              return item.siteKey === 'blog-ai-scene'
                                && (mime.startsWith('image/') || mime === 'video/mp4')
                                && mediaMatchesJobZodiac(item, active, scene.visualMediaId)
                            }).map((item) => <option key={item.id} value={item.id}>{item.altText || item.filename}{item.mimeType === 'video/mp4' ? ' (MP4)' : ''}</option>)}
                          </select>
                        </label>
                        <div className="blog-video-scene-actions">
                          {!isThreeParagraphJob(active) ? (
                            <button type="button" disabled={Boolean(working) || active.approved} onClick={() => generateSceneImages(index, Boolean(scene.visualMediaId))}>Find/Generate Visual</button>
                          ) : null}
                          {!isThreeParagraphJob(active) ? (() => {
                            const hasFinalizedOutput = Boolean(active.approved || active.outputUrl || active.outputKey)
                            const freshCandidateDisabledReason = hasFinalizedOutput
                              ? 'This job already has a finalized video output. Click Create Replacement Job to generate fresh 9:16 candidates safely.'
                              : (active.videoFormat === 'long'
                                  ? 'Fresh 9:16 candidates require a Short (vertical) job. Existing Long jobs keep their 16:9 format.'
                                  : '')
                            return (
                              <>
                                <button
                                  type="button"
                                  disabled={Boolean(working) || hasFinalizedOutput || active.videoFormat === 'long'}
                                  title={freshCandidateDisabledReason || undefined}
                                  onClick={() => generateSceneImages(index, true, true)}
                                >
                                  Generate 3 Fresh 9:16 Candidates
                                </button>
                                {freshCandidateDisabledReason ? (
                                  <small className="blog-video-disabled-reason">
                                    {freshCandidateDisabledReason}
                                  </small>
                                ) : null}
                              </>
                            )
                          })() : null}
                          {!isThreeParagraphJob(active) ? (
                            <button
                              type="button"
                              disabled={Boolean(working) || active.approved || !scene.visualMediaId || Boolean(scene.visualApproved)}
                              onClick={() => perform(`Approve scene ${index + 1} visuals`, {
                                action: 'update-face-free-options',
                                postId: currentPostId,
                                jobId: active.id,
                                sceneIndex: index,
                                visualApproved: true,
                              })}
                            >
                              {scene.visualApproved
                                ? (Array.isArray(scene.selectedVisualCandidates) && scene.selectedVisualCandidates.length === 3
                                    ? '3-Image Sequence Approved'
                                    : 'Image Approved')
                                : (Array.isArray(scene.selectedVisualCandidates) && scene.selectedVisualCandidates.length === 3
                                    ? 'Approve 3-Image Sequence'
                                    : 'Approve Image')}
                            </button>
                          ) : null}
                        </div>
                        {!isThreeParagraphJob(active) && Array.isArray(scene.visualCandidates) && scene.visualCandidates.length > 0 ? (
                          <div className="blog-video-scene-candidates" aria-label={`Scene ${index + 1} visual candidates`}>
                            <strong>Fresh 9:16 candidates</strong>
                            {scene.visualCandidates.length === 3 ? (() => {
                              const currentCandidatesSelected = Array.isArray(scene.selectedVisualCandidates)
                                && scene.selectedVisualCandidates.length === 3
                                && scene.visualCandidates.every((candidate, idx) => scene.selectedVisualCandidates[idx]?.candidateId === candidate.candidateId)
                              return (
                              <button
                                type="button"
                                aria-label={`Use all 3 candidates for Scene ${index + 1} in order`}
                                aria-pressed={currentCandidatesSelected}
                                disabled={Boolean(working) || active.approved || currentCandidatesSelected}
                                onClick={() => perform(`Select all 3 visuals for Scene ${index + 1}`, {
                                  action: 'update-face-free-options',
                                  postId: currentPostId,
                                  jobId: active.id,
                                  sceneIndex: index,
                                  visualCandidateIds: scene.visualCandidates.map((candidate) => candidate.candidateId),
                                })}
                              >
                                {currentCandidatesSelected
                                  ? 'All 3 selected in order'
                                  : 'Use all 3 in this scene (1 -> 2 -> 3)'}
                              </button>
                              )
                            })() : null}
                            <div className="blog-video-thumbnail-grid">
                              {scene.visualCandidates.map((candidate, candidateIndex) => {
                                const fallbackMedia = media.find((item) => item.id === candidate.visualMediaId)
                                const candidateUrl = candidate.visualMediaUrl || fallbackMedia?.url || ''
                                const hasSelectedSequence = Array.isArray(scene.selectedVisualCandidates)
                                  && scene.selectedVisualCandidates.length === 3
                                const inSelectedSequence = hasSelectedSequence && scene.selectedVisualCandidates.some(
                                  (item) => item.candidateId === candidate.candidateId,
                                )
                                const selected = !hasSelectedSequence && scene.visualMediaId === candidate.visualMediaId
                                return (
                                  <article key={candidate.candidateId || candidate.visualMediaId || candidateIndex}>
                                    {candidateUrl ? (
                                      <img
                                        src={candidateUrl}
                                        alt={`Scene ${index + 1} candidate ${candidateIndex + 1}`}
                                      />
                                    ) : null}
                                    <small>Candidate {candidateIndex + 1} · Cloudflare FLUX.2 Klein 4B · 9:16</small>
                                    {inSelectedSequence ? <small>Sequence position {candidateIndex + 1} of 3</small> : null}
                                    <button
                                      type="button"
                                      aria-pressed={selected}
                                      disabled={Boolean(working) || active.approved || selected}
                                      onClick={() => perform(`Select Scene ${index + 1} candidate ${candidateIndex + 1}`, {
                                        action: 'update-face-free-options',
                                        postId: currentPostId,
                                        jobId: active.id,
                                        sceneIndex: index,
                                        visualCandidateId: candidate.candidateId,
                                      })}
                                    >
                                      {selected ? 'Selected for Scene' : 'Select for Scene'}
                                    </button>
                                  </article>
                                )
                              })}
                            </div>
                          </div>
                        ) : null}
                        {!isThreeParagraphJob(active) && scene.visualMediaUrl ? (
                          <div className="blog-video-scene-visual-preview">
                            {scene.visualMediaMimeType === 'video/mp4' || /\.mp4(\?|$)/i.test(scene.visualMediaUrl) ? (
                              <video controls preload="metadata" src={scene.visualMediaUrl} />
                            ) : (
                              <img
                                src={scene.visualMediaUrl}
                                alt={`Scene ${index + 1} visual`}
                                onError={(event) => {
                                  event.currentTarget.style.display = 'none'
                                }}
                              />
                            )}
                            <div className="blog-video-scene-visual-meta">
                              {scene.visualSourceProvider ? (
                                <span className="blog-video-source-badge">{formatSceneSourceLabel(scene.visualSourceProvider)}</span>
                              ) : null}
                              {(scene.visualSourceLicense || scene.visualSourceAuthor || scene.visualSourceUrl) ? (
                                <small className="blog-video-attribution">
                                  {scene.visualSourceLicense ? <span>{scene.visualSourceLicense}</span> : null}
                                  {scene.visualSourceAuthor ? <span> · {scene.visualSourceAuthor}</span> : null}
                                  {scene.visualSourceUrl ? (
                                    <>
                                      {' · '}
                                      <a href={scene.visualSourceUrl} target="_blank" rel="noopener noreferrer">Source</a>
                                    </>
                                  ) : null}
                                </small>
                              ) : null}
                            </div>
                            <div style={{ marginTop: '4px' }}>
                              <a href={scene.visualMediaUrl} target="_blank" rel="noopener noreferrer">Open Scene Image</a>
                            </div>
                          </div>
                        ) : null}
                        {sceneImageDiagnostics[index] ? (
                          <details className="blog-video-scene-diagnostics" open>
                            <summary>Scene {index + 1} Image Generation Diagnostics ({sceneImageDiagnostics[index].status} · Cache: {sceneImageDiagnostics[index].cacheStatus})</summary>
                            <div style={{ fontSize: '12px', lineHeight: '1.5', padding: '8px 0' }}>
                              <div><strong>Status:</strong> {sceneImageDiagnostics[index].status} | <strong>Cache:</strong> {sceneImageDiagnostics[index].cacheStatus} {sceneImageDiagnostics[index].cacheKey ? `(${sceneImageDiagnostics[index].cacheKey})` : ''}</div>
                              <div><strong>Provider / Model:</strong> {sceneImageDiagnostics[index].provider || '—'} / {sceneImageDiagnostics[index].model || '—'}</div>
                              <div><strong>Request ID:</strong> {sceneImageDiagnostics[index].requestId || '—'}</div>
                              <div><strong>Image Bytes:</strong> {sceneImageDiagnostics[index].imageBytesReceived ? `Yes (${sceneImageDiagnostics[index].byteSize} bytes, ${sceneImageDiagnostics[index].mimeType})` : 'No'}</div>
                              <div><strong>PublicMedia:</strong> {sceneImageDiagnostics[index].publicMediaId || '—'} ({sceneImageDiagnostics[index].filename || '—'})</div>
                              <div><strong>R2 Bucket / Key:</strong> {sceneImageDiagnostics[index].r2Bucket || '—'} / {sceneImageDiagnostics[index].r2ObjectKey || '—'}</div>
                              <div><strong>R2 Upload:</strong> {sceneImageDiagnostics[index].r2UploadStatus}{sceneImageDiagnostics[index].r2UploadError ? ` (${sceneImageDiagnostics[index].r2UploadError})` : ''} | <strong>HeadObject:</strong> {sceneImageDiagnostics[index].headObjectStatus}</div>
                              <div><strong>Public URL:</strong> {sceneImageDiagnostics[index].publicUrl || '—'} (HTTP HEAD: {sceneImageDiagnostics[index].publicHeadStatus ?? '—'})</div>
                              <div><strong>Final API visualMediaUrl:</strong> {sceneImageDiagnostics[index].finalVisualMediaUrl || '—'}</div>
                              {sceneImageDiagnostics[index].errorCode || sceneImageDiagnostics[index].errorMessage ? (
                                <div style={{ color: '#b91c1c' }}><strong>Error:</strong> [{sceneImageDiagnostics[index].errorCode}] {sceneImageDiagnostics[index].errorMessage}</div>
                              ) : null}
                              <div style={{ marginTop: '6px' }}>
                                <button
                                  type="button"
                                  onClick={() => {
                                    navigator.clipboard?.writeText(JSON.stringify(sceneImageDiagnostics[index], null, 2))
                                    setCopiedDiagScene(index)
                                  }}
                                >
                                  {copiedDiagScene === index ? 'Copied JSON' : 'Copy Diagnostics JSON'}
                                </button>
                              </div>
                              <pre style={{ maxHeight: '220px', overflow: 'auto', marginTop: '6px', background: '#f8fafc', padding: '8px', borderRadius: '4px' }}>
                                {JSON.stringify(sceneImageDiagnostics[index], null, 2)}
                              </pre>
                            </div>
                          </details>
                        ) : null}
                      </>
                    ) : null}
                    <div className="blog-video-scene-actions">
                      <button type="button" disabled={Boolean(disabledReason('regenerate-scene')) || isFaceFreeScenePendingImageApproval(active, scene)} title={(disabledReason('regenerate-scene') || scenePendingApprovalReason(active, scene)) || undefined} onClick={() => renderSingleScene(index)}>Regenerate</button>
                      {(disabledReason('regenerate-scene') || scenePendingApprovalReason(active, scene)) ? <small className="blog-video-disabled-reason">{disabledReason('regenerate-scene') || scenePendingApprovalReason(active, scene)}</small> : null}
                      <button type="button" disabled={Boolean(working) || !syncQuotaConfirmed || Boolean(active.syncLabsTest) || scene.provider === 'sync-labs'} onClick={() => runIsolatedSyncLabsTest(index)}>15-second Sync Labs Test</button>
                      {scene.provider === 'sync-labs' && scene.providerGenerationId && ['PENDING', 'PROCESSING', 'SUBMISSION_UNKNOWN'].includes(scene.providerStatus) ? <button type="button" disabled={Boolean(working)} onClick={() => perform(`Poll Sync Labs scene ${index + 1}`, { action: 'sync-labs-poll', postId: currentPostId, jobId: active.id, sceneIndex: index, videoFormat: active.videoFormat, videoMode: active.videoMode, durationSeconds: active.durationSeconds })}>Poll now</button> : null}
                      {scene.provider === 'sync-labs' && scene.submissionNeedsReconciliation ? <button type="button" disabled={Boolean(working) || !syncQuotaConfirmed} onClick={() => runSyncLabsTest(index)}>Reconcile submission</button> : null}
                      {scene.provider === 'sync-labs' && ['FAILED', 'REJECTED'].includes(scene.providerStatus) ? <button type="button" disabled={Boolean(working) || !syncQuotaConfirmed} onClick={() => runSyncLabsTest(index)}>Retry same Sync request</button> : null}
                      {scene.provider === 'sync-labs' && scene.providerStatus === 'COMPLETED' && !scene.videoKey ? <button type="button" disabled={Boolean(working)} onClick={() => perform(`Retry Sync Labs R2 copy for scene ${index + 1}`, { action: 'sync-labs-poll', postId: currentPostId, jobId: active.id, sceneIndex: index, videoFormat: active.videoFormat, videoMode: active.videoMode, durationSeconds: active.durationSeconds })}>Retry R2 copy</button> : null}
                    </div>
                    {scene.videoUrl && scene.provider === 'sync-labs' ? <video controls preload="metadata" src={scene.videoUrl}>Sync Labs R2 preview</video> : null}
                    {scene.error ? <p className="blog-video-error" role="alert">{scene.error}</p> : null}
                  </article>)}
                </div>
                {active.outputUrl ? <video controls preload="metadata" src={active.outputUrl}>Video preview</video> : null}
                {active.youtubeUrl ? (
                  <div className="blog-video-seo-preview" aria-label="YouTube upload result">
                    <p className="blog-video-success">YouTube: <a href={active.youtubeUrl} target="_blank" rel="noopener noreferrer">{active.youtubeUrl}</a></p>
                    <small>
                      <strong>Privacy:</strong> {youtubeUploadSummary?.privacyStatusVerified || active.youtubePrivacyVerified || active.youtubePrivacyStatus || 'public'}
                      {' · '}<strong>Captions (Hindi SRT):</strong> {youtubeUploadSummary?.captionStatus || active.youtubeCaptionStatus || '—'}
                      {' · '}<strong>Playlist:</strong> {youtubeUploadSummary?.playlistStatus || active.youtubePlaylistStatus || '—'}
                    </small>
                    {active.youtubeVideoId ? (
                      <small>
                        <strong>Related Video (manual step):</strong> YouTube Data API v3 does not support setting Shorts Related Video.{' '}
                        <a href={active.youtubeStudioEditUrl || `https://studio.youtube.com/video/${active.youtubeVideoId}/edit`} target="_blank" rel="noopener noreferrer">
                          Open YouTube Studio → Details → Related video
                        </a>
                      </small>
                    ) : null}
                  </div>
                ) : null}
                {active.lastError ? <p className="blog-video-error" role="alert">{active.videoMode === 'full-face-lipsync' ? 'Lip-sync failed. ' : ''}{active.lastError}</p> : null}
              </>
            )}
            {working ? <p role="status">{working}…</p> : null}
            {status ? <p className="blog-video-success" role="status">{status}</p> : null}
            {error ? <p className="blog-video-error" role="alert">{error}</p> : null}
          </main>
        </div>
      </section>
      {activeWriter ? (
        <AiVideoWriterModal
          writerKind={activeWriter}
          selectedPost={selectedPost}
          voiceCatalog={voiceCatalog}
          working={working}
          error={error}
          initialShowContactBranding={showContactBranding}
          facebookConnection={facebookConnection}
          telegramConnection={telegramConnection}
          linkedinConnection={linkedinConnection}
          xConnection={xConnection}
          threadsConnection={threadsConnection}
          onClose={() => setActiveWriter('')}
          onGenerate={runAiVideoWriter}
        />
      ) : null}
      {seoModalOpen && currentPostId ? (
        <UnifiedSeoModal
          post={resolvePostForJob(active) || { id: currentPostId, title: active?.title || 'Blog Post' }}
          job={active}
          onClose={() => setSeoModalOpen(false)}
          onSaved={(meta) => {
            if (meta?.uploadPreview) setUploadSeoPreview(meta.uploadPreview)
          }}
        />
      ) : null}
      <style jsx>{`
        .blog-video-overlay{position:fixed;inset:0;z-index:10090;display:grid;place-items:center;padding:12px;background:rgba(8,24,48,.82)}
        .blog-video-page{min-height:100vh;padding:16px;background:#f1f5f9;color:#172033}
        .blog-video-shell{width:min(1260px,100%);max-height:calc(100vh - 24px);overflow:auto;border-radius:16px;background:#fff;color:#172033;box-shadow:0 30px 90px rgba(0,0,0,.35)}
        .blog-video-shell-page{width:min(1440px,100%);max-height:none;margin:0 auto;overflow:visible;border:1px solid #dbe3ee;box-shadow:0 10px 30px rgba(15,23,42,.08)}
        .blog-video-back-link{display:inline-flex;align-items:center;align-self:flex-start;border:1px solid #64748b;border-radius:8px;background:#fff;color:#172033;padding:8px 12px;font-size:13px;font-weight:700;text-decoration:none;white-space:nowrap}
        .blog-video-back-link:hover{background:#f8fafc}
        header{position:sticky;top:0;z-index:2;display:flex;justify-content:space-between;gap:12px;border-bottom:1px solid #dbe3ee;background:#fff;padding:14px 18px}header strong,header span{display:block}header span{margin-top:3px;color:#64748b;font-size:12px}.blog-video-selected-post{margin-top:6px;padding:6px 10px;border:1px solid #bae6fd;border-radius:8px;background:#f0f9ff}.blog-video-selected-post strong{color:#0c4a6e;font-size:13px}.blog-video-selected-post span{color:#0369a1;font-size:12px;font-weight:700}.blog-video-post-confirm{display:grid;gap:3px;padding:8px 10px;border:1px solid #bae6fd;border-radius:8px;background:#f0f9ff;font-size:12px}.blog-video-post-confirm strong{color:#0c4a6e}.blog-video-post-confirm small{color:#0369a1;font-weight:700}
        button{border:1px solid #64748b;border-radius:8px;background:#fff;color:#172033;padding:8px 10px;cursor:pointer}
        .blog-video-grid{display:grid;grid-template-columns:300px minmax(0,1fr)}aside{display:grid;align-content:start;gap:10px;border-right:1px solid #dbe3ee;background:#f8fafc;padding:18px}main{min-width:0;padding:18px}
        .blog-video-empty-state{display:grid;justify-items:start;gap:10px;max-width:640px;margin:24px auto;padding:28px;border:1px solid #7dd3fc;border-radius:16px;background:#f0f9ff}.blog-video-empty-state h2{margin:0;color:#0c4a6e;font-size:24px}.blog-video-empty-state p{margin:0;color:#475569;line-height:1.55}.blog-video-empty-kicker{color:#0369a1!important;font-size:12px;font-weight:800;letter-spacing:.1em;text-transform:uppercase}.blog-video-empty-actions{display:flex;flex-wrap:wrap;gap:10px}.blog-video-primary-action{border-color:#0369a1;background:#0369a1;color:#fff;padding:12px 18px;font-size:15px;font-weight:800}.blog-video-primary-action:hover{background:#075985}.blog-video-long-action{border-color:#475569;background:#fff;color:#172033;padding:12px 18px;font-size:15px;font-weight:800}.blog-video-empty-state small{color:#64748b;font-size:12px}
        h2{margin:8px 0;font-size:18px}label{display:grid;gap:5px;font-weight:750}select,textarea{box-sizing:border-box;width:100%;border:1px solid #64748b;border-radius:8px;background:#fff;color:#172033;padding:9px}textarea{resize:vertical;font:inherit;line-height:1.55}
        .blog-video-vlog-settings{display:grid;gap:7px;border:1px solid #cbd5e1;border-radius:10px;background:#fff;padding:12px}.blog-video-vlog-settings>p:first-child{margin:0;color:#0369a1;font-size:11px;font-weight:800;letter-spacing:.08em;text-transform:uppercase}.blog-video-vlog-settings h2{margin:0}.blog-video-settings-copy,.blog-video-avatar-empty{margin:0;color:#64748b;font-size:12px;line-height:1.45}.blog-video-vlog-settings img{width:100%;max-height:190px;border-radius:8px;background:#e2e8f0;object-fit:cover;object-position:center}.blog-video-vlog-settings strong{font-size:12px;overflow-wrap:anywhere}.blog-video-avatar-input{display:none}.blog-video-settings-actions{display:flex;gap:7px}.blog-video-settings-actions button{flex:1}
        .blog-video-history{display:grid;gap:6px}.blog-video-history article{display:grid;gap:5px;border:1px solid #64748b;border-radius:8px;background:#fff;padding:5px}.blog-video-history article.active{border-color:#0369a1;background:#e0f2fe}.blog-video-history article>button{display:grid;width:100%;border:0;text-align:left}.blog-video-history article.active>button{background:#e0f2fe}.blog-video-history span{color:#64748b;font-size:11px}.blog-video-history-links{display:flex;gap:8px;padding:0 5px 3px}.blog-video-history-links a{color:#075985;font-size:12px;font-weight:750;text-underline-offset:2px}
        .blog-video-actions{display:flex;align-items:flex-start;flex-wrap:wrap;gap:8px;margin-bottom:12px}.blog-video-bulk-panel{width:100%;display:grid;gap:8px;border:1px solid #7dd3fc;border-radius:10px;background:#f0f9ff;padding:10px 12px}.blog-video-bulk-panel>strong{font-size:12px;color:#0c4a6e;text-transform:uppercase;letter-spacing:.05em}.blog-video-bulk-buttons{display:flex;flex-wrap:wrap;gap:8px}.blog-video-bulk-buttons button:disabled{opacity:.55;cursor:not-allowed}.blog-video-bulk-retry{display:flex;flex-wrap:wrap;align-items:center;gap:8px}.blog-video-action-control{display:grid;gap:4px;max-width:220px}.blog-video-action-control button{width:100%}.blog-video-disabled-reason,.blog-video-action-message{display:block;color:#64748b;font-size:11px;font-weight:500;line-height:1.35}.blog-video-action-message.working{color:#075985}.blog-video-action-message.success{color:#166534}.blog-video-action-message.error{color:#991b1b}.blog-video-sync-test{display:grid;gap:6px;margin:12px 0;border:1px solid #7dd3fc;border-radius:10px;background:#f0f9ff;padding:12px}.blog-video-sync-test span{color:#475569;font-size:12px}.blog-video-sync-confirm{grid-template-columns:auto 1fr;align-items:start;font-size:12px}.blog-video-scenes{display:grid;gap:10px;margin-top:14px}.blog-video-scenes article{border:1px solid #dbe3ee;border-radius:10px;padding:12px}.blog-video-scenes article strong,.blog-video-scenes article span{display:block}.blog-video-scenes article span{color:#64748b;font-size:12px}.blog-video-scenes article p{white-space:pre-wrap}.blog-video-overlay-badge{color:#0c4a6e!important;background:#e0f2fe;border:1px solid #7dd3fc;border-radius:6px;padding:3px 8px;display:inline-block!important;margin-top:4px;font-size:12px}.blog-video-scene-image-preview{margin:8px 0;max-width:220px}.blog-video-scene-image-preview img{display:block;width:100%;aspect-ratio:9/16;object-fit:contain;border-radius:8px;background:#0f172a}.blog-video-scene-image-editor{display:grid;grid-template-columns:220px minmax(0,1fr);gap:14px;align-items:start;margin:10px 0}.blog-video-scene-prompt-panel{display:grid;gap:8px}.blog-video-scene-prompt-panel p{margin:0;font-size:12px}.blog-video-scene-actions{display:flex;flex-wrap:wrap;gap:8px}.blog-video-scene-actions button:disabled{cursor:not-allowed;opacity:.55}
        .blog-video-visual-heading button:disabled{cursor:not-allowed;opacity:.55}.blog-video-generation-spinner{display:inline-block;width:14px;height:14px;margin-right:7px;vertical-align:-2px;border:2px solid currentColor;border-right-color:transparent;border-radius:50%;animation:blog-video-generation-spin .7s linear infinite}@keyframes blog-video-generation-spin{to{transform:rotate(360deg)}}
        .blog-video-visual-workflow{display:grid;gap:14px;margin:14px 0;border:1px solid #cbd5e1;border-radius:14px;background:#f8fafc;padding:16px}.blog-video-visual-heading{display:flex;align-items:flex-start;justify-content:space-between;gap:12px}.blog-video-visual-heading strong,.blog-video-visual-heading span{display:block}.blog-video-visual-heading span{max-width:640px;margin-top:4px;color:#64748b;font-size:12px}.blog-video-thumbnail-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}.blog-video-single-thumbnail-editor{display:grid;grid-template-columns:minmax(200px,260px) minmax(0,1fr);gap:14px;align-items:start}.blog-video-single-thumbnail-editor.is-long{grid-template-columns:minmax(260px,420px) minmax(0,1fr)}.blog-video-single-thumbnail-preview{display:grid;gap:6px}.blog-video-single-thumbnail-preview img{display:block;width:100%;aspect-ratio:9/16;object-fit:cover;border-radius:10px;border:1px solid #cbd5e1}.blog-video-single-thumbnail-editor.is-long .blog-video-single-thumbnail-preview img{aspect-ratio:16/9}.blog-video-single-thumbnail-empty{display:grid;place-items:center;width:100%;aspect-ratio:9/16;border:1px dashed #94a3b8;border-radius:10px;background:#fff;color:#64748b;font-size:13px;padding:12px;text-align:center}.blog-video-single-thumbnail-editor.is-long .blog-video-single-thumbnail-empty{aspect-ratio:16/9}.blog-video-single-thumbnail-controls{display:grid;gap:10px}.blog-video-thumbnail-grid article{display:grid;align-content:start;gap:8px;border:1px solid #cbd5e1;border-radius:12px;background:#fff;padding:10px}.blog-video-thumbnail-grid article.selected{border-color:#0369a1;box-shadow:0 0 0 2px #bae6fd}.blog-video-thumbnail-grid img,.blog-video-primary-preview img{display:block;width:100%;aspect-ratio:16/9;object-fit:cover;border-radius:8px}.blog-video-scene-candidates .blog-video-thumbnail-grid img{aspect-ratio:9/16;object-fit:contain;background:#0f172a}.blog-video-thumbnail-grid small{color:#64748b}.blog-video-primary-preview{display:grid;gap:8px;max-width:640px}.blog-video-supporting-picker{display:grid;gap:8px;border-top:1px solid #cbd5e1;padding-top:12px}.blog-video-supporting-picker>span,.blog-video-supporting-picker>small{color:#64748b;font-size:12px}.blog-video-supporting-options{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}.blog-video-supporting-options label{grid-template-columns:auto 1fr;align-items:center;font-weight:600;font-size:12px}.blog-video-timeline-preview{display:grid;gap:6px;border:1px dashed #94a3b8;border-radius:10px;background:#fff;padding:10px}.blog-video-timeline-preview>div{display:grid;grid-template-columns:24px 88px 1fr auto;align-items:center;gap:8px;font-size:12px}.blog-video-timeline-preview img{width:88px;height:50px;object-fit:cover;border-radius:5px}.blog-video-primary-preview button{justify-self:start}
        video{display:block;width:100%;max-height:520px;margin-top:16px;border-radius:12px;background:#000}.blog-video-workflow-note{margin:-3px 0 14px;color:#475569;font-size:12px;line-height:1.5}.blog-video-youtube{display:grid;gap:8px;margin-bottom:14px;border:1px solid #cbd5e1;border-radius:10px;padding:12px;background:#f8fafc}.blog-video-youtube>span{color:#475569;font-size:12px}.blog-video-youtube .blog-video-disabled-reason,.blog-video-youtube .blog-video-action-message{grid-column:1/-1}.blog-video-link-button{display:inline-grid;place-items:center;flex:1;border:1px solid #64748b;border-radius:8px;background:#fff;color:#172033;padding:8px 10px;text-decoration:none}.blog-video-youtube-url{display:flex;gap:8px}.blog-video-youtube-url input{min-width:0;flex:1;border:1px solid #64748b;border-radius:8px;padding:8px}.blog-video-seo-preview{display:grid;gap:4px;border-top:1px solid #cbd5e1;padding-top:8px;font-size:12px}.blog-video-seo-preview small{color:#334155;line-height:1.4}.blog-video-success{color:#166534;font-weight:700}.blog-video-error{color:#991b1b;font-weight:700}
        @media(max-width:800px){.blog-video-page{padding:8px}.blog-video-shell header{flex-direction:column;align-items:stretch}.blog-video-grid{grid-template-columns:1fr}aside{border-right:0;border-bottom:1px solid #dbe3ee}.blog-video-actions{display:grid;grid-template-columns:1fr 1fr}.blog-video-scene-image-editor,.blog-video-single-thumbnail-editor{grid-template-columns:1fr}.blog-video-thumbnail-grid{grid-template-columns:1fr}.blog-video-visual-heading{display:grid}.blog-video-supporting-options{grid-template-columns:1fr}.blog-video-timeline-preview>div{grid-template-columns:24px 72px 1fr}}
      `}</style>
    </div>
  )
}
