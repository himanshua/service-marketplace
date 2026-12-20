import type { CollectionConfig, FieldAccess, Where } from 'payload'

const isAdministrator = ({ req }: any) => req?.user?.role === 'useradmin'
const approvedComments: Where = {
  status: { equals: 'approved' },
}
const privateAdminField: FieldAccess = ({ req }) => req?.user?.role === 'useradmin'

export const BlogComments: CollectionConfig = {
  slug: 'blog-comments',
  labels: { singular: 'Blog Comment', plural: 'Blog Comments' },
  admin: {
    useAsTitle: 'authorName',
    group: 'Blog',
    defaultColumns: ['authorName', 'post', 'status', 'createdAt'],
  },
  timestamps: true,
  fields: [
    {
      name: 'post',
      type: 'relationship',
      relationTo: 'posts',
      required: true,
      index: true,
    },
    {
      name: 'parent',
      type: 'text',
      maxLength: 24,
      validate: (value: unknown) => !value || /^[a-f0-9]{24}$/i.test(String(value)) || 'Invalid parent comment ID.',
      admin: { description: 'Optional approved comment being replied to.' },
    },
    { name: 'authorName', type: 'text', required: true, maxLength: 80 },
    {
      name: 'email',
      type: 'email',
      required: true,
      access: { read: privateAdminField, update: privateAdminField },
      admin: { description: 'Private moderation contact. Never returned by public comment APIs.' },
    },
    {
      name: 'website',
      type: 'text',
      maxLength: 300,
      validate: (value: unknown) => {
        if (!value) return true
        try {
          const url = new URL(String(value))
          return ['http:', 'https:'].includes(url.protocol) || 'Enter an HTTP or HTTPS URL.'
        } catch {
          return 'Enter a valid website URL.'
        }
      },
    },
    { name: 'content', type: 'textarea', required: true, minLength: 2, maxLength: 3000 },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'pending',
      index: true,
      options: [
        { label: 'Pending', value: 'pending' },
        { label: 'Approved', value: 'approved' },
        { label: 'Rejected', value: 'rejected' },
        { label: 'Spam', value: 'spam' },
      ],
      access: { create: isAdministrator, update: isAdministrator },
    },
    {
      name: 'moderatedAt',
      type: 'date',
      admin: { readOnly: true },
      access: { create: () => false, update: () => false, read: privateAdminField },
    },
    {
      name: 'moderatedBy',
      type: 'text',
      admin: { readOnly: true, hidden: true },
      access: { create: () => false, update: () => false, read: privateAdminField },
    },
    {
      name: 'submissionHash',
      type: 'text',
      admin: { readOnly: true, hidden: true },
      access: { create: () => false, update: () => false, read: privateAdminField },
    },
  ],
  access: {
    admin: isAdministrator,
    create: () => false,
    read: ({ req }) => req?.user?.role === 'useradmin' ? true : approvedComments,
    update: isAdministrator,
    delete: isAdministrator,
  },
  hooks: {
    beforeChange: [
      async ({ data, originalDoc, req }: any) => {
        if (data?.status && data.status !== originalDoc?.status && req?.user?.role === 'useradmin') {
          data.moderatedAt = new Date().toISOString()
          data.moderatedBy = String(req.user.id || req.user.email || '')
        }
        return data
      },
    ],
  },
}
