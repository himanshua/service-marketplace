import type { CollectionConfig } from 'payload'

export const WebsiteContentAudit: CollectionConfig = {
  slug: 'website-content-audit',
  labels: { singular: 'Website Content Audit', plural: 'Website Content Audit' },
  admin: { useAsTitle: 'action', defaultColumns: ['action', 'documentId', 'actorEmail', 'createdAt'] },
  fields: [
    { name: 'action', type: 'select', required: true, options: [{ label: 'Created', value: 'create' }, { label: 'Updated', value: 'update' }, { label: 'Published', value: 'publish' }, { label: 'Restored', value: 'restore' }, { label: 'Deleted', value: 'delete' }] },
    { name: 'documentId', type: 'text', required: true, index: true },
    { name: 'siteKey', type: 'text', index: true },
    { name: 'pageKey', type: 'text', index: true },
    { name: 'sectionKey', type: 'text', index: true },
    { name: 'actorId', type: 'text', required: true },
    { name: 'actorEmail', type: 'text', required: true },
    { name: 'details', type: 'json' },
  ],
  access: {
    admin: ({ req }: any) => req?.user?.role === 'useradmin',
    read: ({ req }: any) => req?.user?.role === 'useradmin',
    create: ({ req }: any) => req?.user?.role === 'useradmin',
    update: () => false,
    delete: () => false,
  },
}
