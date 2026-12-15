export const HOST_SITE_MAP = {
  'aheadterra.com': 'aheadterra',
  'astro.aheadterra.com': 'astro',
  'travel.aheadterra.com': 'travel',
  'dev.aheadterra.com': 'dev',
  'realty.aheadterra.com': 'realty',
  'tax.aheadterra.com': 'tax',
  'security.aheadterra.com': 'security',
  'print.aheadterra.com': 'print',
}

export function resolveEditingIdentity(hostname = '', pathname = '/') {
  const host = String(hostname || '').toLowerCase().split(':')[0]
  const siteKey = HOST_SITE_MAP[host] || (host.endsWith('.aheadterra.com') ? host.split('.')[0] : 'aheadterra')

  let route = String(pathname || '/').replace(/\/+/g, '/').replace(/\/$/, '') || '/'
  if (route === '/') route = '/'

  const resolvedSiteKey = route === '/print' || route.startsWith('/print/') ? 'print' : siteKey
  let pageKey = route === '/'
    ? (resolvedSiteKey === 'aheadterra' ? 'homepage' : `${resolvedSiteKey}-home`)
    : route.slice(1).replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').toLowerCase()

  if (route === '/print') pageKey = 'print-store'
  if (route.startsWith('/print/')) pageKey = `print-detail-${route.slice('/print/'.length).replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').toLowerCase()}`

  return { siteKey: resolvedSiteKey, pageKey, pathname: route }
}

export function getPageSectionDefinitions({ siteKey, pageKey, pathname }) {
  if (siteKey === 'print' || pageKey === 'print-store' || pathname === '/print' || pathname?.startsWith('/print/')) {
    if (pathname?.startsWith('/print/') && pathname !== '/print') {
      return [
        ['hero', 'Product Hero'],
        ['product-catalog', 'Product Details'],
        ['gallery', 'Product Gallery'],
        ['pricing', 'Product Pricing'],
        ['order-process', 'Order Process'],
        ['faq', 'Product FAQ'],
        ['cta', 'Product CTA'],
        ['seo', 'SEO Metadata'],
      ]
    }
    return [
      ['hero', 'Hero'],
      ['featured-print', 'Featured Print'],
      ['product-catalog', 'Product Catalog'],
      ['pricing', 'Pricing'],
      ['order-process', 'Order Process'],
      ['zodiac-rose-mapping', 'Zodiac Rose Mapping'],
    ]
  }

  if (siteKey === 'travel') {
    if (pathname?.startsWith('/destinations/')) {
      return [
        ['hero', 'Destination Hero'],
        ['about', 'Destination Overview'],
        ['attractions', 'Attractions'],
        ['itinerary', 'Itinerary'],
        ['gallery', 'Photo Gallery'],
        ['faq', 'FAQ'],
        ['cta', 'Trip CTA'],
        ['related-destinations', 'Related Destinations'],
        ['seo', 'SEO Metadata'],
      ]
    }

    return [
      ['hero', 'Hero'],
      ['featured-destinations', 'Featured Destinations'],
      ['content-cards', 'Content Cards'],
      ['gallery', 'Gallery'],
      ['faq', 'FAQ'],
      ['cta', 'Call to Action'],
      ['seo', 'SEO Metadata'],
      ['navigation', 'Navigation'],
    ]
  }

  if (siteKey === 'astro') {
    if (/\/(bphs|brihat|chapter|graha|gochara|tarot|online-astrology-consultation|[1-9]|1[0-9]|20)(\/|$)/i.test(pathname || '/')) {
      return [
        ['hero', 'Page Hero'],
        ['about', 'Overview'],
        ['services', 'Services'],
        ['content-cards', 'Astrology Cards'],
        ['gallery', 'Gallery'],
        ['faq', 'FAQ'],
        ['cta', 'Consultation CTA'],
        ['seo', 'SEO Metadata'],
        ['navigation', 'Page Navigation'],
      ]
    }
    return [
      ['hero', 'Hero'],
      ['services', 'Services'],
      ['content-cards', 'Content Cards'],
      ['gallery', 'Gallery'],
      ['faq', 'FAQ'],
      ['cta', 'Call to Action'],
      ['seo', 'SEO Metadata'],
      ['navigation', 'Navigation'],
    ]
  }

  if (/\/(printing-services|furniture-services|cctv-camera-installation|acrylic-led-acp|diwali-backlit-acrylic|realtor-templates|travel-guide|travel-partner|hotels|cab|taj-mahal-agra-from-lucknow|how-to-order|cancellation-policy|refund-policy|privacy|standards|terms|service-disclaimer|business-compliance)(\/|$)/i.test(pathname || '/')) {
    return [
      ['hero', 'Hero'],
      ['about', 'Overview'],
      ['services', 'Services'],
      ['pricing', 'Pricing'],
      ['content-cards', 'Cards'],
      ['gallery', 'Gallery'],
      ['faq', 'FAQ'],
      ['cta', 'Call to Action'],
      ['seo', 'SEO Metadata'],
      ['navigation', 'Navigation'],
    ]
  }

  if (/\/(privacy|refund-policy|cancellation-policy|terms|standards|service-disclaimer|how-to-order)(\/|$)/i.test(pathname || '/')) {
    return [
      ['hero', 'Page Hero'],
      ['about', 'Policy or Information Overview'],
      ['content-cards', 'Information Cards'],
      ['faq', 'FAQ'],
      ['cta', 'Call to Action'],
      ['navigation', 'Navigation'],
      ['seo', 'SEO Metadata'],
    ]
  }

  return [
    ['hero', 'Hero'],
    ['about', 'About'],
    ['content-cards', 'Content Cards'],
    ['gallery', 'Gallery'],
    ['faq', 'FAQ'],
    ['cta', 'Call to Action'],
    ['seo', 'SEO Metadata'],
    ['navigation', 'Navigation'],
  ]
}

export function emptyEditingRecord({ siteKey, pageKey, sectionKey }) {
  return {
    siteKey,
    pageKey,
    sectionKey,
    status: 'draft',
    visible: true,
    title: '',
    subtitle: '',
    richContent: null,
    ctaLabel: '',
    ctaHref: '',
    ctaExternal: false,
    image: null,
    imageAltOverride: '',
    fallbackImageSrc: '',
    objectFit: 'cover',
    width: null,
    height: null,
    loading: 'lazy',
    sortOrder: 0,
    items: [],
    seoTitle: '',
    seoDescription: '',
    seoKeywords: [],
    canonicalUrl: '',
    scheduledAt: null,
  }
}
