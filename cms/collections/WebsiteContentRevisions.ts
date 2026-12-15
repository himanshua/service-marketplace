import type { CollectionConfig } from 'payload'

export const WebsiteContentRevisions: CollectionConfig = {
  slug: 'website-content-revisions',
  labels: { singular: 'Website Content Revision', plural: 'Website Content Revisions' },
  admin: { useAsTitle: 'documentId', defaultColumns: ['documentId', 'version', 'status', 'createdByEmail', 'createdAt'] },
  fields: [
    { name: 'documentId', type: 'text', required: true, index: true },
    { name: 'version', type: 'number', required: true, min: 1, index: true },
    { name: 'status', type: 'select', required: true, options: [{ label: 'Draft', value: 'draft' }, { label: 'Published', value: 'published' }] },
    { name: 'snapshot', type: 'json', required: true },
    { name: 'createdById', type: 'text', required: true },
    { name: 'createdByEmail', type: 'text', required: true },
  ],
  access: {
    admin: ({ req }: any) => req?.user?.role === 'useradmin',
    read: ({ req }: any) => req?.user?.role === 'useradmin',
    create: ({ req }: any) => req?.user?.role === 'useradmin',
    update: ({ req }: any) => req?.user?.role === 'useradmin',
    delete: ({ req }: any) => req?.user?.role === 'useradmin',
  },
}
