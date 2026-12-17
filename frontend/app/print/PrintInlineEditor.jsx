"use client"

import { useEffect, useMemo, useState } from "react"
import { normalizePublicMediaUrl } from "../../lib/repeatableItemImage"

const SECTIONS = [
  ["hero", "Hero"],
  ["featured-print", "Featured Print"],
  ["product-catalog", "Product Catalog"],
  ["pricing", "Pricing"],
  ["order-process", "Order Process"],
  ["zodiac-rose-mapping", "Zodiac Rose Mapping"],
]

function emptySection(sectionKey) {
  return {
    siteKey: "print",
    pageKey: "print-store",
    sectionKey,
    status: "draft",
    visible: true,
    title: "",
    subtitle: "",
    ctaLabel: "",
    ctaHref: "",
    ctaExternal: false,
    image: null,
    imageAltOverride: "",
    fallbackImageSrc: "",
    objectFit: "cover",
    loading: "lazy",
    sortOrder: 0,
    items: [],
  }
}

export default function PrintInlineEditor() {
  const [authorized, setAuthorized] = useState(false)
  const [editing, setEditing] = useState(false)
  const [activeKey, setActiveKey] = useState(SECTIONS[0][0])
  const [records, setRecords] = useState({})
  const [media, setMedia] = useState([])
  const [message, setMessage] = useState("")
  const [error, setError] = useState("")
  const [uploading, setUploading] = useState(false)

  const token = () => (typeof window !== "undefined" ? window.localStorage.getItem("token") || "" : "")

  useEffect(() => {
    const check = async () => {
      const currentToken = token()
      if (!currentToken) {
        setAuthorized(false)
        return
      }

      try {
        const parts = currentToken.split('.')
        if (parts.length === 3) {
          const payload = JSON.parse(atob(parts[1].replace(/-/g, '+').replace(/_/g, '/')))
          if (Number(payload?.exp) && Number(payload.exp) * 1000 <= Date.now()) {
            localStorage.removeItem('token')
            setAuthorized(false)
            window.dispatchEvent(new Event('aheadterra:auth-changed'))
            return
          }
        }
      } catch (_error) {
        localStorage.removeItem('token')
        setAuthorized(false)
        window.dispatchEvent(new Event('aheadterra:auth-changed'))
        return
      }

      const response = await fetch("/api/website-content/session", {
        headers: { Authorization: `Bearer ${currentToken}` },
        cache: "no-store",
      }).catch(() => null)
      if (response?.ok) {
        const payload = await response.json().catch(() => null)
        setAuthorized(payload?.authenticated === true && payload?.role === 'useradmin')
      } else {
        const payload = await response?.json().catch(() => null)
        if (response?.status === 401) {
          localStorage.removeItem('token')
          window.dispatchEvent(new Event('aheadterra:auth-changed'))
        }
        setAuthorized(false)
      }
    }
    check()
  }, [])

  const activeRecord = useMemo(() => records[activeKey] || emptySection(activeKey), [records, activeKey])

  const updateActive = (patch) => {
    setRecords((current) => ({
      ...current,
      [activeKey]: { ...(current[activeKey] || emptySection(activeKey)), ...patch },
    }))
  }

  const openEditor = async () => {
    setEditing(true)
    setMessage("")
    setError("")
    const currentToken = token()

    const [contentResponse, mediaResponse] = await Promise.all([
      fetch("/api/website-content?where[siteKey][in]=print&where[pageKey][equals]=print-store&limit=100", {
        headers: { Authorization: `Bearer ${currentToken}` },
        cache: "no-store",
      }).catch(() => null),
      fetch("/api/website-content/media", {
        headers: { Authorization: `Bearer ${currentToken}` },
        cache: "no-store",
      }).catch(() => null),
    ])

    if (contentResponse?.ok) {
      const payload = await contentResponse.json().catch(() => null)
      const next = {}
      for (const section of SECTIONS) next[section[0]] = emptySection(section[0])
      for (const record of payload?.docs || []) {
        if (record.pageKey === "print-store" && record.sectionKey) {
          next[record.sectionKey] = { ...emptySection(record.sectionKey), ...record }
        }
      }
      setRecords(next)
    } else {
      setError("Could not load CMS draft and published records.")
    }

    if (mediaResponse?.ok) {
      const payload = await mediaResponse.json().catch(() => null)
      setMedia(payload?.docs || [])
    }
  }

  const save = async (status) => {
    setMessage("")
    setError("")
    const currentToken = token()
    const body = { ...activeRecord, status }
    if (status === "published") body.publishedAt = new Date().toISOString()

    const id = body.id
    const response = await fetch(`/api/website-content${id ? `?id=${encodeURIComponent(id)}` : ""}`, {
      method: id ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${currentToken}` },
      body: JSON.stringify(body),
    }).catch(() => null)

    if (!response?.ok) {
      const payload = await response?.json().catch(() => null)
      setError(payload?.error || "Unable to save content.")
      return
    }

    const payload = await response.json().catch(() => null)
    const saved = payload?.doc || payload
    setRecords((current) => ({ ...current, [activeKey]: { ...body, ...saved } }))
    setMessage(status === "draft" ? "Draft saved successfully." : "Published successfully. The public page will show this content after cache refresh.")
  }

  const uploadMedia = async (event) => {
    const file = event.target.files?.[0]
    if (!file) return
    setUploading(true)
    setError("")

    const form = new FormData()
    form.append("file", file)
    form.append("altText", file.name)
    form.append("siteKey", "print")

    const response = await fetch("/api/website-content/media", {
      method: "POST",
      headers: { Authorization: `Bearer ${token()}` },
      body: form,
    }).catch(() => null)

    setUploading(false)
    if (!response?.ok) {
      const payload = await response?.json().catch(() => null)
      setError(payload?.error || "Media upload failed.")
      return
    }

    const saved = await response.json().catch(() => null)
    const doc = saved?.doc || saved
    if (doc?.id) {
      setMedia((current) => [doc, ...current])
      updateActive({ image: doc.id })
      setMessage("Image uploaded and selected.")
    }
  }

  const moveItem = (index, direction) => {
    const items = [...(activeRecord.items || [])]
    const nextIndex = index + direction
    if (nextIndex < 0 || nextIndex >= items.length) return
    const [item] = items.splice(index, 1)
    items.splice(nextIndex, 0, item)
    updateActive({ items: items.map((entry, itemIndex) => ({ ...entry, sortOrder: itemIndex })) })
  }

  if (!authorized) return null

  return (
    <>
      {!editing ? (
        <button type="button" className="cms-inline-edit-button" onClick={openEditor}>Edit Page</button>
      ) : (
        <aside className="cms-inline-editor" aria-label="WebsiteContent Print Store editor">
          <div className="cms-inline-editor-head">
            <div>
              <strong>Edit Print Store</strong>
              <span>Payload CMS · print-store</span>
            </div>
            <button type="button" onClick={() => setEditing(false)}>Exit editing</button>
          </div>

          <div className="cms-section-tabs">
            {SECTIONS.map(([key, label]) => (
              <button type="button" key={key} className={activeKey === key ? "active" : ""} onClick={() => { setActiveKey(key); setMessage(""); setError("") }}>
                {label}
              </button>
            ))}
          </div>

          {message ? <div className="cms-inline-success">{message}</div> : null}
          {error ? <div className="cms-inline-error">{error}</div> : null}

          <label>Title<input value={activeRecord.title || ""} onChange={(event) => updateActive({ title: event.target.value })} /></label>
          <label>Subtitle<textarea value={activeRecord.subtitle || ""} rows={4} onChange={(event) => updateActive({ subtitle: event.target.value })} /></label>

          <div className="cms-inline-grid">
            <label>CTA label<input value={activeRecord.ctaLabel || ""} onChange={(event) => updateActive({ ctaLabel: event.target.value })} /></label>
            <label>CTA href<input value={activeRecord.ctaHref || ""} onChange={(event) => updateActive({ ctaHref: event.target.value })} /></label>
          </div>

          <label className="cms-inline-check"><input type="checkbox" checked={Boolean(activeRecord.ctaExternal)} onChange={(event) => updateActive({ ctaExternal: event.target.checked })} /> Open CTA externally</label>

          <div className="cms-media-picker">
            <strong>Public Media Library</strong>
            <div className="cms-media-grid">
              {media.map((item) => (
                <button
                  type="button"
                  key={item.id}
                  className={String(activeRecord.image?.id || activeRecord.image) === String(item.id) ? "selected" : ""}
                  onClick={() => updateActive({ image: item.id, imageAltOverride: activeRecord.imageAltOverride || item.altText || item.filename || "" })}
                >
                  {(() => {
                    const cardUrl = normalizePublicMediaUrl(item.url) || normalizePublicMediaUrl(item.sizes?.thumbnail?.url) || ""
                    return cardUrl ? <img src={cardUrl} alt={item.altText || item.filename || "CMS media"} onError={(event) => { event.currentTarget.style.display = "none" }} /> : <span>Image unavailable</span>
                  })()}
                  <span>{item.filename || "Untitled media"}</span>
                </button>
              ))}
            </div>
            <label className="cms-upload-label">
              {uploading ? "Uploading..." : "Upload or replace public image"}
              <input type="file" accept="image/jpeg,image/png,image/webp,image/avif" onChange={uploadMedia} disabled={uploading} />
            </label>
          </div>

          <label>Image alt override<input value={activeRecord.imageAltOverride || ""} onChange={(event) => updateActive({ imageAltOverride: event.target.value })} /></label>

          {activeKey === "zodiac-rose-mapping" || activeKey === "product-catalog" ? (
            <div className="cms-repeatable">
              <strong>Repeatable Items</strong>
              {(activeRecord.items || []).map((item, index) => (
                <div className="cms-repeatable-row" key={`${item.id || index}`}>
                  <input value={item.label || ""} placeholder="Label" onChange={(event) => {
                    const items = [...(activeRecord.items || [])]
                    items[index] = { ...items[index], label: event.target.value }
                    updateActive({ items })
                  }} />
                  <textarea value={item.text || ""} placeholder="Text" rows={2} onChange={(event) => {
                    const items = [...(activeRecord.items || [])]
                    items[index] = { ...items[index], text: event.target.value }
                    updateActive({ items })
                  }} />
                  <button type="button" onClick={() => moveItem(index, -1)} disabled={index === 0}>↑</button>
                  <button type="button" onClick={() => moveItem(index, 1)} disabled={index === (activeRecord.items || []).length - 1}>↓</button>
                  <button type="button" onClick={() => updateActive({ items: (activeRecord.items || []).filter((_entry, itemIndex) => itemIndex !== index) })}>Remove</button>
                </div>
              ))}
              <button type="button" onClick={() => updateActive({ items: [...(activeRecord.items || []), { label: "", text: "", sortOrder: (activeRecord.items || []).length }] })}>Add item</button>
            </div>
          ) : null}

          <div className="cms-inline-preview">
            <strong>Preview</strong>
            <h3>{activeRecord.title || "Untitled section"}</h3>
            {activeRecord.subtitle ? <p>{activeRecord.subtitle}</p> : null}
            {activeRecord.image ? <img src={typeof activeRecord.image === "object" ? activeRecord.image.url : media.find((item) => item.id === activeRecord.image)?.url} alt={activeRecord.imageAltOverride || "CMS preview"} /> : null}
          </div>

          <div className="cms-inline-actions">
            <button type="button" onClick={() => save("draft")}>Save Draft</button>
            <button type="button" className="publish" onClick={() => save("published")}>Publish</button>
          </div>
        </aside>
      )}
      <style jsx global>{`
        .cms-inline-edit-button { position: fixed; right: 16px; bottom: 16px; z-index: 10050; border: 0; border-radius: 999px; background: #0f172a; color: white; padding: 12px 18px; font-weight: 800; box-shadow: 0 10px 30px rgba(15,23,42,.25); cursor: pointer; }
        .cms-inline-editor { position: fixed; right: 12px; top: 12px; bottom: 12px; z-index: 10050; width: min(520px, calc(100vw - 24px)); overflow-y: auto; background: #fff; color: #0f172a; border: 1px solid #cbd5e1; border-radius: 16px; box-shadow: 0 24px 70px rgba(15,23,42,.28); padding: 16px; }
        .cms-inline-editor input, .cms-inline-editor textarea { width: 100%; box-sizing: border-box; border: 1px solid #cbd5e1; border-radius: 8px; padding: 9px 10px; margin-top: 5px; }
        .cms-inline-editor label { display: block; font-weight: 700; margin: 10px 0; }
        .cms-inline-editor-head, .cms-inline-actions { display:flex; align-items:center; justify-content:space-between; gap:8px; }
        .cms-inline-editor-head span { display:block; color:#64748b; font-size:12px; }
        .cms-inline-editor-head button, .cms-section-tabs button, .cms-inline-actions button, .cms-repeatable button { border:1px solid #cbd5e1; background:#f8fafc; border-radius:8px; padding:8px 10px; cursor:pointer; }
        .cms-section-tabs { display:flex; gap:6px; overflow-x:auto; margin:12px 0; }
        .cms-section-tabs button.active { background:#0f172a; color:white; }
        .cms-inline-success { background:#dcfce7; color:#166534; padding:9px; border-radius:8px; margin:8px 0; }
        .cms-inline-error { background:#fee2e2; color:#991b1b; padding:9px; border-radius:8px; margin:8px 0; }
        .cms-inline-grid { display:grid; grid-template-columns:1fr 1fr; gap:8px; }
        .cms-inline-check { display:flex !important; align-items:center; gap:8px; }
        .cms-inline-check input { width:auto; margin:0; }
        .cms-media-grid { display:grid; grid-template-columns:repeat(3,1fr); gap:8px; max-height:220px; overflow-y:auto; }
        .cms-media-grid button { border:1px solid #cbd5e1; background:white; border-radius:8px; padding:5px; cursor:pointer; min-width:0; }
        .cms-media-grid button.selected { border:3px solid #2563eb; }
        .cms-media-grid img { width:100%; height:70px; object-fit:cover; border-radius:5px; }
        .cms-media-grid span { display:block; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; font-size:11px; }
        .cms-upload-label { cursor:pointer; }
        .cms-repeatable-row { display:grid; grid-template-columns:minmax(100px,.8fr) 1fr auto auto auto; gap:5px; margin:8px 0; align-items:start; }
        .cms-inline-preview { border:1px solid #e2e8f0; border-radius:12px; padding:12px; margin:12px 0; }
        .cms-inline-preview img { max-width:100%; max-height:180px; object-fit:contain; }
        .cms-inline-actions { position:sticky; bottom:-16px; background:white; padding:12px 0 4px; }
        .cms-inline-actions button.publish { background:#16a34a; color:white; border-color:#16a34a; }
        @media(max-width:700px) { .cms-inline-grid { grid-template-columns:1fr; } .cms-media-grid { grid-template-columns:repeat(2,1fr); } .cms-repeatable-row { grid-template-columns:1fr 1fr; } }
      `}</style>
    </>
  )
}
