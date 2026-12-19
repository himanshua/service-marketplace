export const REALTY_DIRECT_CONTRACT_KEY = 'realty-home-direct-v1'

export const REALTY_DIRECT_NODES = [
  { bindingKey: 'realty-home:hero-title', sectionKey: 'hero', kind: 'text' },
  { bindingKey: 'realty-home:hero-subtitle', sectionKey: 'hero', kind: 'text' },
  { bindingKey: 'realty-home:hero-primary-label', sectionKey: 'hero', kind: 'link', lockedHref: 'https://wa.me/919336254564' },
  { bindingKey: 'realty-home:hero-secondary-label', sectionKey: 'hero', kind: 'link', lockedHref: '/pay/checkout' },
  { bindingKey: 'realty-home:primary-image', sectionKey: 'page-visual-1', kind: 'image' },
  { bindingKey: 'realty-home:image-badge', sectionKey: 'page-visual-1', kind: 'text' },
  { bindingKey: 'realty-home:share-label', sectionKey: 'page-visual-1', kind: 'text' },
  { bindingKey: 'realty-home:profile-title', sectionKey: 'page-visual-1', kind: 'text' },
  { bindingKey: 'realty-home:profile-credentials', sectionKey: 'page-visual-1', kind: 'text' },
  { bindingKey: 'realty-home:profile-role', sectionKey: 'page-visual-1', kind: 'text' },
  { bindingKey: 'realty-home:profile-summary', sectionKey: 'page-visual-1', kind: 'text' },
  { bindingKey: 'realty-home:features-title', sectionKey: 'page-visual-1', kind: 'text' },
  { bindingKey: 'realty-home:feature-showcase', sectionKey: 'page-visual-1', kind: 'text' },
  { bindingKey: 'realty-home:feature-leads', sectionKey: 'page-visual-1', kind: 'text' },
  { bindingKey: 'realty-home:feature-responsive', sectionKey: 'page-visual-1', kind: 'text' },
  { bindingKey: 'realty-home:whatsapp-label', sectionKey: 'page-visual-1', kind: 'link', lockedHref: 'https://wa.me/919336254564' },
  { bindingKey: 'realty-home:paypal-label', sectionKey: 'page-visual-1', kind: 'link', lockedHref: 'https://paypal.me/himanshutiwari?locale.x=en_GB&country.x=IN' },
  { bindingKey: 'realty-home:checkout-label', sectionKey: 'page-visual-1', kind: 'link', lockedHref: '/pay/checkout' },
  { bindingKey: 'realty-home:profile-image', sectionKey: 'page-visual-1', kind: 'image' },
  { bindingKey: 'realty-home:audience-title', sectionKey: 'page-visual-1', kind: 'text' },
  { bindingKey: 'realty-home:audience-copy', sectionKey: 'page-visual-1', kind: 'text' },
  { bindingKey: 'realty-home:launch-copy', sectionKey: 'page-visual-1', kind: 'text' },
  { bindingKey: 'realty-home:email-prefix', sectionKey: 'page-visual-1', kind: 'text' },
  { bindingKey: 'realty-home:email-label', sectionKey: 'page-visual-1', kind: 'link', lockedHref: 'mailto:himanshu@aheadterra.com' },
  { bindingKey: 'realty-home:footer-copy', sectionKey: 'page-visual-1', kind: 'text' },
  { bindingKey: 'realty-home:footer-contact-label', sectionKey: 'page-visual-1', kind: 'link', lockedHref: 'mailto:himanshu@aheadterra.com' },
]

export function isRealtyDirectEditingIdentity(identity) {
  return identity?.siteKey === 'realty' && identity?.pageKey === 'realty-home' && ['hero', 'page-visual-1'].includes(identity?.sectionKey)
}
