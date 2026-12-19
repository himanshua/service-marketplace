export const SOURCE_MODE_CONTRACTS = [
  {
    contractKey: 'services-generic-v1',
    siteKey: 'aheadterra',
    pageKey: 'services',
    pathname: '/services',
    requiresReview: false,
  },
  {
    contractKey: 'security-landing-v1',
    siteKey: 'security',
    pageKey: 'security-home',
    pathname: '/',
    requiresReview: false,
  },
  ...[
    'business-compliance',
    'standards',
    'privacy',
    'terms',
    'refund-policy',
    'cancellation-policy',
    'service-disclaimer',
  ].map((pageKey) => ({
    contractKey: `${pageKey}-policy-v1`,
    siteKey: 'security',
    pageKey,
    pathname: `/${pageKey}`,
    requiresReview: true,
  })),
  {
    contractKey: 'diwali-backlit-acrylic-static-v1',
    siteKey: 'aheadterra',
    pageKey: 'diwali-backlit-acrylic',
    pathname: '/diwali-backlit-acrylic',
    requiresReview: false,
  },
  {
    contractKey: 'furniture-services-static-v1',
    siteKey: 'aheadterra',
    pageKey: 'furniture-services',
    pathname: '/furniture-services',
    requiresReview: false,
  },
  {
    contractKey: 'realtor-templates-generic-v1',
    siteKey: 'aheadterra',
    pageKey: 'realtor-templates',
    pathname: '/realtor-templates',
    requiresReview: false,
  },
  {
    contractKey: 'travel-destination-generic-v1',
    siteKey: 'travel',
    pageKeyPattern: /^destinations-(?:india|nepal)-[a-z0-9-]+$/,
    pathnamePattern: /^\/destinations\/(?:india|nepal)\/[a-z0-9-]+$/,
    requiresReview: false,
  },
  {
    contractKey: 'aheadterra-content-generic-v1',
    siteKey: 'aheadterra',
    pageKeyPattern: /^(?!blog(?:-|$)).+$/,
    pathnamePattern: /^(?!\/blog(?:\/|$)).+$/,
    requiresReview: false,
  },
  {
    contractKey: 'astro-content-generic-v1',
    siteKey: 'astro',
    pageKeyPattern: /^.+$/,
    pathnamePattern: /^\/.*$/,
    requiresReview: false,
  },
  {
    contractKey: 'travel-content-generic-v1',
    siteKey: 'travel',
    pageKeyPattern: /^.+$/,
    pathnamePattern: /^\/.*$/,
    requiresReview: false,
  },
  {
    contractKey: 'dev-content-generic-v1',
    siteKey: 'dev',
    pageKeyPattern: /^.+$/,
    pathnamePattern: /^\/.*$/,
    requiresReview: false,
  },
  {
    contractKey: 'tax-content-generic-v1',
    siteKey: 'tax',
    pageKeyPattern: /^.+$/,
    pathnamePattern: /^\/.*$/,
    requiresReview: false,
  },
  {
    contractKey: 'security-content-generic-v1',
    siteKey: 'security',
    pageKeyPattern: /^.+$/,
    pathnamePattern: /^\/.*$/,
    requiresReview: false,
  },
  ...[
    {
      contractKey: 'aheadterra-home-hero-foundation-v1',
      siteKey: 'aheadterra',
      pageKey: 'homepage',
      nodes: [
        {
          bindingKey: 'named-hero:title',
          tag: 'h1',
          field: 'title',
          kind: 'text',
          selectors: ['[data-cms-section="hero"] [data-cms-field="title"]', 'main h1'],
          editableText: true,
          metadataSensitive: true,
          cssAllow: ['color', 'font-size', 'font-style', 'font-weight', 'letter-spacing', 'line-height', 'text-align', 'text-decoration', 'text-transform', 'white-space'],
        },
        {
          bindingKey: 'named-hero:subtitle',
          tag: 'p',
          field: 'subtitle',
          kind: 'text',
          selectors: ['[data-cms-section="hero"] [data-cms-field="subtitle"]', 'main h1 + p'],
          editableText: true,
          metadataSensitive: true,
          cssAllow: ['color', 'font-size', 'font-style', 'font-weight', 'letter-spacing', 'line-height', 'text-align', 'text-decoration', 'text-transform', 'white-space'],
        },
      ],
    },
    {
      contractKey: 'travel-home-hero-foundation-v1',
      siteKey: 'travel',
      pageKey: 'travel-home',
      nodes: [
        { bindingKey: 'named-hero:image', tag: 'img', field: 'image', kind: 'image', selectors: ['[data-cms-section="hero"] [data-cms-field="image"]'], mediaMode: 'local-readonly', editableText: false, cssAllow: [] },
        { bindingKey: 'named-hero:title', tag: 'h1', field: 'title', kind: 'text', selectors: ['[data-cms-section="hero"] [data-cms-field="title"]'], editableText: true, metadataSensitive: true, cssAllow: ['color', 'font-size', 'font-style', 'font-weight', 'letter-spacing', 'line-height', 'text-align'] },
        { bindingKey: 'named-hero:subtitle', tag: 'p', field: 'subtitle', kind: 'text', selectors: ['[data-cms-section="hero"] [data-cms-field="subtitle"]'], editableText: true, metadataSensitive: true, cssAllow: ['color', 'font-size', 'font-style', 'font-weight', 'line-height', 'text-align'] },
        { bindingKey: 'named-hero:primary-link', tag: 'a', field: 'ctaLabel', hrefField: 'ctaHref', kind: 'link', selectors: ['[data-cms-section="hero"] .at-cta-primary'], editableText: true, editableHref: false, lockedHref: 'https://wa.me/919336254564?text=Hello%20Himanshu%2C%20I%20want%20to%20plan%20a%20private%20India%20or%20Nepal%20trip.', cssAllow: ['color', 'background-color', 'font-size', 'font-weight', 'text-decoration'] },
        { bindingKey: 'named-hero:secondary-link', tag: 'a', kind: 'link', selectors: ['[data-cms-section="hero"] .at-cta-secondary'], editableText: true, editableHref: false, lockedHref: '#travel-home-form', cssAllow: ['color', 'background-color', 'font-size', 'font-weight', 'text-decoration'] },
      ],
    },
    {
      contractKey: 'astro-home-hero-foundation-v1',
      siteKey: 'astro',
      pageKey: 'astro-home',
      nodes: [
        { bindingKey: 'named-hero:title', tag: 'h1', field: 'title', kind: 'text', selectors: ['[data-cms-section="hero"] [data-cms-field="title"]'], editableText: true, metadataSensitive: true, cssAllow: ['color', 'font-size', 'font-style', 'font-weight', 'letter-spacing', 'line-height', 'text-align'] },
        { bindingKey: 'named-hero:subtitle', tag: 'p', field: 'subtitle', kind: 'text', selectors: ['[data-cms-section="hero"] [data-cms-field="subtitle"]'], editableText: true, metadataSensitive: true, cssAllow: ['color', 'font-size', 'font-style', 'font-weight', 'line-height', 'text-align'] },
        { bindingKey: 'named-hero:primary-link', tag: 'a', field: 'ctaLabel', hrefField: 'ctaHref', kind: 'link', selectors: ['[data-cms-section="hero"] .at-cta-primary'], editableText: true, editableHref: false, lockedHref: '/online-astrology-consultation', cssAllow: ['color', 'background-color', 'font-size', 'font-weight', 'text-decoration'] },
        { bindingKey: 'named-hero:secondary-link', tag: 'a', kind: 'link', selectors: ['[data-cms-section="hero"] .at-cta-secondary'], editableText: true, editableHref: false, lockedHref: '/gochara-transit-main-page', cssAllow: ['color', 'background-color', 'font-size', 'font-weight', 'text-decoration'] },
      ],
    },
    {
      contractKey: 'dev-home-hero-foundation-v1',
      siteKey: 'dev',
      pageKey: 'dev-home',
      nodes: [
        { bindingKey: 'named-hero:title', tag: 'h1', field: 'title', kind: 'text', selectors: ['[data-cms-section="hero"] [data-cms-field="title"]'], editableText: true, metadataSensitive: true, cssAllow: ['color', 'font-size', 'font-style', 'font-weight', 'letter-spacing', 'line-height', 'text-align'] },
        { bindingKey: 'named-hero:subtitle', tag: 'p', field: 'subtitle', kind: 'text', selectors: ['[data-cms-section="hero"] [data-cms-field="subtitle"]'], editableText: true, metadataSensitive: true, cssAllow: ['color', 'font-size', 'font-style', 'font-weight', 'line-height', 'text-align'] },
        { bindingKey: 'named-hero:primary-link', tag: 'a', field: 'ctaLabel', hrefField: 'ctaHref', kind: 'link', selectors: ['[data-cms-section="hero"] .at-cta-primary'], editableText: true, editableHref: false, lockedHref: 'https://dev.aheadterra.com/', cssAllow: ['color', 'background-color', 'font-size', 'font-weight', 'text-decoration'] },
        { bindingKey: 'named-hero:secondary-link', tag: 'a', kind: 'link', selectors: ['[data-cms-section="hero"] .at-cta-secondary'], editableText: true, editableHref: false, lockedHref: 'https://others.aheadterra.com/services', cssAllow: ['color', 'background-color', 'font-size', 'font-weight', 'text-decoration'] },
      ],
    },
    {
      contractKey: 'realty-home-hero-foundation-v1',
      siteKey: 'realty',
      pageKey: 'realty-home',
      nodes: [
        { bindingKey: 'named-hero:title', tag: 'h1', field: 'title', kind: 'text', selectors: ['[data-cms-section="hero"] [data-cms-field="title"]'], editableText: true, metadataSensitive: true, cssAllow: ['color', 'font-size', 'font-style', 'font-weight', 'letter-spacing', 'line-height', 'text-align'] },
        { bindingKey: 'named-hero:subtitle', tag: 'p', field: 'subtitle', kind: 'text', selectors: ['[data-cms-section="hero"] [data-cms-field="subtitle"]'], editableText: true, metadataSensitive: true, cssAllow: ['color', 'font-size', 'font-style', 'font-weight', 'line-height', 'text-align'] },
        { bindingKey: 'named-hero:primary-link', tag: 'a', field: 'ctaLabel', hrefField: 'ctaHref', kind: 'link', selectors: ['[data-cms-section="hero"] .at-cta-primary'], editableText: true, editableHref: false, lockedHref: 'https://wa.me/919336254564', cssAllow: ['color', 'background-color', 'font-size', 'font-weight', 'text-decoration'] },
        { bindingKey: 'named-hero:secondary-link', tag: 'a', kind: 'link', selectors: ['[data-cms-section="hero"] .at-cta-secondary'], editableText: true, editableHref: false, lockedHref: '/pay/checkout', cssAllow: ['color', 'background-color', 'font-size', 'font-weight', 'text-decoration'] },
      ],
      pathname: '/',
    },
    {
      contractKey: 'tax-home-hero-foundation-v1',
      siteKey: 'tax',
      pageKey: 'tax-home',
      nodes: [
        { bindingKey: 'named-hero:kicker', tag: 'p', kind: 'text', selectors: ['[data-cms-section="hero"] .at-landing-banner-kicker'], editableText: false, readOnly: true, cssAllow: ['color', 'font-size', 'font-style', 'font-weight', 'letter-spacing', 'line-height', 'text-align', 'text-transform'], parentKey: '' },
        { bindingKey: 'named-hero:title', tag: 'h1', field: 'title', kind: 'text', selectors: ['[data-cms-section="hero"] [data-cms-field="title"]'], editableText: true, metadataSensitive: true, cssAllow: ['color', 'font-size', 'font-style', 'font-weight', 'letter-spacing', 'line-height', 'text-align'] },
        { bindingKey: 'named-hero:subtitle', tag: 'p', field: 'subtitle', kind: 'text', selectors: ['[data-cms-section="hero"] [data-cms-field="subtitle"]'], editableText: true, metadataSensitive: true, cssAllow: ['color', 'font-size', 'font-style', 'font-weight', 'line-height', 'text-align'] },
        { bindingKey: 'named-hero:actions', tag: 'div', kind: 'text', selectors: ['[data-cms-section="hero"] .at-landing-banner-actions'], editableText: false, readOnly: true, cssAllow: ['display', 'gap', 'text-align'], parentKey: '' },
        { bindingKey: 'named-hero:primary-link', tag: 'a', field: 'ctaLabel', hrefField: 'ctaHref', kind: 'link', selectors: ['[data-cms-section="hero"] .at-cta-primary'], editableText: true, editableHref: false, lockedHref: 'https://wa.me/919336254564', cssAllow: ['color', 'background-color', 'font-size', 'font-weight', 'text-decoration'], parentKey: 'named-hero:actions' },
        { bindingKey: 'named-hero:secondary-link', tag: 'a', kind: 'link', selectors: ['[data-cms-section="hero"] .at-cta-secondary'], editableText: true, editableHref: false, lockedHref: '/pay/checkout', cssAllow: ['color', 'background-color', 'font-size', 'font-weight', 'text-decoration'], parentKey: 'named-hero:actions' },
      ],
    },
  ].map((contract) => ({
    ...contract,
    pathname: contract.pathname || '/',
    sectionKey: 'hero',
    sourceKind: 'named-hero',
    nested: contract.contractKey === 'realty-page-hero-foundation-v1',
    enabled: contract.contractKey === 'aheadterra-home-hero-foundation-v1'
      || contract.contractKey === 'travel-home-hero-foundation-v1'
      || contract.contractKey === 'astro-home-hero-foundation-v1'
      || contract.contractKey === 'dev-home-hero-foundation-v1'
      || contract.contractKey === 'tax-home-hero-foundation-v1'
      || contract.contractKey === 'realty-home-hero-foundation-v1'
      || contract.contractKey === 'realty-page-hero-foundation-v1',
    requiresReview: false,
    requiresMetadataReview: true,
  })),
  {
    contractKey: 'realty-page-hero-foundation-v1',
    siteKey: 'realty',
    pageKey: 'real-estate',
    pathname: '/real-estate',
    sectionKey: 'hero',
    sourceKind: 'named-hero',
    nested: true,
    enabled: true,
    requiresReview: false,
    requiresMetadataReview: true,
    nodes: [
      { bindingKey: 'named-hero:kicker', tag: 'p', kind: 'text', selectors: ['[data-cms-section="hero"] .at-landing-banner-kicker'], editableText: false, readOnly: true, cssAllow: ['color', 'font-size', 'font-style', 'font-weight', 'letter-spacing', 'line-height', 'text-align', 'text-transform'], parentKey: '' },
      { bindingKey: 'named-hero:title', tag: 'h1', field: 'title', kind: 'text', selectors: ['[data-cms-section="hero"] [data-cms-field="title"]'], editableText: true, metadataSensitive: true, cssAllow: ['color', 'font-size', 'font-style', 'font-weight', 'letter-spacing', 'line-height', 'text-align'] },
      { bindingKey: 'named-hero:subtitle', tag: 'p', field: 'subtitle', kind: 'text', selectors: ['[data-cms-section="hero"] [data-cms-field="subtitle"]'], editableText: true, metadataSensitive: true, cssAllow: ['color', 'font-size', 'font-style', 'font-weight', 'line-height', 'text-align'] },
      { bindingKey: 'named-hero:actions', tag: 'div', kind: 'text', selectors: ['[data-cms-section="hero"] .at-landing-banner-actions'], editableText: false, readOnly: true, cssAllow: ['display', 'gap', 'text-align'], parentKey: '' },
      { bindingKey: 'named-hero:primary-link', tag: 'a', field: 'ctaLabel', hrefField: 'ctaHref', kind: 'link', selectors: ['[data-cms-section="hero"] .at-cta-primary'], editableText: true, editableHref: false, lockedHref: 'https://wa.me/919336254564', cssAllow: ['color', 'background-color', 'font-size', 'font-weight', 'text-decoration'], parentKey: 'named-hero:actions' },
      { bindingKey: 'named-hero:secondary-link', tag: 'a', kind: 'link', selectors: ['[data-cms-section="hero"] .at-cta-secondary'], editableText: true, editableHref: false, lockedHref: '/pay/checkout', cssAllow: ['color', 'background-color', 'font-size', 'font-weight', 'text-decoration'], parentKey: 'named-hero:actions' },
    ],
  },
]

export function getSourceModeContract({ siteKey, pageKey, pathname, sectionKey } = {}) {
  if (typeof sectionKey !== 'string') return null
  return SOURCE_MODE_CONTRACTS.find((contract) =>
    contract.enabled !== false
    && (contract.sectionKey ? contract.sectionKey === sectionKey : /^page-visual-\d+$/.test(sectionKey))
    && contract.siteKey === siteKey
    && (contract.pageKey ? contract.pageKey === pageKey : contract.pageKeyPattern?.test(String(pageKey || '')))
    && (contract.pathname ? contract.pathname === pathname : contract.pathnamePattern?.test(String(pathname || '/')))
  ) || null
}

export function getSourceModeContractDefinition({ siteKey, pageKey, pathname, sectionKey } = {}) {
  if (typeof sectionKey !== 'string') return null
  return SOURCE_MODE_CONTRACTS.find((contract) =>
    (contract.sectionKey ? contract.sectionKey === sectionKey : /^page-visual-\d+$/.test(sectionKey))
    && contract.siteKey === siteKey
    && (contract.pageKey ? contract.pageKey === pageKey : contract.pageKeyPattern?.test(String(pageKey || '')))
    && (contract.pathname ? contract.pathname === pathname : contract.pathnamePattern?.test(String(pathname || '/')))
  ) || null
}
