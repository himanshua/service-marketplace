import type { CollectionConfig } from 'payload'

export const MediaReconciliationLocks: CollectionConfig = {
  slug: 'media-reconciliation-locks',
  labels: {
    singular: 'Media Reconciliation Lock',
    plural: 'Media Reconciliation Locks',
  },
  admin: {
    hidden: true,
  },
  indexes: [{ fields: ['lockKey'], unique: true }],
  access: {
    admin: ({ req }: any) => req.user?.role === 'useradmin',
    read: ({ req }: any) => req.user?.role === 'useradmin',
    create: ({ req }: any) => req.user?.role === 'useradmin',
    update: ({ req }: any) => req.user?.role === 'useradmin',
    delete: ({ req }: any) => req.user?.role === 'useradmin',
  },
  fields: [
    { name: 'lockKey', type: 'text', required: true },
    { name: 'ownerId', type: 'text', required: true },
    { name: 'expiresAt', type: 'date', required: true },
    { name: 'payloadJson', type: 'text', maxLength: 12_000_000, admin: { hidden: true } },
  ],
}
