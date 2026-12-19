"use client"

import { useState } from "react"
import { safeBlockHref } from "../../lib/reusableBlocks"

function BlockImage({ imageUrl, alt, className = "" }) {
  return imageUrl ? <img className={className} src={imageUrl} alt={alt || ""} loading="lazy" /> : null
}

function HeroBlock({ block }) {
  const primaryHref = safeBlockHref(block.primaryHref)
  const secondaryHref = safeBlockHref(block.secondaryHref)
  return (
    <section className={`cms-hero-block cms-hero-${block.layout || "split"}`} data-block-type={block.blockType}>
      <div className="cms-block-copy">
        {block.eyebrow ? <p className="cms-block-eyebrow">{block.eyebrow}</p> : null}
        <h2>{block.heading}</h2>
        <p>{block.subtitle}</p>
        {(primaryHref || secondaryHref) ? <div className="cms-block-actions">
          {primaryHref ? <a className="cms-block-button primary" href={primaryHref}>{block.primaryLabel || "Continue"}</a> : null}
          {secondaryHref ? <a className="cms-block-button secondary" href={secondaryHref}>{block.secondaryLabel || "Learn more"}</a> : null}
        </div> : null}
      </div>
      {block.imageUrl ? <BlockImage className="cms-hero-image" imageUrl={block.imageUrl} alt={block.heading} /> : null}
    </section>
  )
}

function FeaturesBlock({ block }) {
  return (
    <section className={`cms-features-block cms-features-${block.layout || "grid"}`} data-block-type={block.blockType}>
      <div className="cms-block-heading"><h2>{block.heading}</h2>{block.subtitle ? <p>{block.subtitle}</p> : null}</div>
      <div className="cms-feature-items">
        {(block.items || []).map((item, index) => (
          <article className="cms-feature-item" key={item.id || index}>
            <BlockImage imageUrl={item.imageUrl} alt={item.title} />
            {item.icon && !item.imageUrl ? <span className="cms-feature-icon" aria-hidden="true">{item.icon}</span> : null}
            <h3>{item.title}</h3>
            <p>{item.description}</p>
          </article>
        ))}
      </div>
    </section>
  )
}

function ContactFormBlock({ block, siteKey, pageKey }) {
  const [status, setStatus] = useState("")
  const [sending, setSending] = useState(false)
  const submit = async (event) => {
    event.preventDefault()
    const form = event.currentTarget
    const values = Object.fromEntries(new FormData(form).entries())
    if (values.companyWebsite) return
    setSending(true)
    setStatus("")
    const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || ""}/api/enquiries`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: String(values.name || ""),
        email: String(values.email || ""),
        phone: String(values.phone || ""),
        message: String(values.message || ""),
        enquiryType: block.enquiryType,
        source: `${siteKey}:${pageKey}`,
      }),
    }).catch(() => null)
    const payload = await response?.json().catch(() => null)
    setSending(false)
    if (!response?.ok) {
      setStatus(payload?.message || "Unable to send your enquiry. Please try again.")
      return
    }
    form.reset()
    setStatus(block.successMessage || "Thanks. Your enquiry has been sent.")
  }
  return (
    <section className="cms-contact-block" data-block-type={block.blockType}>
      <div className="cms-block-heading"><h2>{block.heading}</h2>{block.subtitle ? <p>{block.subtitle}</p> : null}</div>
      <form onSubmit={submit}>
        {block.showName !== false ? <label>Name<input name="name" required minLength={2} maxLength={120} autoComplete="name" /></label> : null}
        {block.showEmail !== false ? <label>Email<input name="email" type="email" required maxLength={200} autoComplete="email" /></label> : null}
        {block.showPhone !== false ? <label>Phone<input name="phone" type="tel" required minLength={7} maxLength={30} autoComplete="tel" /></label> : null}
        {block.showMessage !== false ? <label>Message<textarea name="message" required minLength={10} maxLength={4000} /></label> : null}
        <label className="cms-honeypot" aria-hidden="true">Website<input name="companyWebsite" tabIndex={-1} autoComplete="off" /></label>
        <button type="submit" disabled={sending}>{sending ? "Sending..." : block.submitLabel || "Send enquiry"}</button>
        {status ? <p role="status">{status}</p> : null}
      </form>
    </section>
  )
}

export default function ReusableBlocks({ blocks, siteKey, pageKey }) {
  return <>
    {blocks.map((block, index) => block.blockType === "heroBlock"
      ? <HeroBlock block={block} key={block.id || index} />
      : block.blockType === "featuresBlock"
        ? <FeaturesBlock block={block} key={block.id || index} />
        : <ContactFormBlock block={block} key={block.id || index} siteKey={siteKey} pageKey={pageKey} />)}
  </>
}
