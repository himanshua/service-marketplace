import type { CollectionConfig } from 'payload'

const adminOnly = ({ req }: any) => req?.user?.role === 'useradmin'

export const MetaDataDeletionRequests: CollectionConfig = {
  slug: 'meta-data-deletion-requests',
  labels: { singular: 'Meta Data Deletion Request', plural: 'Meta Data Deletion Requests' },
  timestamps: true,
  admin: { group: 'Security', useAsTitle: 'confirmationCode', hidden: true },
  fields: [
    {
      name: 'confirmationCode',
      type: 'text',
      required: true,
      unique: true,
      index: true,
      maxLength: 80,
      access: { read: adminOnly, create: () => false, update: () => false },
    },
    {
      name: 'metaUserIdHash',
      type: 'text',
      required: true,
      index: true,
      maxLength: 128,
      access: { read: () => false, create: () => false, update: () => false },
    },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'received',
      options: ['received', 'processing', 'completed', 'failed'],
      access: { read: adminOnly, create: () => false, update: adminOnly },
    },
    {
      name: 'receivedAt',
      type: 'date',
      required: true,
      admin: { readOnly: true },
    },
    {
      name: 'completedAt',
      type: 'date',
      admin: { readOnly: true },
    },
  ],
  access: {
    admin: adminOnly,
    read: adminOnly,
    create: () => false,
    update: adminOnly,
    delete: () => false,
  },
}
