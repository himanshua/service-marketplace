import test from 'node:test'
import assert from 'node:assert/strict'
import { reconcileVisualContract, VISUAL_CONTRACT_VERSION } from '../lib/pageVisualContract.js'

function textNode(key, text, shape = key) {
  return { kind: 'text', text, linkHref: '', imageSrc: '', explicitKey: '', shapeFingerprint: `text:${shape}`, sortOrder: 0 }
}

function linkNode(key, text, href, shape = key) {
  return { kind: 'link', text, linkHref: href, imageSrc: '', explicitKey: '', shapeFingerprint: `link:${shape}`, sortOrder: 0 }
}

function imageNode(key, alt, src, shape = key) {
  return { kind: 'image', text: alt, linkHref: src, imageSrc: src, explicitKey: '', shapeFingerprint: `image:${shape}`, sortOrder: 0 }
}

function initial(nodes) {
  return reconcileVisualContract(nodes, { items: [] }).values
}

test('inserting a new JSX paragraph preserves existing content identities', () => {
  const original = initial([textNode('heading', 'Existing heading'), textNode('body', 'Existing body')])
  const originalKeys = new Map(original.visualContract.nodes.map((node) => [node.values.text, node.bindingKey]))
  const next = reconcileVisualContract([
    textNode('heading', 'Existing heading'),
    textNode('new', 'New paragraph'),
    textNode('body', 'Existing body'),
  ], original)
  assert.equal(next.conflicts.length, 0)
  assert.equal(next.values.visualContract.nodes.find((node) => node.values.text === 'Existing heading').bindingKey, originalKeys.get('Existing heading'))
  assert.equal(next.values.visualContract.nodes.find((node) => node.values.text === 'Existing body').bindingKey, originalKeys.get('Existing body'))
  assert.equal(next.values.items.find((item) => item.text === 'New paragraph').text, 'New paragraph')
})

test('code fallback changes update only values without a CMS override', () => {
  const original = initial([textNode('body', 'Original fallback', 'stable-body')])
  const overridden = structuredClone(original)
  overridden.items[0].text = 'CMS override'
  const fallback = reconcileVisualContract([textNode('body', 'Updated code fallback', 'stable-body')], original)
  const override = reconcileVisualContract([textNode('body', 'Updated code fallback', 'stable-body')], overridden)
  assert.equal(fallback.values.items[0].text, 'Updated code fallback')
  assert.equal(override.values.items[0].text, 'CMS override')
})

test('private draft values survive additions and code fallback changes', () => {
  const published = initial([textNode('body', 'Published fallback', 'stable-body')])
  const draft = structuredClone(published)
  draft.items[0].text = 'Private draft copy'
  const reconciled = reconcileVisualContract([
    textNode('body', 'New deployed fallback', 'stable-body'),
    textNode('new', 'New deployed paragraph'),
  ], draft)
  assert.equal(reconciled.values.items[0].text, 'Private draft copy')
  assert.equal(reconciled.values.items.some((item) => item.text === 'New deployed paragraph'), true)
})

test('removed and changed-kind nodes report conflicts without disabling unrelated values', () => {
  const saved = initial([
    textNode('removed', 'Keep historical copy', 'removed-shape'),
    textNode('changes', 'Changes kind', 'shared-shape'),
    linkNode('safe', 'Safe link', '/safe', 'safe-link'),
  ])
  const result = reconcileVisualContract([
    linkNode('changes', 'Changes kind', '/new-kind', 'shared-shape'),
    linkNode('safe', 'Safe link', '/safe', 'safe-link'),
  ], saved)
  assert.equal(result.conflicts.some((conflict) => conflict.code === 'removed_node'), true)
  assert.equal(result.conflicts.some((conflict) => conflict.code === 'kind_changed'), true)
  assert.equal(result.values.items.some((item) => item.text === 'Safe link' && item.linkHref === '/safe'), true)
  assert.equal(result.values.items.some((item) => item.text === 'Keep historical copy'), true)
})

test('explicit duplicate identities are reported and skipped safely', () => {
  const first = { ...textNode('first', 'First'), explicitKey: 'shared-key' }
  const second = { ...textNode('second', 'Second'), explicitKey: 'shared-key' }
  const result = reconcileVisualContract([first, textNode('safe', 'Safe'), second], initial([]))
  assert.equal(result.conflicts.filter((conflict) => conflict.code === 'duplicate_binding').length, 2)
  assert.deepEqual(result.values.items.map((item) => item.text), ['Safe'])
})

test('unkeyed identical JSX nodes become an explicit ambiguity after count changes', () => {
  const original = {
    visualContractVersion: 1,
    visualContract: {
      version: 1,
      nodes: [
        { bindingKey: 'page-visual:text:repeat:0', explicitKey: '', kind: 'text', shapeFingerprint: 'text:repeatable-p', values: { text: 'Repeated', linkHref: '', imageSrc: '' } },
        { bindingKey: 'page-visual:text:repeat:1', explicitKey: '', kind: 'text', shapeFingerprint: 'text:repeatable-p', values: { text: 'Repeated', linkHref: '', imageSrc: '' } },
      ],
    },
    items: [
      { label: 'page-visual:text:repeat:0', text: 'Repeated', sortOrder: 0 },
      { label: 'page-visual:text:repeat:1', text: 'Repeated', sortOrder: 1 },
    ],
  }
  const result = reconcileVisualContract([
    { ...textNode('one', 'Repeated'), shapeFingerprint: 'text:repeatable-p' },
    { ...textNode('two', 'Repeated'), shapeFingerprint: 'text:repeatable-p' },
    { ...textNode('three', 'Repeated'), shapeFingerprint: 'text:repeatable-p' },
  ], original)
  assert.equal(result.conflicts.some((conflict) => conflict.code === 'ambiguous_identity'), true)
  assert.equal(result.values.items.length, 2)
  assert.deepEqual(result.values.items.map((item) => item.label), original.items.map((item) => item.label))
})

test('existing image relationships and link destinations reconcile with fallback changes', () => {
  const saved = initial([
    imageNode('hero', 'Original alt', '/images/original.png', 'hero-image'),
    linkNode('cta', 'Original CTA', '/original', 'cta'),
  ])
  saved.items[0].image = '507f1f77bcf86cd799439011'
  saved.items[0].text = 'CMS alt override'
  saved.items[1].text = 'CMS CTA'
  saved.items[1].linkHref = '/cms-destination'
  const result = reconcileVisualContract([
    imageNode('hero', 'New code alt', '/images/new-code.png', 'hero-image'),
    linkNode('cta', 'New code CTA', '/new-code', 'cta'),
  ], saved)
  assert.equal(result.values.items[0].image, '507f1f77bcf86cd799439011')
  assert.equal(result.values.items[0].text, 'CMS alt override')
  assert.equal(result.values.items[0].linkHref, '/images/new-code.png')
  assert.equal(result.values.items[1].text, 'CMS CTA')
  assert.equal(result.values.items[1].linkHref, '/cms-destination')
  assert.equal(result.values.visualContractVersion, VISUAL_CONTRACT_VERSION)
})
