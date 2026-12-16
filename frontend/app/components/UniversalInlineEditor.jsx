"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { emptyEditingRecord, getPageSectionDefinitions, resolveEditingIdentity } from "../../lib/pageEditingRegistry"

function clone(value) { return JSON.parse(JSON.stringify(value)) }

export default function UniversalInlineEditor() {
  const [authorized, setAuthorized] = useState(false)
  const [identity, setIdentity] = useState(null)
  const [sections, setSections] = useState([])
  const [activeKey, setActiveKey] = useState("")
  const [records, setRecords] = useState({})
  const [history, setHistory] = useState([])
  const [historyIndex, setHistoryIndex] = useState(-1)
  const [media, setMedia] = useState([])
  const [editing, setEditing] = useState(false)
  const [message, setMessage] = useState("")
  const [error, setError] = useState("")
  const [previewWidth, setPreviewWidth] = useState("desktop")
  const [revisions, setRevisions] = useState([])
  const [uploading, setUploading] = useState(false)
  const [dirty, setDirty] = useState(false)
  const [previewOpen, setPreviewOpen] = useState(false)
  const previewIframeRef = useRef(null)
  const initialSnapshot = useRef("")

  const token = () => typeof window !== "undefined" ? window.localStorage.getItem("token") || "" : ""

  useEffect(() => {
    if (typeof window === "undefined") return
    const resolved = resolveEditingIdentity(window.location.hostname, window.location.pathname)
    setIdentity(resolved)
    const pageSections = getPageSectionDefinitions(resolved)
    setSections(pageSections)
    setActiveKey(pageSections[0]?.[0] || "hero")

    const check = async () => {
      const currentToken = token()
      if (!currentToken) return
      const response = await fetch("/api/website-content/session", { headers: { Authorization: `Bearer ${currentToken}` }, cache: "no-store" }).catch(() => null)
      if (response?.ok) {
        const payload = await response.json().catch(() => null)
        setAuthorized(payload?.ok === true)
      }
    }
    check()
  }, [])

  useEffect(() => {
    if (!editing) return
    const warning = (event) => {
      if (!dirty) return
      event.preventDefault()
      event.returnValue = ""
    }
    window.addEventListener("beforeunload", warning)
    return () => window.removeEventListener("beforeunload", warning)
  }, [editing, dirty])

  const activeRecord = useMemo(() => {
    if (!identity || !activeKey) return null
    return records[activeKey] || emptyEditingRecord({ siteKey: identity.siteKey, pageKey: identity.pageKey, sectionKey: activeKey })
  }, [records, identity, activeKey])

  const pushHistory = (nextRecords) => {
    const snapshot = JSON.stringify(nextRecords)
    if (snapshot === history[historyIndex]) return
    const nextHistory = history.slice(0, historyIndex + 1)
    nextHistory.push(snapshot)
    setHistory(nextHistory)
    setHistoryIndex(nextHistory.length - 1)
  }

  const updateActive = (patch, withHistory = true) => {
    if (!activeRecord) return
    const nextRecords = { ...records, [activeKey]: { ...activeRecord, ...patch } }
    setRecords(nextRecords)
    setDirty(JSON.stringify(nextRecords) !== initialSnapshot.current)
    if (withHistory) pushHistory(nextRecords)
  }

  const undo = () => {
    if (historyIndex <= 0) return
    const nextIndex = historyIndex - 1
    setHistoryIndex(nextIndex)
    setRecords(JSON.parse(history[nextIndex]))
  }

  const redo = () => {
    if (historyIndex >= history.length - 1) return
    const nextIndex = historyIndex + 1
    setHistoryIndex(nextIndex)
    setRecords(JSON.parse(history[nextIndex]))
  }

  const openEditor = async () => {
    if (!identity) return
    setEditing(true)
    setMessage(""); setError("")
    const currentToken = token()
    const query = `?where[siteKey][in]=${encodeURIComponent(identity.siteKey)}&where[pageKey][equals]=${encodeURIComponent(identity.pageKey)}&limit=100`

    const [contentResponse, mediaResponse] = await Promise.all([
      fetch(`/api/website-content${query}`, { headers: { Authorization: `Bearer ${currentToken}` }, cache: "no-store" }).catch(() => null),
      fetch("/api/website-content/media", { headers: { Authorization: `Bearer ${currentToken}` }, cache: "no-store" }).catch(() => null),
    ])

    const next = {}
    for (const [sectionKey] of sections) next[sectionKey] = emptyEditingRecord({ siteKey: identity.siteKey, pageKey: identity.pageKey, sectionKey })

    if (contentResponse?.ok) {
      const payload = await contentResponse.json().catch(() => null)
      for (const record of payload?.docs || []) {
        if (record.pageKey === identity.pageKey && record.sectionKey) next[record.sectionKey] = { ...emptyEditingRecord({ siteKey: identity.siteKey, pageKey: identity.pageKey, sectionKey: record.sectionKey }), ...record }
      }
    } else {
      setError("Could not load CMS records.")
    }

    if (mediaResponse?.ok) {
      const payload = await mediaResponse.json().catch(() => null)
      setMedia(payload?.docs || [])
    }

    setRecords(next)
    initialSnapshot.current = JSON.stringify(next)
    setHistory([JSON.stringify(next)])
    setHistoryIndex(0)
    setDirty(false)

    const activeRecordId = next[activeKey]?.id
    if (activeRecordId) loadRevisions(activeRecordId)
  }

  const loadRevisions = async (documentId) => {
    const response = await fetch(`/api/website-content/revisions?documentId=${encodeURIComponent(documentId)}`, { headers: { Authorization: `Bearer ${token()}` }, cache: "no-store" }).catch(() => null)
    if (response?.ok) setRevisions((await response.json().catch(() => null))?.docs || [])
  }

  const save = async (status) => {
    if (!activeRecord) return
    setMessage(""); setError("")
    const body = clone(activeRecord)
    body.status = status
    if (status === "published") body.publishedAt = new Date().toISOString()

    const id = body.id
    const response = await fetch(`/api/website-content${id ? `?id=${encodeURIComponent(id)}` : ""}`, {
      method: id ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token()}`, "If-Match": id ? String(body.updatedAt || body.contentVersion || "") : "" },
      body: JSON.stringify({ ...body, _baseUpdatedAt: body.updatedAt }),
    }).catch(() => null)

    if (!response?.ok) {
      const payload = await response?.json().catch(() => null)
      setError(payload?.error || "Unable to save.")
      return
    }

    const payload = await response.json().catch(() => null)
    const saved = payload?.doc || payload
    const savedRecord = { ...body, ...saved }
    const nextRecords = { ...records, [activeKey]: savedRecord }
    setRecords(nextRecords)
    initialSnapshot.current = JSON.stringify(nextRecords)
    setDirty(false)

    if (savedRecord.id) {
      await fetch("/api/website-content/revisions", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token()}` },
        body: JSON.stringify({ documentId: savedRecord.id, version: savedRecord.contentVersion || 1, status, snapshot: savedRecord, action: status === "published" ? "publish" : "update", details: { pathname: identity?.pathname } }),
      }).catch(() => null)
      loadRevisions(savedRecord.id)
    }

    setMessage(status === "draft" ? "Draft saved." : "Published successfully.")
  }

  const uploadMedia = async (event) => {
    const file = event.target.files?.[0]
    if (!file) return
    setUploading(true); setError("")
    const form = new FormData()
    form.append("file", file)
    form.append("altText", file.name)
    form.append("siteKey", identity?.siteKey || "aheadterra")
    const response = await fetch("/api/website-content/media", { method: "POST", headers: { Authorization: `Bearer ${token()}` }, body: form }).catch(() => null)
    setUploading(false)
    if (!response?.ok) {
      const payload = await response?.json().catch(() => null)
      setError(payload?.error || "Upload failed.")
      return
    }
    const payload = await response.json().catch(() => null)
    const doc = payload?.doc || payload
    if (doc?.id) {
      setMedia((current) => [doc, ...current])
      updateActive({ image: doc.id, imageAltOverride: activeRecord.imageAltOverride || doc.altText || doc.filename || "" })
      setMessage("Image selected.")
    }
  }

  const closeEditor = () => {
    if (dirty && !window.confirm("Discard unsaved changes and close the editor?")) return
    setPreviewOpen(false)
    setEditing(false)
  }

  const openDraftPreview = () => {
    setPreviewOpen(true)
  }

  useEffect(() => {
    if (!previewOpen || !previewIframeRef.current || !activeRecord) return

    const sendDraftPreview = () => {
      previewIframeRef.current?.contentWindow?.postMessage({
        type: "aheadterra-cms-preview",
        record: { ...activeRecord, status: "draft" },
      }, window.location.origin)
    }

    const timers = [100, 400, 900, 1500].map((delay) => window.setTimeout(sendDraftPreview, delay))
    return () => timers.forEach((timer) => window.clearTimeout(timer))
  }, [previewOpen, activeRecord])

  const restoreRevision = async (revision) => {
    if (!activeRecord?.id) return
    const restored = { ...clone(revision.snapshot), id: activeRecord.id, status: "draft", contentVersion: activeRecord.contentVersion }
    setRecords((current) => ({ ...current, [activeKey]: restored }))
    setDirty(true)
    setMessage("Revision loaded. Save Draft or Publish to apply it.")
  }

  const moveItem = (index, direction) => {
    const items = [...(activeRecord?.items || [])]
    const nextIndex = index + direction
    if (nextIndex < 0 || nextIndex >= items.length) return
    const [item] = items.splice(index, 1)
    items.splice(nextIndex, 0, item)
    updateActive({ items: items.map((entry, itemIndex) => ({ ...entry, sortOrder: itemIndex })) })
  }

  if (!authorized) return null

  const previewWidthClass = previewWidth === "mobile" ? "preview-mobile" : previewWidth === "tablet" ? "preview-tablet" : "preview-desktop"

  return (
    <>
      {!editing ? (
        <button type="button" className="universal-cms-edit" onClick={openEditor}>Edit Page</button>
      ) : (
        <aside className="universal-cms-panel" aria-label="Universal AheadTerra page editor">
          <div className="universal-cms-head">
            <div><strong>Edit {identity?.siteKey || "AheadTerra"}</strong><span>{identity?.pathname || "/"} · {identity?.pageKey}</span></div>
            <div className="universal-cms-history">
              <button type="button" className="universal-cms-preview-button" onClick={openDraftPreview}>Preview</button>
              <button type="button" onClick={undo} disabled={historyIndex <= 0}>Undo</button>
              <button type="button" onClick={redo} disabled={historyIndex >= history.length - 1}>Redo</button>
              <button type="button" className="universal-cms-close" onClick={closeEditor} aria-label="Close editor">Close (X)</button>
            </div>
          </div>

          <div className="universal-cms-tabs">
            {sections.map(([key, label]) => <button type="button" key={key} className={activeKey === key ? "active" : ""} onClick={() => { setActiveKey(key); setMessage(""); setError(""); if (records[key]?.id) loadRevisions(records[key].id) }}>{label}</button>)}
          </div>

          {message ? <div className="universal-cms-success">{message}</div> : null}
          {error ? <div className="universal-cms-error">{error}</div> : null}

          {activeRecord ? (
            <>
              <label>Title<input value={activeRecord.title || ""} onChange={(event) => updateActive({ title: event.target.value })} /></label>
              <label>Subtitle<textarea rows={4} value={activeRecord.subtitle || ""} onChange={(event) => updateActive({ subtitle: event.target.value })} /></label>
              <div className="universal-cms-grid">
                <label>CTA label<input value={activeRecord.ctaLabel || ""} onChange={(event) => updateActive({ ctaLabel: event.target.value })} /></label>
                <label>CTA href<input value={activeRecord.ctaHref || ""} onChange={(event) => updateActive({ ctaHref: event.target.value })} /></label>
              </div>
              <label className="universal-cms-check"><input type="checkbox" checked={Boolean(activeRecord.ctaExternal)} onChange={(event) => updateActive({ ctaExternal: event.target.checked })} /> Open CTA externally</label>

              {activeKey === "seo" ? (
                <div className="universal-cms-seo">
                  <label>SEO title<input value={activeRecord.seoTitle || ""} onChange={(event) => updateActive({ seoTitle: event.target.value })} /></label>
                  <label>SEO description<textarea rows={3} value={activeRecord.seoDescription || ""} onChange={(event) => updateActive({ seoDescription: event.target.value })} /></label>
                  <label>Canonical URL<input value={activeRecord.canonicalUrl || ""} onChange={(event) => updateActive({ canonicalUrl: event.target.value })} /></label>
                  <label>Scheduled publication<input type="datetime-local" value={activeRecord.scheduledAt ? String(activeRecord.scheduledAt).slice(0, 16) : ""} onChange={(event) => updateActive({ scheduledAt: event.target.value ? new Date(event.target.value).toISOString() : null })} /></label>
                </div>
              ) : null}

              <div className="universal-cms-media">
                <strong>Shared Public Media Library</strong>
                <div className="universal-cms-media-grid">
                  {media.map((item) => (
                    <button type="button" key={item.id} className={String(activeRecord.image?.id || activeRecord.image) === String(item.id) ? "selected" : ""} onClick={() => updateActive({ image: item.id, imageAltOverride: activeRecord.imageAltOverride || item.altText || item.filename || "" })}>
                      <img src={item.url} alt={item.altText || item.filename || "Media"} /><span>{item.filename || item.altText || "Image"}</span>
                    </button>
                  ))}
                </div>
                <label>{uploading ? "Uploading..." : "Upload or replace public image"}<input type="file" accept="image/jpeg,image/png,image/webp,image/avif" disabled={uploading} onChange={uploadMedia} /></label>
              </div>

              <label>Image alt override<input value={activeRecord.imageAltOverride || ""} onChange={(event) => updateActive({ imageAltOverride: event.target.value })} /></label>

              <div className="universal-cms-repeatable">
                <strong>Repeatable Items</strong>
                {(activeRecord.items || []).map((item, index) => (
                  <div className="universal-cms-item" key={`${item.id || index}`}>
                    <input value={item.label || ""} placeholder="Label" onChange={(event) => { const items = [...activeRecord.items]; items[index] = { ...items[index], label: event.target.value }; updateActive({ items }) }} />
                    <textarea rows={2} value={item.text || ""} placeholder="Text" onChange={(event) => { const items = [...activeRecord.items]; items[index] = { ...items[index], text: event.target.value }; updateActive({ items }) }} />
                    <input value={item.linkLabel || ""} placeholder="Link label" onChange={(event) => { const items = [...activeRecord.items]; items[index] = { ...items[index], linkLabel: event.target.value }; updateActive({ items }) }} />
                    <input value={item.linkHref || ""} placeholder="Link URL" onChange={(event) => { const items = [...activeRecord.items]; items[index] = { ...items[index], linkHref: event.target.value }; updateActive({ items }) }} />
                    <select value={String(item.image?.id || item.image || "")} onChange={(event) => { const items = [...activeRecord.items]; items[index] = { ...items[index], image: event.target.value || null }; updateActive({ items }) }}><option value="">No item image</option>{media.map((mediaItem) => <option key={mediaItem.id} value={mediaItem.id}>{mediaItem.filename || mediaItem.altText || mediaItem.id}</option>)}</select>
                    <button type="button" onClick={() => moveItem(index, -1)} disabled={index === 0}>↑</button>
                    <button type="button" onClick={() => moveItem(index, 1)} disabled={index === activeRecord.items.length - 1}>↓</button>
                    <button type="button" onClick={() => updateActive({ items: activeRecord.items.filter((_entry, itemIndex) => itemIndex !== index) })}>Remove</button>
                    <button type="button" onClick={() => updateActive({ items: [...activeRecord.items, clone(activeRecord.items[index])] })}>Duplicate</button>
                  </div>
                ))}
                <button type="button" onClick={() => updateActive({ items: [...(activeRecord.items || []), { label: "", text: "", sortOrder: (activeRecord.items || []).length }] })}>Add item</button>
              </div>

              <div className="universal-cms-preview">
                <div className="universal-cms-preview-tools"><strong>Preview</strong><div><button type="button" onClick={() => setPreviewWidth("mobile")}>Mobile</button><button type="button" onClick={() => setPreviewWidth("tablet")}>Tablet</button><button type="button" onClick={() => setPreviewWidth("desktop")}>Desktop</button></div></div>
                <div className={previewWidthClass}><h3>{activeRecord.title || "Untitled section"}</h3>{activeRecord.subtitle ? <p>{activeRecord.subtitle}</p> : null}{activeRecord.image ? <img src={typeof activeRecord.image === "object" ? activeRecord.image.url : media.find((item) => item.id === activeRecord.image)?.url} alt={activeRecord.imageAltOverride || "Preview"} /> : null}</div>
              </div>

              {revisions.length ? (
                <div className="universal-cms-revisions"><strong>Revision History</strong>{revisions.map((revision) => <button type="button" key={revision.id} onClick={() => restoreRevision(revision)}>Restore v{revision.version} · {revision.status} · {revision.createdAt || "Saved revision"}</button>)}</div>
              ) : null}

              <div className="universal-cms-actions"><button type="button" onClick={() => save("draft")}>Save Draft</button><button type="button" className="publish" onClick={() => save("published")}>Publish</button></div>
            </>
          ) : null}
        </aside>
      )}

      {previewOpen ? (
        <div className="universal-cms-preview-overlay" role="dialog" aria-modal="true" aria-label="Draft preview">
          <div className="universal-cms-preview-shell">
            <div className="universal-cms-preview-head">
              <div><strong>Draft Preview</strong><span>Unsaved changes only; nothing is published</span></div>
              <button type="button" onClick={() => setPreviewOpen(false)} aria-label="Close preview">Close Preview (X)</button>
            </div>
            <iframe
              ref={previewIframeRef}
              title="AheadTerra draft preview"
              src={identity?.pathname || "/"}
              onLoad={() => previewIframeRef.current?.contentWindow?.postMessage({ type: "aheadterra-cms-preview", record: { ...activeRecord, status: "draft" } }, window.location.origin)}
            />
          </div>
        </div>
      ) : null}

      <style jsx global>{`
        .universal-cms-edit{position:fixed;right:16px;bottom:16px;z-index:10050;border:0;border-radius:999px;background:#0f172a;color:white;padding:12px 18px;font-weight:800;box-shadow:0 10px 30px rgba(15,23,42,.25);cursor:pointer}
        .universal-cms-panel{position:fixed;right:12px;top:12px;bottom:12px;z-index:10050;width:min(560px,calc(100vw - 24px));overflow-y:auto;background:#fff;color:#0f172a;border:1px solid #cbd5e1;border-radius:16px;box-shadow:0 24px 70px rgba(15,23,42,.28);padding:16px}
        .universal-cms-panel input,.universal-cms-panel textarea{width:100%;box-sizing:border-box;border:1px solid #cbd5e1;border-radius:8px;padding:9px 10px;margin-top:5px}.universal-cms-panel label{display:block;font-weight:700;margin:10px 0}.universal-cms-head,.universal-cms-actions,.universal-cms-preview-tools{display:flex;align-items:center;justify-content:space-between;gap:8px}.universal-cms-head span{display:block;color:#64748b;font-size:12px}.universal-cms-tabs{display:flex;gap:6px;overflow-x:auto;margin:12px 0}.universal-cms-panel button{border:1px solid #cbd5e1;background:#f8fafc;border-radius:8px;padding:8px 10px;cursor:pointer}.universal-cms-tabs button.active{background:#0f172a;color:white}.universal-cms-history{align-items:center}.universal-cms-preview-button{background:#2563eb!important;color:white!important;border-color:#2563eb!important;font-weight:800}.universal-cms-close{color:#991b1b!important;border-color:#fecaca!important}.universal-cms-preview-overlay{position:fixed;inset:0;z-index:10060;background:rgba(15,23,42,.78);display:grid;place-items:center;padding:16px}.universal-cms-preview-shell{width:min(1280px,calc(100vw - 32px));height:min(860px,calc(100vh - 32px));background:white;border-radius:12px;overflow:hidden;display:flex;flex-direction:column;box-shadow:0 30px 90px rgba(0,0,0,.35)}.universal-cms-preview-head{height:58px;flex:none;display:flex;align-items:center;justify-content:space-between;gap:12px;padding:0 14px;border-bottom:1px solid #e2e8f0}.universal-cms-preview-head span{display:block;color:#64748b;font-size:12px;margin-top:2px}.universal-cms-preview-shell iframe{border:0;width:100%;flex:1;background:white}@media(max-width:700px){.universal-cms-history{flex-wrap:wrap;justify-content:flex-end}.universal-cms-preview-overlay{padding:8px}.universal-cms-preview-shell{width:calc(100vw - 16px);height:calc(100vh - 16px)}}.universal-cms-grid{display:grid;grid-template-columns:1fr 1fr;gap:8px}.universal-cms-check{display:flex!important;align-items:center;gap:8px}.universal-cms-check input{width:auto;margin:0}.universal-cms-success{background:#dcfce7;color:#166534;padding:9px;border-radius:8px;margin:8px 0}.universal-cms-error{background:#fee2e2;color:#991b1b;padding:9px;border-radius:8px;margin:8px 0}.universal-cms-media-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;max-height:220px;overflow-y:auto}.universal-cms-media-grid button{padding:5px;min-width:0}.universal-cms-media-grid button.selected{border:3px solid #2563eb}.universal-cms-media-grid img{width:100%;height:70px;object-fit:cover;border-radius:5px}.universal-cms-media-grid span{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:11px}.universal-cms-item{display:grid;grid-template-columns:minmax(90px,.7fr) 1fr auto auto auto auto;gap:5px;margin:8px 0}.universal-cms-preview{border:1px solid #e2e8f0;border-radius:12px;padding:12px;margin:12px 0}.universal-cms-preview .preview-mobile{max-width:375px}.universal-cms-preview .preview-tablet{max-width:768px}.universal-cms-preview .preview-desktop{max-width:100%}.universal-cms-preview img{max-width:100%;max-height:180px;object-fit:contain}.universal-cms-preview-tools button{margin-left:4px}.universal-cms-revisions{display:flex;flex-direction:column;gap:6px;margin:12px 0}.universal-cms-actions{position:sticky;bottom:-16px;background:white;padding:12px 0 4px}.universal-cms-actions button.publish{background:#16a34a;color:white;border-color:#16a34a}@media(max-width:700px){.universal-cms-grid{grid-template-columns:1fr}.universal-cms-media-grid{grid-template-columns:repeat(2,1fr)}.universal-cms-item{grid-template-columns:1fr 1fr}}
      `}</style>
    </>
  )
}
