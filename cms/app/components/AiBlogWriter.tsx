'use client'

import React, { useMemo, useState } from 'react'
import { useAllFormFields, useForm } from '@payloadcms/ui'
import { mergeAiDraftIntoPostForm } from '../../lib/aiBlogForm.js'

const SITE_OPTIONS = [
  ['aheadterra', 'AheadTerra Main'],
  ['astro', 'Astrology'],
  ['travel', 'Travel'],
  ['dev', 'Development'],
  ['realty', 'Realty'],
  ['tax', 'Tax'],
  ['security', 'Security'],
  ['print', 'Print Store'],
]

function fieldValue(fields: Record<string, any>, path: string) {
  return fields?.[path]?.value
}

function relationshipId(value: any) {
  if (!value) return ''
  if (typeof value === 'string' || typeof value === 'number') return String(value)
  return String(value.id || value.value?.id || value.value || '')
}

export default function AiBlogWriter() {
  const [fields] = useAllFormFields()
  const { getData, reset, setModified } = useForm()
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [action, setAction] = useState('draft')
  const [siteKey, setSiteKey] = useState(String(fieldValue(fields, 'siteKey') || 'aheadterra'))
  const [topic, setTopic] = useState('')
  const [audience, setAudience] = useState('AheadTerra readers')
  const [tone, setTone] = useState('Clear, professional and practical')
  const [keywords, setKeywords] = useState('')
  const [category, setCategory] = useState('')
  const [language, setLanguage] = useState(String(fieldValue(fields, 'language') || 'en'))
  const [length, setLength] = useState('standard')
  const [result, setResult] = useState<any>(null)
  const [generationId, setGenerationId] = useState('')
  const [model, setModel] = useState('')
  const [replaceExisting, setReplaceExisting] = useState(false)
  const [applied, setApplied] = useState(false)

  const selectedImage = relationshipId(fieldValue(fields, 'featuredImage'))
  const selectedAuthorAvatar = relationshipId(fieldValue(fields, 'author.avatar'))
  const authorName = String(fieldValue(fields, 'author.displayName') || '')
  const authorBio = String(fieldValue(fields, 'author.bio') || '')

  const requestBody = useMemo(() => ({
    action,
    siteKey,
    topic,
    audience,
    tone,
    keywords: keywords.split(',').map((value) => value.trim()).filter(Boolean),
    category,
    language,
    length,
    featuredImage: selectedImage,
    authorName,
    authorBio,
    authorAvatar: selectedAuthorAvatar,
  }), [action, siteKey, topic, audience, tone, keywords, category, language, length, selectedImage, authorName, authorBio, selectedAuthorAvatar])

  async function run() {
    setBusy(true)
    setError('')
    try {
      const response = await fetch('/api/cms-auth/ai-blog', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...requestBody,
          saveAsDraft: false,
        }),
      })
      const payload = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(payload.message || `AI generation failed (${response.status}).`)
      setResult(payload.generated)
      setGenerationId(payload.generationId || '')
      setModel(payload.model || '')
      setApplied(false)
    } catch (requestError: any) {
      setError(requestError?.message || 'Unable to generate AI content.')
    } finally {
      setBusy(false)
    }
  }

  async function applyToCurrentForm() {
    if (!result?.draft) return
    setBusy(true)
    setError('')
    try {
      const next = mergeAiDraftIntoPostForm(getData(), result, {
        generationId,
        model,
        siteKey,
        replaceExisting,
        selectedImage,
      })
      await reset(next)
      setModified(true)
      setApplied(true)
    } catch (applyError: any) {
      setError(applyError?.message || 'Unable to populate the current Payload form.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div style={{ margin: '8px 0 16px' }}>
      <button
        type="button"
        onClick={() => setOpen(true)}
        style={{ border: '1px solid #0891b2', borderRadius: 8, background: '#ecfeff', color: '#155e75', cursor: 'pointer', fontWeight: 700, padding: '9px 13px' }}
      >
        Open AI Blog Writer
      </button>

      {open ? (
        <div role="dialog" aria-modal="true" aria-label="AI Blog Writer" style={{ position: 'fixed', inset: 0, zIndex: 9999, display: 'grid', placeItems: 'center', padding: 16, background: 'rgba(15,23,42,.72)' }}>
          <style>{`
            .ai-blog-grid { display: grid; grid-template-columns: minmax(260px, 360px) minmax(0, 1fr); }
            .ai-blog-config { border-right: 1px solid #e2e8f0; }
            .ai-blog-writer input, .ai-blog-writer textarea, .ai-blog-writer select {
              min-height: 38px; width: 100%; border: 1px solid #cbd5e1; border-radius: 7px; background: #fff; padding: 8px 10px;
            }
            @media (max-width: 760px) {
              .ai-blog-grid { grid-template-columns: 1fr; }
              .ai-blog-config { border-right: 0; border-bottom: 1px solid #e2e8f0; }
            }
          `}</style>
          <section className="ai-blog-writer" style={{ width: 'min(1080px, 100%)', maxHeight: 'calc(100vh - 32px)', overflow: 'auto', borderRadius: 14, background: '#fff', boxShadow: '0 24px 70px rgba(0,0,0,.3)' }}>
            <header style={{ position: 'sticky', top: 0, zIndex: 2, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, borderBottom: '1px solid #e2e8f0', background: '#fff', padding: '14px 18px' }}>
              <div>
                <strong style={{ color: '#0f172a' }}>AI Blog Writer</strong>
                <div style={{ color: '#64748b', fontSize: 12 }}>AI output remains a private, editable draft and requires administrator approval before publication.</div>
              </div>
              <button type="button" onClick={() => setOpen(false)} style={{ border: '1px solid #cbd5e1', borderRadius: 7, background: '#fff', padding: '7px 11px' }}>Close</button>
            </header>

            <div className="ai-blog-grid" style={{ gap: 0 }}>
              <div className="ai-blog-config" style={{ display: 'grid', alignContent: 'start', gap: 12, padding: 18 }}>
                <label style={{ display: 'grid', gap: 5, fontSize: 13, fontWeight: 700 }}>Generate
                  <select value={action} onChange={(event) => setAction(event.target.value)}>
                    <option value="ideas">Topic ideas and titles</option>
                    <option value="outline">Detailed outline</option>
                    <option value="draft">Complete article draft</option>
                  </select>
                </label>
                <label style={{ display: 'grid', gap: 5, fontSize: 13, fontWeight: 700 }}>Property
                  <select value={siteKey} onChange={(event) => setSiteKey(event.target.value)}>
                    {SITE_OPTIONS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                  </select>
                </label>
                <label style={{ display: 'grid', gap: 5, fontSize: 13, fontWeight: 700 }}>Topic or brief
                  <textarea required rows={4} value={topic} onChange={(event) => setTopic(event.target.value)} placeholder="What should the article help readers understand?" />
                </label>
                <label style={{ display: 'grid', gap: 5, fontSize: 13, fontWeight: 700 }}>Audience
                  <input value={audience} onChange={(event) => setAudience(event.target.value)} />
                </label>
                <label style={{ display: 'grid', gap: 5, fontSize: 13, fontWeight: 700 }}>Tone
                  <input value={tone} onChange={(event) => setTone(event.target.value)} />
                </label>
                <label style={{ display: 'grid', gap: 5, fontSize: 13, fontWeight: 700 }}>Preferred category
                  <input value={category} onChange={(event) => setCategory(event.target.value)} />
                </label>
                <label style={{ display: 'grid', gap: 5, fontSize: 13, fontWeight: 700 }}>Keywords
                  <input value={keywords} onChange={(event) => setKeywords(event.target.value)} placeholder="Comma-separated" />
                </label>
                <label style={{ display: 'grid', gap: 5, fontSize: 13, fontWeight: 700 }}>Article length
                  <select value={length} onChange={(event) => setLength(event.target.value)}>
                    <option value="short">Short</option>
                    <option value="standard">Standard</option>
                    <option value="long">Long</option>
                  </select>
                </label>
                <label style={{ display: 'grid', gap: 5, fontSize: 13, fontWeight: 700 }}>Article language
                  <select value={language} onChange={(event) => setLanguage(event.target.value)}>
                    <option value="en">English</option>
                    <option value="hi">Hindi</option>
                  </select>
                </label>
                {error ? <div role="alert" style={{ borderRadius: 8, background: '#fef2f2', color: '#b91c1c', padding: 10 }}>{error}</div> : null}
                <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 12, fontWeight: 600 }}>
                  <input type="checkbox" checked={replaceExisting} onChange={(event) => setReplaceExisting(event.target.checked)} style={{ minHeight: 0, width: 'auto' }} />
                  Replace existing generated-target fields after review
                </label>
                <button type="button" disabled={busy || !topic.trim()} onClick={run} style={{ border: 0, borderRadius: 8, background: '#0e7490', color: '#fff', cursor: busy ? 'wait' : 'pointer', fontWeight: 750, padding: '10px 14px' }}>
                  {busy ? 'Generating…' : 'Generate'}
                </button>
                <button type="button" disabled={busy || action !== 'draft' || !result?.draft} onClick={applyToCurrentForm} style={{ border: '1px solid #0e7490', borderRadius: 8, background: '#fff', color: '#0e7490', fontWeight: 750, padding: '10px 14px' }}>
                  Apply to current Payload form
                </button>
                {selectedImage ? (
                  <div style={{ borderRadius: 8, background: '#ecfeff', color: '#155e75', padding: 10, fontSize: 12 }}>
                    Approved PublicMedia relationship selected: {selectedImage}. It will remain unchanged and can also populate the Open Graph image when empty.
                  </div>
                ) : (
                  <button type="button" onClick={() => setOpen(false)} style={{ border: '1px solid #cbd5e1', borderRadius: 8, background: '#fff', padding: 9 }}>
                    Close to select or upload approved PublicMedia
                  </button>
                )}
                {applied ? <div role="status" style={{ borderRadius: 8, background: '#dcfce7', color: '#166534', padding: 10 }}>Generated content populated the active form. Review it, then use Payload’s native Save or Publish controls.</div> : null}
                <div style={{ color: '#64748b', fontSize: 12 }}>Apply leaves you in the Posts editor. Empty fields are populated by default; existing fields are preserved unless replacement is explicitly enabled. A featured PublicMedia image is still required by Payload before saving.</div>
              </div>

              <div style={{ minWidth: 0, padding: 18, color: '#172033' }}>
                {!result ? (
                  <div style={{ display: 'grid', minHeight: 360, placeItems: 'center', textAlign: 'center', color: '#64748b' }}>
                    <p>Generate topic ideas, an outline or a complete editable draft. No AI content is published automatically.</p>
                  </div>
                ) : (
                  <>
                    {result.titleOptions?.length ? <section><h3>Title options</h3><ol>{result.titleOptions.map((item: string) => <li key={item}>{item}</li>)}</ol></section> : null}
                    {result.topicIdeas?.length ? <section><h3>Topic ideas</h3><ul>{result.topicIdeas.map((item: string) => <li key={item}>{item}</li>)}</ul></section> : null}
                    {result.outline?.length ? <section><h3>Outline</h3><ol>{result.outline.map((item: string) => <li key={item}>{item}</li>)}</ol></section> : null}
                    {result.draft ? (
                      <section>
                        <h3>{result.draft.title}</h3>
                        <p>{result.draft.excerpt}</p>
                        {result.draft.sections.map((section: any, index: number) => (
                          <div key={`${section.heading}-${index}`}>
                            <h4>{section.heading}</h4>
                            {(section.paragraphs || []).map((paragraph: string) => <p key={paragraph}>{paragraph}</p>)}
                            {section.bullets?.length ? <ul>{section.bullets.map((item: string) => <li key={item}>{item}</li>)}</ul> : null}
                            {section.quote ? <blockquote>{section.quote}</blockquote> : null}
                          </div>
                        ))}
                        <h4>SEO suggestions</h4>
                        <p><strong>Title:</strong> {result.draft.seo?.metaTitle}</p>
                        <p><strong>Description:</strong> {result.draft.seo?.metaDescription}</p>
                        <p><strong>Keywords:</strong> {result.draft.seo?.keywords}</p>
                        {result.draft.seo?.imageSuggestions?.length ? (
                          <>
                            <h4>Image suggestions</h4>
                            <ul>{result.draft.seo.imageSuggestions.map((item: string) => <li key={item}>{item}</li>)}</ul>
                          </>
                        ) : null}
                        <p style={{ color: '#166534', fontWeight: 700 }}>Review this proposal, then use “Apply to current Payload form”. Native Payload Save and Publish controls remain authoritative.</p>
                      </section>
                    ) : null}
                  </>
                )}
              </div>
            </div>
          </section>
        </div>
      ) : null}
    </div>
  )
}
