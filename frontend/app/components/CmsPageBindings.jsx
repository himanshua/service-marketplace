"use client"

import { useEffect } from "react"
import { usePathname } from "next/navigation"
import { getPageEditingCapability, isGenericVisualSection, printingServicesRowId, resolveEditingIdentity } from "../../lib/pageEditingRegistry"
import { applyPrintStoreRepeatablePreview, applyRepeatablePreview } from "../../lib/cmsRepeatablePreview"
import { normalizePublicMediaUrl } from "../../lib/repeatableItemImage"
import { lexicalContentToSafeHtml } from "../../lib/lexicalContent"
import { applyGenericPageItems, applyPrintingCoverageCards, applyPrintingPageLinks, applyPrintingServicePoints, applyPrintingServicesSection, applySourceOverlay, captureEditablePageValues, rememberCodePageValues, PRINTING_COVERAGE_CARDS, PRINTING_DETAIL_TEXT, PRINTING_PAGE_LINKS, PRINTING_SERVICE_POINTS, PRINTING_SHOP_IMAGES } from "../../lib/pageVisualContent"
import { getSourceModeContract } from "../../lib/sourceModeContracts"
import { applyRealtyDirectRecord } from "../../lib/realtyDirectEditing"

function setMeta(nameOrProperty, content) {
  if (!content) return
  let meta = document.querySelector(`meta[name="${nameOrProperty}"], meta[property="${nameOrProperty}"]`)
  if (!meta) {
    meta = document.createElement('meta')
    meta.setAttribute(nameOrProperty.startsWith('og:') ? 'property' : 'name', nameOrProperty)
    document.head.appendChild(meta)
  }
  meta.setAttribute('content', content)
}

function applyRichContent(record, identity) {
  if (!record || record.richContent == null) return
  const sectionKey = String(record.sectionKey || '')
  const escapedSection = CSS.escape(sectionKey)
  let container = sectionKey
    ? document.querySelector(`[data-cms-section="${escapedSection}"] [data-cms-field="richContent"]`)
    : null
  if (!container && identity.siteKey !== 'print') {
    const section = sectionKey ? document.querySelector(`[data-cms-section="${escapedSection}"]`) : null
    container = section?.querySelector('[data-cms-rich-content]') || null
    if (!container) {
      container = document.createElement('div')
      container.dataset.cmsRichContent = sectionKey || 'page'
      if (section) {
        section.append(container)
      } else {
        const headingIndexes = { hero: 0, about: 1, services: 2, pricing: 3, cta: 5 }
        const heading = document.querySelectorAll('main h1, main h2, main h3')[headingIndexes[sectionKey] ?? 1]
        const sibling = heading?.nextElementSibling
        if (sibling && ['P', 'SPAN'].includes(sibling.tagName)) sibling.after(container)
        else heading?.after(container)
        if (!heading) document.querySelector('main')?.append(container)
      }
    }
  }
  if (container) {
    container.classList.add('at-cms-rich-content')
    container.innerHTML = lexicalContentToSafeHtml(record.richContent)
  }
}

export default function CmsPageBindings() {
  const pathname = usePathname()
  useEffect(() => {
    if (typeof window === "undefined") return

    let cancelled = false
    const identity = resolveEditingIdentity(window.location.hostname, pathname)
    if (getPageEditingCapability(identity) === 'hidden') return
    const sourceContract = getSourceModeContract({ ...identity, sectionKey: 'hero' })
      || getSourceModeContract({ ...identity, sectionKey: 'page-visual-1' })
    if (sourceContract) {
      rememberCodePageValues(document, identity, captureEditablePageValues(document, identity.pathname, sourceContract))
    }
    const codeObserver = sourceContract && document.querySelector('main') && typeof MutationObserver !== 'undefined'
      ? new MutationObserver(() => {
          rememberCodePageValues(document, identity, captureEditablePageValues(document, identity.pathname, sourceContract))
        })
      : null
    if (codeObserver) {
      codeObserver.observe(document.querySelector('main'), { childList: true, subtree: true })
    }
    let activePreviewRecord = null
    let previewReapplyTimer = null
    const previewObserver = new URLSearchParams(window.location.search).has('aheadterraPreviewNonce')
      && document.querySelector('main')
      && typeof MutationObserver !== 'undefined'
      ? new MutationObserver(() => {
          if (!activePreviewRecord?.richContent) return
          clearTimeout(previewReapplyTimer)
          previewReapplyTimer = setTimeout(() => {
            const expected = lexicalContentToSafeHtml(activePreviewRecord.richContent)
            const container = Array.from(document.querySelectorAll('[data-cms-rich-content]')).find(
              (element) => element.dataset.cmsRichContent === String(activePreviewRecord.sectionKey || 'page')
                || element.dataset.cmsRichContent === 'page',
            )
            if (!expected || container?.innerHTML === expected) return
            applyRichContent(activePreviewRecord, identity)
          }, 50)
        })
      : null
    previewObserver?.observe(document.querySelector('main'), { childList: true, subtree: true })

    const applyPreviewRecord = (record) => {
      if (!record || record.status !== 'draft') return
      if (String(record.siteKey || '') !== identity.siteKey) return
      if (String(record.pageKey || '') !== identity.pageKey) return

      const sectionKey = String(record.sectionKey || '')
      applyRichContent(record, identity)
      if (isGenericVisualSection(sectionKey)) {
        applyGenericPageItems(document, record, record._previewMediaLookup)
        if (identity.siteKey === 'realty' && identity.pageKey === 'realty-home') {
          applyRealtyDirectRecord(document, record, record._previewMediaLookup || {})
        }
        const contract = getSourceModeContract({ ...identity, sectionKey })
        if (contract) applySourceOverlay(document, record, record._previewMediaLookup, contract)
        applyRichContent(record, identity)
        return
      }
      const sourceContract = getSourceModeContract({ ...identity, sectionKey })
      if (sourceContract?.sourceKind === 'named-hero' && record.sourceOverlay) {
        applySourceOverlay(document, record, record._previewMediaLookup, sourceContract)
        applyRichContent(record, identity)
        return
      }
      if (identity.siteKey === 'aheadterra' && identity.pathname === '/printing-services' && sectionKey === PRINTING_PAGE_LINKS) {
        applyPrintingPageLinks(document, record)
        return
      }
      if (identity.siteKey === 'aheadterra' && identity.pathname === '/printing-services' && [PRINTING_SERVICE_POINTS, PRINTING_DETAIL_TEXT].includes(sectionKey)) {
        applyPrintingServicePoints(document, record)
        return
      }
      if (identity.siteKey === 'aheadterra' && identity.pathname === '/printing-services' && sectionKey === PRINTING_COVERAGE_CARDS) {
        applyPrintingCoverageCards(document, record)
        return
      }
      if (identity.siteKey === 'aheadterra' && identity.pathname === '/printing-services' && printingServicesRowId(sectionKey)) {
        applyPrintingServicesSection(document, record, record._previewMediaLookup)
        return
      }
      if (identity.siteKey === 'aheadterra' && identity.pathname === '/printing-services' && ['hero', 'about', ...PRINTING_SHOP_IMAGES].includes(sectionKey)) {
        applyPrintingServicesSection(document, record, record._previewMediaLookup)
        return
      }
      if (record.title) {
        const scopedHeading = sectionKey
          ? document.querySelector(`[data-cms-section="${CSS.escape(sectionKey)}"] [data-cms-field="title"]`)
          : null
        const heading = scopedHeading || (identity.siteKey === 'print' ? null : (sectionKey === 'hero' ? document.querySelector('main h1') : document.querySelector('main h1, main h2, main h3')))
        if (heading) heading.textContent = record.title
      }
      if (record.subtitle) {
        const scopedSubtitle = sectionKey
          ? document.querySelector(`[data-cms-section="${CSS.escape(sectionKey)}"] [data-cms-field="subtitle"]`)
          : null
        const subtitle = scopedSubtitle || (identity.siteKey === 'print' ? null : sectionKey === 'hero'
          ? document.querySelector('main h1')?.nextElementSibling
          : document.querySelector('main h1, main h2, main h3')?.nextElementSibling)
        if (subtitle) subtitle.textContent = record.subtitle
      }
      if (record.ctaLabel || record.ctaHref) {
        const scopedLink = sectionKey
          ? document.querySelector(`[data-cms-section="${CSS.escape(sectionKey)}"] [data-cms-field="cta-href"]`)
          : null
        const link = scopedLink || (identity.siteKey === 'print' ? null : document.querySelector('main a'))
        if (link) {
          if (record.ctaLabel) link.textContent = record.ctaLabel
          if (record.ctaHref) link.setAttribute('href', record.ctaHref)
          if (record.ctaExternal) link.setAttribute('target', '_blank')
        }
      }
      const previewImageSource = typeof record.image === 'object' && record.image?.url
        ? record.image.url
        : record._previewMediaLookup?.[String(record.image)] || record.fallbackImageSrc || ''
      const previewImageUrl = identity.siteKey === 'print' && identity.pathname.startsWith('/print/')
        ? normalizePublicMediaUrl(previewImageSource)
        : previewImageSource
      if (previewImageUrl) {
        const image = sectionKey
          ? document.querySelector(`[data-cms-section="${CSS.escape(sectionKey)}"] [data-cms-field="image"]`)
            || (identity.siteKey === 'print' ? null : document.querySelector('main [data-cms-section="hero"] img'))
          : document.querySelector('main img')
        if (image) {
          image.setAttribute('src', previewImageUrl)
          if (record.imageAltOverride) image.setAttribute('alt', record.imageAltOverride)
        }
      }
      if (Array.isArray(record.items) && record.items.length) {
        if (identity.siteKey === 'print' && identity.pathname === '/print') {
          applyPrintStoreRepeatablePreview(document, sectionKey, record.items)
        }
        if (sectionKey === 'product-catalog') {
          for (const item of record.items) {
            if (!item?.linkHref) continue
            const href = String(item.linkHref)
            const card = Array.from(document.querySelectorAll('.catalog-card')).find((entry) => entry.querySelector(`a[href="${CSS.escape(href)}"]`))
            if (!card) continue
            const title = card.querySelector('h3')
            const description = card.querySelector('span')
            if (title && item.label) title.textContent = item.label
            if (description && item.text) description.textContent = item.text
            const imageUrl = typeof item.image === 'object' && item.image?.url
              ? item.image.url
              : record._previewMediaLookup?.[String(item.image)] || ''
            if (imageUrl) {
              const photo = card.querySelector('.catalog-photo-wrap')
              if (photo) photo.style.backgroundImage = `url(${imageUrl})`
            }
          }
        }
        applyRepeatablePreview(document, sectionKey, identity.siteKey, record.items, CSS.escape)
      }
    }

    const onPreviewMessage = (event) => {
      const allowedOrigins = ['https://cms.aheadterra.com', 'http://localhost:3001', 'http://localhost:3002', window.location.origin]
      if (!allowedOrigins.includes(event.origin)) return
      if (event.data?.type !== 'aheadterra-cms-preview') return
      const previewNonce = new URLSearchParams(window.location.search).get('aheadterraPreviewNonce')
      if (previewNonce && String(event.data.nonce || '') !== previewNonce) return
      activePreviewRecord = event.data.record
      applyPreviewRecord(event.data.record)
    }

    const notifyPreviewReady = () => {
      if (!cancelled && window.parent !== window) {
        const nonce = new URLSearchParams(window.location.search).get('aheadterraPreviewNonce')
        window.parent.postMessage({ type: 'aheadterra-cms-preview-ready', pathname: identity.pathname, nonce }, '*')
      }
    }
    window.addEventListener('message', onPreviewMessage)
    notifyPreviewReady()

    const apply = async () => {
      const query = `?where[siteKey][in]=${encodeURIComponent(identity.siteKey)}&where[pageKey][equals]=${encodeURIComponent(identity.pageKey)}&where[visible][equals]=true&limit=100`
      const response = await fetch(`/api/website-content${query}`, { cache: 'no-store' }).catch(() => null)
      if (cancelled || !response?.ok) return

      const payload = await response.json().catch(() => null)
      if (cancelled) return
      const docs = Array.isArray(payload?.docs) ? payload.docs.filter((doc) => doc.status === 'published' && doc.visible !== false) : []

      const sectionHeadingIndexes = { hero: 0, about: 1, services: 2, 'product-catalog': 1, pricing: 2, 'order-process': 3, 'zodiac-rose-mapping': 4, 'featured-print': 1, cta: 5 }

      for (const record of docs) {
        const sectionKey = String(record.sectionKey || '')
        if (!sectionKey || ['seo','faq','gallery','navigation','content-cards'].includes(sectionKey)) continue
        applyRichContent(record, identity)
        if (isGenericVisualSection(sectionKey)) {
          applyGenericPageItems(document, record)
          if (identity.siteKey === 'realty' && identity.pageKey === 'realty-home') {
            applyRealtyDirectRecord(document, record)
          }
          const contract = getSourceModeContract({ ...identity, sectionKey })
          if (contract) applySourceOverlay(document, record, undefined, contract)
          applyRichContent(record, identity)
          continue
        }
        const sourceContract = getSourceModeContract({ ...identity, sectionKey })
        if (sourceContract?.sourceKind === 'named-hero' && record.sourceOverlay) {
          applySourceOverlay(document, record, undefined, sourceContract)
          applyRichContent(record, identity)
          continue
        }
        if (identity.siteKey === 'aheadterra' && identity.pathname === '/printing-services' && sectionKey === PRINTING_PAGE_LINKS) {
          applyPrintingPageLinks(document, record)
          continue
        }
        if (identity.siteKey === 'aheadterra' && identity.pathname === '/printing-services' && [PRINTING_SERVICE_POINTS, PRINTING_DETAIL_TEXT].includes(sectionKey)) {
          applyPrintingServicePoints(document, record)
          continue
        }
        if (identity.siteKey === 'aheadterra' && identity.pathname === '/printing-services' && sectionKey === PRINTING_COVERAGE_CARDS) {
          applyPrintingCoverageCards(document, record)
          continue
        }
        if (identity.siteKey === 'aheadterra' && identity.pathname === '/printing-services' && printingServicesRowId(sectionKey)) {
          applyPrintingServicesSection(document, record)
          continue
        }
        if (identity.siteKey === 'aheadterra' && identity.pathname === '/printing-services' && ['hero', 'about', ...PRINTING_SHOP_IMAGES].includes(sectionKey)) {
          applyPrintingServicesSection(document, record)
          continue
        }
        if (document.querySelector(`[data-cms-section="${CSS.escape(sectionKey)}"]`)) continue

        const headings = Array.from(document.querySelectorAll('main h1, main h2, main h3'))
        const index = Object.prototype.hasOwnProperty.call(sectionHeadingIndexes, sectionKey) ? sectionHeadingIndexes[sectionKey] : 1
        const heading = headings[index]
        if (heading && record.title) heading.textContent = record.title
        if (heading && record.subtitle) {
          const sibling = heading.nextElementSibling
          if (sibling && ['P','SPAN'].includes(sibling.tagName)) sibling.textContent = record.subtitle
        }
        if (record.ctaLabel || record.ctaHref) {
          const links = Array.from(document.querySelectorAll('main a'))
          const link = links[Math.min(Math.max(sectionKey === 'cta' ? 0 : index, 0), links.length - 1)]
          if (link) {
            if (record.ctaLabel) link.textContent = record.ctaLabel
            if (record.ctaHref) link.setAttribute('href', record.ctaHref)
            if (record.ctaExternal) link.setAttribute('target', '_blank')
          }
        }
      }

      const hero = docs.find((record) => record.sectionKey === 'hero')
      if (hero && !(identity.siteKey === 'aheadterra' && identity.pathname === '/printing-services')) {
        if (!document.querySelector('[data-cms-section="hero"][data-cms-field="title"]') && hero.title) {
          const heading = document.querySelector('main h1')
          if (heading) heading.textContent = hero.title
        }
        if (!document.querySelector('[data-cms-section="hero"][data-cms-field="subtitle"]') && hero.subtitle) {
          const mainHeading = document.querySelector('main h1')
          if (mainHeading) {
            const next = mainHeading.nextElementSibling
            if (next && next.tagName === 'P') next.textContent = hero.subtitle
          }
        }
        if (!(identity.siteKey === 'print' && identity.pathname.startsWith('/print/')) && hero.image && typeof hero.image === 'object' && hero.image.url) {
          const image = document.querySelector('main [data-cms-section="hero"] [data-cms-field="image"]') || document.querySelector('main img')
          if (image) {
            image.setAttribute('src', hero.image.url)
            if (hero.imageAltOverride) image.setAttribute('alt', hero.imageAltOverride)
          }
        }
        if (hero.ctaLabel || hero.ctaHref) {
          const actions = document.querySelector('[data-cms-section="hero"] [data-cms-field="cta-href"]')
          if (actions) {
            if (hero.ctaHref) actions.setAttribute('href', hero.ctaHref)
            if (hero.ctaExternal) actions.setAttribute('target', '_blank')
          }
        }
      }

      const faq = docs.find((record) => record.sectionKey === 'faq')
      if (faq?.items?.length) {
        const container = document.querySelector('[data-cms-section="faq"] [data-cms-repeatable="faq"]')
        if (container) {
          container.replaceChildren(...faq.items
            .slice().sort((a, b) => Number(a.sortOrder || 0) - Number(b.sortOrder || 0))
            .filter((item) => item.label || item.text)
            .map((item) => {
              const details = document.createElement('details')
              const summary = document.createElement('summary')
              summary.textContent = item.label || ''
              const paragraph = document.createElement('p')
              paragraph.textContent = item.text || ''
              details.append(summary, paragraph)
              return details
            }))
        }
      }

      const gallery = docs.find((record) => record.sectionKey === 'gallery')
      if (gallery?.items?.length) {
        const container = document.querySelector('[data-cms-section="gallery"] [data-cms-repeatable="gallery"]')
        if (container) {
          container.replaceChildren(...gallery.items.slice().sort((a, b) => Number(a.sortOrder || 0) - Number(b.sortOrder || 0)).filter((item) => item.label || item.text).map((item) => {
            const figure = document.createElement('figure')
            if (item.image?.url) { const img = document.createElement('img'); img.src = item.image.url; img.alt = item.imageAltOverride || item.label || 'CMS gallery image'; img.loading = 'lazy'; figure.append(img) }
            const caption = document.createElement('figcaption')
            caption.textContent = item.label || item.text || ''
            figure.append(caption)
            return figure
          }))
        }
      }

      const navigation = docs.find((record) => record.sectionKey === 'navigation')
      if (navigation?.items?.length) {
        const container = document.querySelector('[data-cms-section="navigation"] [data-cms-repeatable="navigation"]')
        if (container) {
          container.replaceChildren(...navigation.items.slice().sort((a, b) => Number(a.sortOrder || 0) - Number(b.sortOrder || 0)).filter((item) => item.label || item.text).map((item) => {
            const link = document.createElement('a')
            link.textContent = item.linkLabel || item.label || 'Link'
            link.setAttribute('href', item.linkHref || item.text || '#')
            return link
          }))
        }
      }

      const attractions = docs.find((record) => record.sectionKey === 'attractions')
      if (attractions?.items?.length) {
        const container = document.querySelector('[data-cms-section="attractions"] [data-cms-repeatable="attractions"]')
        if (container) container.replaceChildren(...attractions.items.slice().sort((a,b) => Number(a.sortOrder || 0) - Number(b.sortOrder || 0)).map((item) => { const article=document.createElement('article'); const heading=document.createElement('h3'); const paragraph=document.createElement('p'); heading.textContent=item.label||''; paragraph.textContent=item.text||''; article.append(heading,paragraph); if(item.image?.url){const img=document.createElement('img');img.src=item.image.url;img.alt=item.imageAltOverride||item.label||'Destination image';article.prepend(img)} return article }))
      }

      const experiences = docs.find((record) => record.sectionKey === 'experiences')
      if (experiences?.items?.length) {
        const container = document.querySelector('[data-cms-section="experiences"] [data-cms-repeatable="experiences"]')
        if (container) container.replaceChildren(...experiences.items.slice().sort((a,b) => Number(a.sortOrder || 0) - Number(b.sortOrder || 0)).map((item) => { const article=document.createElement('article'); const heading=document.createElement('h3'); const paragraph=document.createElement('p'); heading.textContent=item.label||''; paragraph.textContent=item.text||''; article.append(heading,paragraph); if(item.image?.url){const img=document.createElement('img');img.src=item.image.url;img.alt=item.imageAltOverride||item.label||'Experience image';article.prepend(img)} return article }))
      }

      const itinerary = docs.find((record) => record.sectionKey === 'itinerary')
      if (itinerary?.items?.length) {
        const container = document.querySelector('[data-cms-section="itinerary"] [data-cms-repeatable="itinerary"]')
        if (container) container.replaceChildren(...itinerary.items.slice().sort((a,b) => Number(a.sortOrder || 0) - Number(b.sortOrder || 0)).map((item) => { const li=document.createElement('li'); li.textContent=item.text||item.label||''; return li }))
      }

      const related = docs.find((record) => record.sectionKey === 'related-destinations')
      if (related?.items?.length) {
        const container = document.querySelector('[data-cms-section="related-destinations"] [data-cms-repeatable="related-destinations"]')
        if (container) container.replaceChildren(...related.items.slice().sort((a,b) => Number(a.sortOrder || 0) - Number(b.sortOrder || 0)).map((item) => { const link=document.createElement('a'); link.textContent=item.label||item.text||'Nearby destination'; link.setAttribute('href',item.linkHref||item.text||'#'); if(item.image?.url){const img=document.createElement('img');img.src=item.image.url;img.alt=item.imageAltOverride||item.label||'Destination';link.prepend(img)} return link }))
      }

      const cards = docs.find((record) => record.sectionKey === 'content-cards')
      if (cards?.items?.length) {
        const container = document.querySelector('[data-cms-section="content-cards"] [data-cms-repeatable="content-cards"]')
        if (container) {
          container.replaceChildren(...cards.items
            .slice().sort((a, b) => Number(a.sortOrder || 0) - Number(b.sortOrder || 0))
            .filter((item) => item.label || item.text)
            .map((item) => {
              const article = document.createElement('article')
              const heading = document.createElement('h3')
              heading.textContent = item.label || ''
              const paragraph = document.createElement('p')
              paragraph.textContent = item.text || ''
              article.append(heading, paragraph)
              return article
            }))
        }
      }

      const orderProcess = docs.find((record) => record.sectionKey === 'order-process')
      if (orderProcess?.items?.length) {
        const container = document.querySelector('[data-cms-section="order-process"]')
        if (container) {
          container.replaceChildren(...orderProcess.items.slice().sort((a,b) => Number(a.sortOrder || 0) - Number(b.sortOrder || 0)).map((item) => {
            const article = document.createElement('article')
            const heading = document.createElement('h2')
            const paragraph = document.createElement('p')
            heading.textContent = item.label || ''
            paragraph.textContent = item.text || ''
            article.append(heading, paragraph)
            return article
          }))
        }
      }

      const services = docs.find((record) => record.sectionKey === 'services')
      if (services?.items?.length) {
        const container = document.querySelector('[data-cms-section="services"] [data-cms-repeatable="services"]') || document.querySelector('[data-cms-section="services"]')
        if (container) {
          container.replaceChildren(...services.items.slice().sort((a,b) => Number(a.sortOrder || 0) - Number(b.sortOrder || 0)).map((item) => {
            const article = document.createElement('article')
            const heading = document.createElement('h2')
            const paragraph = document.createElement('p')
            heading.textContent = item.label || ''
            paragraph.textContent = item.text || ''
            article.append(heading, paragraph)
            return article
          }))
        }
      }
    }

    if (identity.siteKey !== 'print') apply().then(notifyPreviewReady)
    return () => {
      cancelled = true
      codeObserver?.disconnect()
      previewObserver?.disconnect()
      clearTimeout(previewReapplyTimer)
      window.removeEventListener('message', onPreviewMessage)
    }
  }, [pathname])

  return null
}
