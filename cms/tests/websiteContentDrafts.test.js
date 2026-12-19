import test from 'node:test'
import assert from 'node:assert/strict'
import { MongoMemoryReplSet } from 'mongodb-memory-server'
import { mongooseAdapter } from '@payloadcms/db-mongodb'
import { buildConfig, getPayload } from 'payload'
import { WebsiteContent } from '../collections/WebsiteContent.ts'
import { WebsiteContentDrafts } from '../collections/WebsiteContentDrafts.ts'
import { WebsiteContentRevisions } from '../collections/WebsiteContentRevisions.ts'
import { WebsiteContentAudit } from '../collections/WebsiteContentAudit.ts'
import { PrintProductVersions } from '../collections/PrintProductVersions.ts'
import { handleWebsiteContentDraftRequest } from '../lib/websiteContentDraftHttp.js'
import {
  discardWebsiteContentDraft,
  normalizeWebsiteContentSnapshot,
  publishWebsiteContentDraft,
  readWebsiteContentDraftPage,
  rollbackWebsiteContentVersion,
  saveWebsiteContentDraft,
} from '../lib/websiteContentDrafts.js'

const identity = { siteKey: 'aheadterra', pageKey: 'homepage', sectionKey: 'hero' }
const expert = { id: 'expert-1', email: 'expert@example.test', role: 'userexpert' }
const secondExpert = { id: 'expert-2', email: 'second@example.test', role: 'userexpert' }
const admin = { id: 'admin-1', email: 'admin@example.test', role: 'useradmin' }

function makeRecord(overrides = {}) {
  return {
    ...identity,
    status: 'published',
    visible: true,
    title: 'Published title',
    subtitle: 'Published subtitle',
    richContent: { root: { type: 'root', children: [{ type: 'paragraph', children: [{ type: 'text', text: 'Original rich text' }] }] } },
    ctaLabel: 'Learn more',
    ctaHref: '/about',
    ctaExternal: false,
    imageAltOverride: 'Original image',
    fallbackImageSrc: '/images/original.png',
    objectFit: 'cover',
    width: 1200,
    height: 800,
    loading: 'lazy',
    sortOrder: 1,
    items: [{ label: 'Original card', text: 'Card copy', linkLabel: 'Open', linkHref: '/card', sortOrder: 0 }],
    seoTitle: 'Original SEO title',
    seoDescription: 'Original SEO description',
    seoKeywords: [{ keyword: 'original' }],
    canonicalUrl: 'https://aheadterra.com/',
    ...overrides,
  }
}

function changedRecord(snapshot, imageId, title = 'Draft title') {
  return {
    ...structuredClone(snapshot),
    title,
    subtitle: 'Draft subtitle',
    richContent: { root: { type: 'root', children: [{ type: 'paragraph', children: [{ type: 'text', text: 'Draft rich text' }] }] } },
    ctaLabel: 'Draft CTA',
    ctaHref: '/draft',
    ctaExternal: true,
    image: imageId,
    imageAltOverride: 'Draft image',
    fallbackImageSrc: '/images/draft.png',
    objectFit: 'contain',
    width: 800,
    height: 600,
    loading: 'eager',
    visible: false,
    sortOrder: 8,
    items: [{ label: 'Draft card', text: 'Draft card copy', image: imageId, linkLabel: 'Details', linkHref: '/draft-card', sortOrder: 2 }],
    seoTitle: 'Draft SEO title',
    seoDescription: 'Draft SEO description',
    seoKeywords: [{ keyword: 'draft' }],
    seo: {
      metaTitle: 'Draft native SEO title',
      metaDescription: 'Draft native SEO description',
      keywords: 'draft, native seo',
      openGraphImage: imageId,
    },
    blocks: [{
      id: 'hero-1',
      blockType: 'heroBlock',
      eyebrow: 'Draft block',
      heading: 'Reusable draft heading',
      subtitle: 'Reusable draft subtitle',
      primaryLabel: 'Open services',
      primaryHref: '/services',
      secondaryLabel: '',
      secondaryHref: '',
      image: imageId,
      layout: 'split',
    }],
    canonicalUrl: 'https://aheadterra.com/draft',
    scheduledAt: null,
    visualContractVersion: 1,
    visualContract: {
      version: 1,
      nodes: [{
        bindingKey: 'Draft card',
        explicitKey: '',
        kind: 'text',
        shapeFingerprint: 'text:card',
        values: { text: 'Draft card copy', linkHref: '/draft-card', imageSrc: '' },
      }],
    },
  }
}

test('WebsiteContent safe drafts, complete publication history, rollback, access and atomic failure recovery', async (t) => {
  const mongo = await MongoMemoryReplSet.create({ replSet: { count: 1 } })
  let payload
  try {
    const config = await buildConfig({
      secret: 'isolated-website-content-draft-test-secret',
      db: mongooseAdapter({ url: mongo.getUri() }),
      collections: [
        {
          slug: 'public-media',
          fields: [
            { name: 'mimeType', type: 'text' },
            { name: 'filename', type: 'text' },
            { name: 'url', type: 'text' },
            { name: 'altText', type: 'text' },
          ],
        },
        WebsiteContent,
        WebsiteContentDrafts,
        WebsiteContentRevisions,
        WebsiteContentAudit,
        PrintProductVersions,
      ],
    })
    payload = await getPayload({ config })
    await Promise.all(Object.values(payload.db.collections).map((model) => model.init()))

    const imageA = await payload.create({ collection: 'public-media', data: { mimeType: 'image/png', filename: 'original.png', url: 'https://media.test/original.png' } })
    const imageB = await payload.create({ collection: 'public-media', data: { mimeType: 'image/webp', filename: 'draft.webp', url: 'https://media.test/draft.webp' } })
    const originalDoc = await payload.create({
      collection: 'website-content',
      overrideAccess: true,
      context: { allowWebsiteContentImport: true },
      data: makeRecord({ image: imageA.id, items: [{ label: 'Original card', text: 'Card copy', image: imageA.id, linkLabel: 'Open', linkHref: '/card', sortOrder: 0 }] }),
    })
    const original = normalizeWebsiteContentSnapshot(originalDoc, identity)

    const users = new Map([
      ['admin-token', admin],
      ['expert-token', expert],
      ['second-expert-token', secondExpert],
    ])
    const authenticate = async ({ token }) => {
      const user = users.get(token)
      return user ? { ok: true, user } : { ok: false, reason: 'invalid_token' }
    }
    const api = (method, token, body, requestIdentity = identity) => handleWebsiteContentDraftRequest(
      new Request(`http://localhost/api/cms-auth/website-content-drafts?siteKey=${requestIdentity.siteKey}&pageKey=${requestIdentity.pageKey}`, {
        method,
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
          ...(body ? { 'Content-Type': 'application/json' } : {}),
        },
        ...(body ? { body: JSON.stringify(body) } : {}),
      }),
      { getPayload: async () => payload, authenticate },
    )

    await t.test('authentication is role-scoped and draft reads are private', async () => {
      assert.equal((await api('GET', null)).status, 401)
      assert.equal((await api('GET', 'bad-token')).status, 401)
      assert.equal((await api('GET', 'expert-token')).status, 200)
      assert.equal((await api('GET', 'admin-token')).status, 200)
      const currentState = await readWebsiteContentDraftPage(payload, expert, identity.siteKey, identity.pageKey)
      assert.deepEqual(currentState.docs[0].published, original)
      const privateDraft = await saveWebsiteContentDraft(payload, expert, identity, changedRecord(original, String(imageB.id)), null, original)
      const expertState = await readWebsiteContentDraftPage(payload, expert, identity.siteKey, identity.pageKey)
      const otherExpertState = await readWebsiteContentDraftPage(payload, secondExpert, identity.siteKey, identity.pageKey)
      const adminState = await readWebsiteContentDraftPage(payload, admin, identity.siteKey, identity.pageKey)
      assert.equal(expertState.docs[0].drafts[0].id, privateDraft.id)
      assert.equal(otherExpertState.docs[0].drafts.length, 0)
      assert.equal(adminState.docs[0].drafts[0].ownerId, expert.id)
      await payload.db.collections['website-content-drafts'].deleteOne({ _id: privateDraft.id })
    })

    await t.test('experts cannot publish or roll back', async () => {
      const publish = await api('POST', 'expert-token', { action: 'publish', identity, revision: 1 })
      const rollback = await api('POST', 'expert-token', {
        action: 'rollback', identity, version: 1, expectedPublished: original,
      })
      assert.equal(publish.status, 403)
      assert.equal(rollback.status, 403)
      assert.equal((await payload.findByID({ collection: 'website-content', id: originalDoc.id })).title, original.title)
    })

    await t.test('saving, reopening, revising and discarding a draft never changes the published record', async () => {
      const save = await api('POST', 'expert-token', {
        action: 'save',
        identity,
        snapshot: changedRecord(original, String(imageB.id)),
        revision: null,
        expectedPublished: original,
      })
      assert.equal(save.status, 200)
      const saved = (await save.json()).result
      assert.equal(saved.revision, 1)

      const reopened = await api('GET', 'expert-token')
      const reopenedState = (await reopened.json()).result.docs[0]
      assert.equal(reopenedState.drafts[0].snapshot.title, 'Draft title')

      const updated = await api('POST', 'expert-token', {
        action: 'save',
        identity,
        snapshot: { ...saved.snapshot, title: 'Second private edit' },
        revision: saved.revision,
        expectedPublished: original,
      })
      assert.equal(updated.status, 200)
      assert.equal((await updated.json()).result.revision, 2)
      const reopenedNativeSeo = await readWebsiteContentDraftPage(payload, expert, identity.siteKey, identity.pageKey)
      assert.equal(reopenedNativeSeo.docs[0].drafts[0].snapshot.seo.metaTitle, 'Draft native SEO title')
      assert.equal(reopenedNativeSeo.docs[0].drafts[0].snapshot.seo.openGraphImage, String(imageB.id))
      assert.equal(reopenedNativeSeo.docs[0].drafts[0].snapshot.blocks[0].blockType, 'heroBlock')

      const published = await payload.findByID({ collection: 'website-content', id: originalDoc.id, depth: 0 })
      assert.equal(published.status, 'published')
      assert.equal(published.title, 'Published title')
      assert.equal(published.seo?.metaTitle, undefined)
      assert.equal(String(published.image), String(imageA.id))

      const discard = await api('POST', 'expert-token', {
        action: 'discard',
        identity,
        draftId: saved.id,
        revision: 2,
      })
      assert.equal(discard.status, 200)
      assert.equal((await payload.db.collections['website-content-drafts'].countDocuments({})), 0)
      assert.equal((await payload.findByID({ collection: 'website-content', id: originalDoc.id, depth: 0 })).status, 'published')
    })

    await t.test('visual contracts persist as optional complete metadata and remain private', async () => {
      const visualIdentity = { siteKey: 'aheadterra', pageKey: 'services', sectionKey: 'page-visual-1' }
      const visual = {
        ...visualIdentity,
        status: 'published',
        visible: true,
        visualContractVersion: 1,
        visualContract: {
          version: 1,
          nodes: [{
            bindingKey: 'page-visual:text:abc:0',
            explicitKey: '',
            kind: 'text',
            shapeFingerprint: 'text:section.p>0',
            values: { text: 'Code fallback', linkHref: '', imageSrc: '' },
          }],
        },
        items: [{ label: 'page-visual:text:abc:0', text: 'Private draft text', sortOrder: 0 }],
      }
      const saved = await saveWebsiteContentDraft(payload, expert, visualIdentity, visual, null, null)
      const state = await readWebsiteContentDraftPage(payload, expert, visualIdentity.siteKey, visualIdentity.pageKey)
      assert.equal(state.docs[0].drafts[0].snapshot.visualContractVersion, 1)
      assert.deepEqual(state.docs[0].drafts[0].snapshot.visualContract, visual.visualContract)
      assert.equal(state.docs[0].drafts[0].snapshot.items[0].text, 'Private draft text')
      assert.equal((await payload.db.collections['website-content'].countDocuments(visualIdentity)), 0)
      await discardWebsiteContentDraft(payload, expert, visualIdentity, saved.revision)
    })

    await t.test('code scope configurations are admin-only, versioned and remain inert', async () => {
      const scopeIdentity = { siteKey: 'realty', pageKey: 'site-code', sectionKey: 'main' }
      const scope = {
        ...scopeIdentity,
        status: 'published',
        visible: false,
        items: [],
        blocks: [],
        codeConfiguration: {
          scope: 'site',
          ...scopeIdentity,
          override: true,
          enabled: true,
          drafts: {
            version: 1,
            css: '[data-cms-scope="code-site-main"] h2 { color: #0f172a; }',
            html: '<h2>Inert draft</h2>',
            javascript: '',
            react: '',
          },
        },
      }
      await assert.rejects(
        () => saveWebsiteContentDraft(payload, expert, scopeIdentity, scope, null, null),
        /useradmin/i,
      )
      const draft = await saveWebsiteContentDraft(payload, admin, scopeIdentity, scope, null, null)
      const reopened = await readWebsiteContentDraftPage(payload, admin, scopeIdentity.siteKey, scopeIdentity.pageKey)
      assert.equal(reopened.docs[0].drafts[0].snapshot.codeConfiguration.enabled, false)
      const published = await publishWebsiteContentDraft(payload, admin, scopeIdentity, draft.revision)
      assert.equal(published.codeConfiguration.override, true)
      const versions = await payload.db.collections['website-content-revisions'].find({
        contentKey: 'realty:site-code:main',
        snapshotKind: 'complete-v1',
      }).sort({ version: 1 }).lean()
      assert.equal(versions.at(-1).snapshot.codeConfiguration.enabled, false)
      const removed = structuredClone(scope)
      removed.id = published.id
      removed.codeConfiguration.override = false
      const removeDraft = await saveWebsiteContentDraft(payload, admin, scopeIdentity, removed, null, published)
      const removedPublished = await publishWebsiteContentDraft(payload, admin, scopeIdentity, removeDraft.revision)
      const restored = await rollbackWebsiteContentVersion(payload, admin, scopeIdentity, versions[0].version, removedPublished)
      assert.equal(restored.codeConfiguration.override, true)
    })

    await t.test('source overlays are admin-only and preserve existing visual snapshots', async () => {
      const sourceIdentity = { siteKey: 'aheadterra', pageKey: 'services', sectionKey: 'page-visual-1' }
      const source = {
        ...sourceIdentity,
        status: 'published',
        visible: true,
        visualContractVersion: 1,
        visualContract: {
          version: 1,
          nodes: [{
            bindingKey: 'hero-title',
            explicitKey: '',
            kind: 'text',
            tag: 'h2',
            shapeFingerprint: 'text:h2',
            values: { text: 'Code heading', linkHref: '', imageSrc: '' },
          }],
        },
        items: [{ label: 'hero-title', text: 'CMS heading', sortOrder: 0 }],
        sourceOverlay: {
          version: 1,
          scope: 'page-visual-1',
          ast: [{
            bindingKey: 'hero-title',
            tag: 'h2',
            text: 'Source heading',
            href: '',
            mediaId: '',
            alt: '',
            css: { color: '#0f172a' },
          }],
        },
      }
      await assert.rejects(
        () => saveWebsiteContentDraft(payload, expert, sourceIdentity, source, null, null),
        /Only a useradmin can change source overlays/,
      )
      const draft = await saveWebsiteContentDraft(payload, admin, sourceIdentity, source, null, null)
      const reopened = await readWebsiteContentDraftPage(payload, admin, sourceIdentity.siteKey, sourceIdentity.pageKey)
      assert.equal(reopened.docs[0].drafts[0].snapshot.sourceOverlay.ast[0].text, 'Source heading')
      assert.equal(reopened.docs[0].drafts[0].snapshot.items[0].text, 'CMS heading')
      const published = await publishWebsiteContentDraft(payload, admin, sourceIdentity, draft.revision)
      const version = await payload.db.collections['website-content-revisions'].findOne({
        contentKey: 'aheadterra:services:page-visual-1',
        snapshotKind: 'complete-v1',
        version: 1,
      }).lean()
      assert.equal(version.snapshot.sourceOverlay.ast[0].text, 'Source heading')
      const restored = await rollbackWebsiteContentVersion(payload, admin, sourceIdentity, version.version, published)
      assert.equal(restored.sourceOverlay.ast[0].text, 'Source heading')
    })

    await t.test('source validation is admin-only and does not persist a draft', async () => {
      const sourceIdentity = { siteKey: 'aheadterra', pageKey: 'services', sectionKey: 'page-visual-1' }
      const sourceOverlay = {
        version: 1,
        scope: 'page-visual-1',
        ast: [{ bindingKey: 'hero-title', tag: 'h2', text: 'Validated', href: '', mediaId: '', alt: '', css: {} }],
      }
      const visualContract = {
        version: 1,
        nodes: [{ bindingKey: 'hero-title', tag: 'h2', kind: 'text', shapeFingerprint: 'text:h2', values: { text: 'Heading', linkHref: '', imageSrc: '' } }],
      }
      const body = { action: 'validate-source', identity: sourceIdentity, sourceOverlay, visualContract }
      assert.equal((await api('POST', 'expert-token', body)).status, 403)
      const response = await api('POST', 'admin-token', body)
      assert.equal(response.status, 200)
      assert.equal((await response.json()).result.sourceOverlay.ast[0].text, 'Validated')
      assert.equal(await payload.db.collections['website-content-drafts'].countDocuments(sourceIdentity), 0)

      const disabledNamedHero = await api('POST', 'admin-token', {
        ...body,
        identity: { siteKey: 'tax', pageKey: 'tax-home', sectionKey: 'hero' },
        sourceOverlay: { ...sourceOverlay, scope: 'hero', contractKey: 'tax-home-hero-foundation-v1' },
      })
      assert.equal(disabledNamedHero.status, 400)
      assert.equal((await disabledNamedHero.json()).reason, 'invalid_source')
    })

    await t.test('policy source publication requires an explicit admin review acknowledgement', async () => {
      const policyIdentity = { siteKey: 'security', pageKey: 'privacy', sectionKey: 'page-visual-1' }
      const policy = {
        ...policyIdentity,
        status: 'published',
        visible: true,
        visualContractVersion: 1,
        visualContract: {
          version: 1,
          nodes: [{
            bindingKey: 'policy-title',
            explicitKey: '',
            kind: 'text',
            tag: 'h1',
            shapeFingerprint: 'text:h1',
            values: { text: 'Privacy', linkHref: '', imageSrc: '' },
          }],
        },
        items: [{ label: 'policy-title', text: 'Privacy', sortOrder: 0 }],
        sourceOverlay: {
          version: 1,
          contractKey: 'privacy-policy-v1',
          scope: 'page-visual-1',
          reviewAcknowledged: false,
          ast: [{
            bindingKey: 'policy-title',
            tag: 'h1',
            text: 'Reviewed privacy policy',
            href: '',
            mediaId: '',
            alt: '',
            css: {},
          }],
        },
      }
      const draft = await saveWebsiteContentDraft(payload, admin, policyIdentity, policy, null, null)
      await assert.rejects(
        () => publishWebsiteContentDraft(payload, admin, policyIdentity, draft.revision),
        /review acknowledgement/,
      )
      const reviewed = structuredClone(policy)
      reviewed.sourceOverlay.reviewAcknowledged = true
      const remaining = await payload.db.collections['website-content-drafts'].findOne({
        draftKey: `${admin.id}:security:privacy:page-visual-1`,
      }).lean()
      const saved = await saveWebsiteContentDraft(payload, admin, policyIdentity, reviewed, remaining.revision, null)
      const published = await publishWebsiteContentDraft(payload, admin, policyIdentity, saved.revision)
      assert.equal(published.sourceOverlay.reviewAcknowledged, true)
    })

    await t.test('Realty /real-estate named hero supports private drafts, locked destinations and rollback', async () => {
      const identity = { siteKey: 'realty', pageKey: 'real-estate', sectionKey: 'hero' }
      const expectedNodes = [
        { bindingKey: 'named-hero:kicker', tag: 'p', kind: 'text', values: { text: 'AheadTerra Landing', linkHref: '', imageSrc: '' }, css: { display: 'block' } },
        { bindingKey: 'named-hero:title', tag: 'h1', kind: 'text', values: { text: 'AheadTerra Real Estate Services', linkHref: '', imageSrc: '' } },
        { bindingKey: 'named-hero:subtitle', tag: 'p', kind: 'text', values: { text: 'Property website support.', linkHref: '', imageSrc: '' } },
        { bindingKey: 'named-hero:actions', tag: 'div', kind: 'text', values: { text: 'Start NowExplore More', linkHref: '', imageSrc: '' }, css: { display: 'flex', gap: '8px' } },
        { bindingKey: 'named-hero:primary-link', tag: 'a', kind: 'link', values: { text: 'Start Now', linkHref: 'https://wa.me/919336254564', imageSrc: '' } },
        { bindingKey: 'named-hero:secondary-link', tag: 'a', kind: 'link', values: { text: 'Explore More', linkHref: '/pay/checkout', imageSrc: '' } },
      ]
      const candidate = {
        ...identity,
        status: 'published',
        visible: true,
        title: 'Real Estate Website Services',
        subtitle: 'Property website support.',
        ctaLabel: 'Start Now',
        ctaHref: 'https://wa.me/919336254564',
        visualContractVersion: 1,
        visualContract: { version: 1, nodes: expectedNodes.map((node) => ({ ...node, shapeFingerprint: `named:${node.bindingKey}` })) },
        items: expectedNodes.map((node, sortOrder) => ({
          label: node.bindingKey,
          text: node.values.text,
          ...(node.tag === 'a' ? { linkHref: node.values.linkHref } : {}),
          sortOrder,
        })),
        sourceOverlay: {
          version: 1,
          contractKey: 'realty-page-hero-foundation-v1',
          scope: 'hero',
          metadataReviewAcknowledged: true,
          ast: expectedNodes.map((node) => ({
            bindingKey: node.bindingKey,
            tag: node.tag,
            parentKey: node.bindingKey === 'named-hero:primary-link' || node.bindingKey === 'named-hero:secondary-link' ? 'named-hero:actions' : '',
            readOnly: ['named-hero:kicker', 'named-hero:actions'].includes(node.bindingKey),
            locked: node.tag === 'a' ? 'href' : '',
            text: node.bindingKey === 'named-hero:title' ? 'Real Estate Website Services' : node.values.text,
            href: node.values.linkHref,
            mediaId: '',
            alt: '',
            css: node.css || {},
          })),
        },
      }
      await assert.rejects(
        () => saveWebsiteContentDraft(payload, expert, identity, candidate, null, null),
        /Only a useradmin can change source overlays/,
      )
      const draft = await saveWebsiteContentDraft(payload, admin, identity, candidate, null, null)
      const reopened = await readWebsiteContentDraftPage(payload, admin, identity.siteKey, identity.pageKey)
      assert.equal(reopened.docs.find((doc) => doc.sectionKey === 'hero').drafts[0].snapshot.title, 'Real Estate Website Services')
      const unsafe = structuredClone(candidate)
      unsafe.sourceOverlay.ast.find((node) => node.bindingKey === 'named-hero:secondary-link').href = '/pay/alternative'
      await assert.rejects(
        () => saveWebsiteContentDraft(payload, admin, identity, unsafe, draft.revision, null),
        /destination is locked/,
      )
      await discardWebsiteContentDraft(payload, admin, identity, draft.revision)
      const reopenedDraft = await saveWebsiteContentDraft(payload, admin, identity, candidate, null, null)
      const published = await publishWebsiteContentDraft(payload, admin, identity, reopenedDraft.revision)
      assert.equal(published.ctaHref, 'https://wa.me/919336254564')
      const version = await payload.db.collections['website-content-revisions'].findOne({
        contentKey: 'realty:real-estate:hero',
        snapshotKind: 'complete-v1',
        version: 1,
      }).lean()
      const restored = await rollbackWebsiteContentVersion(payload, admin, identity, version.version, published)
      assert.equal(restored.sourceOverlay.contractKey, 'realty-page-hero-foundation-v1')
      await discardWebsiteContentDraft(payload, admin, identity, 1).then(
        () => assert.fail('Expected no remaining draft'),
        (error) => assert.equal(error.code, 'draft_not_found'),
      )
    })

    await t.test('Realty homepage direct edits require admin and preserve locked URLs', async () => {
      const identity = { siteKey: 'realty', pageKey: 'realty-home', sectionKey: 'page-visual-1' }
      const allowed = [
        { bindingKey: 'realty-home:primary-image', kind: 'image', lockedHref: '' },
        { bindingKey: 'realty-home:image-badge', kind: 'text', lockedHref: '' },
        { bindingKey: 'realty-home:share-label', kind: 'text', lockedHref: '' },
        { bindingKey: 'realty-home:profile-title', kind: 'text', lockedHref: '' },
        { bindingKey: 'realty-home:profile-credentials', kind: 'text', lockedHref: '' },
        { bindingKey: 'realty-home:profile-role', kind: 'text', lockedHref: '' },
        { bindingKey: 'realty-home:profile-summary', kind: 'text', lockedHref: '' },
        { bindingKey: 'realty-home:features-title', kind: 'text', lockedHref: '' },
        { bindingKey: 'realty-home:feature-showcase', kind: 'text', lockedHref: '' },
        { bindingKey: 'realty-home:feature-leads', kind: 'text', lockedHref: '' },
        { bindingKey: 'realty-home:feature-responsive', kind: 'text', lockedHref: '' },
        { bindingKey: 'realty-home:whatsapp-label', kind: 'link', lockedHref: 'https://wa.me/919336254564' },
        { bindingKey: 'realty-home:paypal-label', kind: 'link', lockedHref: 'https://paypal.me/himanshutiwari?locale.x=en_GB&country.x=IN' },
        { bindingKey: 'realty-home:checkout-label', kind: 'link', lockedHref: '/pay/checkout' },
        { bindingKey: 'realty-home:profile-image', kind: 'image', lockedHref: '' },
        { bindingKey: 'realty-home:audience-title', kind: 'text', lockedHref: '' },
        { bindingKey: 'realty-home:audience-copy', kind: 'text', lockedHref: '' },
        { bindingKey: 'realty-home:launch-copy', kind: 'text', lockedHref: '' },
        { bindingKey: 'realty-home:email-prefix', kind: 'text', lockedHref: '' },
        { bindingKey: 'realty-home:email-label', kind: 'link', lockedHref: 'mailto:himanshu@aheadterra.com' },
        { bindingKey: 'realty-home:footer-copy', kind: 'text', lockedHref: '' },
        { bindingKey: 'realty-home:footer-contact-label', kind: 'link', lockedHref: 'mailto:himanshu@aheadterra.com' },
      ]
      const items = allowed.map((entry, sortOrder) => ({
        label: entry.bindingKey,
        text: entry.kind === 'image' ? 'Approved image' : `${entry.bindingKey} text`,
        ...(entry.kind === 'link' ? { linkHref: entry.lockedHref } : {}),
        ...(entry.kind === 'image' ? {} : {}),
        sortOrder,
      }))
      const candidate = {
        ...identity,
        status: 'published',
        visible: true,
        visualContractVersion: 1,
        visualContract: {
          version: 1,
          directEditingContractKey: 'realty-home-direct-v1',
          nodes: allowed.map((entry) => ({
            bindingKey: entry.bindingKey,
            kind: entry.kind,
            tag: entry.kind === 'image' ? 'img' : entry.kind === 'link' ? 'a' : 'p',
            shapeFingerprint: `direct:${entry.bindingKey}`,
            values: { text: `${entry.bindingKey} text`, linkHref: entry.lockedHref, imageSrc: '' },
          })),
        },
        items,
      }
      await assert.rejects(
        () => saveWebsiteContentDraft(payload, expert, identity, candidate, null, null),
        /Only a useradmin can save direct page edits/,
      )
      const draft = await saveWebsiteContentDraft(payload, admin, identity, candidate, null, null)
      const unsafe = structuredClone(candidate)
      unsafe.items.find((item) => item.label === 'realty-home:checkout-label').linkHref = '/pay/alternative'
      await assert.rejects(
        () => saveWebsiteContentDraft(payload, admin, identity, unsafe, draft.revision, null),
        /destination for realty-home:checkout-label is locked/,
      )
      const missingContract = structuredClone(candidate)
      delete missingContract.visualContract.directEditingContractKey
      await assert.rejects(
        () => saveWebsiteContentDraft(payload, admin, identity, missingContract, draft.revision, null),
        /approved direct contract/,
      )
    })

    await t.test('unsafe item, CTA and visual-contract links are rejected server-side', async () => {
      const unsafeLinks = [
        'javascript:alert(1)',
        'data:text/html,<script>alert(1)</script>',
        '//evil.example/path',
        'https:\\\\evil.example',
        'java%73cript%3Aalert(1)',
        'javascript%253Aalert(1)',
        '\tjavascript:alert(1)',
      ]
      for (const unsafe of unsafeLinks) {
        const itemCandidate = {
          ...changedRecord(original, String(imageB.id)),
          items: [{ label: 'Unsafe link', text: 'Open', linkHref: unsafe, sortOrder: 0 }],
        }
        await assert.rejects(
          () => saveWebsiteContentDraft(payload, secondExpert, identity, itemCandidate, null, original),
          /not a safe link|safe link/i,
        )
      }
      const ctaCandidate = { ...changedRecord(original, String(imageB.id)), ctaHref: 'javascript:alert(1)' }
      await assert.rejects(
        () => saveWebsiteContentDraft(payload, secondExpert, identity, ctaCandidate, null, original),
        /not a safe link|safe link/i,
      )
      const contractCandidate = {
        ...changedRecord(original, String(imageB.id)),
        visualContractVersion: 1,
        visualContract: {
          version: 1,
          nodes: [{
            bindingKey: 'unsafe-contract-link',
            explicitKey: '',
            kind: 'link',
            shapeFingerprint: 'link:a',
            values: { text: 'Unsafe', linkHref: 'javascript:alert(1)', imageSrc: '' },
          }],
        },
      }
      await assert.rejects(
        () => saveWebsiteContentDraft(payload, secondExpert, identity, contractCandidate, null, original),
        /not a safe link|safe link/i,
      )
    })

    await t.test('admin publication stores complete immutable versions and rollback restores every field', async () => {
      const firstDraft = await saveWebsiteContentDraft(payload, admin, identity, changedRecord(original, String(imageB.id), 'Version one'), null, original)
      const firstPublished = await (await api('POST', 'admin-token', {
        action: 'publish',
        identity,
        revision: firstDraft.revision,
      })).json()
      assert.equal(firstPublished.ok, true)
      const baseline = await payload.db.collections['website-content-revisions'].findOne({ contentKey: 'aheadterra:homepage:hero', snapshotKind: 'complete-v1', version: 1 }).lean()
      assert.equal(baseline.snapshot.title, 'Published title')
      const versionOne = await payload.db.collections['website-content-revisions'].findOne({ contentKey: 'aheadterra:homepage:hero', snapshotKind: 'complete-v1', version: 2 }).lean()
      assert.equal(versionOne.version, 2)
      assert.equal(versionOne.snapshot.richContent.root.children[0].children[0].text, 'Draft rich text')
      assert.equal(versionOne.snapshot.items[0].image, String(imageB.id))
      assert.equal(versionOne.snapshot.height, 600)
      assert.equal(versionOne.snapshot.seoKeywords[0].keyword, 'draft')
      assert.equal(versionOne.snapshot.visualContractVersion, 1)
      assert.equal(versionOne.snapshot.visualContract.nodes[0].bindingKey, 'Draft card')
      assert.equal(versionOne.snapshot.blocks[0].heading, 'Reusable draft heading')

      const stateAfterFirst = await readWebsiteContentDraftPage(payload, admin, identity.siteKey, identity.pageKey)
      const publishedOne = stateAfterFirst.docs.find((doc) => doc.sectionKey === identity.sectionKey).published
      const secondCandidate = changedRecord(publishedOne, String(imageA.id), 'Version two')
      secondCandidate.printPricing = null
      secondCandidate.items = [{ label: 'Version two card', text: 'Changed gallery', image: imageA.id, linkLabel: 'Read', linkHref: '/version-two', sortOrder: 9 }]
      const secondDraft = await saveWebsiteContentDraft(payload, admin, identity, secondCandidate, null, publishedOne)
      const secondPublishedResponse = await api('POST', 'admin-token', { action: 'publish', identity, revision: secondDraft.revision })
      assert.equal(secondPublishedResponse.status, 200)
      const publishedTwo = (await secondPublishedResponse.json()).result

      const rollbackResponse = await api('POST', 'admin-token', {
        action: 'rollback',
        identity,
        version: 2,
        expectedPublished: publishedTwo,
      })
      assert.equal(rollbackResponse.status, 200)
      const restored = (await rollbackResponse.json()).result
      assert.equal(restored.title, versionOne.snapshot.title)
      assert.equal(restored.subtitle, versionOne.snapshot.subtitle)
      assert.deepEqual(restored.richContent, versionOne.snapshot.richContent)
      assert.equal(String(restored.image), String(versionOne.snapshot.image))
      assert.deepEqual(restored.items, versionOne.snapshot.items)
      assert.equal(restored.ctaLabel, versionOne.snapshot.ctaLabel)
      assert.equal(restored.ctaHref, versionOne.snapshot.ctaHref)
      assert.equal(restored.fallbackImageSrc, versionOne.snapshot.fallbackImageSrc)
      assert.equal(restored.objectFit, versionOne.snapshot.objectFit)
      assert.equal(restored.width, versionOne.snapshot.width)
      assert.equal(restored.height, versionOne.snapshot.height)
      assert.equal(restored.loading, versionOne.snapshot.loading)
      assert.equal(restored.visible, versionOne.snapshot.visible)
      assert.equal(restored.sortOrder, versionOne.snapshot.sortOrder)
      assert.equal(restored.seoTitle, versionOne.snapshot.seoTitle)
      assert.equal(restored.seoDescription, versionOne.snapshot.seoDescription)
      assert.deepEqual(restored.seoKeywords, versionOne.snapshot.seoKeywords)
      assert.equal(restored.canonicalUrl, versionOne.snapshot.canonicalUrl)
      assert.equal(restored.visualContractVersion, versionOne.snapshot.visualContractVersion)
      assert.deepEqual(restored.visualContract, versionOne.snapshot.visualContract)
      const versions = await payload.db.collections['website-content-revisions'].find({ contentKey: 'aheadterra:homepage:hero', snapshotKind: 'complete-v1' }).sort({ version: 1 }).lean()
      assert.deepEqual(versions.map((entry) => entry.version), [1, 2, 3, 4])
      assert.equal(versions[3].source, 'rollback')
      assert.equal((await payload.db.collections['website-content-audit'].find({ documentId: String(originalDoc.id) }).countDocuments()), 3)
    })

    await t.test('published changes conflict and failed version writes roll back atomically', async () => {
      const currentState = await readWebsiteContentDraftPage(payload, admin, identity.siteKey, identity.pageKey)
      const current = currentState.docs.find((doc) => doc.sectionKey === identity.sectionKey).published
      const conflictDraft = await saveWebsiteContentDraft(payload, admin, identity, { ...current, title: 'Stale draft' }, null, current)
      await payload.db.collections['website-content'].updateOne(
        { _id: originalDoc.id },
        { $set: { title: 'Concurrent published update', updatedAt: new Date() } },
      )
      const conflict = await api('POST', 'admin-token', { action: 'publish', identity, revision: conflictDraft.revision })
      assert.equal(conflict.status, 409)
      assert.equal((await payload.findByID({ collection: 'website-content', id: originalDoc.id, depth: 0 })).title, 'Concurrent published update')
      await discardWebsiteContentDraft(payload, admin, identity, conflictDraft.revision, conflictDraft.id)

      const currentAfterConflict = await readWebsiteContentDraftPage(payload, admin, identity.siteKey, identity.pageKey)
      const latest = currentAfterConflict.docs.find((doc) => doc.sectionKey === identity.sectionKey).published
      const failingDraft = await saveWebsiteContentDraft(payload, admin, identity, { ...latest, title: 'Must not publish' }, null, latest)
      const revisions = payload.db.collections['website-content-revisions']
      const originalCreate = revisions.create
      revisions.create = function (...args) {
        const first = Array.isArray(args[0]) ? args[0][0] : args[0]
        if (first?.snapshotKind === 'complete-v1') return Promise.reject(new Error('simulated history failure'))
        return originalCreate.apply(this, args)
      }
      try {
        const failed = await api('POST', 'admin-token', { action: 'publish', identity, revision: failingDraft.revision })
        assert.equal(failed.status, 500)
      } finally {
        revisions.create = originalCreate
      }
      const afterFailure = await payload.findByID({ collection: 'website-content', id: originalDoc.id, depth: 0 })
      assert.equal(afterFailure.title, 'Concurrent published update')
      assert.ok(await payload.db.collections['website-content-drafts'].findOne({ _id: failingDraft.id }))
    })

    await t.test('concurrent first publications cannot create duplicate section records', async () => {
      const newIdentity = { siteKey: 'aheadterra', pageKey: 'new-page', sectionKey: 'hero' }
      const first = await saveWebsiteContentDraft(payload, admin, newIdentity, {
        ...newIdentity, title: 'First version',
      }, null, null)
      const second = await saveWebsiteContentDraft(payload, expert, newIdentity, {
        ...newIdentity, title: 'Second version',
      }, null, null)
      const outcomes = await Promise.allSettled([
        publishWebsiteContentDraft(payload, admin, newIdentity, first.revision, first.id),
        publishWebsiteContentDraft(payload, admin, newIdentity, second.revision, second.id),
      ])
      assert.equal(outcomes.filter((outcome) => outcome.status === 'fulfilled').length, 1)
      assert.equal(await payload.db.collections['website-content'].countDocuments(newIdentity), 1)
    })

    await t.test('Print pricing persists in drafts, publications and complete history', async () => {
      const pricingIdentity = { siteKey: 'print', pageKey: 'print-store', sectionKey: 'pricing' }
      const pricing = { digitalDownloadUsd: 5, sizes: [{ id: 'a4', noFrame: 220, frame: 320 }] }
      const draft = await saveWebsiteContentDraft(payload, admin, pricingIdentity, {
        ...pricingIdentity, title: 'Print pricing', printPricing: pricing,
      }, null, null)
      assert.equal(await payload.db.collections['website-content'].countDocuments(pricingIdentity), 0)
      const state = await readWebsiteContentDraftPage(payload, admin, 'print', 'print-store')
      assert.deepEqual(state.docs.find((doc) => doc.sectionKey === 'pricing').drafts[0].snapshot.printPricing, pricing)
      const published = await publishWebsiteContentDraft(payload, admin, pricingIdentity, draft.revision)
      assert.deepEqual(published.printPricing, pricing)
      const version = await payload.db.collections['website-content-revisions'].findOne({
        contentKey: 'print:print-store:pricing', snapshotKind: 'complete-v1',
      }).lean()
      assert.deepEqual(version.snapshot.printPricing, pricing)
    })

    await t.test('Print catalog publication retains all product routes and creates product versions', async () => {
      const printIdentity = { siteKey: 'print', pageKey: 'print-store', sectionKey: 'product-catalog' }
      await payload.create({
        collection: 'website-content',
        data: {
          ...printIdentity,
          status: 'published',
          items: [
            { label: 'First product', text: 'First description', image: imageA.id, linkHref: '/print/first-product', sortOrder: 0 },
            { label: 'Second product', text: 'Second description', image: imageA.id, linkHref: '/print/second-product', sortOrder: 1 },
          ],
        },
      })
      const printState = await readWebsiteContentDraftPage(payload, admin, 'print', 'print-store')
      const printPublished = printState.docs.find((doc) => doc.sectionKey === 'product-catalog').published
      const candidate = {
        ...printPublished,
        items: printPublished.items.map((item) => item.linkHref === '/print/first-product'
          ? { ...item, image: String(imageB.id) }
          : item),
      }
      const draft = await saveWebsiteContentDraft(payload, admin, printIdentity, candidate, null, printPublished)
      const updated = await publishWebsiteContentDraft(payload, admin, printIdentity, draft.revision)
      assert.equal(updated.items.find((item) => item.linkHref === '/print/first-product').image, String(imageB.id))
      assert.equal(updated.items.find((item) => item.linkHref === '/print/second-product').image, String(imageA.id))
      const versions = await payload.db.collections['print-product-versions'].find({ slug: 'first-product' }).sort({ version: 1 }).lean()
      assert.equal(versions.at(-1).source, 'legacy-catalog')
      assert.equal(versions.at(-1).snapshot.image, String(imageB.id))
      const unchangedProductVersions = await payload.db.collections['print-product-versions'].find({ slug: 'second-product' }).sort({ version: -1 }).lean()
      assert.equal(unchangedProductVersions.length, 1)
      assert.equal(unchangedProductVersions[0].snapshot.image, String(imageA.id))
      await assert.rejects(() => saveWebsiteContentDraft(
        payload,
        admin,
        printIdentity,
        { ...updated, items: updated.items.slice(1) },
        null,
        updated,
      ), (error) => error.code === 'print_catalog_products_locked')

      const allowedUpdate = await payload.update({
        collection: 'website-content',
        id: updated.id,
        user: admin,
        overrideAccess: false,
        data: { title: 'Authorized Print heading' },
      })
      assert.equal(allowedUpdate.title, 'Authorized Print heading')
      await assert.rejects(() => payload.update({
        collection: 'website-content',
        id: originalDoc.id,
        user: admin,
        overrideAccess: false,
        data: { title: 'Generic direct write' },
      }))
      await assert.rejects(() => payload.update({
        collection: 'website-content',
        id: updated.id,
        user: expert,
        overrideAccess: false,
        data: { title: 'Expert direct write' },
      }))
    })

    await t.test('legacy direct generic writes and version mutation are blocked', async () => {
      await assert.rejects(() => payload.create({
        collection: 'website-content',
        overrideAccess: true,
        data: makeRecord({ title: 'Unsafe direct write' }),
      }), /private-draft workflow/)

      const version = await payload.db.collections['website-content-revisions'].findOne({ contentKey: 'aheadterra:homepage:hero', snapshotKind: 'complete-v1' }).lean()
      await assert.rejects(() => payload.update({
        collection: 'website-content-revisions',
        id: String(version._id),
        overrideAccess: true,
        data: { version: 99 },
      }), /immutable/)
      await assert.rejects(() => payload.delete({
        collection: 'website-content-revisions',
        id: String(version._id),
        overrideAccess: true,
      }), /immutable/)
      const draft = await payload.db.collections['website-content-drafts'].findOne({}).lean()
      await assert.rejects(() => payload.update({
        collection: 'website-content-drafts',
        id: String(draft._id),
        overrideAccess: true,
        data: { revision: 99 },
      }), /authenticated draft workflow/)
    })
  } finally {
    if (payload) {
      await payload.destroy()
      await new Promise((resolve) => setTimeout(resolve, 150))
    }
    await mongo.stop()
  }
})
