import type { CollectionConfig } from 'payload'

export const PrintCatalogHistory: CollectionConfig = {
  slug: 'print-catalog-history',
  admin: { hidden: true },
  access: {
    read: () => false,
    create: () => false,
    update: () => false,
    delete: () => false,
  },
  fields: [
    { name: 'documentId', type: 'text', required: true, index: true },
    { name: 'action', type: 'select', required: true, options: ['create', 'update', 'delete'] },
    { name: 'actorId', type: 'text' },
    { name: 'before', type: 'json' },
    { name: 'after', type: 'json' },
  ],
}
