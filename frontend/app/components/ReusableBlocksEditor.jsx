"use client"

const defaults = {
  heroBlock: { blockType: "heroBlock", eyebrow: "", heading: "", subtitle: "", primaryLabel: "", primaryHref: "", secondaryLabel: "", secondaryHref: "", image: null, layout: "split" },
  featuresBlock: { blockType: "featuresBlock", heading: "", subtitle: "", layout: "grid", items: [{ id: "feature-1", title: "", description: "", image: null, icon: "" }] },
  contactFormBlock: { blockType: "contactFormBlock", heading: "", subtitle: "", showName: true, showEmail: true, showPhone: true, showMessage: true, submitLabel: "Send enquiry", enquiryType: "general-enquiry", successMessage: "Thanks. Your enquiry has been sent." },
}

function ImageSelect({ value, media, onChange }) {
  const selected = typeof value === "object" ? value?.id : value
  return <label>Optional PublicMedia image<select value={selected || ""} onChange={(event) => onChange(event.target.value || null)}>
    <option value="">Use no image</option>
    {media.map((item) => <option key={item.id} value={item.id}>{item.filename || item.altText || item.id}</option>)}
  </select></label>
}

function TextField({ label, value, onChange, multiline = false, maxLength = 500 }) {
  return <label>{label}{multiline
    ? <textarea rows={3} maxLength={maxLength} value={value || ""} onChange={(event) => onChange(event.target.value)} />
    : <input maxLength={maxLength} value={value || ""} onChange={(event) => onChange(event.target.value)} />}</label>
}

function HeroEditor({ block, media, update }) {
  return <>
    <TextField label="Eyebrow / Kicker" value={block.eyebrow} onChange={(eyebrow) => update({ eyebrow })} />
    <TextField label="Heading" value={block.heading} onChange={(heading) => update({ heading })} maxLength={200} />
    <TextField label="Subtitle" value={block.subtitle} multiline onChange={(subtitle) => update({ subtitle })} maxLength={1000} />
    <div className="universal-cms-grid">
      <TextField label="Primary label" value={block.primaryLabel} onChange={(primaryLabel) => update({ primaryLabel })} />
      <TextField label="Primary destination" value={block.primaryHref} onChange={(primaryHref) => update({ primaryHref })} />
      <TextField label="Secondary label" value={block.secondaryLabel} onChange={(secondaryLabel) => update({ secondaryLabel })} />
      <TextField label="Secondary destination" value={block.secondaryHref} onChange={(secondaryHref) => update({ secondaryHref })} />
    </div>
    <label>Responsive layout<select value={block.layout || "split"} onChange={(event) => update({ layout: event.target.value })}><option value="split">Split</option><option value="centered">Centered</option><option value="image-first">Image first</option></select></label>
    <ImageSelect value={block.image} media={media} onChange={(image) => update({ image })} />
  </>
}

function FeaturesEditor({ block, media, update }) {
  const items = block.items || []
  const updateItem = (index, patch) => update({ items: items.map((item, position) => position === index ? { ...item, ...patch } : item) })
  return <>
    <TextField label="Heading" value={block.heading} onChange={(heading) => update({ heading })} maxLength={200} />
    <TextField label="Subtitle" value={block.subtitle} multiline onChange={(subtitle) => update({ subtitle })} maxLength={1000} />
    <label>Responsive layout<select value={block.layout || "grid"} onChange={(event) => update({ layout: event.target.value })}><option value="grid">Grid</option><option value="columns">Columns</option><option value="stack">Stack</option></select></label>
    {items.map((item, index) => <fieldset key={item.id || index}><legend>Feature {index + 1}</legend>
      <TextField label="Title" value={item.title} onChange={(title) => updateItem(index, { title })} maxLength={160} />
      <TextField label="Description" value={item.description} multiline onChange={(description) => updateItem(index, { description })} maxLength={1000} />
      <TextField label="Optional icon label" value={item.icon} onChange={(icon) => updateItem(index, { icon })} maxLength={40} />
      <ImageSelect value={item.image} media={media} onChange={(image) => updateItem(index, { image })} />
      <button type="button" disabled={items.length <= 1} onClick={() => update({ items: items.filter((_, position) => position !== index) })}>Remove feature</button>
    </fieldset>)}
    <button type="button" disabled={items.length >= 12} onClick={() => update({ items: [...items, { id: `feature-${items.length + 1}`, title: "", description: "", image: null, icon: "" }] })}>Add feature</button>
  </>
}

function ContactEditor({ block, update }) {
  return <>
    <TextField label="Heading" value={block.heading} onChange={(heading) => update({ heading })} maxLength={200} />
    <TextField label="Subtitle" value={block.subtitle} multiline onChange={(subtitle) => update({ subtitle })} maxLength={1000} />
    {["showName", "showEmail", "showPhone", "showMessage"].map((field) => <label className="universal-cms-check" key={field}><input type="checkbox" checked={block[field] !== false} onChange={(event) => update({ [field]: event.target.checked })} />{field.replace("show", "Show ")}</label>)}
    <TextField label="Submit label" value={block.submitLabel} onChange={(submitLabel) => update({ submitLabel })} maxLength={80} />
    <TextField label="Enquiry type key" value={block.enquiryType} onChange={(enquiryType) => update({ enquiryType })} maxLength={80} />
    <TextField label="Success message" value={block.successMessage} onChange={(successMessage) => update({ successMessage })} maxLength={300} />
  </>
}

export default function ReusableBlocksEditor({ blocks = [], media = [], onChange, identity }) {
  const add = (blockType) => onChange([...blocks, { ...structuredClone(defaults[blockType]), id: `${identity.pageKey}-${blocks.length + 1}` }])
  const update = (index, patch) => onChange(blocks.map((block, position) => position === index ? { ...block, ...patch } : block))
  return <details className="universal-cms-reusable-blocks-editor">
    <summary>Reusable Blocks ({blocks.length})</summary>
    <p>Opt-in only. Configured blocks append after the existing page content; empty block data changes nothing.</p>
    <div className="universal-cms-item-image-actions">
      <button type="button" onClick={() => add("heroBlock")}>Add Hero</button>
      <button type="button" onClick={() => add("featuresBlock")}>Add Features</button>
      <button type="button" onClick={() => add("contactFormBlock")}>Add Contact Form</button>
    </div>
    {blocks.map((block, index) => <fieldset className="universal-cms-block-editor" key={block.id || index}>
      <legend>{block.blockType === "heroBlock" ? "Hero" : block.blockType === "featuresBlock" ? "Features" : "Contact Form"} block {index + 1}</legend>
      {block.blockType === "heroBlock" ? <HeroEditor block={block} media={media} update={(patch) => update(index, patch)} /> : null}
      {block.blockType === "featuresBlock" ? <FeaturesEditor block={block} media={media} update={(patch) => update(index, patch)} /> : null}
      {block.blockType === "contactFormBlock" ? <ContactEditor block={block} update={(patch) => update(index, patch)} /> : null}
      <button type="button" className="universal-cms-remove-image" onClick={() => onChange(blocks.filter((_, position) => position !== index))}>Remove block</button>
    </fieldset>)}
  </details>
}
