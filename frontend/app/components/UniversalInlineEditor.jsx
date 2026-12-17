"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { createPortal } from "react-dom"
import { usePathname, useRouter } from "next/navigation"
import { emptyEditingRecord, getPageSectionDefinitions, resolveEditingIdentity } from "../../lib/pageEditingRegistry"
import { addMediaCacheBust, findRepeatableItemMedia, mergeSavedRepeatableItems, normalizePublicMediaUrl, resolveRepeatableItemImageId, resolveRepeatableItemImageUrl, serializeRepeatableItemImages } from "../../lib/repeatableItemImage"
import { buildMediaAltText, normalizeEditorError, uploadPublicMedia, validatePublicMediaImageSize } from "../../lib/mediaUpload"
import { getBrowserAheadTerraJwt } from "../../lib/cmsEndpoints"
import { watchEditorAuth } from "../../lib/editorAuth"
import { getPrintDetailEditorDefaults } from "../../lib/printDetailEditor"
import { products as printProducts } from "../print/printData"

function clone(value) { return JSON.parse(JSON.stringify(value)) }

export default function UniversalInlineEditor() {
  const pathname = usePathname()
  const router = useRouter()
  const [authorized, setAuthorized] = useState(false)
  const [identity, setIdentity] = useState(null)
  const [sections, setSections] = useState([])
  const [activeKey, setActiveKey] = useState("")
  const [records, setRecords] = useState({})
  const [history, setHistory] = useState([])
  const [historyIndex, setHistoryIndex] = useState(-1)
  const [media, setMedia] = useState([])
  const [mediaCardErrors, setMediaCardErrors] = useState({})
  const [editing, setEditing] = useState(false)
  const [editorReady, setEditorReady] = useState(false)
  const [message, setMessage] = useState("")
  const [error, setError] = useState("")
  const [previewWidth, setPreviewWidth] = useState("desktop")
  const [revisions, setRevisions] = useState([])
  const [uploading, setUploading] = useState(false)
  const [dirty, setDirty] = useState(false)
  const [previewOpen, setPreviewOpen] = useState(false)
  const [itemMediaPickerIndex, setItemMediaPickerIndex] = useState(null)
  const [detailImageFallback, setDetailImageFallback] = useState("")
  const [detailImageError, setDetailImageError] = useState(false)
  const previewIframeRef = useRef(null)
  const initialSnapshot = useRef("")
  const editorLoad = useRef(0)

  const token = () => getBrowserAheadTerraJwt()

  useEffect(() => {
    if (typeof window === "undefined" || editing) return
    const resolved = resolveEditingIdentity(window.location.hostname, pathname)
    setIdentity(resolved)
    const pageSections = getPageSectionDefinitions(resolved)
    setSections(pageSections)
    setActiveKey(pageSections[0]?.[0] || "hero")

  }, [pathname, editing])

  useEffect(() => watchEditorAuth(window, setAuthorized), [])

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
    const request = ++editorLoad.current
    const currentIdentity = resolveEditingIdentity(window.location.hostname, window.location.pathname)
    const currentSections = getPageSectionDefinitions(currentIdentity)
    const currentKey = currentSections[0]?.[0] || "hero"
    setIdentity(currentIdentity)
    setSections(currentSections)
    setActiveKey(currentKey)
    setEditing(true)
    setMessage(""); setError("")
    setDetailImageFallback("")
    setDetailImageError(false)
    const currentToken = token()
    const query = `?where[siteKey][in]=${encodeURIComponent(currentIdentity.siteKey)}&where[pageKey][equals]=${encodeURIComponent(currentIdentity.pageKey)}&limit=100`
    const detailProduct = currentIdentity.siteKey === "print" && currentIdentity.pathname.startsWith("/print/")
      ? printProducts.find((product) => currentIdentity.pathname === `/print/${product.slug}`)
      : null
    setEditorReady(!detailProduct)

    const [contentResponse, mediaResponse, catalogResponse] = await Promise.all([
      fetch(`/api/website-content${query}`, { headers: { Authorization: `Bearer ${currentToken}` }, cache: "no-store" }).catch(() => null),
      fetch(`/api/website-content/media?_=${encodeURIComponent(Date.now())}`, { headers: { Authorization: `Bearer ${currentToken}` }, cache: "no-store" }).catch(() => null),
      detailProduct ? fetch("/api/website-content?where[siteKey][in]=print&where[pageKey][equals]=print-store&where[sectionKey][equals]=product-catalog&where[status][equals]=published&where[visible][equals]=true&limit=100", { headers: { Authorization: `Bearer ${currentToken}` }, cache: "no-store" }).catch(() => null) : null,
    ])
    if (request !== editorLoad.current) return

    const next = {}
    for (const [sectionKey] of currentSections) next[sectionKey] = emptyEditingRecord({ siteKey: currentIdentity.siteKey, pageKey: currentIdentity.pageKey, sectionKey })

    const contentPayload = contentResponse?.ok ? await contentResponse.json().catch(() => null) : null
    if (request !== editorLoad.current) return
    if (!Array.isArray(contentPayload?.docs)) {
      setError("Could not load CMS records.")
      if (detailProduct) return
    } else {
      for (const record of contentPayload.docs) {
        if (record.pageKey === currentIdentity.pageKey && record.sectionKey) next[record.sectionKey] = { ...emptyEditingRecord({ siteKey: currentIdentity.siteKey, pageKey: currentIdentity.pageKey, sectionKey: record.sectionKey }), ...record }
      }
    }

    if (detailProduct) {
      if (!catalogResponse?.ok) {
        setError("Could not load the product catalog. Close the editor and try again.")
        return
      }
      const payload = await catalogResponse.json().catch(() => null)
      if (request !== editorLoad.current) return
      if (!Array.isArray(payload?.docs)) {
        setError("Could not load the product catalog. Close the editor and try again.")
        return
      }
      const catalog = payload.docs.find((record) => record.pageKey === "print-store" && record.sectionKey === "product-catalog")
      if (!catalog) {
        setError("Could not load the product catalog. Close the editor and try again.")
        return
      }
      const defaults = getPrintDetailEditorDefaults(detailProduct, catalog, next.hero, next.gallery)
      next.hero = { ...next.hero, title: defaults.title, subtitle: defaults.subtitle }
      setDetailImageFallback(defaults.imageUrl)
    }

    const mediaPayload = mediaResponse?.ok ? await mediaResponse.json().catch(() => null) : null
    if (request !== editorLoad.current) return
    if (!Array.isArray(mediaPayload?.docs)) {
      if (detailProduct) {
        setError("Could not load the media library. Close the editor and try again.")
        return
      }
    } else {
      setMedia(mediaPayload.docs)
    }

    setRecords(next)
    initialSnapshot.current = JSON.stringify(next)
    setHistory([JSON.stringify(next)])
    setHistoryIndex(0)
    setDirty(false)
    setEditorReady(true)

    const activeRecordId = next[currentKey]?.id
    if (activeRecordId) loadRevisions(activeRecordId)
  }

  const loadRevisions = async (documentId) => {
    const response = await fetch(`/api/website-content/revisions?documentId=${encodeURIComponent(documentId)}`, { headers: { Authorization: `Bearer ${token()}` }, cache: "no-store" }).catch(() => null)
    if (response?.ok) setRevisions((await response.json().catch(() => null))?.docs || [])
  }

  const save = async (status) => {
    if (!activeRecord || !editorReady) return
    if (resolveEditingIdentity(window.location.hostname, pathname).pathname !== identity?.pathname) {
      setError("Return to the page being edited before saving, or close the editor to edit this page.")
      return
    }
    setMessage(""); setError("")
    const body = clone(activeRecord)
    if (identity?.siteKey === "print" && identity?.pathname?.startsWith("/print/") && activeKey === "hero" && body.image && typeof body.image === "object") {
      const imageId = body.image.id || body.image._id
      if (!imageId) {
        setError("The selected product image has no media ID. Select an image from the library before saving.")
        return
      }
      body.image = String(imageId)
    }
    body.items = serializeRepeatableItemImages(body.items)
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
      setError(normalizeEditorError(payload, "Unable to save."))
      return
    }

    const payload = await response.json().catch(() => null)
    const saved = payload?.doc || payload
    const savedRecord = { ...body, ...saved, items: mergeSavedRepeatableItems(saved?.items, body.items) }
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
    if (status === "published" && identity?.siteKey === "print" && identity?.pathname?.startsWith("/print/")) router.refresh()
  }

  const uploadItemMedia = async (event, itemIndex) => {
    const file = event.target.files?.[0]
    if (!file) return
    const sizeError = validatePublicMediaImageSize(file)
    if (sizeError) { setError(normalizeEditorError(sizeError, "Upload failed.")); event.target.value = ""; return }
    setUploading(true); setError("")
    const altText = buildMediaAltText({ itemLabel: activeRecord.items?.[itemIndex]?.label, filename: file.name })
    const upload = await uploadPublicMedia({ file, altText, siteKey: identity?.siteKey || "aheadterra", token: token() })
    setUploading(false)
    if (!upload.ok) {
      setError(normalizeEditorError(upload.error, "Upload failed."))
      return
    }
    const doc = upload.doc
    if (doc?.id) {
      const cacheKey = `${doc.updatedAt || doc.id}-${Date.now()}`
      const uploadedMedia = {
        ...doc,
        url: addMediaCacheBust(doc.url, cacheKey),
        thumbnailURL: addMediaCacheBust(doc.thumbnailURL, cacheKey),
        sizes: Object.fromEntries(Object.entries(doc.sizes || {}).map(([name, size]) => [name, { ...size, url: addMediaCacheBust(size?.url, cacheKey) }])),
      }
      setMedia((current) => [uploadedMedia, ...current.filter((item) => String(item.id) !== String(doc.id))])
      fetch(`/api/website-content/media?_=${encodeURIComponent(Date.now())}`, { headers: { Authorization: `Bearer ${token()}` }, cache: "no-store" })
        .then((response) => response.ok ? response.json() : null)
        .then((payload) => {
          const refreshed = Array.isArray(payload?.docs) ? payload.docs : null
          if (refreshed) setMedia([uploadedMedia, ...refreshed.filter((item) => String(item.id) !== String(doc.id))])
        })
        .catch(() => null)
      const items = [...(activeRecord.items || [])]
      items[itemIndex] = { ...items[itemIndex], image: doc.id }
      updateActive({ items })
      setItemMediaPickerIndex(null)
      setMessage("Item image uploaded and selected.")
    }
  }

  const removeItemImage = (itemIndex) => {
    if (!window.confirm("Remove the image relationship from this repeatable item?")) return
    const items = [...(activeRecord.items || [])]
    items[itemIndex] = { ...items[itemIndex], image: null }
    updateActive({ items })
    setItemMediaPickerIndex(null)
    setMessage("Item image removed.")
  }

  const uploadMedia = async (event) => {
    const file = event.target.files?.[0]
    if (!file) return
    const sizeError = validatePublicMediaImageSize(file)
    if (sizeError) { setError(normalizeEditorError(sizeError, "Upload failed.")); event.target.value = ""; return }
    setUploading(true); setError("")
    const altText = buildMediaAltText({ filename: file.name })
    const upload = await uploadPublicMedia({ file, altText, siteKey: identity?.siteKey || "aheadterra", token: token() })
    setUploading(false)
    if (!upload.ok) {
      setError(normalizeEditorError(upload.error, "Upload failed."))
      return
    }
    const doc = upload.doc
    if (doc?.id) {
      const cacheKey = `${doc.updatedAt || doc.id}-${Date.now()}`
      const uploadedMedia = {
        ...doc,
        url: addMediaCacheBust(doc.url, cacheKey),
        thumbnailURL: addMediaCacheBust(doc.thumbnailURL, cacheKey),
        sizes: Object.fromEntries(Object.entries(doc.sizes || {}).map(([name, size]) => [name, { ...size, url: addMediaCacheBust(size?.url, cacheKey) }])),
      }
      setMedia((current) => [uploadedMedia, ...current.filter((item) => String(item.id) !== String(doc.id))])
      setDetailImageError(false)
      updateActive({ image: doc.id, imageAltOverride: activeRecord.imageAltOverride || doc.altText || doc.filename || "" })
      setMessage("Image selected.")
    }
  }

  const closeEditor = () => {
    if (dirty && !window.confirm("Discard unsaved changes and close the editor?")) return
    editorLoad.current += 1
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
        record: { ...activeRecord, status: "draft", _previewMediaLookup: Object.fromEntries(media.map((mediaItem) => [String(mediaItem.id), mediaItem.url || mediaItem.sizes?.thumbnail?.url || ""])) },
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
  const isPrintDetailHero = identity?.siteKey === "print" && identity?.pathname?.startsWith("/print/") && activeKey === "hero"
  const detailHeroImage = isPrintDetailHero && activeRecord?.image
    ? resolveRepeatableItemImageUrl({ image: activeRecord.image }, media)
    : detailImageFallback

  return createPortal(
    <>
      {!editing ? (
        <button type="button" className="universal-cms-edit" onClick={openEditor}>{identity?.siteKey === "print" ? "Edit Print" : "Edit Page"}</button>
      ) : (
        <aside className="universal-cms-panel" aria-label="Universal AheadTerra page editor">
          <div className="universal-cms-head">
            <div><strong>{identity?.siteKey === "print" ? "Edit print" : `Edit ${identity?.siteKey || "AheadTerra"}`}</strong><span>{identity?.pathname || "/"} · {identity?.pageKey}</span></div>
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
          {identity?.pathname !== resolveEditingIdentity(typeof window === "undefined" ? "" : window.location.hostname, pathname).pathname ? <div className="universal-cms-error">Return to the page being edited before saving, or close the editor to edit this page.</div> : null}
          {error ? <div className="universal-cms-error">{error}</div> : null}

          <div className="universal-cms-body">
          {!editorReady && !error ? <div role="status">Loading editor content...</div> : null}
          {editorReady && activeRecord ? (
            <>
              <label>Title<input value={activeRecord.title || ""} onChange={(event) => updateActive({ title: event.target.value })} /></label>
              <label>Subtitle<textarea rows={4} value={activeRecord.subtitle || ""} onChange={(event) => updateActive({ subtitle: event.target.value })} /></label>
              <div className="universal-cms-grid">
                <label>CTA label<input value={activeRecord.ctaLabel || ""} onChange={(event) => updateActive({ ctaLabel: event.target.value })} /></label>
                <label>CTA href<input value={activeRecord.ctaHref || ""} onChange={(event) => updateActive({ ctaHref: event.target.value })} /></label>
              </div>
              <label className="universal-cms-check"><input type="checkbox" checked={Boolean(activeRecord.ctaExternal)} onChange={(event) => updateActive({ ctaExternal: event.target.checked })} /> Open CTA externally</label>

              {isPrintDetailHero ? (
                <div className="universal-cms-item-image-preview">
                  {detailHeroImage && !detailImageError
                    ? <img data-cms-image="1" src={detailHeroImage} alt={activeRecord.imageAltOverride || activeRecord.title || "Product image"} onError={() => setDetailImageError(true)} />
                    : <div className="universal-cms-item-image-placeholder" role="status">Image unavailable</div>}
                  <div><strong>Product image</strong><span>Choose an image below to change this detail page.</span></div>
                </div>
              ) : null}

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
                  {media.map((item) => {
                    const cardUrl = normalizePublicMediaUrl(item.url) || normalizePublicMediaUrl(item.sizes?.thumbnail?.url) || ""
                    return (
                      <button type="button" key={item.id} className={String(activeRecord.image?.id || activeRecord.image) === String(item.id) ? "selected" : ""} onClick={() => { setDetailImageError(false); updateActive({ image: item.id, imageAltOverride: activeRecord.imageAltOverride || item.altText || item.filename || "" }) }}>
                        {mediaCardErrors[item.id] || !cardUrl
                          ? <span className="universal-cms-media-error">Image unavailable</span>
                          : <img data-cms-image="1" src={addMediaCacheBust(cardUrl, item.updatedAt || item.id)} alt={item.altText || item.filename || "Media"} onError={() => setMediaCardErrors((current) => ({ ...current, [item.id]: true }))} />}
                        <span>{item.filename || "Untitled media"}</span>
                      </button>
                    )
                  })}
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
                    {(() => {
                      const selectedMedia = findRepeatableItemMedia(item.image, media)
                      const printProduct = identity?.siteKey === 'print'
                        ? printProducts.find((product) => item.linkHref === `/print/${product.slug}`)
                          || printProducts.find((product) => String(item.label || '').trim().toLowerCase() === String(product.name || '').trim().toLowerCase())
                        : null
                      const resolvedImageUrl = resolveRepeatableItemImageUrl(item, media, printProduct?.image || '')
                      const selectedImageId = selectedMedia?.id || resolveRepeatableItemImageId(item.image)
                      return (
                        <div className="universal-cms-item-image">
                          {resolvedImageUrl ? (
                            <div className="universal-cms-item-image-preview">
                              <img data-cms-image="1" src={addMediaCacheBust(resolvedImageUrl, selectedMedia?.updatedAt || selectedMedia?.id || "legacy")} alt={selectedMedia?.altText || selectedMedia?.filename || selectedImageId || item.label || "Repeatable item image"} />
                              <div><strong>Selected image</strong><span>{selectedMedia?.filename || selectedMedia?.altText || selectedImageId || 'Existing item image'}</span></div>
                            </div>
                          ) : (
                            <div className="universal-cms-item-image-preview"><div className="universal-cms-item-image-placeholder" aria-label={selectedImageId ? "Image unavailable" : "No item image"}>{selectedImageId ? "Unavailable" : "No image"}</div><div><strong>{selectedImageId ? "Image unavailable" : "No item image"}</strong><span>{selectedImageId || "No media relationship selected"}</span></div></div>
                          )}
                          <div className="universal-cms-item-image-actions">
                            <button type="button" onClick={() => setItemMediaPickerIndex(index)}>Choose from Media Library</button>
                            <label>{uploading ? "Uploading..." : "Upload Image"}<input type="file" accept="image/jpeg,image/png,image/webp,image/avif" disabled={uploading} onChange={(event) => uploadItemMedia(event, index)} /></label>
                            {selectedMedia ? <button type="button" className="universal-cms-remove-image" onClick={() => removeItemImage(index)}>Remove Image</button> : null}
                          </div>
                        </div>
                      )
                    })()}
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
                <div className={previewWidthClass}><h3>{activeRecord.title || "Untitled section"}</h3>{activeRecord.subtitle ? <p>{activeRecord.subtitle}</p> : null}{activeRecord.image ? <img src={typeof activeRecord.image === "object" ? activeRecord.image.url : media.find((item) => item.id === activeRecord.image)?.url} alt={activeRecord.imageAltOverride || "Preview"} /> : null}{(activeRecord.items || []).map((item, itemIndex) => { const itemMedia = findRepeatableItemMedia(item.image, media); const printProduct = identity?.siteKey === 'print' ? printProducts.find((product) => item.linkHref === `/print/${product.slug}`) || printProducts.find((product) => String(item.label || '').trim().toLowerCase() === String(product.name || '').trim().toLowerCase()) : null; const itemUrl = resolveRepeatableItemImageUrl(item, media, printProduct?.image || ''); return itemUrl ? <div className="universal-cms-repeatable-preview" key={`${item.id || itemIndex}`}><img data-cms-image="1" src={addMediaCacheBust(itemUrl, itemMedia?.updatedAt || itemMedia?.id || resolveRepeatableItemImageId(item.image) || itemIndex)} alt={itemMedia?.altText || itemMedia?.filename || item.label || "Repeatable item image"} /><span>{item.label || itemMedia?.filename}</span></div> : null })}</div>
              </div>

              {revisions.length ? (
                <div className="universal-cms-revisions"><strong>Revision History</strong>{revisions.map((revision) => <button type="button" key={revision.id} onClick={() => restoreRevision(revision)}>Restore v{revision.version} · {revision.status} · {revision.createdAt || "Saved revision"}</button>)}</div>
              ) : null}

            </>
          ) : null}
          </div>
          <div className="universal-cms-actions"><button type="button" disabled={!editorReady} onClick={() => save("draft")}>Save Draft</button><button type="button" className="publish" disabled={!editorReady} onClick={() => save("published")}>Publish</button></div>
        </aside>
      )}

      {itemMediaPickerIndex !== null ? (
        <div className="universal-cms-item-media-overlay" role="dialog" aria-modal="true" aria-label="Choose repeatable item image">
          <div className="universal-cms-item-media-shell">
            <div className="universal-cms-item-media-head">
              <div><strong>Choose from Media Library</strong><span>Shared PublicMedia collection</span></div>
              <button type="button" onClick={() => setItemMediaPickerIndex(null)} aria-label="Close media library">Close (X)</button>
            </div>
            <div className="universal-cms-item-media-grid">
              {media.map((mediaItem) => {
                const currentImage = activeRecord.items?.[itemMediaPickerIndex]?.image
                const resolvedMedia = findRepeatableItemMedia(currentImage, media)
                const selected = resolvedMedia?.id
                  ? String(resolvedMedia.id) === String(mediaItem.id)
                  : String(resolveRepeatableItemImageId(currentImage)) === String(mediaItem.id)
                return (
                  <button type="button" key={mediaItem.id} className={selected ? "selected" : ""} onClick={() => {
                    const items = [...(activeRecord.items || [])]
                    items[itemMediaPickerIndex] = { ...items[itemMediaPickerIndex], image: mediaItem.id }
                    updateActive({ items })
                    setItemMediaPickerIndex(null)
                    setMessage("Item image selected.")
                  }}>
                    <img data-cms-image="1" src={addMediaCacheBust(resolveRepeatableItemImageUrl({ image: mediaItem.id }, [mediaItem]), mediaItem.updatedAt || mediaItem.id)} alt={mediaItem.altText || mediaItem.filename || "Media"} />
                    <span>{mediaItem.filename || mediaItem.altText || mediaItem.id}</span>
                  </button>
                )
              })}
            </div>
          </div>
        </div>
      ) : null}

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
              onLoad={() => previewIframeRef.current?.contentWindow?.postMessage({ type: "aheadterra-cms-preview", record: { ...activeRecord, status: "draft", _previewMediaLookup: Object.fromEntries(media.map((mediaItem) => [String(mediaItem.id), mediaItem.url || mediaItem.sizes?.thumbnail?.url || ""])) } }, window.location.origin)}
            />
          </div>
        </div>
      ) : null}

      <style jsx global>{`
        .universal-cms-edit{position:fixed;right:16px;bottom:16px;z-index:10050;border:0;border-radius:999px;background:#0f172a;color:white;padding:12px 18px;font-weight:800;box-shadow:0 10px 30px rgba(15,23,42,.25);cursor:pointer}
        .universal-cms-panel{position:fixed;right:12px;top:12px;bottom:12px;z-index:10050;width:min(560px,calc(100vw - 24px));overflow-y:auto;background:#fff;color:#0f172a;border:1px solid #cbd5e1;border-radius:16px;box-shadow:0 24px 70px rgba(15,23,42,.28);padding:16px}
        .universal-cms-panel input,.universal-cms-panel textarea{width:100%;box-sizing:border-box;border:1px solid #cbd5e1;border-radius:8px;padding:9px 10px;margin-top:5px}.universal-cms-panel label{display:block;font-weight:700;margin:10px 0}.universal-cms-head,.universal-cms-actions,.universal-cms-preview-tools{display:flex;align-items:center;justify-content:space-between;gap:8px}.universal-cms-head span{display:block;color:#64748b;font-size:12px}.universal-cms-tabs{display:flex;gap:6px;overflow-x:auto;margin:12px 0}.universal-cms-panel button{border:1px solid #cbd5e1;background:#f8fafc;border-radius:8px;padding:8px 10px;cursor:pointer}.universal-cms-tabs button.active{background:#0f172a;color:white}.universal-cms-history{align-items:center}.universal-cms-preview-button{background:#2563eb!important;color:white!important;border-color:#2563eb!important;font-weight:800}.universal-cms-close{color:#991b1b!important;border-color:#fecaca!important}.universal-cms-preview-overlay{position:fixed;inset:0;z-index:10060;background:rgba(15,23,42,.78);display:grid;place-items:center;padding:16px}.universal-cms-preview-shell{width:min(1280px,calc(100vw - 32px));height:min(860px,calc(100vh - 32px));background:white;border-radius:12px;overflow:hidden;display:flex;flex-direction:column;box-shadow:0 30px 90px rgba(0,0,0,.35)}.universal-cms-preview-head{height:58px;flex:none;display:flex;align-items:center;justify-content:space-between;gap:12px;padding:0 14px;border-bottom:1px solid #e2e8f0}.universal-cms-preview-head span{display:block;color:#64748b;font-size:12px;margin-top:2px}.universal-cms-preview-shell iframe{border:0;width:100%;flex:1;background:white}@media(max-width:700px){.universal-cms-history{flex-wrap:wrap;justify-content:flex-end}.universal-cms-preview-overlay{padding:8px}.universal-cms-preview-shell{width:calc(100vw - 16px);height:calc(100vh - 16px)}}.universal-cms-grid{display:grid;grid-template-columns:1fr 1fr;gap:8px}.universal-cms-check{display:flex!important;align-items:center;gap:8px}.universal-cms-check input{width:auto;margin:0}.universal-cms-success{background:#dcfce7;color:#166534;padding:9px;border-radius:8px;margin:8px 0}.universal-cms-error{background:#fee2e2;color:#991b1b;padding:9px;border-radius:8px;margin:8px 0}.universal-cms-media-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;max-height:220px;overflow-y:auto}.universal-cms-media-grid button{padding:5px;min-width:0}.universal-cms-media-grid button.selected{border:3px solid #2563eb}.universal-cms-media-grid img{width:100%;height:70px;object-fit:cover;border-radius:5px}.universal-cms-media-grid span{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:11px}.universal-cms-item{display:grid;grid-template-columns:minmax(90px,.7fr) 1fr auto auto auto auto;gap:5px;margin:8px 0}.universal-cms-item-image{display:flex;flex-direction:column;gap:6px;min-width:180px}.universal-cms-item-image-preview{display:flex;align-items:center;gap:8px}.universal-cms-item-image-preview img{width:72px;height:72px;object-fit:cover;border-radius:6px;border:1px solid #cbd5e1}.universal-cms-item-image-preview div{min-width:0}.universal-cms-item-image-preview strong,.universal-cms-item-image-preview span{display:block}.universal-cms-item-image-preview span{max-width:180px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:12px;color:#64748b}.universal-cms-item-image-actions{display:flex;flex-wrap:wrap;gap:5px}.universal-cms-item-image-actions label{margin:0!important;display:inline-flex!important;align-items:center;cursor:pointer;border:1px solid #cbd5e1;background:#f8fafc;border-radius:8px;padding:8px 10px;font-size:13px}.universal-cms-item-image-actions label input{display:none}.universal-cms-remove-image{color:#991b1b!important;border-color:#fecaca!important}.universal-cms-item-media-overlay{position:fixed;inset:0;z-index:10070;background:rgba(15,23,42,.78);display:grid;place-items:center;padding:16px}.universal-cms-item-media-shell{width:min(760px,calc(100vw - 32px));max-height:min(720px,calc(100vh - 32px));overflow:hidden;background:white;border-radius:12px;display:flex;flex-direction:column}.universal-cms-item-media-head{display:flex;align-items:center;justify-content:space-between;padding:12px 14px;border-bottom:1px solid #e2e8f0}.universal-cms-item-media-head span{display:block;color:#64748b;font-size:12px}.universal-cms-item-media-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;padding:14px;overflow-y:auto}.universal-cms-item-media-grid button{min-width:0!important;padding:6px!important}.universal-cms-item-media-grid button.selected{border:3px solid #2563eb!important}.universal-cms-item-media-grid img{display:block;width:100%;height:120px;object-fit:cover;border-radius:5px}.universal-cms-item-media-grid span{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:12px;margin-top:6px}@media(max-width:700px){.universal-cms-item-image-actions{flex-direction:column}.universal-cms-item-media-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}.universal-cms-preview{border:1px solid #e2e8f0;border-radius:12px;padding:12px;margin:12px 0}.universal-cms-preview .preview-mobile{max-width:375px}.universal-cms-preview .preview-tablet{max-width:768px}.universal-cms-preview .preview-desktop{max-width:100%}.universal-cms-preview img{max-width:100%;max-height:180px;object-fit:contain}.universal-cms-preview-tools button{margin-left:4px}.universal-cms-revisions{display:flex;flex-direction:column;gap:6px;margin:12px 0}.universal-cms-actions{position:sticky;bottom:-16px;background:white;padding:12px 0 4px}.universal-cms-actions button.publish{background:#16a34a;color:white;border-color:#16a34a}@media(max-width:700px){.universal-cms-grid{grid-template-columns:1fr}.universal-cms-media-grid{grid-template-columns:repeat(2,1fr)}.universal-cms-item{grid-template-columns:1fr 1fr}}
        .universal-cms-panel{position:fixed;left:50%;right:auto;top:50%;bottom:auto;z-index:10050;transform:translate(-50%,-50%);width:90vw;max-width:1400px;height:90vh;max-height:90vh;display:flex;flex-direction:column;overflow:hidden;padding:0;background:#fff;color:#0f172a;border:1px solid #cbd5e1;border-radius:16px;box-shadow:0 24px 70px rgba(15,23,42,.28)}
        .universal-cms-head{flex:none;min-height:64px;padding:12px 16px;border-bottom:1px solid #e2e8f0}.universal-cms-tabs{flex:none;padding:0 16px}.universal-cms-success,.universal-cms-error{flex:none;margin-left:16px;margin-right:16px}.universal-cms-body{flex:1;min-height:0;overflow-y:auto;padding:16px}.universal-cms-actions{flex:none;position:static;bottom:auto;z-index:2;padding:12px 16px;border-top:1px solid #e2e8f0;margin:0;background:#fff}
        .universal-cms-item{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin:12px 0;padding:12px;border:1px solid #e2e8f0;border-radius:10px}.universal-cms-item-image{grid-column:1/-1}.universal-cms-item-image-preview{align-items:flex-start}.universal-cms-item-image-preview img{width:96px;height:96px;object-fit:contain;background:#f8fafc}.universal-cms-item-image-placeholder{width:96px;height:96px;display:grid;place-items:center;object-fit:contain;background:#f1f5f9;border:1px dashed #94a3b8;border-radius:8px;color:#64748b;font-size:12px;font-weight:800}.universal-cms-item-image-preview span{max-width:none}.universal-cms-item-media-grid{grid-template-columns:repeat(4,minmax(0,1fr))}.universal-cms-item-media-shell{width:min(90vw,1400px);height:min(82vh,900px);max-height:82vh}.universal-cms-item-media-grid img{height:140px;object-fit:contain;background:#f8fafc}.universal-cms-media-grid{grid-template-columns:repeat(4,minmax(0,1fr))}.universal-cms-media-grid img{height:96px;object-fit:contain;background:#f8fafc}
        @media(max-width:700px){.universal-cms-panel{inset:0;transform:none;width:100vw;height:100vh;max-width:none;max-height:none;border-radius:0;border:0}.universal-cms-head{padding:10px}.universal-cms-history{max-width:70%;justify-content:flex-end}.universal-cms-body{padding:12px}.universal-cms-actions{padding:10px 12px}.universal-cms-item{grid-template-columns:1fr}.universal-cms-item-image{grid-column:auto}.universal-cms-item-media-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.universal-cms-item-media-shell{width:100vw;height:100vh;max-height:100vh;border-radius:0}.universal-cms-item-media-grid img{height:110px}.universal-cms-media-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
      `}</style>
    </>,
    document.body
  )
}
