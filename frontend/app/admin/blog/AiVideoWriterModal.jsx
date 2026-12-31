"use client"

import { useState } from 'react'
import { filterCatalogModels, filterCatalogVoices, listCatalogProviders } from '../../../lib/blogVoiceStudioState'
import {
  DEFAULT_PUBLISH_TARGETS,
  PUBLISH_TARGET_OPTIONS,
  evaluatePublishTarget,
  normalizePublishTargetsForFormat,
} from '../../../lib/publishTargets'

const WRITER_PRESETS = {
  vlog: {
    label: 'Open AI Vlog Writer',
    title: 'AI Vlog Writer',
    description: 'Detailed vlog-style video (16:9 default, configurable duration).',
    defaultFormat: 'long',
    defaultDuration: 600,
    durations: [300, 480, 600, 900, 1200],
  },
  short: {
    label: 'Open AI Short Writer',
    title: 'AI Short Writer',
    description: 'Vertical Shorts & Reels (9:16 default, configurable duration).',
    defaultFormat: 'short',
    defaultDuration: 60,
    durations: [24, 60, 90, 120, 180],
  },
  long: {
    label: 'Open AI Long Writer',
    title: 'AI Long Writer',
    description: 'Long-form YouTube documentary & explainer (16:9 default, configurable duration).',
    defaultFormat: 'long',
    defaultDuration: 600,
    durations: [300, 480, 600, 900, 1200],
  },
}

function parseShortPreviewSegments(rawInput) {
  const text = String(rawInput || '').trim()
  if (!text) return []
  return text
    .split(/(?<!\d)\.(?!\d)|।/)
    .map((part) => part.trim())
    .filter(Boolean)
    .map((segment, index) => {
      const matches = [...segment.matchAll(/\[([^\]]+)\]/g)]
      const overlayText = matches.map((m) => m[1].replace(/\s+/g, ' ').trim()).filter(Boolean).join(' ').slice(0, 80)
      const cleanText = segment
        .replace(/\[[^\]]*\]/g, ' ')
        .replace(/\s+/g, ' ')
        .replace(/\s+([,.;!?।])/g, '$1')
        .trim()
      return {
        order: index + 1,
        narration: cleanText ? (/[.!?।]$/.test(cleanText) ? cleanText : `${cleanText}.`) : '',
        overlayText,
      }
    })
}

export default function AiVideoWriterModal({
  writerKind,
  selectedPost,
  voiceCatalog,
  working,
  error,
  initialShowContactBranding = true,
  facebookConnection = null,
  telegramConnection = null,
  linkedinConnection = null,
  xConnection = null,
  threadsConnection = null,
  onClose,
  onGenerate,
}) {
  const preset = WRITER_PRESETS[writerKind] || WRITER_PRESETS.short
  const [topic, setTopic] = useState(selectedPost?.title || '')
  const [showContactBranding, setShowContactBranding] = useState(Boolean(initialShowContactBranding))
  const [publishTargets, setPublishTargets] = useState([...DEFAULT_PUBLISH_TARGETS])
  const [otherPlatformLabel, setOtherPlatformLabel] = useState('')
  const [tone, setTone] = useState('Conversational')
  const [targetAudience, setTargetAudience] = useState('')
  const [keyPoints, setKeyPoints] = useState('')
  const [callToAction, setCallToAction] = useState('Subscribe')
  const [introHook, setIntroHook] = useState('')
  const [sectionPlan, setSectionPlan] = useState('')
  const [visualStyle, setVisualStyle] = useState('Cinematic educational visuals with clear scene-to-scene continuity')
  const [conclusion, setConclusion] = useState('')
  const [targetSceneCount, setTargetSceneCount] = useState(12)
  const [videoFormat, setVideoFormat] = useState(preset.defaultFormat)
  const [durationSeconds, setDurationSeconds] = useState(preset.defaultDuration)
  const [languageKind, setLanguageKind] = useState(selectedPost?.language === 'en' ? 'english' : 'hindi')
  const [voiceProvider, setVoiceProvider] = useState('gemini')
  const [voiceModel, setVoiceModel] = useState('gemini-3.8-flash-lite-tts')
  const [voiceId, setVoiceId] = useState('Achernar')

  const durations = videoFormat === 'short' ? [24, 60, 90, 120, 180] : [300, 480, 600, 900, 1200]
  const providers = listCatalogProviders(voiceCatalog)
  const models = filterCatalogModels(voiceCatalog, voiceProvider)
  const rawVoices = filterCatalogVoices(voiceCatalog, { providerFilter: voiceProvider, modelFilter: voiceModel, languageKind })
  const voices = (!rawVoices.length && languageKind === 'hinglish')
    ? filterCatalogVoices(voiceCatalog, { providerFilter: voiceProvider, modelFilter: voiceModel, languageKind: 'hindi' })
    : rawVoices
  const shortSegments = writerKind === 'short' ? parseShortPreviewSegments(topic) : []
  const threeParagraphMode = writerKind === 'short' && shortSegments.length === 3
  const shortTopicInvalid = writerKind === 'short' && !selectedPost?.id && shortSegments.length !== 3
  const perSceneDuration = videoFormat === 'short' ? Math.round(Number(durationSeconds || 60) / 3) : null

  return (
    <div className="blog-video-writer-overlay" role="dialog" aria-modal="true" aria-labelledby="ai-video-writer-title">
      <section className="blog-video-writer-card">
        <header>
          <div>
            <strong id="ai-video-writer-title">{preset.title}</strong>
            <span>{preset.description}</span>
          </div>
          <button type="button" disabled={Boolean(working)} onClick={onClose}>Close</button>
        </header>
        <div className="blog-video-writer-body">
          <p className="blog-video-settings-copy">
            Target Blog Post (optional): <strong>{selectedPost?.title || 'None — standalone video from brief'}</strong>
          </p>
          <label>
            Topic or Brief {selectedPost?.id ? '(optional additional direction)' : '(required)'}
            {writerKind === 'short' ? (
              <textarea
                aria-label="Video topic"
                rows={4}
                value={topic}
                onChange={(event) => setTopic(event.target.value)}
                placeholder={'Enter 3 full-stop-separated sentences. Optional [OVERLAY TEXT] per sentence.\nExample: Jupiter brings new opportunities in your career [NEW OPPORTUNITIES]. Your financial situation may improve through careful decisions [FINANCIAL GROWTH]. Family support brings happiness and stability [FAMILY HAPPINESS].'}
              />
            ) : (
              <input
                type="text"
                aria-label="Video topic"
                value={topic}
                onChange={(event) => setTopic(event.target.value)}
                placeholder={selectedPost?.id ? 'Optional direction or angle for this post…' : 'Enter video topic or brief…'}
              />
            )}
          </label>
          {writerKind === 'short' && shortSegments.length > 0 ? (
            <div className="blog-video-short-preview" aria-label="Short 3-paragraph preview">
              <strong>3-Paragraph Scene Mapping ({shortSegments.length}/3)</strong>
              {shortSegments.length !== 3 ? (
                <small className="blog-video-error">
                  Enter exactly 3 full-stop-separated sentences for the 3-paragraph Short workflow.
                </small>
              ) : (
                <ol>
                  {shortSegments.map((seg) => (
                    <li key={seg.order}>
                      <div><strong>Paragraph {seg.order} → Image {seg.order}{perSceneDuration ? ` · ${perSceneDuration}s` : ''}</strong></div>
                      <div>{seg.narration}</div>
                      {seg.overlayText ? <small>Overlay text: <strong>{seg.overlayText}</strong></small> : <small>No bracket overlay text</small>}
                    </li>
                  ))}
                </ol>
              )}
            </div>
          ) : null}
          <label>
            Tone
            <select aria-label="Writer tone" value={tone} onChange={(event) => setTone(event.target.value)}>
              <option value="Professional">Professional</option>
              <option value="Friendly">Friendly</option>
              <option value="Conversational">Conversational</option>
              <option value="Inspirational">Inspirational</option>
              <option value="Educational">Educational</option>
              <option value="Dramatic">Dramatic</option>
            </select>
          </label>
          <label>
            Target Audience (optional)
            <input
              type="text"
              aria-label="Target audience"
              value={targetAudience}
              onChange={(event) => setTargetAudience(event.target.value)}
              placeholder="e.g., Vedic astrology beginners, spiritual seekers…"
            />
          </label>
          <label>
            Key Points to Cover (optional)
            <textarea
              aria-label="Key points to cover"
              rows={3}
              value={keyPoints}
              onChange={(event) => setKeyPoints(event.target.value)}
              placeholder="List key points, facts, or takeaways (one per line)…"
            />
          </label>
          {writerKind === 'long' ? (
            <>
              <label>
                Detailed Introduction &amp; Hook (optional)
                <textarea
                  aria-label="Long writer introduction and hook"
                  rows={3}
                  value={introHook}
                  onChange={(event) => setIntroHook(event.target.value)}
                  placeholder="Specify the opening question, misconception, stakes, or hook…"
                />
              </label>
              <label>
                Section / Scene Plan (optional)
                <textarea
                  aria-label="Long writer section plan"
                  rows={5}
                  value={sectionPlan}
                  onChange={(event) => setSectionPlan(event.target.value)}
                  placeholder="One section or scene goal per line; the writer will add natural transitions…"
                />
              </label>
              <label>
                Target Scene Count
                <select aria-label="Long writer target scene count" value={targetSceneCount} onChange={(event) => setTargetSceneCount(Number(event.target.value))}>
                  {[6, 8, 10, 12, 16, 20, 24, 30, 40].map((count) => <option key={count} value={count}>{count} structured scenes</option>)}
                </select>
              </label>
              <label>
                Visual Direction
                <input
                  type="text"
                  aria-label="Long writer visual direction"
                  value={visualStyle}
                  onChange={(event) => setVisualStyle(event.target.value)}
                />
              </label>
              <label>
                Conclusion / Final Takeaway (optional)
                <textarea
                  aria-label="Long writer conclusion"
                  rows={3}
                  value={conclusion}
                  onChange={(event) => setConclusion(event.target.value)}
                  placeholder="State the final message, synthesis, or closing takeaway…"
                />
              </label>
            </>
          ) : null}
          <label>
            Call to Action (optional)
            <select aria-label="Call to action" value={callToAction} onChange={(event) => setCallToAction(event.target.value)}>
              <option value="Subscribe">Subscribe</option>
              <option value="Follow">Follow</option>
              <option value="Visit Website">Visit Website</option>
              <option value="Contact">Contact</option>
              <option value="None">None</option>
            </select>
          </label>
          <label>
            Format
            <select
              aria-label="Writer video format"
              value={videoFormat}
              onChange={(event) => {
                const nextFmt = event.target.value
                setVideoFormat(nextFmt)
                setDurationSeconds(nextFmt === 'short' ? 60 : 600)
              }}
            >
              <option value="short">Short — 9:16</option>
              <option value="long">Long — 16:9</option>
            </select>
          </label>
          <label>
            Duration
            <select aria-label="Writer duration" value={durationSeconds} onChange={(event) => setDurationSeconds(Number(event.target.value))}>
              {durations.map((d) => (
                <option key={d} value={d}>
                  {videoFormat === 'short'
                    ? `${d} seconds (${Math.round(d / 3)}s × 3 scenes)`
                    : (d < 120 ? `${d} seconds` : `${d / 60} minutes`)}
                </option>
              ))}
            </select>
            {videoFormat === 'short' ? (
              <small style={{ color: '#475569', fontSize: 11, fontWeight: 500 }}>
                All 5 durations (24–180s) are supported for face-free 9:16 Shorts via FFmpeg stitching. Sync Labs lip-sync is limited to 15s per request.
              </small>
            ) : null}
          </label>
          <label>
            Language
            <select
              aria-label="Writer language"
              value={languageKind}
              onChange={(event) => {
                const nextLang = event.target.value
                let nextVoices = filterCatalogVoices(voiceCatalog, { providerFilter: voiceProvider, modelFilter: voiceModel, languageKind: nextLang })
                if (!nextVoices.length && nextLang === 'hinglish') {
                  nextVoices = filterCatalogVoices(voiceCatalog, { providerFilter: voiceProvider, modelFilter: voiceModel, languageKind: 'hindi' })
                }
                setLanguageKind(nextLang)
                setVoiceId((voiceProvider === 'gemini' ? nextVoices.find((v) => v.voiceId === 'Achernar') : nextVoices[0])?.voiceId || nextVoices[0]?.voiceId || '')
              }}
            >
              <option value="hindi">Hindi (hi-IN)</option>
              <option value="english">English (en-IN)</option>
              <option value="hinglish">Hinglish (hi-Latn)</option>
            </select>
          </label>
          <label>
            TTS Provider
            <select
              aria-label="Writer TTS Provider"
              value={voiceProvider}
              onChange={(event) => {
                const nextProv = event.target.value
                const nextModels = filterCatalogModels(voiceCatalog, nextProv)
                const nextModel = nextProv === 'gemini' ? (nextModels.find((m) => m.id === 'gemini-3.8-flash-lite-tts')?.id || nextModels[0]?.id || '') : (nextModels[0]?.id || '')
                const nextVoices = filterCatalogVoices(voiceCatalog, { providerFilter: nextProv, modelFilter: nextModel, languageKind })
                setVoiceProvider(nextProv)
                setVoiceModel(nextModel)
                setVoiceId((nextProv === 'gemini' ? nextVoices.find((v) => v.voiceId === 'Achernar') : nextVoices[0])?.voiceId || nextVoices[0]?.voiceId || '')
              }}
            >
              {providers.map((prov) => (
                <option key={prov.id} value={prov.id} disabled={!prov.configured}>
                  {prov.displayName}{!prov.configured ? ` (${prov.disabledReason})` : ''}
                </option>
              ))}
            </select>
          </label>
          <label>
            TTS Model
            <select
              aria-label="Writer TTS Model"
              value={voiceModel}
              onChange={(event) => {
                const nextModel = event.target.value
                const nextVoices = filterCatalogVoices(voiceCatalog, { providerFilter: voiceProvider, modelFilter: nextModel, languageKind })
                setVoiceModel(nextModel)
                setVoiceId((voiceProvider === 'gemini' ? nextVoices.find((v) => v.voiceId === 'Achernar') : nextVoices[0])?.voiceId || nextVoices[0]?.voiceId || '')
              }}
            >
              {models.map((mod) => (
                <option key={mod.id} value={mod.id}>{mod.displayName || mod.id}</option>
              ))}
            </select>
          </label>
          <label>
            Voice
            <select aria-label="Writer TTS Voice" value={voiceId} onChange={(event) => setVoiceId(event.target.value)}>
              {voices.map((v) => (
                <option key={v.key} value={v.voiceId}>{v.displayName} ({v.gender})</option>
              ))}
            </select>
          </label>
          {shortTopicInvalid && String(topic || '').trim() ? (
            <p className="blog-video-error" role="alert">
              Enter exactly 3 full-stop-separated sentences/segments (currently {shortSegments.length}).
            </p>
          ) : null}
          {error ? <p className="blog-video-error" role="alert">{error}</p> : null}
          <fieldset className="blog-video-publish-targets" aria-label="Where do you want to publish?">
            <legend>Where do you want to publish?</legend>
            <div className="blog-video-publish-targets-grid">
              {PUBLISH_TARGET_OPTIONS.map((option) => {
                const evalState = evaluatePublishTarget(option, { videoFormat, durationSeconds, facebookConnection, telegramConnection, linkedinConnection, xConnection, threadsConnection })
                const isChecked = evalState.supported && publishTargets.includes(option.id)
                const badgeClass = evalState.status === 'Connected'
                  ? 'is-connected'
                  : evalState.status === 'Unsupported Format'
                    ? 'is-unsupported'
                    : evalState.status === 'Manual Share'
                      ? 'is-manual'
                      : 'is-setup'
                return (
                  <label
                    key={option.id}
                    className={`blog-video-publish-target-item${evalState.supported ? '' : ' is-disabled'}`}
                    title={evalState.reason || undefined}
                  >
                    <input
                      type="checkbox"
                      checked={isChecked}
                      disabled={Boolean(working) || !evalState.supported}
                      onChange={(event) => {
                        const checked = event.target.checked
                        setPublishTargets((prev) => {
                          const next = checked
                            ? [...new Set([...prev, option.id])]
                            : prev.filter((id) => id !== option.id)
                          return normalizePublishTargetsForFormat(next, { videoFormat, durationSeconds })
                        })
                      }}
                    />
                    <span className="blog-video-publish-target-copy">
                      <span>{option.label}</span>
                      <small className={`blog-video-target-badge ${badgeClass}`}>{evalState.status}</small>
                      {!evalState.supported && evalState.reason ? <small className="blog-video-target-note">{evalState.reason}</small> : null}
                      {evalState.supported && evalState.warning ? <small className="blog-video-target-warn">{evalState.warning}</small> : null}
                    </span>
                  </label>
                )
              })}
            </div>
            {publishTargets.includes('other') ? (
              <label className="blog-video-other-platform">
                Specify other platform
                <input
                  type="text"
                  maxLength={120}
                  value={otherPlatformLabel}
                  disabled={Boolean(working)}
                  placeholder="e.g. Moj, Josh, ShareChat, Website landing page"
                  onChange={(event) => setOtherPlatformLabel(event.target.value)}
                />
              </label>
            ) : null}
          </fieldset>
          <label className="blog-video-inline-check">
            <input
              type="checkbox"
              checked={showContactBranding}
              disabled={Boolean(working)}
              onChange={(event) => setShowContactBranding(event.target.checked)}
            />
            Show WhatsApp Contact Branding (+91 93362 54564)
          </label>
          <div className="blog-video-scene-actions">
            <button
              type="button"
              disabled={Boolean(working) || (!selectedPost?.id && !String(topic || '').trim()) || shortTopicInvalid}
              onClick={() => onGenerate({
                writerKind,
                topic,
                tone,
                targetAudience,
                keyPoints,
                callToAction,
                ...(threeParagraphMode ? { threeParagraphMode: true } : {}),
                ...(writerKind === 'long' ? { introHook, sectionPlan, targetSceneCount, visualStyle, conclusion } : {}),
                videoFormat,
                durationSeconds,
                languageKind,
                voiceProvider,
                voiceModel,
                voiceId,
                showContactBranding: Boolean(showContactBranding),
                publishTargets: normalizePublishTargetsForFormat(publishTargets, { videoFormat, durationSeconds }),
                otherPlatformLabel: publishTargets.includes('other') ? otherPlatformLabel : '',
              })}
            >
              {working
                ? 'Generating Draft Script & Scenes…'
                : writerKind === 'short'
                  ? languageKind === 'english'
                    ? 'Generate English Script'
                    : languageKind === 'hinglish'
                      ? 'Generate Hinglish Script'
                      : 'Generate Hindi Script'
                  : 'Generate Draft Script & Scenes'}
            </button>
            <button type="button" disabled={Boolean(working)} onClick={onClose}>Cancel</button>
          </div>
        </div>
      </section>
      <style jsx>{`
        .blog-video-writer-overlay{position:fixed;inset:0;z-index:10100;display:grid;place-items:center;padding:16px;background:rgba(15,23,42,.72)}
        .blog-video-writer-card{width:min(540px,100%);max-height:90vh;overflow:auto;border-radius:14px;background:#fff;padding:18px;box-shadow:0 24px 70px rgba(0,0,0,.35);display:grid;gap:12px}
        .blog-video-writer-card header{display:flex;justify-content:space-between;align-items:flex-start;gap:12px;border-bottom:1px solid #dbe3ee;padding-bottom:10px}
        .blog-video-writer-card header strong,.blog-video-writer-card header span{display:block}
        .blog-video-writer-card header span{font-size:12px;color:#64748b;margin-top:2px}
        .blog-video-writer-body{display:grid;gap:10px}
        .blog-video-publish-targets{display:grid;gap:8px;border:1px solid #cbd5e1;border-radius:10px;padding:10px 12px;background:#f8fafc}
        .blog-video-publish-targets legend{padding:0 6px;font-weight:750;font-size:13px;color:#0f172a}
        .blog-video-publish-targets-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px 10px}
        .blog-video-publish-target-item{display:flex;align-items:flex-start;gap:7px;font-weight:600;font-size:12px;padding:5px 7px;border:1px solid #e2e8f0;border-radius:8px;background:#fff}
        .blog-video-publish-target-item.is-disabled{opacity:.6;background:#f1f5f9;cursor:not-allowed}
        .blog-video-publish-target-copy{display:grid;gap:2px}
        .blog-video-target-badge{display:inline-block;justify-self:start;font-size:10px;font-weight:700;padding:1px 6px;border-radius:999px;border:1px solid transparent}
        .blog-video-target-badge.is-connected{color:#166534;background:#dcfce7;border-color:#86efac}
        .blog-video-target-badge.is-setup{color:#92400e;background:#fef3c7;border-color:#fcd34d}
        .blog-video-target-badge.is-manual{color:#1e40af;background:#dbeafe;border-color:#93c5fd}
        .blog-video-target-badge.is-unsupported{color:#991b1b;background:#fee2e2;border-color:#fca5a5}
        .blog-video-target-note{color:#991b1b;font-weight:500;font-size:10px}
        .blog-video-target-warn{color:#92400e;font-weight:500;font-size:10px}
        .blog-video-other-platform{display:grid;gap:4px;font-size:12px;font-weight:600}
        @media(max-width:640px){.blog-video-publish-targets-grid{grid-template-columns:1fr}}
        .blog-video-writer-body input,.blog-video-writer-body select,.blog-video-writer-body textarea{box-sizing:border-box;width:100%;border:1px solid #64748b;border-radius:8px;padding:8px;background:#fff;font:inherit}
        .blog-video-short-preview{border:1px solid #bae6fd;border-radius:10px;background:#f0f9ff;padding:10px;display:grid;gap:6px;font-size:12px}
        .blog-video-short-preview ol{margin:0;padding-left:18px;display:grid;gap:6px}
        .blog-video-short-preview small{color:#0369a1}
      `}</style>
    </div>
  )
}
