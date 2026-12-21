import type { CollectionConfig } from 'payload'

const adminOnly = ({ req }: any) => req?.user?.role === 'useradmin'

export const AiVlogSettings: CollectionConfig = {
  slug: 'ai-vlog-settings',
  labels: { singular: 'AI Vlog Setting', plural: 'AI Vlog Settings' },
  timestamps: true,
  admin: {
    group: 'Blog',
    hidden: true,
  },
  fields: [
    { name: 'ownerId', type: 'text', required: true, unique: true, index: true, admin: { readOnly: true } },
    { name: 'ownerEmail', type: 'email', required: true, admin: { readOnly: true } },
    {
      name: 'personalAvatar',
      type: 'relationship',
      relationTo: 'public-media',
      filterOptions: { mimeType: { in: ['image/jpeg', 'image/png', 'image/webp'] } },
    },
  ],
  access: {
    admin: adminOnly,
    read: adminOnly,
    create: adminOnly,
    update: adminOnly,
    delete: adminOnly,
  },
}
