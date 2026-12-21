import type { Access, CollectionConfig, Where } from 'payload'

const adminOnly = ({ req }: any) => req?.user?.role === 'useradmin'
const publishedAssets: Access = ({ req }: any) => {
  if (adminOnly({ req })) return true
  return { status: { equals: 'published' } } as Where
}

export const VideoAssets: CollectionConfig = {
  slug: 'video-assets',
  labels: { singular: 'Video Asset', plural: 'Video Library' },
  timestamps: true,
  admin: {
    group: 'Blog',
    useAsTitle: 'title',
    defaultColumns: ['title', 'status', 'durationSeconds', 'sourceJob', 'updatedAt'],
  },
  fields: [
    { name: 'title', type: 'text', required: true, maxLength: 180 },
    { name: 'description', type: 'textarea', maxLength: 5000 },
    { name: 'sourceJob', type: 'text', maxLength: 100, admin: { readOnly: true } },
    { name: 'sourcePost', type: 'relationship', relationTo: 'posts' },
    { name: 'independentPost', type: 'relationship', relationTo: 'posts', admin: { readOnly: true } },
    { name: 'assetKey', type: 'text', required: true, unique: true, index: true, admin: { readOnly: true } },
    { name: 'outputKey', type: 'text', required: true, maxLength: 500, admin: { readOnly: true } },
    { name: 'url', type: 'text', required: true, maxLength: 1000 },
    { name: 'thumbnailKey', type: 'text', maxLength: 500, admin: { readOnly: true } },
    { name: 'thumbnailUrl', type: 'text', maxLength: 1000 },
    { name: 'durationSeconds', type: 'number', min: 1, max: 1200, required: true },
    {
      name: 'videoFormat',
      type: 'select',
      required: true,
      options: [{ label: 'Short', value: 'short' }, { label: 'Long', value: 'long' }],
    },
    { name: 'language', type: 'text', required: true, defaultValue: 'hi', maxLength: 10 },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'published',
      options: [
        { label: 'Published asset', value: 'published' },
        { label: 'Hidden', value: 'hidden' },
      ],
      access: { create: adminOnly, update: adminOnly },
    },
    { name: 'publishedAt', type: 'date', required: true, admin: { readOnly: true } },
    { name: 'createdById', type: 'text', required: true, maxLength: 100, admin: { hidden: true, readOnly: true } },
    { name: 'createdByEmail', type: 'email', required: true, admin: { hidden: true, readOnly: true } },
  ],
  access: {
    admin: adminOnly,
    read: publishedAssets,
    create: adminOnly,
    update: adminOnly,
    delete: adminOnly,
  },
}
