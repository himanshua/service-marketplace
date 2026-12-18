'use client'

import React, { useEffect, useMemo, useState } from 'react'
import { useAllFormFields, useFormModified } from '@payloadcms/ui'

const HOSTS: Record<string, string> = {
  aheadterra: 'https://aheadterra.com',
  astro: 'https://astro.aheadterra.com',
  travel: 'https://travel.aheadterra.com',
  dev: 'https://aheadterra.com',
  realty: 'https://aheadterra.com',
  tax: 'https://aheadterra.com',
  security: 'https://aheadterra.com',
  print: 'https://aheadterra.com',
}

function getFieldValue(fields: Record<string, any>, name: string) {
  return fields?.[name]?.value ?? ''
}

function getPreviewUrl(siteKey: string, pageKey: string) {
  const host = HOSTS[siteKey] || 'https://aheadterra.com'
  if (siteKey === 'print') {
    if (pageKey?.startsWith('print-detail-')) {
      const slug = pageKey.replace(/^print-detail-/, '').replace(/-/g, '-')
      return `${host}/print/${slug}`
    }
    return `${host}/print`
  }
  if (siteKey === 'travel') {
    if (!pageKey || pageKey === 'travel-home') return `${host}/`
    if (pageKey.startsWith('destinations-')) {
      const slug = pageKey.replace(/^destinations-/, '')
      const parts = slug.split('-')
      if (parts.length >= 2) return `${host}/destinations/${parts[0]}/${parts.slice(1).join('-')}`
    }
    return `${host}/${pageKey}`
  }
  if (pageKey === 'homepage' || !pageKey) return `${host}/`
  if (siteKey === 'dev') return `${host}/web-development`
  if (siteKey === 'realty') return `${host}/real-estate`
  if (siteKey === 'tax') return `${host}/tax-consultant`
  if (siteKey === 'security') return `${host}/security`
  if (siteKey === 'astro') {
    if (pageKey === 'astro-home') return `${host}/astro-home`
  }
  return `${host}/${pageKey}`
}

export default function WebsiteContentControls() {
  const [fieldMap] = useAllFormFields()
  const modified = useFormModified()
  const [previewOpen, setPreviewOpen] = useState(false)

  const values = useMemo(() => {
    return {
      siteKey: getFieldValue(fieldMap, 'siteKey'),
      pageKey: getFieldValue(fieldMap, 'pageKey'),
      sectionKey: getFieldValue(fieldMap, 'sectionKey'),
      status: getFieldValue(fieldMap, 'status'),
      title: getFieldValue(fieldMap, 'title'),
      subtitle: getFieldValue(fieldMap, 'subtitle'),
      ctaLabel: getFieldValue(fieldMap, 'ctaLabel'),
      ctaHref: getFieldValue(fieldMap, 'ctaHref'),
      ctaExternal: getFieldValue(fieldMap, 'ctaExternal'),
      imageAltOverride: getFieldValue(fieldMap, 'imageAltOverride'),
      fallbackImageSrc: getFieldValue(fieldMap, 'fallbackImageSrc'),
      image: getFieldValue(fieldMap, 'image'),
      richContent: getFieldValue(fieldMap, 'richContent'),
      items: getFieldValue(fieldMap, 'items'),
    }
  }, [fieldMap])

  useEffect(() => {
    if (!modified) return
    const beforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault()
      event.returnValue = ''
    }
    window.addEventListener('beforeunload', beforeUnload)
    return () => window.removeEventListener('beforeunload', beforeUnload)
  }, [modified])

  const closeEditor = () => {
    if (modified && !window.confirm('Discard unsaved changes and close this editor?')) return
    window.location.href = '/admin/collections/website-content'
  }

  const previewUrl = getPreviewUrl(String(values.siteKey || 'aheadterra'), String(values.pageKey || ''))

  const openPreview = () => {
    setPreviewOpen(true)
  }

  useEffect(() => {
    if (!previewOpen) return
    const iframe = document.querySelector<HTMLIFrameElement>('[data-aheadterra-cms-preview]')
    if (!iframe) return

    const sendPreview = () => {
      const origin = (() => {
        try { return new URL(previewUrl).origin } catch { return 'https://aheadterra.com' }
      })()
      iframe.contentWindow?.postMessage({
        type: 'aheadterra-cms-preview',
        record: { ...values, status: 'draft' },
      }, origin)
    }

    iframe.addEventListener('load', sendPreview)
    return () => iframe.removeEventListener('load', sendPreview)
  }, [previewOpen, previewUrl, values])

  return (
    <>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
        <button type="button" onClick={openPreview} style={{ border: '1px solid #cbd5e1', borderRadius: 6, background: '#fff', padding: '8px 12px', cursor: 'pointer' }}>
          Preview Draft
        </button>
        <button type="button" onClick={closeEditor} style={{ border: '1px solid #cbd5e1', borderRadius: 6, background: '#fff', padding: '8px 12px', cursor: 'pointer' }}>
          Close
        </button>
      </div>

      {previewOpen ? (
        <div role="dialog" aria-modal="true" style={{ position: 'fixed', inset: 0, zIndex: 9999, background: 'rgba(15,23,42,.72)', display: 'grid', placeItems: 'center', padding: 16 }}>
          <div style={{ width: 'min(1200px, calc(100vw - 32px))', height: 'min(800px, calc(100vh - 32px))', background: '#fff', borderRadius: 8, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
            <div style={{ height: 52, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 12px', borderBottom: '1px solid #e2e8f0' }}>
              <strong>Draft Preview — unsaved data is preview-only</strong>
              <button type="button" onClick={() => setPreviewOpen(false)} style={{ border: '1px solid #cbd5e1', borderRadius: 6, background: '#fff', padding: '8px 12px', cursor: 'pointer' }}>
                Close Preview
              </button>
            </div>
            <iframe
              data-aheadterra-cms-preview
              title="Website draft preview"
              src={previewUrl}
              style={{ border: 0, flex: 1, width: '100%', background: '#fff' }}
            />
          </div>
        </div>
      ) : null}
    </>
  )
}
