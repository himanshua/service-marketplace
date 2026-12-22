import type { CollectionConfig } from 'payload'

const adminOnly = ({ req }: any) => req?.user?.role === 'useradmin'
const ownerOrDenied = ({ req }: any) => (
  req?.user?.role === 'useradmin' ? { ownerId: { equals: String(req.user.id || '') } } : false
)

export const AiVoiceAuditions: CollectionConfig = {
  slug: 'ai-voice-auditions',
  labels: {
    singular: 'AI Voice Audition',
    plural: 'AI Voice Auditions',
  },
  admin: {
    group: 'Blog',
    hidden: true,
  },
  fields: [
    { name: 'ownerId', type: 'text', required: true, index: true },
    { name: 'contentHash', type: 'text', required: true, index: true },
    { name: 'provider', type: 'text', required: true },
    { name: 'model', type: 'text', required: true },
    { name: 'voiceId', type: 'text', required: true },
    { name: 'languageCode', type: 'text', required: true },
    { name: 'languageKind', type: 'text', required: true },
    { name: 'gender', type: 'text', required: true },
    { name: 'scriptHash', type: 'text', required: true },
    { name: 'characterCount', type: 'number', required: true, min: 1 },
    { name: 'estimatedCostUsd', type: 'number', required: true, defaultValue: 0, min: 0 },
    { name: 'estimatedCostInr', type: 'number', required: true, defaultValue: 0, min: 0 },
    { name: 'approvalId', type: 'text', required: true, unique: true, index: true },
    { name: 'bucket', type: 'text', required: true },
    { name: 'audioKey', type: 'text', required: true },
    { name: 'audioMimeType', type: 'text', required: true },
    { name: 'audioSizeBytes', type: 'number', required: true, min: 1 },
    { name: 'audioDurationSeconds', type: 'number', min: 0 },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'ready',
      options: ['ready', 'expired'],
    },
    { name: 'expiresAt', type: 'date', required: true, index: true },
  ],
  access: {
    admin: adminOnly,
    read: ownerOrDenied,
    create: adminOnly,
    update: ownerOrDenied,
    delete: ownerOrDenied,
  },
  hooks: {
    beforeChange: [
      ({ data, req, operation, originalDoc }: any) => {
        if (!data) return data
        if (operation === 'update' && originalDoc?.ownerId) {
          data.ownerId = String(originalDoc.ownerId)
        } else if (req?.user?.id) {
          data.ownerId = String(req.user.id)
        }
        return data
      },
    ],
  },
}
