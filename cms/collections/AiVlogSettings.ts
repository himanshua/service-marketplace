import type { CollectionConfig } from 'payload'

const adminOnly = ({ req }: any) => req?.user?.role === 'useradmin'

function voicePreferenceSlot(name: string, label: string) {
  return {
    name,
    label,
    type: 'group' as const,
    fields: [
      { name: 'provider', type: 'text' as const, maxLength: 40 },
      { name: 'model', type: 'text' as const, maxLength: 80 },
      { name: 'voiceId', type: 'text' as const, maxLength: 120 },
      { name: 'displayName', type: 'text' as const, maxLength: 120 },
      { name: 'languageCode', type: 'text' as const, maxLength: 20 },
      { name: 'languageKind', type: 'text' as const, maxLength: 20 },
      { name: 'gender', type: 'text' as const, maxLength: 20 },
      { name: 'updatedAt', type: 'date' as const },
    ],
  }
}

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
    {
      name: 'brandingCta',
      label: 'Personal Branding & CTA',
      type: 'group',
      fields: [
        { name: 'enabled', type: 'checkbox', defaultValue: true },
        { name: 'includeSpokenCta', type: 'checkbox', defaultValue: true },
        { name: 'includeOnScreenCta', type: 'checkbox', defaultValue: true },
        { name: 'includeBrandedOutro', type: 'checkbox', defaultValue: true },
        { name: 'outroDurationSeconds', type: 'number', min: 3, max: 8, defaultValue: 4 },
        { name: 'defaultCtaText', type: 'textarea', maxLength: 600 },
        { name: 'spokenCtaText', type: 'textarea', maxLength: 500 },
        {
          name: 'brandingPhoto',
          type: 'relationship',
          relationTo: 'public-media',
          filterOptions: { mimeType: { in: ['image/jpeg', 'image/png', 'image/webp'] } },
        },
        {
          name: 'brandingPhotoLandscape',
          type: 'relationship',
          relationTo: 'public-media',
          filterOptions: { mimeType: { in: ['image/jpeg', 'image/png', 'image/webp'] } },
        },
      ],
    },
    {
      name: 'preferredVoices',
      type: 'group',
      fields: [
        voicePreferenceSlot('hindi', 'Hindi Preferred Voice'),
        voicePreferenceSlot('english', 'English Preferred Voice'),
        voicePreferenceSlot('hinglish', 'Hinglish Preferred Voice'),
      ],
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
