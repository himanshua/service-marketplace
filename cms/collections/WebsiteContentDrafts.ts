import type { CollectionConfig } from 'payload'

export const WebsiteContentDrafts: CollectionConfig = {
  slug: 'website-content-drafts',
  admin: { hidden: true },
  access: {
    read: () => false,
    create: () => false,
    update: () => false,
    delete: () => false,
  },
  indexes: [
    { fields: ['ownerId', 'siteKey', 'pageKey', 'sectionKey'], unique: true },
    { fields: ['publishLockKey'], unique: true },
  ],
  fields: [
    { name: 'draftKey', type: 'text', required: true, unique: true, index: true },
    { name: 'siteKey', type: 'text', required: true, index: true },
    { name: 'pageKey', type: 'text', required: true, index: true },
    { name: 'sectionKey', type: 'text', required: true, index: true },
    { name: 'ownerId', type: 'text', required: true, index: true },
    { name: 'ownerEmail', type: 'email', required: true },
    { name: 'baseSnapshot', type: 'json' },
    { name: 'snapshot', type: 'json', required: true },
    { name: 'revision', type: 'number', required: true, defaultValue: 1 },
    { name: 'publishLockKey', type: 'text', required: true, admin: { hidden: true } },
  ],
  hooks: {
    beforeChange: [() => { throw new Error('WebsiteContent drafts must use the authenticated draft workflow.') }],
    beforeDelete: [() => { throw new Error('WebsiteContent drafts must use the authenticated draft workflow.') }],
  },
}
