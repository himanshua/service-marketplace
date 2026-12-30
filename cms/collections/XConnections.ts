import type { CollectionConfig } from 'payload'

const adminOnly = ({ req }: any) => req?.user?.role === 'useradmin'

export const XConnections: CollectionConfig = {
  slug: 'x-connections',
  labels: { singular: 'X Connection', plural: 'X Connections' },
  timestamps: true,
  admin: { group: 'Blog', useAsTitle: 'username', hidden: true },
  fields: [
    {
      name: 'ownerId',
      type: 'text',
      required: true,
      unique: true,
      index: true,
      access: { read: adminOnly, create: () => false, update: () => false },
    },
    {
      name: 'ownerEmail',
      type: 'email',
      required: true,
      access: { read: adminOnly, create: () => false, update: () => false },
    },
    {
      name: 'xUserId',
      type: 'text',
      maxLength: 100,
      access: { read: adminOnly, create: () => false, update: () => false },
    },
    {
      name: 'username',
      type: 'text',
      maxLength: 100,
      access: { read: adminOnly, create: () => false, update: () => false },
    },
    {
      name: 'displayName',
      type: 'text',
      maxLength: 160,
      access: { read: adminOnly, create: () => false, update: () => false },
    },
    {
      name: 'scopes',
      type: 'text',
      required: true,
      maxLength: 1000,
      access: { read: adminOnly, create: () => false, update: () => false },
    },
    {
      name: 'accessTokenCiphertext',
      type: 'text',
      required: true,
      maxLength: 4000,
      access: { read: () => false, create: () => false, update: () => false },
    },
    {
      name: 'accessTokenIv',
      type: 'text',
      required: true,
      maxLength: 100,
      access: { read: () => false, create: () => false, update: () => false },
    },
    {
      name: 'accessTokenTag',
      type: 'text',
      required: true,
      maxLength: 100,
      access: { read: () => false, create: () => false, update: () => false },
    },
    {
      name: 'refreshTokenCiphertext',
      type: 'text',
      maxLength: 4000,
      access: { read: () => false, create: () => false, update: () => false },
    },
    {
      name: 'refreshTokenIv',
      type: 'text',
      maxLength: 100,
      access: { read: () => false, create: () => false, update: () => false },
    },
    {
      name: 'refreshTokenTag',
      type: 'text',
      maxLength: 100,
      access: { read: () => false, create: () => false, update: () => false },
    },
    { name: 'tokenExpiresAt', type: 'date', admin: { readOnly: true } },
    { name: 'connectedAt', type: 'date', required: true, admin: { readOnly: true } },
    { name: 'verifiedAt', type: 'date', required: true, admin: { readOnly: true } },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'connected',
      options: ['connected', 'needs_reconnect'],
    },
    { name: 'lastError', type: 'text', maxLength: 1000, admin: { readOnly: true } },
  ],
  access: {
    admin: adminOnly,
    read: adminOnly,
    create: adminOnly,
    update: adminOnly,
    delete: adminOnly,
  },
}
