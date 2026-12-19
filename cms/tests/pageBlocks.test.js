import test from 'node:test'
import assert from 'node:assert/strict'
import { canonicalizePageBlocks } from '../lib/pageBlocks.js'

test('reusable blocks canonicalize stable hero and feature data', () => {
  const blocks = canonicalizePageBlocks([
    {
      id: 'hero-1',
      blockType: 'heroBlock',
      heading: 'Reusable heading',
      subtitle: 'Reusable subtitle',
      primaryHref: '/services',
      secondaryHref: 'mailto:test@example.test',
      image: '507f1f77bcf86cd799439011',
      layout: 'split',
    },
    {
      id: 'features-1',
      blockType: 'featuresBlock',
      heading: 'Features',
      items: [{ id: 'feature-1', title: 'Secure', description: 'Validated blocks', image: '507f1f77bcf86cd799439011' }],
    },
  ])
  assert.equal(blocks[0].primaryHref, '/services')
  assert.equal(blocks[0].image, '507f1f77bcf86cd799439011')
  assert.equal(blocks[1].items[0].title, 'Secure')
})

test('reusable blocks reject unsafe links, media and contact keys', () => {
  assert.throws(() => canonicalizePageBlocks([{ id: 'unsafe', blockType: 'heroBlock', heading: 'H', subtitle: 'S', primaryHref: 'javascript:alert(1)' }]), /link destinations/)
  assert.throws(() => canonicalizePageBlocks([{ id: 'unsafe', blockType: 'heroBlock', heading: 'H', subtitle: 'S', image: 'https://evil.example/image.png' }]), /PublicMedia/)
  assert.throws(() => canonicalizePageBlocks([{ id: 'unsafe', blockType: 'contactFormBlock', heading: 'Contact', enquiryType: 'unsafe key!', submitLabel: 'Send' }]), /stable lowercase/)
  assert.throws(() => canonicalizePageBlocks([{ id: 'empty', blockType: 'featuresBlock', heading: 'Features', items: [] }]), /1 to 12/)
})

test('contact form defaults produce a safe configured submission contract', () => {
  const [contact] = canonicalizePageBlocks([{ id: 'contact-1', blockType: 'contactFormBlock', heading: 'Contact us', enquiryType: 'realty-home' }])
  assert.equal(contact.showName, true)
  assert.equal(contact.showEmail, true)
  assert.equal(contact.showPhone, true)
  assert.equal(contact.showMessage, true)
  assert.equal(contact.submitLabel, 'Send enquiry')
})
