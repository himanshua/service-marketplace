import type { CollectionConfig } from 'payload'

export const MediaUploadReceipts: CollectionConfig = {
  slug: 'media-upload-receipts',
  labels: {
    singular: 'Media Upload Receipt',
    plural: 'Media Upload Receipts',
  },
  admin: {
    hidden: true,
  },
  access: {
    admin: ({ req }: any) => req.user?.role === 'useradmin',
    read: ({ req }: any) => req.user?.role === 'useradmin',
    create: ({ req }: any) => req.user?.role === 'useradmin',
    update: ({ req }: any) => req.user?.role === 'useradmin',
    delete: ({ req }: any) => req.user?.role === 'useradmin',
  },
  fields: [
    { name: 'uploadId', type: 'text', required: true, unique: true },
    { name: 'collectionSlug', type: 'text', required: true },
    { name: 'status', type: 'select', required: true, defaultValue: 'pending', options: ['pending', 'processing', 'confirmed', 'failed'] },
    { name: 'storageKeys', type: 'json', required: true, defaultValue: [] },
    { name: 'documentId', type: 'text' },
    { name: '_objectKey', type: 'text' },
    { name: 'filename', type: 'text' },
    { name: 'mimeType', type: 'text' },
    { name: 'filesize', type: 'number' },
    { name: 'altText', type: 'text' },
    { name: 'siteKey', type: 'text' },
    { name: 'publicMediaId', type: 'text' },
    { name: 'uploadedById', type: 'text', required: true },
    { name: 'uploadedByEmail', type: 'email', required: true },
    { name: 'processingOwnerId', type: 'text' },
    { name: 'processingStartedAt', type: 'date' },
    { name: 'expiresAt', type: 'date', required: true },
    { name: 'confirmedAt', type: 'date' },
  ],
}
