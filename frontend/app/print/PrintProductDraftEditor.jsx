"use client"

import { useState } from "react"
import { createPortal } from "react-dom"
import { useRouter } from "next/navigation"
import { getBrowserAheadTerraJwt } from "../../lib/cmsEndpoints"
import { buildMediaAltText, normalizeEditorError, uploadPublicMedia, validatePublicMediaImageSize } from "../../lib/mediaUpload"
import { addMediaCacheBust, normalizePublicMediaUrl } from "../../lib/repeatableItemImage"
import { printDraftChanges, printDraftValues, printDraftSectionValue } from "../../lib/printProductDraftEditor"

const sectionLabels = {
  hero: "Product hero",
  "product-catalog": "Product details",
  gallery: "Product gallery",
  pricing: "Pricing",
  "order-process": "Order details",
  faq: "FAQ",
  cta: "Call to action",
  seo: "SEO metadata",
}

const contentLabels = {
  title: "Title",
  subtitle: "Description / subtitle",
  ctaLabel: "Call-to-action label",
  ctaHref: "Call-to-action URL",
  imageAltOverride: "Image alt text",
  fallbackImageSrc: "Fallback image path",
  seoTitle: "SEO title",
  seoDescription: "SEO description",
  canonicalUrl: "Canonical URL",
}

function mediaId(value) {
  if (typeof value === "string") return value
  if (value && typeof value === "object") return String(value.id || value._id || "")
  return ""
}

function MediaSelect({ label, value, media, onChange }) {
  const selectedId = mediaId(value)
  const selected = media.find((entry) => String(entry.id || entry._id) === selectedId)
  const url = normalizePublicMediaUrl(selected?.url)
  return <div className="print-draft-media-field">
    <label>{label}
      <select value={selectedId} onChange={(event) => onChange(event.target.value || null)}>
        <option value="">No CMS image relationship</option>
        {media.map((entry) => <option key={entry.id || entry._id} value={entry.id || entry._id}>{entry.filename || entry.altText || entry.id}</option>)}
      </select>
    </label>
    {url ? <img data-cms-image="1" src={addMediaCacheBust(url, selected?.updatedAt || selectedId)} alt={selected?.altText || label} /> : null}
  </div>
}

function ProductSectionFields({ sectionKey, section, baseSection, identity, media, update, jsonBuffers, setJsonBuffer, setError }) {
  const record = section || {}
  const field = (name, value) => update(name, value)
  const textInput = (name, multiline = false) => {
    const value = record[name] ?? ""
    const Element = multiline ? "textarea" : "input"
    return <label key={name}>{contentLabels[name] || name}<Element value={value} rows={multiline ? 3 : undefined} onChange={(event) => field(name, event.target.value)} /></label>
  }
  const items = Array.isArray(record.items) ? record.items : []
  const updateItem = (index, key, value) => {
    const next = [...items]
    next[index] = { ...next[index], [key]: value }
    field("items", next)
  }

  return <section className="print-draft-section" aria-label={`${sectionLabels[sectionKey] || sectionKey} fields`}>
    <h3>{sectionLabels[sectionKey] || sectionKey}</h3>
    {textInput("title")}
    {textInput("subtitle", true)}
    {textInput("ctaLabel")}
    {textInput("ctaHref")}
    <label><input type="checkbox" checked={Boolean(record.ctaExternal)} onChange={(event) => field("ctaExternal", event.target.checked)} /> Open CTA in a new tab</label>
    <MediaSelect label="Section image" value={record.image} media={media} onChange={(value) => field("image", value)} />
    {textInput("imageAltOverride")}
    {textInput("fallbackImageSrc")}
    <label>Image fit<select value={record.objectFit || "cover"} onChange={(event) => field("objectFit", event.target.value)}><option value="cover">Cover</option><option value="contain">Contain</option><option value="fill">Fill</option></select></label>
    {<div className="print-draft-inline-fields">
      {["width", "height"].map((name) => <label key={name}>{name === "width" ? "Image width" : "Image height"}<input type="number" min="1" value={record[name] ?? ""} onChange={(event) => field(name, event.target.value === "" ? null : Number(event.target.value))} /></label>)}
    </div>}
    <label>Image loading<select value={record.loading || "lazy"} onChange={(event) => field("loading", event.target.value)}><option value="lazy">Lazy</option><option value="eager">Eager</option></select></label>
    <label><input type="checkbox" checked={record.visible !== false} onChange={(event) => field("visible", event.target.checked)} /> Visible</label>
    <label>Section order<input type="number" value={record.sortOrder ?? 0} onChange={(event) => field("sortOrder", Number(event.target.value))} /></label>
    <label>Rich content (JSON)<textarea rows={7} value={jsonBuffers[`${sectionKey}:richContent`] ?? JSON.stringify(record.richContent ?? null, null, 2)} onChange={(event) => setJsonBuffer(`${sectionKey}:richContent`, event.target.value)} onBlur={() => {
      const buffer = jsonBuffers[`${sectionKey}:richContent`]
      if (buffer === undefined) return
      try { field("richContent", JSON.parse(buffer)); setJsonBuffer(`${sectionKey}:richContent`, null); setError("") }
      catch { setError(`Rich content in ${sectionLabels[sectionKey] || sectionKey} must be valid JSON before saving.`) }
    }} /></label>
    {sectionKey === "pricing" ? <label>Product price configuration (JSON)<textarea rows={8} value={jsonBuffers[`${sectionKey}:printPricing`] ?? JSON.stringify(record.printPricing ?? null, null, 2)} onChange={(event) => setJsonBuffer(`${sectionKey}:printPricing`, event.target.value)} onBlur={() => {
      const buffer = jsonBuffers[`${sectionKey}:printPricing`]
      if (buffer === undefined) return
      try {
        const pricing = JSON.parse(buffer)
        if (!pricing || typeof pricing !== "object" || Array.isArray(pricing)) throw new Error("Provide a JSON object.")
        field("printPricing", pricing)
        setJsonBuffer(`${sectionKey}:printPricing`, null)
        setError("")
      } catch { setError("Product pricing must be a valid JSON object before saving.") }
    }} /><small>Optional keys: digitalDownloadUsd, minimumPrintUsd, usdToInrRate, sizes, paperTypes. If omitted, the shared Print Store prices remain in effect.</small></label> : null}
    {textInput("seoTitle")}
    {textInput("seoDescription", true)}
    <label>SEO keywords (one per line)<textarea rows={4} value={(record.seoKeywords || []).map((entry) => typeof entry === "string" ? entry : entry.keyword || "").join("\n")} onChange={(event) => field("seoKeywords", event.target.value.split(/\r?\n/).filter(Boolean).map((keyword) => ({ keyword })))} /></label>
    {textInput("canonicalUrl")}
    <div className="print-draft-repeatable">
      <strong>Repeatable items</strong>
      {items.map((item, index) => <fieldset key={item.id || item._id || index} className="print-draft-repeatable-item">
        <legend>{item.label || `Item ${index + 1}`}</legend>
        <label>Label<input value={item.label || ""} onChange={(event) => updateItem(index, "label", event.target.value)} /></label>
        <label>Text / description<textarea rows={2} value={item.text || ""} onChange={(event) => updateItem(index, "text", event.target.value)} /></label>
        <MediaSelect label="Item image" value={item.image} media={media} onChange={(value) => updateItem(index, "image", value)} />
        <label>Link label<input value={item.linkLabel || ""} onChange={(event) => updateItem(index, "linkLabel", event.target.value)} /></label>
        <label>Link URL<input value={item.linkHref || ""} onChange={(event) => updateItem(index, "linkHref", event.target.value)} /></label>
        <label>Item order<input type="number" value={item.sortOrder ?? index} onChange={(event) => updateItem(index, "sortOrder", Number(event.target.value))} /></label>
        <button type="button" onClick={() => field("items", items.filter((_, itemIndex) => itemIndex !== index))}>Remove item</button>
      </fieldset>)}
      <button type="button" onClick={() => field("items", [...items, { label: "", text: "", sortOrder: items.length }])}>Add item</button>
    </div>
    {baseSection ? <p className="print-draft-readonly">Section status and CMS identity are preserved from the published record.</p> : null}
  </section>
}

export default function PrintProductDraftEditor({ product }) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [state, setState] = useState(null)
  const [values, setValues] = useState(null)
  const [savedValues, setSavedValues] = useState(null)
  const [media, setMedia] = useState([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const [message, setMessage] = useState("")
  const [selectedVersion, setSelectedVersion] = useState(null)
  const [jsonBuffers, setJsonBuffers] = useState({})

  async function request(url, options = {}) {
    const token = getBrowserAheadTerraJwt()
    if (!token) throw new Error("Please sign in again.")
    const response = await fetch(url, { ...options, headers: { ...options.headers, Authorization: `Bearer ${token}` }, cache: "no-store" })
    const data = await response.json()
    if (!response.ok || data?.ok === false) throw new Error(data?.message || data?.reason || "Unable to complete the request.")
    return data
  }

  async function load() {
    const [data, library] = await Promise.all([
      request(`/api/print-product-drafts?slug=${encodeURIComponent(product.slug)}`),
      request("/api/website-content/media"),
    ])
    if (!Array.isArray(library.docs)) throw new Error("Could not load the media library.")
    const draftState = data.result
    const next = printDraftValues(draftState.draft?.base || draftState.published, draftState.draft?.snapshot)
    setState(draftState)
    setValues(next)
    setSavedValues(next)
    setMedia([...draftState.media, ...library.docs.filter((item) => !draftState.media.some((entry) => String(entry.id) === String(item.id)))])
    setSelectedVersion(null)
    setJsonBuffers({})
  }

  async function openEditor() {
    setOpen(true); setBusy(true); setError(""); setMessage("")
    setState(null); setValues(null); setSavedValues(null)
    try { await load() } catch (failure) { setError(normalizeEditorError(failure, "Could not load the product.")) }
    finally { setBusy(false) }
  }

  async function act(action, extra = {}) {
    setBusy(true); setError(""); setMessage("")
    let completed = false
    try {
      await request("/api/print-product-drafts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, slug: product.slug, ...extra }),
      })
      completed = true
      setState(null); setValues(null); setSavedValues(null)
      await load()
      if (action === "publish" || action === "rollback") router.refresh()
      setMessage({ save: "Private product draft saved.", discard: "Draft discarded.", publish: "Product published.", rollback: "Complete product version restored as a new version." }[action])
    } catch (failure) {
      const detail = normalizeEditorError(failure, "Unable to complete the request.")
      setError(completed ? `The operation completed, but the editor could not reload: ${detail} Close and reopen it.` : detail)
    } finally { setBusy(false) }
  }

  async function upload(event) {
    const file = event.target.files?.[0]
    if (!file) return
    const validation = validatePublicMediaImageSize(file)
    if (validation) { setError(normalizeEditorError(validation, "Upload failed.")); event.target.value = ""; return }
    setBusy(true); setError("")
    try {
      const result = await uploadPublicMedia({ file, altText: buildMediaAltText({ itemLabel: values.label, filename: file.name }), siteKey: "print", token: getBrowserAheadTerraJwt() })
      if (!result.ok || !result.doc?.id) throw new Error(normalizeEditorError(result.error, "Upload failed."))
      setMedia((current) => [result.doc, ...current.filter((item) => String(item.id) !== String(result.doc.id))])
      setValues((current) => ({ ...current, image: String(result.doc.id) }))
    } catch (failure) { setError(normalizeEditorError(failure, "Upload failed.")) }
    finally { setBusy(false); event.target.value = "" }
  }

  function updateRoot(field, value) {
    setValues((current) => ({ ...current, [field]: value }))
  }

  function updateSection(sectionKey, field, value) {
    setValues((current) => {
      const section = printDraftSectionValue(current._detailSections[sectionKey], field, value, {
        siteKey: "print",
        pageKey: `print-detail-${product.slug}`,
      }, sectionKey)
      return { ...current, _detailSections: { ...current._detailSections, [sectionKey]: section } }
    })
  }

  const dirty = values && savedValues && JSON.stringify(values) !== JSON.stringify(savedValues)
  const hasPendingRichText = Object.keys(jsonBuffers).length > 0
  const selected = media.find((item) => String(item.id || item._id) === mediaId(values?.image))
  const image = values?.image ? normalizePublicMediaUrl(selected?.url) : product.image
  const base = state?.draft?.base || state?.published
  const detailSections = values?._detailSections || {}
  const sectionKeys = [...new Set([...Object.keys(detailSections), ...Object.keys(base?._detailSections || {})])]

  return createPortal(!open ? (
    <button type="button" className="universal-cms-edit" onClick={openEditor}>Edit Print</button>
  ) : (
    <aside className="universal-cms-panel" aria-label="Print product editor">
      <div className="universal-cms-head">
        <div><strong>Edit print</strong><span>{product.name}</span></div>
        <button type="button" className="universal-cms-close" onClick={() => {
          if ((!dirty && !hasPendingRichText) || window.confirm("Discard unsaved changes and close?")) setOpen(false)
        }}>Close (X)</button>
      </div>
      {message ? <div className="universal-cms-success">{message}</div> : null}
      {error ? <div className="universal-cms-error" role="alert">{error}</div> : null}
      <div className="universal-cms-body">
        {busy && !values ? <div role="status">Loading complete product content...</div> : null}
        {values && state ? <fieldset disabled={busy}>
          <p>Changes stay private until you explicitly publish. Product status, URL, CMS identity, and existing gallery relationships are preserved unless the corresponding editable field is changed.</p>
          <section className="print-draft-section" aria-label="Catalog product fields">
            <h3>Catalog product</h3>
            <label>Product title<input value={values.label || ""} onChange={(event) => updateRoot("label", event.target.value)} /></label>
            <label>Product description<textarea rows={4} value={values.text || ""} onChange={(event) => updateRoot("text", event.target.value)} /></label>
            <MediaSelect label="Primary product image" value={values.image} media={media} onChange={(value) => updateRoot("image", value)} />
            <div className="universal-cms-item-image-preview">
              {image ? <img data-cms-image="1" src={addMediaCacheBust(image, selected?.updatedAt || selected?.id)} alt={selected?.altText || values.label} /> : <div role="status">No primary CMS image selected</div>}
              <div><strong>Current primary image</strong><span>{selected?.filename || values.image || "Using product default"}</span></div>
            </div>
            <label>Catalog card order<input type="number" value={values.sortOrder ?? 0} onChange={(event) => updateRoot("sortOrder", Number(event.target.value))} /></label>
            <label>Product URL (protected)<input value={values.linkHref || ""} readOnly /></label>
          </section>
          <div className="universal-cms-media">
            <strong>Shared Public Media Library</strong>
            <label>{busy ? "Working..." : "Upload image"}<input type="file" accept="image/jpeg,image/png,image/webp,image/avif" disabled={busy} onChange={upload} /></label>
          </div>
          <h3>Product detail sections</h3>
          {sectionKeys.map((sectionKey) => {
            const currentSection = detailSections[sectionKey]
            const previousSection = base?._detailSections?.[sectionKey] || null
            if (!currentSection && !previousSection) return <section className="print-draft-section" key={sectionKey}>
              <h3>{sectionLabels[sectionKey] || sectionKey}</h3><p>No saved section. Add one to the private draft.</p>
              <button type="button" onClick={() => setValues((current) => ({ ...current, _detailSections: { ...current._detailSections, [sectionKey]: { siteKey: "print", pageKey: `print-detail-${product.slug}`, sectionKey } } }))}>Add section to draft</button>
            </section>
            if (!currentSection) return null
            return <ProductSectionFields key={sectionKey} sectionKey={sectionKey} section={currentSection} baseSection={previousSection} identity={{ siteKey: "print", pageKey: `print-detail-${product.slug}` }} media={media} update={(field, value) => updateSection(sectionKey, field, value)} jsonBuffers={jsonBuffers} setJsonBuffer={(key, value) => setJsonBuffers((current) => {
              const next = { ...current }
              if (value === null) delete next[key]
              else next[key] = value
              return next
            })} setError={setError} />
          })}
          {state.versions.length ? <div className="universal-cms-revisions">
            <strong>Complete product version history</strong>
            {state.versions.map((version) => <button type="button" key={version.version} onClick={() => setSelectedVersion(version)}>Inspect v{version.version} · {version.source} · {version.recordedAt}</button>)}
            {selectedVersion ? <div>
              <p>Version {selectedVersion.version}: {selectedVersion.snapshot.label}</p>
              <pre>{JSON.stringify(selectedVersion.snapshot, null, 2)}</pre>
              <button type="button" disabled={busy || dirty} onClick={() => {
                if (window.confirm(`Restore the complete product from version ${selectedVersion.version} as a new version?`)) act("rollback", { version: selectedVersion.version, expectedPublished: state.published })
              }}>Restore complete product as new version</button>
            </div> : null}
          </div> : null}
          {state.legacyChanges?.length ? <div className="universal-cms-revisions">
            <strong>Earlier catalog audit records (preserved; predating complete snapshots)</strong>
            {state.legacyChanges.map((entry) => <details key={entry.id}>
              <summary>{entry.action} · {entry.createdAt}</summary>
              <pre>{JSON.stringify({ before: entry.before, after: entry.after }, null, 2)}</pre>
            </details>)}
          </div> : null}
        </fieldset> : null}
      </div>
      <div className="universal-cms-actions">
        <button type="button" disabled={busy || !values || !dirty || hasPendingRichText} onClick={() => act("save", { revision: state.draft?.revision ?? null, expectedPublished: state.published, snapshot: printDraftChanges(base, values) })}>Save Draft</button>
        <button type="button" disabled={busy || !state?.draft} onClick={() => {
          if (window.confirm("Discard this private draft?")) act("discard", { revision: state.draft.revision })
        }}>Discard Draft</button>
        <button type="button" className="publish" disabled={busy || !state?.draft || dirty || hasPendingRichText} onClick={() => {
          if (window.confirm("Publish this complete saved product?")) act("publish", { revision: state.draft.revision })
        }}>Publish Complete Product</button>
      </div>
    </aside>
  ), document.body)
}
