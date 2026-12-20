import type { CollectionConfig } from 'payload'

const adminOnly = ({ req }: any) => req?.user?.role === 'useradmin'

export const AiBlogRuns: CollectionConfig = {
  slug: 'ai-blog-runs',
  labels: { singular: 'AI Blog Run', plural: 'AI Blog Runs' },
  admin: {
    group: 'Blog',
    useAsTitle: 'generationId',
    defaultColumns: ['action', 'siteKey', 'status', 'requestedByEmail', 'model', 'totalTokens', 'createdAt'],
  },
  timestamps: true,
  fields: [
    { name: 'generationId', type: 'text', required: true, index: true },
    {
      name: 'action',
      type: 'select',
      required: true,
      options: [
        'ideas', 'outline', 'draft',
        'page_rewrite', 'page_improve', 'page_expand', 'page_shorten', 'page_heading',
        'page_paragraph', 'page_description', 'page_button_label', 'page_new_section', 'page_image', 'page_seo',
      ],
      index: true,
    },
    { name: 'siteKey', type: 'text', required: true, index: true },
    { name: 'status', type: 'select', required: true, options: ['success', 'failed'], index: true },
    { name: 'model', type: 'text' },
    { name: 'inputTokens', type: 'number', min: 0 },
    { name: 'outputTokens', type: 'number', min: 0 },
    { name: 'totalTokens', type: 'number', min: 0 },
    { name: 'requestedById', type: 'text', required: true, index: true },
    { name: 'requestedByEmail', type: 'email', required: true },
    { name: 'errorCode', type: 'text' },
    { name: 'post', type: 'relationship', relationTo: 'posts', hasMany: false },
    { name: 'automationId', type: 'text', index: true },
  ],
  access: {
    admin: adminOnly,
    read: adminOnly,
    create: () => false,
    update: () => false,
    delete: () => false,
  },
  hooks: {
    beforeChange: [({ operation }: any) => {
      if (operation === 'update') throw new Error('AI Blog Runs are immutable.')
    }],
    beforeDelete: [() => { throw new Error('AI Blog Runs cannot be deleted.') }],
  },
}
