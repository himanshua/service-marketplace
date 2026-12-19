export const REALTY_DIRECT_CONTRACT_KEY = 'realty-home-direct-v1'

export const REALTY_DIRECT_NODES = [
  { bindingKey: 'realty-home:hero-title', recordBindingKey: 'named-hero:title', sectionKey: 'hero', kind: 'text', editorLabel: 'Hero Heading', control: 'input', selector: '[data-cms-realty-home-key="hero-title"]', field: 'title' },
  { bindingKey: 'realty-home:hero-subtitle', recordBindingKey: 'named-hero:subtitle', sectionKey: 'hero', kind: 'text', editorLabel: 'Hero Description', control: 'textarea', selector: '[data-cms-realty-home-key="hero-subtitle"]', field: 'subtitle' },
  { bindingKey: 'realty-home:hero-primary-label', recordBindingKey: 'named-hero:primary-link', sectionKey: 'hero', kind: 'link', editorLabel: 'WhatsApp Button Label', control: 'input', selector: '[data-cms-realty-home-key="hero-primary-label"]', field: 'ctaLabel', hrefField: 'ctaHref', lockedHref: 'https://wa.me/919336254564' },
  { bindingKey: 'realty-home:hero-secondary-label', recordBindingKey: 'named-hero:secondary-link', sectionKey: 'hero', kind: 'link', editorLabel: 'Checkout Button Label', control: 'input', selector: '[data-cms-realty-home-key="hero-secondary-label"]', lockedHref: '/pay/checkout' },

  { bindingKey: 'realty-home:primary-image', sectionKey: 'page-visual-1', kind: 'image', editorLabel: 'Property Showcase Image', selector: '[data-cms-realty-home-key="primary-image"]' },
  { bindingKey: 'realty-home:image-badge', sectionKey: 'page-visual-1', kind: 'text', editorLabel: 'Image Link Badge', control: 'input', selector: '[data-cms-realty-home-key="image-badge"]' },
  { bindingKey: 'realty-home:share-label', sectionKey: 'page-visual-1', kind: 'text', editorLabel: 'Share Prompt', control: 'input', selector: '[data-cms-realty-home-key="share-label"]' },
  { bindingKey: 'realty-home:profile-title', sectionKey: 'page-visual-1', kind: 'text', editorLabel: 'Business Name', control: 'input', selector: '[data-cms-realty-home-key="profile-title"]' },
  { bindingKey: 'realty-home:profile-credentials', sectionKey: 'page-visual-1', kind: 'text', editorLabel: 'Profile Credentials', control: 'input', selector: '[data-cms-realty-home-key="profile-credentials"]' },
  { bindingKey: 'realty-home:profile-role', sectionKey: 'page-visual-1', kind: 'text', editorLabel: 'Profile Role', control: 'input', selector: '[data-cms-realty-home-key="profile-role"]' },
  { bindingKey: 'realty-home:profile-summary', sectionKey: 'page-visual-1', kind: 'text', editorLabel: 'Profile Description', control: 'textarea', selector: '[data-cms-realty-home-key="profile-summary"]' },
  { bindingKey: 'realty-home:features-title', sectionKey: 'page-visual-1', kind: 'text', editorLabel: 'Feature Section Title', control: 'input', selector: '[data-cms-realty-home-key="features-title"]' },
  { bindingKey: 'realty-home:feature-showcase', sectionKey: 'page-visual-1', kind: 'text', editorLabel: 'Property Showcase Feature', control: 'textarea', selector: '[data-cms-realty-home-key="feature-showcase"]' },
  { bindingKey: 'realty-home:feature-leads', sectionKey: 'page-visual-1', kind: 'text', editorLabel: 'WhatsApp Leads Feature', control: 'textarea', selector: '[data-cms-realty-home-key="feature-leads"]' },
  { bindingKey: 'realty-home:feature-responsive', sectionKey: 'page-visual-1', kind: 'text', editorLabel: 'Mobile and SEO Feature', control: 'textarea', selector: '[data-cms-realty-home-key="feature-responsive"]' },
  { bindingKey: 'realty-home:whatsapp-label', sectionKey: 'page-visual-1', kind: 'link', editorLabel: 'Chat WhatsApp Button Label', control: 'input', selector: '[data-cms-realty-home-key="whatsapp-label"]', lockedHref: 'https://wa.me/919336254564' },
  { bindingKey: 'realty-home:paypal-label', sectionKey: 'page-visual-1', kind: 'link', editorLabel: 'PayPal Button Label', control: 'input', selector: '[data-cms-realty-home-key="paypal-label"]', lockedHref: 'https://paypal.me/himanshutiwari?locale.x=en_GB&country.x=IN' },
  { bindingKey: 'realty-home:checkout-label', sectionKey: 'page-visual-1', kind: 'link', editorLabel: 'Card Checkout Button Label', control: 'input', selector: '[data-cms-realty-home-key="checkout-label"]', lockedHref: '/pay/checkout' },
  { bindingKey: 'realty-home:profile-image', sectionKey: 'page-visual-1', kind: 'image', editorLabel: 'Profile Image', selector: '[data-cms-realty-home-key="profile-image"]' },
  { bindingKey: 'realty-home:audience-title', sectionKey: 'page-visual-1', kind: 'text', editorLabel: 'About Section Heading', control: 'input', selector: '[data-cms-realty-home-key="audience-title"]' },
  { bindingKey: 'realty-home:audience-copy', sectionKey: 'page-visual-1', kind: 'text', editorLabel: 'About Section Description', control: 'textarea', selector: '[data-cms-realty-home-key="audience-copy"]' },
  { bindingKey: 'realty-home:launch-copy', sectionKey: 'page-visual-1', kind: 'text', editorLabel: 'Project Launch Description', control: 'textarea', selector: '[data-cms-realty-home-key="launch-copy"]' },
  { bindingKey: 'realty-home:email-prefix', sectionKey: 'page-visual-1', kind: 'text', editorLabel: 'Email Label', control: 'input', selector: '[data-cms-realty-home-key="email-prefix"]' },
  { bindingKey: 'realty-home:email-label', sectionKey: 'page-visual-1', kind: 'link', editorLabel: 'Email Display Link', control: 'input', selector: '[data-cms-realty-home-key="email-label"]', lockedHref: 'mailto:himanshu@aheadterra.com' },
  { bindingKey: 'realty-home:footer-copy', sectionKey: 'page-visual-1', kind: 'text', editorLabel: 'Footer Text', control: 'textarea', selector: '[data-cms-realty-home-key="footer-copy"]' },
  { bindingKey: 'realty-home:footer-contact-label', sectionKey: 'page-visual-1', kind: 'link', editorLabel: 'Footer Contact Link', control: 'input', selector: '[data-cms-realty-home-key="footer-contact-label"]', lockedHref: 'mailto:himanshu@aheadterra.com' },
]

export const REALTY_DIRECT_SECTION_KEYS = [...new Set(REALTY_DIRECT_NODES.map((node) => node.sectionKey))]

export function isRealtyDirectIdentity(identity) {
  return identity?.siteKey === 'realty' && identity?.pageKey === 'realty-home' && identity?.pathname === '/'
}

export function getRealtyDirectNodes(identity) {
  return isRealtyDirectIdentity(identity) ? REALTY_DIRECT_NODES : []
}

export function getRealtyDirectNode(bindingKey) {
  return REALTY_DIRECT_NODES.find((node) => node.bindingKey === bindingKey || node.recordBindingKey === bindingKey) || null
}

export function sanitizeDirectText(value) {
  return String(value || '')
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 10000)
}

export function captureRealtyDirectValues(document, identity) {
  if (!isRealtyDirectIdentity(identity)) return {}
  const hero = { sectionKey: 'hero', items: [], visualNodes: [] }
  const page = { sectionKey: 'page-visual-1', items: [], visualNodes: [] }
  for (const node of getRealtyDirectNodes(identity)) {
    const element = document.querySelector?.(node.selector)
    if (!element) continue
    const isImage = node.kind === 'image'
    const value = sanitizeDirectText(isImage ? element.getAttribute?.('alt') : element.textContent)
    const href = node.kind === 'link' ? element.getAttribute?.('href') || '' : ''
    const item = {
      label: node.bindingKey,
      text: value,
      ...(node.kind === 'link' ? { linkHref: href } : {}),
      sortOrder: (node.sectionKey === 'hero' ? hero.items.length : page.items.length),
    }
    const visualNode = {
      ...item,
      bindingKey: node.bindingKey,
      explicitKey: node.bindingKey,
      kind: node.kind,
      element,
      target: element,
      tagName: element.tagName.toLowerCase(),
      linkHref: href,
      imageSrc: isImage ? element.currentSrc || element.getAttribute?.('src') || '' : '',
      shapeFingerprint: `realty-direct:${node.bindingKey}`,
    }
    const target = node.sectionKey === 'hero' ? hero : page
    target.items.push(item)
    target.visualNodes.push(visualNode)
  }
  return {
    hero: {
      ...hero,
      title: hero.items.find((item) => item.label === 'realty-home:hero-title')?.text || '',
      subtitle: hero.items.find((item) => item.label === 'realty-home:hero-subtitle')?.text || '',
      ctaLabel: hero.items.find((item) => item.label === 'realty-home:hero-primary-label')?.text || '',
      ctaHref: 'https://wa.me/919336254564',
    },
    'page-visual-1': {
      ...page,
      directEditingContractKey: REALTY_DIRECT_CONTRACT_KEY,
    },
  }
}

export function applyRealtyDirectRecord(document, record, mediaLookup = {}) {
  if (!record || !REALTY_DIRECT_SECTION_KEYS.includes(record.sectionKey)) return 0
  let applied = 0
  for (const node of REALTY_DIRECT_NODES.filter((entry) => entry.sectionKey === record.sectionKey)) {
    const element = document.querySelector?.(node.selector)
    const item = (record.items || []).find((entry) => entry.label === (node.recordBindingKey || node.bindingKey))
    const fieldValue = node.field ? record[node.field] : undefined
    if (!element || (!item && fieldValue == null)) continue
    if (node.kind === 'image') {
      if (!item) continue
      const imageId = typeof item.image === 'object' ? item.image?.id : item.image
      const source = typeof item.image === 'object' && item.image?.url
        ? item.image.url
        : imageId ? mediaLookup[String(imageId)] : ''
      if (source) element.setAttribute('src', source)
      if (item.text) element.setAttribute('alt', item.text)
    } else if (element !== document.activeElement && (item?.text != null || fieldValue != null)) {
      element.textContent = String(fieldValue !== '' && fieldValue != null ? fieldValue : item?.text ?? '')
    }
    if (node.kind === 'link' && node.lockedHref && node.lockedHref !== true) {
      element.setAttribute('href', node.lockedHref)
    }
    applied += 1
  }
  return applied
}

export function updateRealtyDirectSnapshot(record, node, value, imageId = null) {
  if (!record || !node) return record
  const text = sanitizeDirectText(value)
  const next = {
    ...record,
    items: (record.items || []).map((item) => item.label === (node.recordBindingKey || node.bindingKey)
      ? {
          ...item,
          text: node.kind === 'image' ? item.text : text,
          ...(node.kind === 'link' && node.lockedHref && node.lockedHref !== true ? { linkHref: node.lockedHref } : {}),
          ...(node.kind === 'image' && imageId ? { image: imageId } : {}),
        }
      : item),
  }
  if (node.sectionKey === 'hero' && node.field) next[node.field] = text
  if (node.sectionKey === 'hero' && node.hrefField) next[node.hrefField] = node.lockedHref
  return next
}
