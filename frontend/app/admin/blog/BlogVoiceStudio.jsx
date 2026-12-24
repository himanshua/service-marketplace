"use client"

import { useEffect, useMemo, useState } from 'react'
import { getBrowserBearerAuthorization } from '../../../lib/cmsEndpoints'
import { filterCatalogModels, filterCatalogVoices, listCatalogProviders, normalizePreferredVoices, resolveSelectedVoice } from '../../../lib/blogVoiceStudioState'

const DEFAULT_SCRIPTS = {
  hindi: 'नमस्ते, AheadTerra AI Video Studio में आपका स्वागत है। आज हम इस विषय पर विस्तार से बात करेंगे।',
  english: 'Hello, welcome to AheadTerra AI Video Studio. Today we will explore this topic in clear detail.',
  hinglish: 'Namaste, AheadTerra AI Video Studio mein aapka swagat hai. Aaj hum is topic ko simple aur clear tarike se samjhenge.',
}

const LANGUAGE_LABELS = {
  hindi: 'Hindi (hi-IN)',
  english: 'English (en-IN)',
  hinglish: 'Hinglish (hi-IN)',
}

export default function BlogVoiceStudio() {
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [capabilities, setCapabilities] = useState(null)
  const [catalog, setCatalog] = useState(null)
  const [preferredVoices, setPreferredVoices] = useState({ hindi: null, english: null, hinglish: null })
  const [languageKind, setLanguageKind] = useState('hindi')
  const [genderFilter, setGenderFilter] = useState('all')
  const [providerFilter, setProviderFilter] = useState('all')
  const [modelFilter, setModelFilter] = useState('all')
  const [selectedKey, setSelectedKey] = useState('')
  const [script, setScript] = useState(DEFAULT_SCRIPTS.hindi)
  const [approvalState, setApprovalState] = useState(null)
  const [audition, setAudition] = useState(null)
  const [working, setWorking] = useState('')
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')

  const postVoices = async (body) => {
    const auth = getBrowserBearerAuthorization()
    const response = await fetch('/api/admin/blog/voices', {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        ...(auth ? { Authorization: auth } : {}),
      },
      body: JSON.stringify(body),
      cache: 'no-store',
    })
    const payload = await response.json().catch(() => ({}))
    if (!response.ok || !payload?.ok) {
      throw new Error(payload?.message || payload?.reason || 'Voice studio request failed.')
    }
    return payload
  }

  useEffect(() => {
    if (!open || catalog) return
    setLoading(true)
    setError('')
    Promise.all([
      postVoices({ action: 'capabilities' }),
      postVoices({ action: 'get-preferences' }),
    ])
      .then(([capData, prefData]) => {
        setCapabilities(capData.capabilities || null)
        setCatalog(capData.catalog || null)
        setPreferredVoices(normalizePreferredVoices(prefData.preferredVoices))
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
  }, [open, catalog])

  const catalogProviders = useMemo(() => listCatalogProviders(catalog), [catalog])
  const availableModels = useMemo(() => filterCatalogModels(catalog, providerFilter), [catalog, providerFilter])

  const filteredVoices = useMemo(
    () => filterCatalogVoices(catalog, { languageKind, genderFilter, providerFilter, modelFilter }),
    [catalog, languageKind, genderFilter, providerFilter, modelFilter],
  )

  const selectedVoice = useMemo(
    () => resolveSelectedVoice(filteredVoices, selectedKey, preferredVoices?.[languageKind] || null),
    [filteredVoices, selectedKey, preferredVoices, languageKind],
  )

  const handleLanguageChange = (nextLang) => {
    setLanguageKind(nextLang)
    setSelectedKey('')
    setApprovalState(null)
    setAudition(null)
    setStatus('')
    setError('')
    if (Object.values(DEFAULT_SCRIPTS).includes(script)) {
      setScript(DEFAULT_SCRIPTS[nextLang])
    }
  }

  const requestEstimateAndApproval = async () => {
    if (!selectedVoice?.provider || !selectedVoice?.model || !selectedVoice?.voiceId) return
    setWorking('Calculating cost & preparing approval')
    setError('')
    setStatus('')
    setApprovalState(null)
    try {
      const payload = await postVoices({
        action: 'request-approval',
        provider: selectedVoice?.provider,
        model: selectedVoice?.model,
        voiceId: selectedVoice?.voiceId,
        languageKind: selectedVoice?.languageKind,
        script,
      })
      setApprovalState(payload)
      if (payload.cached && payload.audition) {
        setAudition(payload.audition)
        setStatus('Cached private audition found — no provider call or credit needed.')
      } else {
        setStatus('Cost estimate ready. Explicit approval is required before any provider call.')
      }
    } catch (err) {
      setError(err.message)
    } finally {
      setWorking('')
    }
  }

  const runAudition = async () => {
    if (!selectedVoice?.provider || !selectedVoice?.model || !selectedVoice?.voiceId || !approvalState?.approval?.token) return
    setWorking('Generating private audition')
    setError('')
    setStatus('')
    try {
      const payload = await postVoices({
        action: 'audition',
        provider: selectedVoice?.provider,
        model: selectedVoice?.model,
        voiceId: selectedVoice?.voiceId,
        languageKind: selectedVoice?.languageKind,
        script,
        approvalToken: approvalState.approval.token,
      })
      setAudition(payload.audition || null)
      setApprovalState(null)
      setStatus(payload.cached ? 'Loaded cached private audition.' : 'Private audition generated and stored in private R2.')
    } catch (err) {
      setError(err.message)
    } finally {
      setWorking('')
    }
  }

  const savePreference = async () => {
    if (!selectedVoice?.provider || !selectedVoice?.model || !selectedVoice?.voiceId) return
    setWorking(`Saving ${LANGUAGE_LABELS[selectedVoice?.languageKind] || 'voice'} preference`)
    setError('')
    setStatus('')
    try {
      const payload = await postVoices({
        action: 'save-preference',
        provider: selectedVoice?.provider,
        model: selectedVoice?.model,
        voiceId: selectedVoice?.voiceId,
        languageKind: selectedVoice?.languageKind,
      })
      setPreferredVoices(normalizePreferredVoices(payload.preferredVoices || preferredVoices))
      setStatus(`Saved ${selectedVoice?.displayName || selectedVoice?.voiceId} (${selectedVoice?.gender || ''}) as default for ${LANGUAGE_LABELS[selectedVoice?.languageKind] || ''}.`)
    } catch (err) {
      setError(err.message)
    } finally {
      setWorking('')
    }
  }

  return (
    <section className="blog-voice-studio" aria-labelledby="blog-voice-studio-title">
      <div className="blog-voice-studio-header">
        <div>
          <strong id="blog-voice-studio-title">AI Voice Studio (Gemini TTS &amp; Sarvam Bulbul V4)</strong>
          <span>Compare official voices on the same script and save per-language defaults.</span>
        </div>
        <button type="button" onClick={() => setOpen((prev) => !prev)}>
          {open ? 'Hide Voice Studio' : 'Open Voice Studio'}
        </button>
      </div>

      {open ? (
        <div className="blog-voice-studio-body">
          {loading ? <p role="status">Loading official voice catalogs…</p> : null}

          <div className="blog-voice-saved-grid">
            {['hindi', 'english', 'hinglish'].map((kind) => {
              const saved = preferredVoices?.[kind]
              return (
                <article key={kind} className="blog-voice-saved-card">
                  <strong>{LANGUAGE_LABELS[kind]}</strong>
                  {saved?.provider && saved?.voiceId ? (
                    <span>
                      {saved?.displayName || saved?.voiceId} ({saved?.gender || ''}) · {saved?.provider || ''} · {saved?.model || ''}
                    </span>
                  ) : (
                    <span>No saved preference</span>
                  )}
                </article>
              )
            })}
          </div>

          <div className="blog-voice-filters">
            <label>
              Language Category
              <select value={languageKind} onChange={(e) => handleLanguageChange(e.target.value)}>
                <option value="hindi">Hindi (hi-IN)</option>
                <option value="english">English (en-IN)</option>
                <option value="hinglish">Hinglish (hi-IN)</option>
              </select>
            </label>
            <label>
              Gender
              <select value={genderFilter} onChange={(e) => { setGenderFilter(e.target.value); setSelectedKey('') }}>
                <option value="all">All Genders</option>
                <option value="male">Male</option>
                <option value="female">Female</option>
              </select>
            </label>
            <label>
              Provider
              <select value={providerFilter} onChange={(e) => { setProviderFilter(e.target.value); setModelFilter('all'); setSelectedKey('') }}>
                <option value="all">All Providers</option>
                {catalogProviders.length ? catalogProviders.map((prov) => (
                  <option key={prov.id} value={prov.id} disabled={!prov.configured}>
                    {prov.displayName}{!prov.configured ? ' (Not configured on CMS)' : ''}
                  </option>
                )) : (
                  <>
                    <option value="gemini">Google Gemini TTS</option>
                    <option value="sarvam">Sarvam Bulbul V4</option>
                  </>
                )}
              </select>
            </label>
            <label>
              Model
              <select value={modelFilter} onChange={(e) => { setModelFilter(e.target.value); setSelectedKey('') }}>
                <option value="all">All Models</option>
                {availableModels.map((mod) => (
                  <option key={`${mod.provider}:${mod.id}`} value={mod.id}>
                    {mod.displayName || mod.id} ({mod.id})
                  </option>
                ))}
              </select>
            </label>
          </div>

          {languageKind === 'hinglish' && providerFilter === 'gemini' ? (
            <p className="blog-voice-notice" role="status">
              Google Gemini TTS does not list native Hinglish entries in the verified catalog. Use Sarvam Bulbul V4 for Hinglish voices.
            </p>
          ) : null}

          <label>
            Voice ({filteredVoices.length} available)
            <select
              value={selectedVoice?.key || ''}
              onChange={(e) => { setSelectedKey(e.target.value); setApprovalState(null); setAudition(null) }}
            >
              {filteredVoices.map((voice) => (
                <option key={voice.key} value={voice.key}>
                  {voice.displayName} ({voice.gender}) — {voice.providerDisplayName} [{voice.model}] · {voice.style}
                </option>
              ))}
            </select>
          </label>

          {selectedVoice ? (
            <p className="blog-voice-meta">
              Provider: <strong>{selectedVoice.providerDisplayName}</strong> (configured: {String(selectedVoice.providerConfigured)}) ·
              Model: <strong>{selectedVoice.model}</strong> ·
              Voice: <strong>{selectedVoice.voiceId}</strong> ({selectedVoice.gender}) ·
              Language: <strong>{selectedVoice.languageCode}</strong>
            </p>
          ) : null}

          <label>
            Sample Script (Compare Multiple Voices)
            <textarea
              rows={3}
              value={script}
              onChange={(e) => { setScript(e.target.value); setApprovalState(null) }}
              placeholder="Enter sample script to compare voices..."
            />
          </label>

          <div className="blog-voice-actions">
            <button type="button" disabled={Boolean(working) || !selectedVoice || !script.trim()} onClick={requestEstimateAndApproval}>
              Estimate Cost &amp; Request Approval
            </button>
            <button type="button" disabled={Boolean(working) || !selectedVoice} onClick={savePreference}>
              Save as Default for {LANGUAGE_LABELS[languageKind]}
            </button>
          </div>

          {capabilities && !capabilities.providerCallsEnabled ? (
            <p className="blog-voice-notice" role="status">
              Provider calls are disabled by server configuration (`AI_VOICE_PROVIDER_CALLS_ENABLED=false`). Cost estimates and preferences work without spending credits.
            </p>
          ) : null}

          {approvalState?.estimate ? (
            <div className="blog-voice-estimate">
              <strong>
                Estimated Cost:{' '}
                {approvalState.estimate.currency === 'USD'
                  ? `$${approvalState.estimate.estimatedChargeUsd} USD`
                  : `₹${approvalState.estimate.estimatedChargeInr} INR`}
              </strong>
              <span>{approvalState.freeTierNote || approvalState.estimate.freeTierNote}</span>
              <span>No automatic provider switching or Edge TTS fallback.</span>
              <button
                type="button"
                disabled={Boolean(working) || !capabilities?.providerCallsEnabled || !approvalState?.approval?.token}
                onClick={runAudition}
              >
                Approve &amp; Generate Private Audition
              </button>
            </div>
          ) : null}

          {audition?.audioUrl ? (
            <div className="blog-voice-player">
              <strong>Private Audition Preview ({audition?.provider || 'voice'} · {audition?.voiceId || ''})</strong>
              <audio controls preload="none" src={audition.audioUrl}>
                Your browser does not support audio playback.
              </audio>
            </div>
          ) : null}

          {working ? <p role="status">{working}…</p> : null}
          {status ? <p className="blog-voice-success" role="status">{status}</p> : null}
          {error ? <p className="blog-voice-error" role="alert">{error}</p> : null}
        </div>
      ) : null}

      <style jsx>{`
        .blog-voice-studio{margin:14px 0;border:1px solid #cbd5e1;border-radius:10px;background:#f8fafc;padding:12px}
        .blog-voice-studio-header{display:flex;justify-content:space-between;align-items:center;gap:10px}
        .blog-voice-studio-header strong,.blog-voice-studio-header span{display:block}
        .blog-voice-studio-header span{color:#475569;font-size:12px}
        .blog-voice-studio-body{display:grid;gap:10px;margin-top:12px}
        .blog-voice-saved-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
        .blog-voice-saved-card{border:1px solid #dbe3ee;border-radius:8px;background:#fff;padding:8px}
        .blog-voice-saved-card strong,.blog-voice-saved-card span{display:block;font-size:12px}
        .blog-voice-saved-card span{color:#475569;margin-top:2px}
        .blog-voice-filters{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
        .blog-voice-meta,.blog-voice-notice{margin:0;color:#475569;font-size:12px;line-height:1.45}
        .blog-voice-actions{display:flex;flex-wrap:wrap;gap:8px}
        .blog-voice-estimate,.blog-voice-player{display:grid;gap:6px;border:1px solid #7dd3fc;border-radius:8px;background:#f0f9ff;padding:10px}
        .blog-voice-estimate span{color:#475569;font-size:12px}
        .blog-voice-success{margin:0;color:#166534;font-weight:700;font-size:12px}
        .blog-voice-error{margin:0;color:#991b1b;font-weight:700;font-size:12px}
        @media(max-width:800px){.blog-voice-saved-grid,.blog-voice-filters{grid-template-columns:1fr}}
      `}</style>
    </section>
  )
}
