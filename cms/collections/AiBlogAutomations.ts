import type { CollectionConfig } from 'payload'
import { validateAiBlogAutomationSchedule } from '../lib/aiBlogAutomation.js'

const adminOnly = ({ req }: any) => req?.user?.role === 'useradmin'

export const AiBlogAutomations: CollectionConfig = {
  slug: 'ai-blog-automations',
  labels: { singular: 'AI Blog Automation', plural: 'AI Blog Automations' },
  admin: {
    group: 'Blog',
    useAsTitle: 'name',
    defaultColumns: ['name', 'siteKey', 'enabled', 'cadence', 'nextRunAt', 'lastRunAt'],
  },
  fields: [
    { name: 'name', type: 'text', required: true, maxLength: 120 },
    { name: 'enabled', type: 'checkbox', defaultValue: true, index: true },
    {
      name: 'siteKey',
      type: 'select',
      required: true,
      defaultValue: 'aheadterra',
      options: [
        { label: 'AheadTerra Main', value: 'aheadterra' },
        { label: 'Astrology', value: 'astro' },
        { label: 'Travel', value: 'travel' },
        { label: 'Development', value: 'dev' },
        { label: 'Realty', value: 'realty' },
        { label: 'Tax', value: 'tax' },
        { label: 'Security', value: 'security' },
        { label: 'Print Store', value: 'print' },
      ],
    },
    { name: 'topic', type: 'textarea', required: true, maxLength: 300 },
    { name: 'audience', type: 'text', maxLength: 180 },
    { name: 'tone', type: 'text', maxLength: 120 },
    { name: 'keywords', type: 'text', maxLength: 500 },
    { name: 'category', type: 'text', maxLength: 80 },
    {
      name: 'length',
      type: 'select',
      defaultValue: 'standard',
      options: [
        { label: 'Short', value: 'short' },
        { label: 'Standard', value: 'standard' },
        { label: 'Long', value: 'long' },
      ],
    },
    {
      name: 'featuredImage',
      type: 'relationship',
      relationTo: 'public-media',
      required: true,
      filterOptions: { mimeType: { in: ['image/jpeg', 'image/png', 'image/webp', 'image/avif'] } },
    },
    {
      name: 'author',
      type: 'group',
      fields: [
        { name: 'displayName', type: 'text', required: true, maxLength: 120 },
        { name: 'bio', type: 'textarea', maxLength: 500 },
        {
          name: 'avatar',
          type: 'relationship',
          relationTo: 'public-media',
          filterOptions: { mimeType: { in: ['image/jpeg', 'image/png', 'image/webp', 'image/avif'] } },
        },
      ],
    },
    {
      name: 'cadence',
      type: 'select',
      defaultValue: 'weekly',
      required: true,
      options: [
        { label: 'Daily', value: 'daily' },
        { label: 'Weekly', value: 'weekly' },
      ],
    },
    { name: 'nextRunAt', type: 'date', required: true, index: true },
    { name: 'lastRunAt', type: 'date', admin: { readOnly: true } },
    { name: 'lastPost', type: 'relationship', relationTo: 'posts', admin: { readOnly: true } },
    { name: 'lastError', type: 'textarea', admin: { readOnly: true } },
    { name: 'consecutiveFailures', type: 'number', min: 0, defaultValue: 0, admin: { readOnly: true } },
    { name: 'createdById', type: 'text', admin: { hidden: true, readOnly: true } },
    { name: 'createdByEmail', type: 'email', admin: { hidden: true, readOnly: true } },
  ],
  access: {
    admin: adminOnly,
    read: adminOnly,
    create: adminOnly,
    update: adminOnly,
    delete: adminOnly,
  },
  hooks: {
    beforeValidate: [
      ({ data, operation, req }: any) => {
        if (operation === 'create' && req?.user) {
          data.createdById = String(req.user.id || '')
          data.createdByEmail = String(req.user.email || '')
        }
        validateAiBlogAutomationSchedule(data)
        return data
      },
    ],
  },
}
