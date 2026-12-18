import type { CollectionConfig } from 'payload'

export const PrintProductDrafts: CollectionConfig = {
  slug: 'print-product-drafts',
  admin: { hidden: true },
  access: {
    read: () => false,
    create: () => false,
    update: () => false,
    delete: () => false,
  },
  fields: [
    { name: 'draftKey', type: 'text', required: true, unique: true, index: true },
    { name: 'slug', type: 'text', required: true, index: true },
    { name: 'ownerId', type: 'text', required: true },
    { name: 'base', type: 'json', required: true },
    { name: 'snapshot', type: 'json' },
    { name: 'changes', type: 'json', admin: { description: 'Legacy partial drafts are retained for safe compatibility.' } },
    { name: 'revision', type: 'number', required: true, defaultValue: 1 },
  ],
}
