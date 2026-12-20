export function detectPageLanguage(value = '') {
  const text = String(value || '')
  const devanagari = (text.match(/[\u0900-\u097f]/g) || []).length
  const latin = (text.match(/[A-Za-z]/g) || []).length
  if (devanagari >= 12 && devanagari >= latin / 2) return 'hi'
  return 'en'
}

function safeLexicalText(value) {
  if (!value || typeof value !== 'object') return ''
  const root = value.root || value
  const visit = (node) => {
    if (!node || typeof node !== 'object') return ''
    if (node.type === 'text') return String(node.text || '')
    return Array.isArray(node.children) ? node.children.map(visit).filter(Boolean).join(' ') : ''
  }
  return visit(root).replace(/\s+/g, ' ').trim()
}

const SITE_PURPOSES = {
  aheadterra: 'AheadTerra centralized business, editorial, services and trust content',
  astro: 'AheadTerra astrology education, consultation and reading services',
  travel: 'AheadTerra travel planning, destination information and trip enquiries',
  dev: 'AheadTerra web development, software delivery and technical services',
  realty: 'AheadTerra real estate website and lead-generation services',
  tax: 'AheadTerra tax consultancy website and professional service presentation',
  security: 'AheadTerra security services, standards and practical enquiries',
  print: 'AheadTerra print services and product information',
}

export function buildPageAiContext(identity, record) {
  const sectionText = [
    record?.title,
    record?.subtitle,
    record?.ctaLabel,
    safeLexicalText(record?.richContent),
    ...(record?.items || []).flatMap((item) => [item?.label, item?.text]).filter(Boolean),
  ].filter(Boolean).join('\n').replace(/\s+/g, ' ').trim().slice(0, 12000)
  const seo = record?.seo || {}
  return {
    language: detectPageLanguage(sectionText),
    pagePurpose: SITE_PURPOSES[identity?.siteKey] || 'Approved AheadTerra website page',
    sectionText,
    seoContext: [
      seo.metaTitle ? `SEO title: ${seo.metaTitle}` : '',
      seo.metaDescription ? `SEO description: ${seo.metaDescription}` : '',
      seo.keywords ? `SEO keywords: ${seo.keywords}` : '',
      record?.canonicalUrl ? `Canonical: ${record.canonicalUrl}` : '',
    ].filter(Boolean).join('\n').slice(0, 1200),
    contentStructure: [
      `Section: ${identity?.pathname || '/'} / ${record?.sectionKey || ''}`,
      record?.blocks?.length ? `Reusable blocks: ${record.blocks.map((block) => block.blockType).join(', ')}` : 'Reusable blocks: none',
      Array.isArray(record?.items) ? `Visual items: ${record.items.length}` : 'Visual items: 0',
      record?.richContent ? 'Rich content: present' : 'Rich content: none',
    ].join('\n').slice(0, 1200),
  }
}
