import type { CollectionConfig } from 'payload'

export const WebsiteContentRevisions: CollectionConfig = {
  slug: 'website-content-revisions',
  labels: { singular: 'Website Content Revision', plural: 'Website Content Revisions' },
  admin: { useAsTitle: 'documentId', defaultColumns: ['contentKey', 'version', 'snapshotKind', 'source', 'createdByEmail', 'createdAt'] },
  fields: [
    { name: 'documentId', type: 'text', required: true, index: true },
    { name: 'contentKey', type: 'text', index: true },
    {
      name: 'snapshotKind',
      type: 'select',
      options: [{ label: 'Legacy partial snapshot', value: 'legacy' }, { label: 'Complete WebsiteContent v1', value: 'complete-v1' }],
    },
    {
      name: 'source',
      type: 'select',
      options: [{ label: 'Initial complete snapshot', value: 'baseline' }, { label: 'Publish', value: 'published' }, { label: 'Rollback', value: 'rollback' }],
    },
    { name: 'version', type: 'number', required: true, min: 1, index: true },
    { name: 'status', type: 'select', required: true, options: [{ label: 'Draft', value: 'draft' }, { label: 'Published', value: 'published' }] },
    { name: 'publishedAt', type: 'date' },
    { name: 'snapshot', type: 'json', required: true },
    { name: 'createdById', type: 'text', required: true },
    { name: 'createdByEmail', type: 'text', required: true },
  ],
  access: {
    admin: ({ req }: any) => req?.user?.role === 'useradmin',
    read: ({ req }: any) => req?.user?.role === 'useradmin',
    create: () => false,
    update: () => false,
    delete: () => false,
  },
  hooks: {
    beforeChange: [() => { throw new Error('WebsiteContent versions are immutable.') }],
    beforeDelete: [() => { throw new Error('WebsiteContent versions are immutable.') }],
  },
}
