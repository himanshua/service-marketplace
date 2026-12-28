import type { Access, CollectionConfig, Field, Where } from 'payload'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import { nativeSeoFields } from '../fields/nativeSeo.js'
import { ensurePostUnifiedSeoFields } from '../lib/aiBlog.js'
import { blogPreviewUrl, calculateReadingTimeMinutes, normalizeBlogSlug } from '../lib/blog.js'

const adminOrExpert = ({ req }: any) => ['useradmin', 'userexpert'].includes(req?.user?.role)
const adminOnly = ({ req }: any) => req?.user?.role === 'useradmin'
const publicPublishedPosts: Access = ({ req }: any) => {
  if (adminOrExpert({ req })) return true
  const conditions: Where[] = [
    { status: { equals: 'published' } },
    { publishedAt: { less_than_equal: new Date().toISOString() } },
  ]
  return {
    and: conditions,
  }
}
export const Posts: CollectionConfig = {
  slug: 'posts',
  labels: { singular: 'Blog Post', plural: 'Blog Posts' },
  admin: {
    useAsTitle: 'title',
    group: 'Blog',
    defaultColumns: ['title', 'siteKey', 'status', 'publishedAt', 'scheduledAt', 'updatedAt'],
    preview: (doc) => blogPreviewUrl(doc, process.env.PAYLOAD_SECRET || ''),
    components: {
      edit: {
        beforeDocumentControls: [{ path: './app/components/AiBlogWriter.tsx' }],
      },
    },
  },
  versions: {
    maxPerDoc: 30,
  },
  fields: [
    {
      name: 'siteKey',
      type: 'select',
      required: true,
      defaultValue: 'aheadterra',
      index: true,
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
    {
      name: 'language',
      type: 'select',
      required: true,
      defaultValue: 'en',
      options: [
        { label: 'English', value: 'en' },
        { label: 'Hindi', value: 'hi' },
      ],
      admin: { description: 'The primary language of this article.' },
    },
    { name: 'title', type: 'text', required: true, maxLength: 180 },
    {
      name: 'slug',
      type: 'text',
      required: true,
      index: true,
      validate: (value: unknown) => {
        const slug = String(value || '')
        if (!slug) return 'Slug is required.'
        if (slug !== normalizeBlogSlug(slug) || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
          return 'Use lowercase letters, numbers and single hyphens only.'
        }
        return true
      },
    },
    {
      name: 'excerpt',
      type: 'textarea',
      required: true,
      maxLength: 320,
      admin: { description: 'Used for listing cards, search results and metadata fallbacks.' },
    },
    {
      name: 'featuredImage',
      type: 'relationship',
      relationTo: 'public-media',
      required: true,
      filterOptions: { mimeType: { in: ['image/jpeg', 'image/png', 'image/webp', 'image/avif'] } },
    },
    {
      name: 'videos',
      type: 'array',
      labels: { singular: 'Published video', plural: 'Published videos' },
      admin: {
        description: 'Approved AI Video Studio assets published on this post. Entries are append-only and independent.',
        readOnly: true,
      },
      access: {
        create: () => false,
        update: () => false,
      },
      fields: [
        { name: 'assetId', type: 'text', maxLength: 100, access: { create: () => false, update: () => false } },
        { name: 'videoId', type: 'text', required: true, maxLength: 100 },
        { name: 'jobId', type: 'text', required: true, maxLength: 100 },
        { name: 'title', type: 'text', required: true, maxLength: 180 },
        { name: 'url', type: 'text', required: true, maxLength: 1000 },
        { name: 'youtubeVideoId', type: 'text', maxLength: 100, admin: { readOnly: true } },
        { name: 'youtubeUrl', type: 'text', maxLength: 500, admin: { readOnly: true } },
        { name: 'thumbnailUrl', type: 'text', maxLength: 1000 },
        { name: 'durationSeconds', type: 'number', min: 1, max: 1200 },
        { name: 'publishedAt', type: 'date', required: true },
        { name: 'publishedById', type: 'text', required: true, maxLength: 100, access: { read: adminOrExpert } },
      ],
    },
    {
      name: 'videoEmbeds',
      type: 'array',
      labels: { singular: 'Video library embed', plural: 'Video library embeds' },
      admin: {
        description: 'Select reusable videos from the Video Library. Removing an embed does not delete the video asset.',
      },
      access: {
        create: adminOnly,
        update: adminOnly,
      },
      fields: [
        { name: 'video', type: 'relationship', relationTo: 'video-assets', required: true },
        { name: 'title', type: 'text', maxLength: 180 },
        {
          name: 'placement',
          type: 'select',
          required: true,
          defaultValue: 'after-introduction',
          options: [
            { label: 'After introduction', value: 'after-introduction' },
            { label: 'Before article body', value: 'before-article-body' },
          ],
        },
      ],
    },
    {
      name: 'independentVideoAsset',
      type: 'relationship',
      relationTo: 'video-assets',
      unique: true,
      admin: { hidden: true, readOnly: true },
      access: { read: adminOnly, create: () => false, update: () => false },
    },
    {
      name: 'content',
      type: 'richText',
      required: true,
      editor: lexicalEditor({}),
      admin: { description: 'Safe Lexical content. Raw HTML and executable code are not rendered.' },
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
        {
          name: 'identityId',
          type: 'text',
          admin: { readOnly: true, hidden: true },
          access: { read: adminOrExpert },
        },
        {
          name: 'identityEmail',
          type: 'email',
          admin: { readOnly: true, hidden: true },
          access: { read: adminOrExpert },
        },
      ],
    },
    {
      name: 'categories',
      type: 'array',
      labels: { singular: 'Category', plural: 'Categories' },
      maxRows: 8,
      fields: [
        { name: 'name', type: 'text', required: true, maxLength: 60 },
        {
          name: 'slug',
          type: 'text',
          required: true,
          maxLength: 80,
          validate: (value: unknown) => value === normalizeBlogSlug(value) || 'Use a normalized lowercase slug.',
        },
      ],
    },
    {
      name: 'tags',
      type: 'array',
      maxRows: 20,
      fields: [{ name: 'name', type: 'text', required: true, maxLength: 60 }],
    },
    {
      name: 'youtubeDescription',
      type: 'textarea',
      maxLength: 5000,
      admin: {
        description: 'Approved unified YouTube Video and Shorts description (up to 5,000 characters, preserving links and hashtags). Google SEO fields remain separate.',
      },
    },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'draft',
      index: true,
      options: [
        { label: 'Draft', value: 'draft' },
        { label: 'Published', value: 'published' },
      ],
      access: {
        create: ({ req }: any) => req?.user?.role === 'useradmin',
        update: adminOnly,
      },
      admin: { description: 'Only administrators can publish or unpublish.' },
    },
    { name: 'publishedAt', type: 'date', index: true, admin: { readOnly: true } },
    {
      name: 'scheduledAt',
      type: 'date',
      index: true,
      admin: { description: 'Future publication time. The protected CMS cron publishes eligible posts; leave empty for immediate/manual publishing.' },
      validate: (value: unknown) => !value || new Date(String(value)).getTime() > Date.now() || 'Scheduled publication must be in the future.',
    },
    {
      name: 'readingTime',
      type: 'number',
      min: 1,
      admin: { readOnly: true, description: 'Calculated from the published article content.' },
    },
    {
      name: 'readerFeatures',
      type: 'group',
      label: 'Reader features',
      admin: { description: 'Comments remain disabled for existing posts until explicitly enabled. WhatsApp contact requires an intentionally public number.' },
      fields: [
        {
          name: 'commentsEnabled',
          type: 'checkbox',
          defaultValue: false,
          admin: { description: 'Allow moderated reader comments on this article.' },
        },
        {
          name: 'whatsappContactEnabled',
          type: 'checkbox',
          defaultValue: false,
          admin: { description: 'Display a direct WhatsApp contact link on this article.' },
        },
        {
          name: 'whatsappContactNumber',
          type: 'text',
          maxLength: 20,
          access: {
            read: ({ req, doc }: any) => adminOrExpert({ req }) || doc?.readerFeatures?.whatsappContactEnabled === true,
            update: adminOnly,
          },
          admin: {
            description: 'International digits only, for example 919336254564. This is public only after contact is enabled.',
            condition: (_data, siblingData) => siblingData?.whatsappContactEnabled === true,
          },
          validate: (value: unknown) => !value || /^\d{8,15}$/.test(String(value)) || 'Use 8 to 15 international digits without +, spaces or punctuation.',
        },
      ],
    },
    nativeSeoFields() as Field,
    {
      name: 'aiMetadata',
      type: 'group',
      label: 'AI generation and review',
      access: { read: adminOrExpert },
      admin: { description: 'AI-generated drafts require explicit administrator review before publication.' },
      fields: [
        {
          name: 'generatedByAI',
          type: 'checkbox',
          defaultValue: false,
          admin: { readOnly: true },
          access: { create: adminOrExpert, update: adminOrExpert },
        },
        { name: 'generationId', type: 'text', admin: { readOnly: true, hidden: true }, access: { create: adminOrExpert, update: adminOrExpert } },
        { name: 'model', type: 'text', admin: { readOnly: true }, access: { create: adminOrExpert, update: adminOrExpert } },
        { name: 'requiresReview', type: 'checkbox', defaultValue: false, admin: { readOnly: true }, access: { create: adminOrExpert, update: adminOrExpert } },
        {
          name: 'reviewApproved',
          type: 'checkbox',
          defaultValue: false,
          admin: { description: 'Administrator confirmation that the AI draft was fact-checked and is ready to publish.' },
          access: { update: adminOnly },
        },
        { name: 'reviewedAt', type: 'date', admin: { readOnly: true }, access: { create: () => false, update: () => false } },
        { name: 'reviewedById', type: 'text', admin: { readOnly: true, hidden: true }, access: { create: () => false, update: () => false } },
        { name: 'reviewedByEmail', type: 'email', admin: { readOnly: true, hidden: true }, access: { create: () => false, update: () => false } },
      ],
    },
    {
      name: 'canonicalUrl',
      type: 'text',
      validate: (value: unknown) => {
        if (!value) return true
        try {
          const url = new URL(String(value))
          return url.protocol === 'https:' && (url.hostname === 'aheadterra.com' || url.hostname.endsWith('.aheadterra.com'))
            || 'Canonical URLs must use an AheadTerra HTTPS origin.'
        } catch {
          return 'Enter a valid HTTPS URL.'
        }
      },
    },
    {
      name: 'noIndex',
      type: 'checkbox',
      defaultValue: false,
      admin: { description: 'Prevents indexing without affecting other blog posts.' },
    },
  ],
  access: {
    admin: adminOrExpert,
    create: adminOrExpert,
    read: publicPublishedPosts,
    update: ({ req }: any) => {
      if (req?.user?.role === 'useradmin') return true
      if (req?.user?.role === 'userexpert') return { status: { equals: 'draft' } }
      return false
    },
    delete: adminOnly,
  },
  hooks: {
    beforeValidate: [
      async ({ data, operation, originalDoc, req }: any) => {
        const effectiveStatus = data?.status || originalDoc?.status
        const effectiveScheduledAt = data?.scheduledAt === undefined ? originalDoc?.scheduledAt : data?.scheduledAt
        const wasAiGenerated = Boolean(originalDoc?.aiMetadata?.generatedByAI || data?.aiMetadata?.generatedByAI)
        const effectiveAiMetadata = {
          ...(originalDoc?.aiMetadata || {}),
          ...(data?.aiMetadata || {}),
          ...(wasAiGenerated ? {
            generatedByAI: true,
            requiresReview: true,
          } : {}),
        }
        const isScheduler = req?.context?.blogScheduler === true
        if (data?.title && !data?.slug) data.slug = normalizeBlogSlug(data.title)
        if (data?.slug) data.slug = normalizeBlogSlug(data.slug)
        if (data?.categories) {
          data.categories = data.categories.map((item: any) => ({
            ...item,
            slug: normalizeBlogSlug(item?.slug || item?.name),
          }))
        }
        if (!data?.author?.displayName && req?.user) {
          data.author = {
            ...(data?.author || {}),
            displayName: String(req.user.name || req.user.email || 'AheadTerra'),
          }
        }
        if (req?.user) {
          data.author = {
            ...(originalDoc?.author || {}),
            ...(data?.author || {}),
            identityId: String(req.user.id || originalDoc?.author?.identityId || ''),
            identityEmail: String(req.user.email || originalDoc?.author?.identityEmail || ''),
          }
        }
        if (data?.content) data.readingTime = calculateReadingTimeMinutes(data.content)
        if (operation === 'create' && !data?.status) data.status = 'draft'
        if (effectiveAiMetadata.generatedByAI) {
          data.aiMetadata = {
            ...effectiveAiMetadata,
            ...(data.aiMetadata || {}),
            generatedByAI: true,
            requiresReview: true,
          }
          if (!effectiveAiMetadata.reviewApproved) {
            data.aiMetadata.reviewedAt = null
            data.aiMetadata.reviewedById = null
            data.aiMetadata.reviewedByEmail = null
          }
        }
        if (effectiveScheduledAt && effectiveAiMetadata.generatedByAI && !effectiveAiMetadata.reviewApproved) {
          throw new Error('AI-generated drafts cannot be scheduled before administrator review approval.')
        }
        if (effectiveStatus === 'published') {
          if (effectiveAiMetadata.generatedByAI && !effectiveAiMetadata.reviewApproved) {
            throw new Error('AI-generated posts require explicit administrator review approval before publication.')
          }
          if (effectiveAiMetadata.generatedByAI && req?.user?.role !== 'useradmin' && !isScheduler) {
            throw new Error('Only an administrator can publish AI-generated content.')
          }
          if (effectiveAiMetadata.generatedByAI && req?.user?.role === 'useradmin') {
            data.aiMetadata = { ...effectiveAiMetadata, ...(data.aiMetadata || {}) }
            data.aiMetadata.reviewedAt = data.aiMetadata.reviewedAt || new Date().toISOString()
            data.aiMetadata.reviewedById = req.user.id
            data.aiMetadata.reviewedByEmail = req.user.email
          }
          if (!originalDoc?.publishedAt && !data?.publishedAt) data.publishedAt = new Date().toISOString()
          data.scheduledAt = null
        } else if (data?.status === 'draft' && originalDoc?.status === 'published') {
          data.publishedAt = null
        }
        return data
      },
    ],
    beforeChange: [
      async ({ data, originalDoc, operation, req }: any) => {
        if (!data?.siteKey || !data?.slug) return data
        const duplicate = await req.payload.find({
          collection: 'posts',
          overrideAccess: true,
          where: {
            and: [
              { siteKey: { equals: data.siteKey } },
              { slug: { equals: data.slug } },
            ],
          },
          limit: 2,
          depth: 0,
        })
        if (duplicate.docs.some((doc: any) => operation === 'create' || String(doc.id) !== String(originalDoc?.id))) {
          throw new Error(`A post already exists for ${data.siteKey}/${data.slug}.`)
        }
        if (!req?.context?.skipAutoSeo && (data?.status === 'published' || operation === 'create' || operation === 'update')) {
          try {
            await ensurePostUnifiedSeoFields({ data, originalDoc })
          } catch (error: any) {
            console.warn('[posts] auto unified SEO skipped:', String(error?.message || error || 'unknown error'))
          }
        }
        return data
      },
    ],
  },
}
