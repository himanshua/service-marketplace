"use client"

import { useRef, useState } from 'react'

export const DEFAULT_UI_BRANDING_CTA_TEXT =
  'Apni Kundali consultation aur apne jeevan ke sawalon ke personalized jawab ke liye aaj hi sampark karein.'

export const DEFAULT_UI_SPOKEN_CTA_TEXT =
  'Agar aap apni Kundali ka personalized analysis chahte hain aur jeevan ke kisi bhi sawal ka sateek jawab paana chahte hain, toh abhi Call ya WhatsApp karein +91 9336254564 par, ya visit karein AheadTerra.com.'

export function resolvePreviewSocialCta(targets = []) {
  const list = Array.isArray(targets)
    ? targets.map((t) => String(t || '').trim().toLowerCase()).filter(Boolean)
    : []
  const hasYt = list.includes('youtube')
  const hasSocial = list.some((t) =>
    ['facebook-page', 'instagram-reels', 'threads', 'linkedin', 'x', 'pinterest-video-pin', 'telegram-channel'].includes(t),
  )
  if (hasYt && !hasSocial) return 'Like, Share & Subscribe!'
  if (!hasYt && hasSocial) return 'Like, Share & Follow!'
  return 'Like, Share & Subscribe / Follow!'
}

export default function PersonalBrandingCtaPanel({
  settings = null,
  working = '',
  onSaveSettings,
  onUploadPhoto,
  onRemovePhoto,
  onUploadLandscapePhoto,
  onRemoveLandscapePhoto,
  previewTargets = [],
}) {
  const fileRef = useRef(null)
  const landscapeFileRef = useRef(null)
  const [previewAspect, setPreviewAspect] = useState('9:16')
  const [showPreview, setShowPreview] = useState(false)

  const value = settings || {
    enabled: true,
    includeSpokenCta: true,
    includeOnScreenCta: true,
    includeBrandedOutro: true,
    outroDurationSeconds: 4,
    defaultCtaText: DEFAULT_UI_BRANDING_CTA_TEXT,
    spokenCtaText: DEFAULT_UI_SPOKEN_CTA_TEXT,
    brandingPhoto: null,
    brandingPhotoLandscape: null,
  }

  const [draft, setDraft] = useState(value)
  const photo = value.brandingPhoto || null
  const landscapePhoto = value.brandingPhotoLandscape || null
  const isShortPreview = previewAspect === '9:16'
  const socialLine = resolvePreviewSocialCta(previewTargets)

  const updateField = (key, next) => {
    setDraft((prev) => ({ ...prev, [key]: next }))
  }

  const syncFromProps = () => {
    setDraft({
      enabled: value.enabled !== false,
      includeSpokenCta: value.includeSpokenCta !== false,
      includeOnScreenCta: value.includeOnScreenCta !== false,
      includeBrandedOutro: value.includeBrandedOutro !== false,
      outroDurationSeconds: Number(value.outroDurationSeconds || 4),
      defaultCtaText: String(value.defaultCtaText || DEFAULT_UI_BRANDING_CTA_TEXT),
      spokenCtaText: String(value.spokenCtaText || DEFAULT_UI_SPOKEN_CTA_TEXT),
      brandingPhoto: value.brandingPhoto || null,
    })
  }

  const handleSave = () => {
    if (typeof onSaveSettings !== 'function') return
    onSaveSettings({
      enabled: Boolean(draft.enabled),
      includeSpokenCta: Boolean(draft.includeSpokenCta),
      includeOnScreenCta: Boolean(draft.includeOnScreenCta),
      includeBrandedOutro: Boolean(draft.includeBrandedOutro),
      outroDurationSeconds: Math.max(3, Math.min(8, Number(draft.outroDurationSeconds) || 4)),
      defaultCtaText: String(draft.defaultCtaText || '').trim() || DEFAULT_UI_BRANDING_CTA_TEXT,
      spokenCtaText: String(draft.spokenCtaText || '').trim() || DEFAULT_UI_SPOKEN_CTA_TEXT,
    })
  }

  return (
    <section
      className="blog-video-vlog-settings"
      id="branding-cta-manager"
      aria-labelledby="branding-cta-title"
      style={{ marginTop: 12 }}
    >
      <p>Personal Branding</p>
      <h2 id="branding-cta-title">Branding &amp; CTA Manager</h2>
      <p className="blog-video-settings-copy">
        Separate branding photo (never reuses My Avatar Photo) and default Kundali consultation CTA for new Short &amp; Long videos.
      </p>

      {photo ? (
        <div style={{ marginBottom: 8 }}>
          <div
            style={{
              width: '100%',
              height: 150,
              borderRadius: 10,
              background: '#0f172a',
              border: '1px solid rgba(253,230,138,0.45)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              overflow: 'hidden',
              padding: 6,
            }}
          >
            <img
              src={photo.thumbnailUrl || photo.url}
              alt={photo.altText || 'Personal Branding Photo'}
              style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain', width: 'auto', height: 'auto' }}
            />
          </div>
          <small style={{ display: 'block', marginTop: 4 }}>{photo.altText || photo.filename}</small>
        </div>
      ) : (
        <p className="blog-video-avatar-empty">No branding photo saved.</p>
      )}

      <input
        ref={fileRef}
        className="blog-video-avatar-input"
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={onUploadPhoto}
        disabled={Boolean(working)}
        aria-label="Upload Personal Branding Photo"
      />
      <div className="blog-video-settings-actions" style={{ marginBottom: 10 }}>
        <button type="button" disabled={Boolean(working)} onClick={() => fileRef.current?.click()}>
          {photo ? 'Replace portrait photo' : 'Upload portrait photo (9:16)'}
        </button>
        {photo ? (
          <button type="button" disabled={Boolean(working)} onClick={onRemovePhoto}>
            Remove
          </button>
        ) : null}
      </div>

      <div style={{ marginBottom: 10, paddingTop: 8, borderTop: '1px solid rgba(148,163,184,0.35)' }}>
        <small style={{ display: 'block', fontWeight: 700, marginBottom: 4 }}>
          Landscape Branding Photo (16:9 Long Videos — Optional)
        </small>
        {landscapePhoto ? (
          <div style={{ marginBottom: 6 }}>
            <div
              style={{
                width: '100%',
                height: 110,
                borderRadius: 10,
                background: '#0f172a',
                border: '1px solid rgba(253,230,138,0.45)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                overflow: 'hidden',
                padding: 4,
              }}
            >
              <img
                src={landscapePhoto.thumbnailUrl || landscapePhoto.url}
                alt={landscapePhoto.altText || 'Landscape Branding Photo'}
                style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain', width: 'auto', height: 'auto' }}
              />
            </div>
            <small style={{ display: 'block', marginTop: 4 }}>{landscapePhoto.altText || landscapePhoto.filename}</small>
          </div>
        ) : (
          <p className="blog-video-avatar-empty" style={{ marginBottom: 6 }}>
            No landscape photo saved. Long 16:9 outro will use your portrait photo with blurred background.
          </p>
        )}
        <input
          ref={landscapeFileRef}
          className="blog-video-avatar-input"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={onUploadLandscapePhoto}
          disabled={Boolean(working)}
          aria-label="Upload Landscape Branding Photo"
        />
        <div className="blog-video-settings-actions">
          <button type="button" disabled={Boolean(working)} onClick={() => landscapeFileRef.current?.click()}>
            {landscapePhoto ? 'Replace landscape photo' : 'Upload landscape photo (16:9)'}
          </button>
          {landscapePhoto ? (
            <button type="button" disabled={Boolean(working)} onClick={onRemoveLandscapePhoto}>
              Remove
            </button>
          ) : null}
        </div>
      </div>

      <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, fontWeight: 700, marginBottom: 6 }}>
        <input
          type="checkbox"
          checked={Boolean(draft.enabled)}
          onChange={(e) => updateField('enabled', e.target.checked)}
        />
        Enable Branding &amp; CTA for new videos
      </label>

      <div style={{ display: 'grid', gap: 4, marginBottom: 8, paddingLeft: 16 }}>
        <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12 }}>
          <input
            type="checkbox"
            checked={Boolean(draft.includeSpokenCta)}
            onChange={(e) => updateField('includeSpokenCta', e.target.checked)}
          />
          Spoken Kundali CTA in narration
        </label>
        <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12 }}>
          <input
            type="checkbox"
            checked={Boolean(draft.includeOnScreenCta)}
            onChange={(e) => updateField('includeOnScreenCta', e.target.checked)}
          />
          On-screen CTA card
        </label>
        <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12 }}>
          <input
            type="checkbox"
            checked={Boolean(draft.includeBrandedOutro)}
            onChange={(e) => updateField('includeBrandedOutro', e.target.checked)}
          />
          Full-screen branded outro
        </label>
      </div>

      <label style={{ display: 'block', fontSize: 12, marginBottom: 8 }}>
        Outro duration (seconds, 3–8)
        <input
          type="number"
          min={3}
          max={8}
          value={draft.outroDurationSeconds}
          onChange={(e) => updateField('outroDurationSeconds', e.target.value)}
          style={{ width: '100%', marginTop: 4 }}
        />
      </label>

      <label style={{ display: 'block', fontSize: 12, marginBottom: 8 }}>
        Default CTA Text (On-screen &amp; Outro)
        <textarea
          rows={3}
          maxLength={600}
          aria-label="Default CTA Text"
          value={draft.defaultCtaText}
          onChange={(e) => updateField('defaultCtaText', e.target.value)}
          style={{ width: '100%', marginTop: 4, fontSize: 12 }}
        />
      </label>

      <label style={{ display: 'block', fontSize: 12, marginBottom: 8 }}>
        Spoken CTA Text (Added once to narration)
        <textarea
          rows={3}
          maxLength={500}
          aria-label="Spoken CTA Text"
          value={draft.spokenCtaText}
          onChange={(e) => updateField('spokenCtaText', e.target.value)}
          style={{ width: '100%', marginTop: 4, fontSize: 12 }}
        />
      </label>

      <div className="blog-video-settings-actions" style={{ marginBottom: 8, flexWrap: 'wrap' }}>
        <button type="button" disabled={Boolean(working)} onClick={handleSave}>
          Save Branding &amp; CTA
        </button>
        <button type="button" disabled={Boolean(working)} onClick={syncFromProps}>
          Reset
        </button>
        <button type="button" onClick={() => setShowPreview((v) => !v)}>
          {showPreview ? 'Hide Outro Preview' : 'Preview Outro'}
        </button>
      </div>

      {showPreview ? (
        <div style={{ marginTop: 8 }}>
          <div style={{ display: 'flex', gap: 6, marginBottom: 6 }}>
            <button type="button" onClick={() => setPreviewAspect('9:16')} style={{ fontWeight: isShortPreview ? 700 : 400 }}>
              9:16 Short
            </button>
            <button type="button" onClick={() => setPreviewAspect('16:9')} style={{ fontWeight: !isShortPreview ? 700 : 400 }}>
              16:9 Long
            </button>
          </div>
          <div
            data-testid="branding-outro-preview"
            style={{
              position: 'relative',
              background: 'linear-gradient(135deg, #0b132b 0%, #1c2541 55%, #0f172a 100%)',
              border: '2px solid rgba(253,230,138,0.55)',
              borderRadius: 12,
              padding: 12,
              color: '#fff',
              display: 'flex',
              flexDirection: isShortPreview ? 'column' : 'row',
              alignItems: isShortPreview ? 'center' : 'center',
              justifyContent: isShortPreview ? 'flex-end' : 'center',
              gap: 10,
              textAlign: 'center',
              aspectRatio: isShortPreview ? '9 / 16' : '16 / 9',
              maxWidth: isShortPreview ? 220 : 320,
              margin: '0 auto',
              overflow: 'hidden',
            }}
          >
            {isShortPreview && photo ? (
              <img
                src={photo.thumbnailUrl || photo.url}
                alt="Short outro background preview"
                style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', zIndex: 0 }}
              />
            ) : null}
            {!isShortPreview && landscapePhoto ? (
              <img
                src={landscapePhoto.thumbnailUrl || landscapePhoto.url}
                alt="Long outro background preview"
                style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', zIndex: 0 }}
              />
            ) : null}
            {!isShortPreview && !landscapePhoto && photo ? (
              <img
                src={photo.thumbnailUrl || photo.url}
                alt="Long outro blurred background preview"
                style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', filter: 'blur(8px) brightness(0.5)', transform: 'scale(1.08)', zIndex: 0 }}
              />
            ) : null}
            {(isShortPreview && photo) || (!isShortPreview && landscapePhoto) ? (
              <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to bottom, rgba(8,14,32,0) 35%, rgba(8,14,32,0.85) 100%)', zIndex: 1 }} />
            ) : null}
            {!isShortPreview && !landscapePhoto && photo ? (
              <div
                style={{
                  position: 'relative',
                  zIndex: 2,
                  width: 90,
                  height: 120,
                  borderRadius: 10,
                  border: '2px solid rgba(253,230,138,0.75)',
                  background: '#0f172a',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: 3,
                  flexShrink: 0,
                }}
              >
                <img
                  src={photo.thumbnailUrl || photo.url}
                  alt="Outro portrait fallback preview"
                  style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }}
                />
              </div>
            ) : null}
            <div style={{ position: 'relative', zIndex: 2, display: 'flex', flexDirection: 'column', gap: 4, fontSize: 10 }}>
              <strong style={{ color: '#fde68a', letterSpacing: 1 }}>AHEADTERRA</strong>
              <strong style={{ fontSize: 11 }}>Personalized Kundali Consultation</strong>
              <span style={{ color: '#e2e8f0' }}>{String(draft.defaultCtaText || DEFAULT_UI_BRANDING_CTA_TEXT).slice(0, 140)}</span>
              <span style={{ color: '#fde68a', fontWeight: 700 }}>Call / WhatsApp: +91 9336254564</span>
              <span style={{ color: '#fde68a' }}>AheadTerra.com</span>
              <span style={{ color: '#93c5fd', fontWeight: 700 }}>{socialLine}</span>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  )
}
