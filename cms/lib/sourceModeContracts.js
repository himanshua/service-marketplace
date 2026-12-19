export const SOURCE_MODE_CONTRACTS = [
  {
    contractKey: 'services-generic-v1',
    siteKey: 'aheadterra',
    pageKey: 'services',
    sectionPattern: /^page-visual-\d+$/,
    requiresReview: false,
    legacyContractKeyOptional: true,
  },
  {
    contractKey: 'security-landing-v1',
    siteKey: 'security',
    pageKey: 'security-home',
    sectionPattern: /^page-visual-\d+$/,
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
    sectionPattern: /^page-visual-\d+$/,
    requiresReview: true,
  })),
  {
    contractKey: 'diwali-backlit-acrylic-static-v1',
    siteKey: 'aheadterra',
    pageKey: 'diwali-backlit-acrylic',
    sectionPattern: /^page-visual-\d+$/,
    requiresReview: false,
  },
  {
    contractKey: 'furniture-services-static-v1',
    siteKey: 'aheadterra',
    pageKey: 'furniture-services',
    sectionPattern: /^page-visual-\d+$/,
    requiresReview: false,
  },
  {
    contractKey: 'realtor-templates-generic-v1',
    siteKey: 'aheadterra',
    pageKey: 'realtor-templates',
    sectionPattern: /^page-visual-\d+$/,
    requiresReview: false,
  },
  {
    contractKey: 'travel-destination-generic-v1',
    siteKey: 'travel',
    pageKeyPattern: /^destinations-(?:india|nepal)-[a-z0-9-]+$/,
    sectionPattern: /^page-visual-\d+$/,
    requiresReview: false,
  },
  {
    contractKey: 'aheadterra-content-generic-v1',
    siteKey: 'aheadterra',
    pageKeyPattern: /^(?!blog(?:-|$)).+$/,
    sectionPattern: /^page-visual-\d+$/,
    requiresReview: false,
  },
  {
    contractKey: 'astro-content-generic-v1',
    siteKey: 'astro',
    pageKeyPattern: /^.+$/,
    sectionPattern: /^page-visual-\d+$/,
    requiresReview: false,
  },
  {
    contractKey: 'travel-content-generic-v1',
    siteKey: 'travel',
    pageKeyPattern: /^.+$/,
    sectionPattern: /^page-visual-\d+$/,
    requiresReview: false,
  },
  {
    contractKey: 'dev-content-generic-v1',
    siteKey: 'dev',
    pageKeyPattern: /^.+$/,
    sectionPattern: /^page-visual-\d+$/,
    requiresReview: false,
  },
  {
    contractKey: 'tax-content-generic-v1',
    siteKey: 'tax',
    pageKeyPattern: /^.+$/,
    sectionPattern: /^page-visual-\d+$/,
    requiresReview: false,
  },
  {
    contractKey: 'security-content-generic-v1',
    siteKey: 'security',
    pageKeyPattern: /^.+$/,
    sectionPattern: /^page-visual-\d+$/,
    requiresReview: false,
  },
  ...[
    ['aheadterra-home-hero-foundation-v1', 'aheadterra', 'homepage', []],
    ['travel-home-hero-foundation-v1', 'travel', 'travel-home', [
      ['primary', 'https://wa.me/919336254564?text=Hello%20Himanshu%2C%20I%20want%20to%20plan%20a%20private%20India%20or%20Nepal%20trip.'],
      ['secondary', '#travel-home-form'],
    ]],
    ['astro-home-hero-foundation-v1', 'astro', 'astro-home', [
      ['primary', '/online-astrology-consultation'],
      ['secondary', '/gochara-transit-main-page'],
    ]],
    ['dev-home-hero-foundation-v1', 'dev', 'dev-home', [
      ['primary', 'https://dev.aheadterra.com/'],
      ['secondary', 'https://others.aheadterra.com/services'],
    ]],
    ['realty-home-hero-foundation-v1', 'realty', 'realty-home', [
      ['primary', 'https://wa.me/919336254564'],
      ['secondary', '/pay/checkout'],
    ]],
    ['tax-home-hero-foundation-v1', 'tax', 'tax-home', [
      ['primary', 'https://wa.me/919336254564'],
      ['secondary', '/pay/checkout'],
    ]],
    ['realty-page-hero-foundation-v1', 'realty', 'real-estate', [
      ['primary', 'https://wa.me/919336254564'],
      ['secondary', '/pay/checkout'],
    ]],
  ].map(([contractKey, siteKey, pageKey, links]) => ({
    contractKey,
    siteKey,
    pageKey,
    sectionKey: 'hero',
    sourceKind: 'named-hero',
    nested: contractKey === 'realty-page-hero-foundation-v1',
    enabled: contractKey === 'aheadterra-home-hero-foundation-v1'
      || contractKey === 'travel-home-hero-foundation-v1'
      || contractKey === 'astro-home-hero-foundation-v1'
      || contractKey === 'dev-home-hero-foundation-v1'
      || contractKey === 'tax-home-hero-foundation-v1'
      || contractKey === 'realty-home-hero-foundation-v1'
      || contractKey === 'realty-page-hero-foundation-v1',
    requiresReview: false,
    requiresMetadataReview: true,
    nodes: [
      ...(pageKey === 'real-estate' ? [{
        bindingKey: 'named-hero:kicker',
        tag: 'p',
        kind: 'text',
        editableText: false,
        readOnly: true,
        cssAllow: ['color', 'font-size', 'font-style', 'font-weight', 'letter-spacing', 'line-height', 'text-align', 'text-transform'],
        parentKey: '',
      }] : []),
      {
        bindingKey: 'named-hero:title',
        tag: 'h1',
        field: 'title',
        kind: 'text',
        editableText: true,
        metadataSensitive: true,
        cssAllow: ['color', 'font-size', 'font-style', 'font-weight', 'letter-spacing', 'line-height', 'text-align'],
      },
      {
        bindingKey: 'named-hero:subtitle',
        tag: 'p',
        field: 'subtitle',
        kind: 'text',
        editableText: true,
        metadataSensitive: true,
        cssAllow: ['color', 'font-size', 'font-style', 'font-weight', 'line-height', 'text-align'],
      },
      ...(siteKey === 'travel' ? [{
        bindingKey: 'named-hero:image',
        tag: 'img',
        field: 'image',
        kind: 'image',
        mediaMode: 'local-readonly',
        editableText: false,
        cssAllow: [],
      }] : []),
      ...(pageKey === 'real-estate' ? [{
        bindingKey: 'named-hero:actions',
        tag: 'div',
        kind: 'text',
        editableText: false,
        readOnly: true,
        cssAllow: ['display', 'gap', 'text-align'],
        parentKey: '',
      }] : []),
      ...links.map(([name, lockedHref]) => ({
        bindingKey: `named-hero:${name}-link`,
        tag: 'a',
        ...(name === 'primary' ? { field: 'ctaLabel', hrefField: 'ctaHref' } : {}),
        kind: 'link',
        editableText: true,
        editableHref: false,
        lockedHref,
        cssAllow: ['color', 'background-color', 'font-size', 'font-weight', 'text-decoration'],
        ...(pageKey === 'real-estate' ? { parentKey: 'named-hero:actions' } : {}),
      })),
    ],
  })),
]

export function resolveSourceModeContract(identity) {
  return SOURCE_MODE_CONTRACTS.find((contract) =>
    contract.enabled !== false
    && (contract.sectionKey ? contract.sectionKey === identity?.sectionKey : contract.sectionPattern.test(String(identity?.sectionKey || '')))
    && contract.siteKey === identity?.siteKey
    && (contract.pageKey ? contract.pageKey === identity?.pageKey : contract.pageKeyPattern?.test(String(identity?.pageKey || '')))
  ) || null
}

export function resolveSourceModeContractDefinition(identity) {
  return SOURCE_MODE_CONTRACTS.find((contract) =>
    (contract.sectionKey ? contract.sectionKey === identity?.sectionKey : contract.sectionPattern.test(String(identity?.sectionKey || '')))
    && contract.siteKey === identity?.siteKey
    && (contract.pageKey ? contract.pageKey === identity?.pageKey : contract.pageKeyPattern?.test(String(identity?.pageKey || '')))
  ) || null
}
