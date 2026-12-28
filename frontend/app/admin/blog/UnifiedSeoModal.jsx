'use client'

import { useEffect, useMemo, useState } from 'react'
import { getBrowserAheadTerraJwt } from '../../../lib/cmsEndpoints'

const MAX_TAGS = 20
const MAX_TAGS_TOTAL_CHARS = 500
const MAX_DESCRIPTION_CHARS = 5000

function normalizeClientTags(items) {
  const seen = new Set()
  const out = []
  let totalChars = 0
  for (const raw of items) {
    const tag = String(raw || '').replace(/\s+/g, ' ').trim().slice(0, 60)
    if (!tag) continue
    const key = tag.toLowerCase()
    if (seen.has(key)) continue
    const addedLen = tag.length + (out.length > 0 ? 1 : 0)
    if (totalChars + addedLen > MAX_TAGS_TOTAL_CHARS) break
    seen.add(key)
    out.push(tag)
    totalChars += addedLen
    if (out.length >= MAX_TAGS) break
  }
  return out
}

export default function UnifiedSeoModal({ post, job = null, onClose, onSaved }) {
  const [loading, setLoading] = useState(true)
  const [working, setWorking] = useState('')
  const [error, setError] = useState('')
  const [status, setStatus] = useState('')
  const [tags, setTags] = useState([])
  const [newTag, setNewTag] = useState('')
  const [youtubeDescription, setYoutubeDescription] = useState('')
  const [googleMetaDescription, setGoogleMetaDescription] = useState('')
  const [includeShortsKeywords, setIncludeShortsKeywords] = useState(true)

  const totalTagChars = useMemo(() => tags.join(',').length, [tags])

  const callApi = async (body) => {
    const token = getBrowserAheadTerraJwt()
    const response = await fetch('/api/admin/blog/videos', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(body),
      cache: 'no-store',
    })
    const payload = await response.json().catch(() => ({}))
    if (!response.ok || !payload?.ok) {
      throw new Error(payload?.message || payload?.reason || 'SEO metadata request failed.')
    }
    return payload
  }

  useEffect(() => {
    if (!post?.id) return
    let cancelled = false
    setLoading(true)
    setError('')
    callApi({
      action: 'get-seo-metadata',
      postId: post.id,
      ...(job?.id ? { jobId: job.id } : {}),
      videoFormat: job?.videoFormat || 'short',
    }).then((payload) => {
      if (cancelled) return
      const meta = payload.seoMetadata || {}
      setTags(Array.isArray(meta.tags) ? meta.tags : [])
      setYoutubeDescription(String(meta.youtubeDescription || ''))
      setGoogleMetaDescription(String(meta.googleMetaDescription || ''))
    }).catch((err) => {
      if (!cancelled) setError(err?.message || 'Could not load SEO metadata.')
    }).finally(() => {
      if (!cancelled) setLoading(false)
    })
    return () => { cancelled = true }
  }, [post?.id, job?.id, job?.videoFormat]) // eslint-disable-line react-hooks/exhaustive-deps

  const addTag = () => {
    const parts = newTag.split(',').map((item) => item.trim()).filter(Boolean)
    if (!parts.length) return
    const next = normalizeClientTags([...tags, ...parts])
    setTags(next)
    setNewTag('')
    setStatus('')
  }

  const removeTag = (target) => {
    setTags((prev) => prev.filter((item) => item !== target))
    setStatus('')
  }

  const handleGenerate = async () => {
    if (!post?.id || working) return
    setWorking('generate')
    setError('')
    setStatus('')
    try {
      const payload = await callApi({
        action: 'generate-seo-metadata',
        postId: post.id,
        existingTags: tags,
        includeShortsKeywords,
      })
      setTags(normalizeClientTags(payload.tags || []))
      setYoutubeDescription(String(payload.youtubeDescription || '').slice(0, MAX_DESCRIPTION_CHARS))
      setStatus('Generated draft tags and YouTube description. Review and click Save Approved Metadata to store them on the Blog Post.')
    } catch (err) {
      setError(err?.message || 'Could not generate SEO metadata.')
    } finally {
      setWorking('')
    }
  }

  const handleSave = async () => {
    if (!post?.id || working) return
    setWorking('save')
    setError('')
    setStatus('')
    try {
      const payload = await callApi({
        action: 'save-seo-metadata',
        postId: post.id,
        ...(job?.id ? { jobId: job.id } : {}),
        videoFormat: job?.videoFormat || 'short',
        tags,
        youtubeDescription: youtubeDescription.slice(0, MAX_DESCRIPTION_CHARS),
      })
      const meta = payload.seoMetadata || {}
      setTags(Array.isArray(meta.tags) ? meta.tags : [])
      setYoutubeDescription(String(meta.youtubeDescription || ''))
      setStatus('Approved tags and YouTube description saved to this Blog Post.')
      if (typeof onSaved === 'function') onSaved(meta)
    } catch (err) {
      setError(err?.message || 'Could not save SEO metadata.')
    } finally {
      setWorking('')
    }
  }

  return (
    <div className="unified-seo-overlay" role="dialog" aria-modal="true" aria-labelledby="unified-seo-title">
      <section className="unified-seo-card">
        <header>
          <div>
            <strong id="unified-seo-title">Unified SEO (Blog + YouTube + Shorts)</strong>
            <span>{post?.title || 'Blog Post'}</span>
          </div>
          <button type="button" disabled={Boolean(working)} onClick={onClose}>Close</button>
        </header>
        {loading ? (
          <p>Loading SEO metadata…</p>
        ) : (
          <div className="unified-seo-body">
            <p className="unified-seo-note">
              Approved tags and YouTube description are saved on this Blog Post and used automatically for both normal YouTube videos and YouTube Shorts. Existing Google SEO fields stay separate and untouched.
            </p>
            {googleMetaDescription ? (
              <div className="unified-seo-readonly">
                <small>Existing Google SEO meta description (unchanged):</small>
                <span>{googleMetaDescription}</span>
              </div>
            ) : null}
            <div className="unified-seo-controls">
              <label className="unified-seo-check">
                <input
                  type="checkbox"
                  checked={includeShortsKeywords}
                  onChange={(event) => setIncludeShortsKeywords(event.target.checked)}
                />
                Include relevant Shorts keywords when appropriate
              </label>
              <button type="button" disabled={Boolean(working)} onClick={handleGenerate}>
                {working === 'generate' ? 'Generating…' : (tags.length || youtubeDescription ? 'Regenerate Tags & Description' : 'Generate Tags & Description')}
              </button>
            </div>
            <div className="unified-seo-section">
              <div className="unified-seo-label-row">
                <strong>Approved Tags ({tags.length}/{MAX_TAGS})</strong>
                <small className={totalTagChars > MAX_TAGS_TOTAL_CHARS ? 'unified-seo-over' : ''}>
                  {totalTagChars}/{MAX_TAGS_TOTAL_CHARS} chars (YouTube limit)
                </small>
              </div>
              <div className="unified-seo-tags" aria-label="Approved SEO tags">
                {tags.length ? tags.map((tag) => (
                  <span key={tag} className="unified-seo-tag">
                    {tag}
                    <button type="button" aria-label={`Remove tag ${tag}`} onClick={() => removeTag(tag)}>×</button>
                  </span>
                )) : <small>No tags yet. Generate automatically or add manually below.</small>}
              </div>
              <div className="unified-seo-add-tag">
                <input
                  type="text"
                  value={newTag}
                  aria-label="Add SEO tag"
                  placeholder="Add tag(s), comma-separated"
                  onChange={(event) => setNewTag(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') {
                      event.preventDefault()
                      addTag()
                    }
                  }}
                />
                <button type="button" disabled={!newTag.trim()} onClick={addTag}>Add Tag</button>
              </div>
            </div>
            <div className="unified-seo-section">
              <div className="unified-seo-label-row">
                <label htmlFor="unified-youtube-description"><strong>Approved YouTube &amp; Shorts Description</strong></label>
                <small className={youtubeDescription.length > MAX_DESCRIPTION_CHARS ? 'unified-seo-over' : ''}>
                  {youtubeDescription.length}/{MAX_DESCRIPTION_CHARS} chars
                </small>
              </div>
              <textarea
                id="unified-youtube-description"
                rows={8}
                maxLength={MAX_DESCRIPTION_CHARS}
                aria-label="Approved YouTube description"
                value={youtubeDescription}
                onChange={(event) => setYoutubeDescription(event.target.value)}
                placeholder="Write or generate the approved description with relevant links and hashtags…"
              />
              <small>For YouTube Shorts, <code>#Shorts</code> is preserved automatically within the 5,000-character limit on upload.</small>
            </div>
            {status ? <p className="unified-seo-success" role="status">{status}</p> : null}
            {error ? <p className="unified-seo-error" role="alert">{error}</p> : null}
            <footer>
              <button type="button" className="unified-seo-save" disabled={Boolean(working)} onClick={handleSave}>
                {working === 'save' ? 'Saving…' : 'Save Approved Metadata'}
              </button>
              <button type="button" disabled={Boolean(working)} onClick={onClose}>Cancel</button>
            </footer>
          </div>
        )}
      </section>
      <style jsx>{`
        .unified-seo-overlay{position:fixed;inset:0;z-index:10120;display:grid;place-items:center;padding:16px;background:rgba(15,23,42,.72)}
        .unified-seo-card{width:min(680px,100%);max-height:92vh;overflow:auto;border-radius:14px;background:#fff;color:#0f172a;padding:18px;box-shadow:0 24px 70px rgba(0,0,0,.35);display:grid;gap:12px}
        .unified-seo-card header{display:flex;justify-content:space-between;align-items:flex-start;gap:12px;border-bottom:1px solid #dbe3ee;padding-bottom:10px}
        .unified-seo-card header strong,.unified-seo-card header span{display:block}
        .unified-seo-card header span{font-size:12px;color:#475569;margin-top:2px}
        .unified-seo-body{display:grid;gap:12px}
        .unified-seo-note{margin:0;font-size:12px;color:#334155;background:#f0f9ff;border:1px solid #bae6fd;border-radius:8px;padding:8px 10px}
        .unified-seo-readonly{display:grid;gap:2px;font-size:12px;color:#475569;background:#f8fafc;border:1px solid #cbd5e1;border-radius:8px;padding:8px 10px}
        .unified-seo-controls{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px}
        .unified-seo-check{display:flex;align-items:center;gap:6px;font-size:12px;font-weight:600}
        .unified-seo-section{display:grid;gap:6px}
        .unified-seo-label-row{display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:13px}
        .unified-seo-tags{display:flex;flex-wrap:wrap;gap:6px;min-height:32px;padding:8px;border:1px solid #cbd5e1;border-radius:8px;background:#f8fafc}
        .unified-seo-tag{display:inline-flex;align-items:center;gap:5px;padding:3px 8px;border-radius:999px;background:#e0f2fe;color:#0c4a6e;font-size:12px;font-weight:600}
        .unified-seo-tag button{border:0;background:transparent;color:#0c4a6e;cursor:pointer;padding:0 2px;font-size:14px;line-height:1}
        .unified-seo-add-tag{display:flex;gap:8px}
        .unified-seo-add-tag input,.unified-seo-body textarea{box-sizing:border-box;width:100%;border:1px solid #64748b;border-radius:8px;padding:8px;background:#fff;color:#0f172a;font:inherit}
        .unified-seo-add-tag input{flex:1}
        .unified-seo-over{color:#b91c1c;font-weight:700}
        .unified-seo-success{margin:0;color:#166534;font-weight:700;font-size:13px}
        .unified-seo-error{margin:0;color:#991b1b;font-weight:700;font-size:13px}
        .unified-seo-card footer{display:flex;gap:8px;border-top:1px solid #dbe3ee;padding-top:10px}
        .unified-seo-card button{border:1px solid #64748b;border-radius:8px;background:#fff;color:#0f172a;padding:8px 12px;cursor:pointer}
        .unified-seo-save{border-color:#0369a1!important;background:#0369a1!important;color:#fff!important;font-weight:700}
      `}</style>
    </div>
  )
}
