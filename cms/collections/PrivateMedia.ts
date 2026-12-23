import type { CollectionConfig } from 'payload'
import { validatePayloadUploadFile } from '../lib/mediaValidation.js'
import { randomUUID } from 'node:crypto'
import { beginMediaUploadReceipt, confirmMediaUploadReceipt, failMediaUploadReceipt, recordExpectedMediaUploadKeys, recordMediaUploadKeys } from '../lib/mediaCleanup.js'

export const PrivateMedia: CollectionConfig = {
  slug: 'private-media',
  labels: {
    singular: 'Private Media',
    plural: 'Private Media',
  },
  admin: {
    useAsTitle: 'altText',
  },
  upload: {
    mimeTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'application/pdf'],
    adminThumbnail: 'thumbnail',
    imageSizes: [
      { name: 'thumbnail', width: 400, height: 300, position: 'centre' },
      { name: 'card', width: 768, height: 1024, position: 'centre' },
      { name: 'tablet', width: 1024, height: undefined, position: 'centre' },
    ],
  },
  fields: [
    {
      name: 'altText',
      type: 'text',
      required: true,
      admin: { description: 'Required for images; PDFs may omit alt text.' },
      validate: (value: unknown, { siblingData }: any) => {
        const mimeType = siblingData?.mimeType
        if (typeof mimeType === 'string' && mimeType.startsWith('image/') && !String(value || '').trim()) {
          return 'Alt text is required for images.'
        }
        return true
      },
    },
    { name: 'caption', type: 'textarea' },
    { name: 'description', type: 'textarea' },
    {
      name: 'siteKey',
      type: 'select',
      required: false,
      options: [
        { label: 'AheadTerra', value: 'aheadterra' },
        { label: 'Print', value: 'print' },
        { label: 'Travel', value: 'travel' },
        { label: 'Astro', value: 'astro' },
        { label: 'Development', value: 'dev' },
        { label: 'Realty', value: 'realty' },
        { label: 'Tax', value: 'tax' },
        { label: 'Security', value: 'security' },
      ],
      admin: { description: 'Optional. Leave unset for media shared across AheadTerra websites.' },
    },
    { name: 'uploadedById', type: 'text', required: true, admin: { readOnly: true }, access: { update: ({ req }: any) => req.user?.role === 'useradmin' } },
    { name: 'uploadedByEmail', type: 'email', required: false, admin: { readOnly: true }, access: { update: ({ req }: any) => req.user?.role === 'useradmin' } },
  ],
  hooks: {
    beforeOperation: [async ({ req, operation }: any) => {
      if ((operation === 'create' || operation === 'update') && req.file) {
        await validatePayloadUploadFile(req.file)
        await beginMediaUploadReceipt({ payload: req.payload, req, collectionSlug: 'private-media' })
      }
    }],
    afterOperation: [async ({ operation, req, result }: any) => {
      if ((operation === 'create' || operation === 'update') && (req.file || req.context?.mediaUploadId)) {
        await recordMediaUploadKeys({ payload: req.payload, req, collectionSlug: 'private-media', doc: result })
        await confirmMediaUploadReceipt({ payload: req.payload, req, doc: result })
      }
      return result
    }],
    afterError: [async ({ req }: any) => {
      await failMediaUploadReceipt({ payload: req?.payload, req })
    }],
    beforeChange: [async ({ data, req, operation }: any) => {
      if (operation === 'create' && req.file && typeof data._objectKey !== 'string') {
        data._objectKey = randomUUID()
      }
      if (req.file) {
        await recordExpectedMediaUploadKeys({ payload: req.payload, req, collectionSlug: 'private-media', data })
      }
      if (req.user?.role === 'useradmin' || req.user?.role === 'userexpert') {
        data.uploadedById = data.uploadedById || String(req.user.id || '')
        data.uploadedByEmail = data.uploadedByEmail || String(req.user.email || '')
      }
      return data
    }],
  },
  access: {
    admin: ({ req }: any) => ['useradmin', 'userexpert'].includes(req.user?.role),
    read: ({ req }: any) => {
      if (req.user?.role === 'useradmin') return true
      if (req.user?.role === 'userexpert') return { uploadedById: { equals: String(req.user.id) } }
      return false
    },
    create: ({ req }: any) => ['useradmin', 'userexpert'].includes(req.user?.role),
    update: ({ req }: any) => {
      if (req.user?.role === 'useradmin') return true
      if (req.user?.role !== 'userexpert') return false
      return { uploadedById: { equals: String(req.user.id) } }
    },
    delete: ({ req }: any) => {
      if (req.user?.role === 'useradmin') return true
      if (req.user?.role !== 'userexpert') return false
      return { uploadedById: { equals: String(req.user.id) } }
    },
  },
}
