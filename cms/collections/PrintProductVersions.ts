import type { CollectionConfig } from 'payload'

export const PrintProductVersions: CollectionConfig = {
  slug: 'print-product-versions',
  admin: { hidden: true },
  access: {
    read: () => false,
    create: () => false,
    update: () => false,
    delete: () => false,
  },
  indexes: [{ fields: ['slug', 'version'], unique: true }],
  fields: [
    { name: 'slug', type: 'text', required: true, index: true },
    { name: 'version', type: 'number', required: true },
    { name: 'source', type: 'select', required: true, options: ['observed', 'published', 'rollback', 'legacy-catalog', 'legacy-detail'] },
    { name: 'recordedAt', type: 'date', required: true },
    { name: 'publishedAt', type: 'date' },
    { name: 'actorId', type: 'text' },
    { name: 'publishedById', type: 'text' },
    { name: 'snapshot', type: 'json', required: true },
  ],
}
