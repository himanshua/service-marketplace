import type { CollectionConfig } from 'payload'

const adminOnly = ({ req }: any) => req?.user?.role === 'useradmin'

export const YouTubeConnections: CollectionConfig = {
  slug: 'youtube-connections',
  labels: { singular: 'YouTube Connection', plural: 'YouTube Connections' },
  timestamps: true,
  admin: { group: 'Blog', useAsTitle: 'channelTitle', hidden: true },
  fields: [
    { name: 'ownerId', type: 'text', required: true, unique: true, index: true, access: { read: adminOnly, create: () => false, update: () => false } },
    { name: 'ownerEmail', type: 'email', required: true, access: { read: adminOnly, create: () => false, update: () => false } },
    { name: 'channelId', type: 'text', required: true, maxLength: 100, access: { read: adminOnly, create: () => false, update: () => false } },
    { name: 'channelTitle', type: 'text', required: true, maxLength: 180, access: { read: adminOnly, create: () => false, update: () => false } },
    { name: 'channelHandle', type: 'text', maxLength: 180, access: { read: adminOnly, create: () => false, update: () => false } },
    { name: 'channelThumbnailUrl', type: 'text', maxLength: 1000, access: { read: adminOnly, create: () => false, update: () => false } },
    { name: 'scopes', type: 'text', required: true, maxLength: 1000, access: { read: adminOnly, create: () => false, update: () => false } },
    { name: 'refreshTokenCiphertext', type: 'text', required: true, maxLength: 4000, access: { read: () => false, create: () => false, update: () => false } },
    { name: 'refreshTokenIv', type: 'text', required: true, maxLength: 100, access: { read: () => false, create: () => false, update: () => false } },
    { name: 'refreshTokenTag', type: 'text', required: true, maxLength: 100, access: { read: () => false, create: () => false, update: () => false } },
    { name: 'connectedAt', type: 'date', required: true, admin: { readOnly: true } },
    { name: 'verifiedAt', type: 'date', required: true, admin: { readOnly: true } },
    { name: 'status', type: 'select', required: true, defaultValue: 'connected', options: ['connected', 'needs_reconnect'] },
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
