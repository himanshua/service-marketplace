"use client"

import { useMemo, useState } from "react"
import { buildPageAiContext } from "../../lib/pageAiContext"
import { normalizePublicMediaUrl } from "../../lib/repeatableItemImage"

const OPERATIONS = [
  ['rewrite', 'Rewrite selected text'],
  ['improve', 'Improve grammar and clarity'],
  ['expand', 'Expand selected content'],
  ['shorten', 'Shorten selected content'],
  ['heading', 'Generate a heading'],
  ['paragraph', 'Generate a paragraph'],
  ['description', 'Generate a description'],
  ['button_label', 'Suggest a button label'],
  ['new_section', 'Add a new content section'],
  ['image', 'Suggest and choose a section image'],
  ['seo', 'Generate SEO metadata'],
]

export default function PageAiAssistant({
  identity,
  token,
  sectionKey,
  record,
  selected,
  media = [],
  onUploadImage,
  onAccept,
  onClose,
}) {
  const [operation, setOperation] = useState(selected
    ? (selected.kind === 'image' ? 'image' : selected.kind === 'link' ? 'button_label' : 'improve')
    : 'paragraph')
  const availableOperations = selected
    ? OPERATIONS
    : OPERATIONS.filter(([value]) => !['rewrite', 'improve', 'expand', 'shorten'].includes(value))
  const [instruction, setInstruction] = useState('')
  const [proposal, setProposal] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [selectedImage, setSelectedImage] = useState('')

  const pageContext = useMemo(() => buildPageAiContext(identity, record), [identity, record])
  const [language, setLanguage] = useState('auto')

  const generate = async () => {
    setBusy(true)
    setError('')
    try {
      const response = await fetch('/api/website-content/ai', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token()}`,
        },
        body: JSON.stringify({
          operation,
          siteKey: identity?.siteKey,
          pageKey: identity?.pageKey,
          sectionKey,
          selectedText: selected?.value || '',
          existingLabel: selected?.kind === 'link' ? selected?.value || '' : record?.ctaLabel || '',
          instruction,
          pageTitle: record?.title || '',
          sectionTitle: record?.title || selected?.label || '',
          sectionText: pageContext.sectionText,
          language,
          pagePurpose: pageContext.pagePurpose,
          seoContext: pageContext.seoContext,
          contentStructure: pageContext.contentStructure,
        }),
      })
      const payload = await response.json().catch(() => ({}))
      if (!response.ok || !payload?.ok || !payload.generated) {
        throw new Error(payload?.message || `AI generation failed (${response.status}).`)
      }
      setProposal(payload.generated)
    } catch (generationError) {
      setError(generationError?.message || 'Unable to generate an AI proposal.')
    } finally {
      setBusy(false)
    }
  }

  const accept = () => {
    if (!proposal) return
    if (operation === 'image' && !selectedImage) {
      setError('Select or upload an approved PublicMedia image before accepting an image proposal.')
      return
    }
    onAccept(operation, { ...proposal, selectedImage }, sectionKey, selected)
    onClose()
  }

  const upload = async (event) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file || !onUploadImage) return
    setBusy(true)
    setError('')
    try {
      const uploaded = await onUploadImage(file)
      if (!uploaded?.id) throw new Error('The upload did not return an approved PublicMedia image.')
      setSelectedImage(String(uploaded.id))
    } catch (uploadError) {
      setError(uploadError?.message || 'Unable to upload the approved image.')
    } finally {
      setBusy(false)
    }
  }

  const imageSuggestions = [
    ...(proposal?.imageSuggestions || []),
    ...((proposal?.section?.items || []).map((item) => item.imageSuggestion).filter(Boolean)),
    ...(proposal?.seo?.imageSuggestions || []),
  ]

  return (
    <div className="universal-page-ai-overlay" role="dialog" aria-modal="true" aria-label="AI Assistant for Edit on page">
      <section className="universal-page-ai-shell">
        <header>
          <div>
            <strong>AI Assistant</strong>
            <span>{identity?.siteKey} · {sectionKey} · {pageContext.language === 'hi' ? 'Hindi' : 'English'} · private proposal only</span>
          </div>
          <button type="button" onClick={onClose}>Close</button>
        </header>
        <div className="universal-page-ai-config">
          <label>Action
            <select value={operation} onChange={(event) => { setOperation(event.target.value); setProposal(null) }}>
              {availableOperations.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
          <label>Language
            <select value={language} onChange={(event) => setLanguage(event.target.value)}>
              <option value="auto">Match current page</option>
              <option value="en">English</option>
              <option value="hi">Hindi</option>
            </select>
          </label>
          {selected?.value ? <label>Selected content<textarea readOnly rows={4} value={selected.value} /></label> : null}
          <label>Direction for the AI
            <textarea
              rows={4}
              maxLength={1200}
              value={instruction}
              onChange={(event) => setInstruction(event.target.value)}
              placeholder="Optional: preserve a specific message, audience, or tone."
            />
          </label>
          <button type="button" className="universal-page-ai-generate" disabled={busy} onClick={generate}>
            {busy ? 'Generating…' : proposal ? 'Regenerate proposal' : 'Generate proposal'}
          </button>
          {error ? <div className="universal-cms-error" role="alert">{error}</div> : null}
        </div>
        <div className="universal-page-ai-proposal">
          {!proposal ? (
            <p>Generate a proposal to review it here. No page content is changed and nothing is published automatically.</p>
          ) : (
            <>
              <strong>Proposed change</strong>
              {proposal.text ? <p>{proposal.text}</p> : null}
              {proposal.section ? (
                <article>
                  <h3>{proposal.section.heading}</h3>
                  {proposal.section.subtitle ? <p>{proposal.section.subtitle}</p> : null}
                  {proposal.section.items?.length ? (
                    <div className="universal-page-ai-section-items">
                      {proposal.section.items.map((item) => (
                        <section key={`${item.title}-${item.description}`}>
                          <strong>{item.title}</strong>
                          <p>{item.description}</p>
                        </section>
                      ))}
                    </div>
                  ) : null}
                </article>
              ) : null}
              {proposal.seo?.metaTitle ? <dl><dt>SEO title</dt><dd>{proposal.seo.metaTitle}</dd><dt>SEO description</dt><dd>{proposal.seo.metaDescription}</dd><dt>Keywords</dt><dd>{proposal.seo.keywords}</dd></dl> : null}
              {imageSuggestions.length ? (
                <div className="universal-page-ai-images">
                  <strong>Image suggestions</strong>
                  <ul>{imageSuggestions.map((item) => <li key={item}>{item}</li>)}</ul>
                  <p>Review an approved PublicMedia asset below, or upload a new one. Nothing changes until you accept.</p>
                  <div className="universal-page-ai-media-grid">
                    {media.map((item) => {
                      const url = normalizePublicMediaUrl(item.url) || normalizePublicMediaUrl(item.sizes?.thumbnail?.url)
                      if (!url) return null
                      return (
                        <button
                          type="button"
                          key={item.id}
                          className={String(selectedImage) === String(item.id) ? 'selected' : ''}
                          onClick={() => setSelectedImage(String(item.id))}
                        >
                          <img src={url} alt={item.altText || item.filename || 'Approved PublicMedia'} />
                          <span>{item.filename || item.altText || item.id}</span>
                        </button>
                      )
                    })}
                  </div>
                  {onUploadImage ? <label className="universal-page-ai-upload">Upload approved PublicMedia image<input type="file" accept="image/jpeg,image/png,image/webp,image/avif" disabled={busy} onChange={upload} /></label> : null}
                  {selectedImage ? <span className="universal-page-ai-selected">Selected PublicMedia: {selectedImage}</span> : null}
                </div>
              ) : null}
              <div className="universal-page-ai-actions">
                <button type="button" onClick={() => setProposal(null)}>Reject</button>
                <button type="button" onClick={generate} disabled={busy}>Regenerate</button>
                <button type="button" className="universal-page-ai-accept" disabled={operation === 'image' && !selectedImage} onClick={accept}>Accept into private draft</button>
              </div>
            </>
          )}
        </div>
      </section>
    </div>
  )
}
