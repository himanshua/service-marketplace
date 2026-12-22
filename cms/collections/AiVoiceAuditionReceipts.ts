import type { CollectionConfig } from 'payload'

const adminOnly = ({ req }: any) => req?.user?.role === 'useradmin'
const ownerOrDenied = ({ req }: any) => (
  req?.user?.role === 'useradmin' ? { ownerId: { equals: String(req.user.id || '') } } : false
)

export const AiVoiceAuditionReceipts: CollectionConfig = {
  slug: 'ai-voice-audition-receipts',
  labels: {
    singular: 'AI Voice Audition Receipt',
    plural: 'AI Voice Audition Receipts',
  },
  admin: {
    group: 'Blog',
    hidden: true,
  },
  fields: [
    { name: 'approvalId', type: 'text', required: true, unique: true, index: true },
    { name: 'ownerId', type: 'text', required: true, index: true },
    { name: 'requestHash', type: 'text', required: true },
    { name: 'provider', type: 'text', required: true },
    { name: 'model', type: 'text', required: true },
    { name: 'voiceId', type: 'text', required: true },
    { name: 'consumedAt', type: 'date', required: true },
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
