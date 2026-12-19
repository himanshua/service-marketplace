"use client"

import { useEffect, useMemo, useState } from "react"
import { createPortal } from "react-dom"
import { usePathname } from "next/navigation"
import { resolveEditingIdentity } from "../../lib/pageEditingRegistry"
import { getMediaUrl, getPublicMediaApiUrl } from "../../lib/reusableBlocks"
import ReusableBlocks from "./ReusableBlocks"

export default function CmsBlocksRenderer() {
  const pathname = usePathname()
  const [records, setRecords] = useState([])
  const [previewRecord, setPreviewRecord] = useState(null)
  const [target, setTarget] = useState(null)

  const identity = useMemo(() => (
    typeof window === "undefined" ? null : resolveEditingIdentity(window.location.hostname, pathname)
  ), [pathname])

  useEffect(() => {
    if (!identity) return
    setTarget(document.querySelector("main"))
    let cancelled = false
    fetch(`${getPublicMediaApiUrl()}?where[siteKey][in]=${encodeURIComponent(identity.siteKey)}&where[pageKey][equals]=${encodeURIComponent(identity.pageKey)}&where[visible][equals]=true&limit=100`, { cache: "no-store" })
      .then((response) => response.ok ? response.json() : null)
      .then((payload) => {
        if (!cancelled) setRecords((payload?.docs || []).filter((record) => record.status === "published" && Array.isArray(record.blocks) && record.blocks.length))
      })
      .catch(() => { if (!cancelled) setRecords([]) })
    return () => { cancelled = true }
  }, [identity])

  useEffect(() => {
    if (!identity) return
    const onPreview = (event) => {
      if (event.origin !== window.location.origin) return
      const record = event.data?.record
      if (event.data?.type !== "aheadterra-cms-preview" || record?.siteKey !== identity.siteKey || record?.pageKey !== identity.pageKey) return
      setPreviewRecord(record)
    }
    window.addEventListener("message", onPreview)
    return () => window.removeEventListener("message", onPreview)
  }, [identity])

  const published = records.flatMap((record) => record.blocks.map((block) => ({
    ...block,
    _sectionKey: record.sectionKey,
    imageUrl: getMediaUrl(block.image),
    items: (block.items || []).map((item) => ({ ...item, imageUrl: getMediaUrl(item.image) })),
  })))
  const active = previewRecord?.blocks
    ? previewRecord.blocks.map((block) => ({
        ...block,
        _sectionKey: previewRecord.sectionKey,
        imageUrl: getMediaUrl(block.image) || previewRecord._previewMediaLookup?.[String(block.image)] || "",
        items: (block.items || []).map((item) => ({
          ...item,
          imageUrl: getMediaUrl(item.image) || previewRecord._previewMediaLookup?.[String(item.image)] || "",
        })),
      }))
    : published

  if (!target || !active.length) return null
  return createPortal(
    <section className="cms-reusable-blocks" data-cms-reusable-blocks="true" aria-label="CMS reusable sections">
      <ReusableBlocks blocks={active} siteKey={identity.siteKey} pageKey={identity.pageKey} />
    </section>,
    target,
  )
}
