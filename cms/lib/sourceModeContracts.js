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
]

export function resolveSourceModeContract(identity) {
  return SOURCE_MODE_CONTRACTS.find((contract) =>
    contract.siteKey === identity?.siteKey
    && contract.pageKey === identity?.pageKey
    && contract.sectionPattern.test(String(identity?.sectionKey || ''))
  ) || null
}
