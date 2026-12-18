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
]

export function getSourceModeContract({ siteKey, pageKey, pathname, sectionKey } = {}) {
  if (typeof sectionKey !== 'string' || !/^page-visual-\d+$/.test(sectionKey)) return null
  return SOURCE_MODE_CONTRACTS.find((contract) =>
    contract.siteKey === siteKey
    && contract.pageKey === pageKey
    && contract.pathname === pathname
  ) || null
}
