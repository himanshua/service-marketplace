import type { CollectionConfig } from 'payload'

const adminOnly = ({ req }: any) => req?.user?.role === 'useradmin'

export const AiVideoJobs: CollectionConfig = {
  slug: 'ai-video-jobs',
  labels: { singular: 'AI Video Job', plural: 'AI Video Jobs' },
  timestamps: true,
  admin: {
    group: 'Blog',
    useAsTitle: 'title',
    defaultColumns: ['title', 'videoFormat', 'videoMode', 'status', 'approved', 'youtubeVideoId', 'updatedAt'],
  },
  fields: [
    { name: 'title', type: 'text', required: true, maxLength: 180 },
    { name: 'post', type: 'relationship', relationTo: 'posts', required: true, index: true },
    {
      name: 'videoFormat',
      type: 'select',
      required: true,
      options: [{ label: 'Short', value: 'short' }, { label: 'Long', value: 'long' }],
      defaultValue: 'short',
      index: true,
    },
    {
      name: 'videoMode',
      type: 'select',
      required: true,
      options: [
        { label: 'Full-face lip-sync', value: 'full-face-lipsync' },
        { label: 'Anime intro/outro', value: 'intro-outro-anime' },
      ],
      defaultValue: 'full-face-lipsync',
    },
    { name: 'durationSeconds', type: 'number', required: true, min: 45, max: 1200, defaultValue: 60 },
    {
      name: 'avatar',
      type: 'relationship',
      relationTo: 'public-media',
      filterOptions: { mimeType: { in: ['image/jpeg', 'image/png', 'image/webp'] } },
    },
    { name: 'language', type: 'text', required: true, defaultValue: 'hi', admin: { readOnly: true } },
    {
      name: 'languageKind',
      type: 'select',
      options: [
        { label: 'Hindi', value: 'hindi' },
        { label: 'English', value: 'english' },
        { label: 'Hinglish', value: 'hinglish' },
      ],
      admin: { readOnly: true },
    },
    {
      name: 'voiceConfig',
      type: 'group',
      admin: {
        readOnly: true,
        description: 'Locked voice configuration applied consistently across all scenes of this job.',
      },
      fields: [
        { name: 'provider', type: 'text', maxLength: 40, access: { create: () => false, update: () => false } },
        { name: 'model', type: 'text', maxLength: 80, access: { create: () => false, update: () => false } },
        { name: 'voiceId', type: 'text', maxLength: 120, access: { create: () => false, update: () => false } },
        { name: 'displayName', type: 'text', maxLength: 120, access: { create: () => false, update: () => false } },
        { name: 'languageCode', type: 'text', maxLength: 20, access: { create: () => false, update: () => false } },
        { name: 'languageKind', type: 'text', maxLength: 20, access: { create: () => false, update: () => false } },
        { name: 'gender', type: 'text', maxLength: 20, access: { create: () => false, update: () => false } },
        { name: 'timingMode', type: 'text', maxLength: 40, access: { create: () => false, update: () => false } },
        { name: 'lockedAt', type: 'date', access: { create: () => false, update: () => false } },
      ],
    },
    { name: 'script', type: 'textarea', maxLength: 50000 },
    { name: 'description', type: 'textarea', maxLength: 5000 },
    { name: 'tags', type: 'array', maxRows: 30, fields: [{ name: 'tag', type: 'text', required: true, maxLength: 80 }] },
    { name: 'thumbnailPrompt', type: 'textarea', maxLength: 1000 },
    {
      name: 'scenes',
      type: 'array',
      fields: [
        { name: 'order', type: 'number', required: true, min: 0 },
        { name: 'heading', type: 'text', required: true, maxLength: 180 },
        { name: 'narration', type: 'textarea', required: true, maxLength: 5000 },
        { name: 'estimatedDuration', type: 'number', min: 1, max: 180 },
        {
          name: 'status',
          type: 'select',
          required: true,
          defaultValue: 'pending',
          options: ['pending', 'audio-ready', 'rendering', 'rendered', 'failed'],
        },
        { name: 'provider', type: 'text', maxLength: 80, access: { create: () => false, update: () => false } },
        { name: 'providerGenerationId', type: 'text', maxLength: 200, access: { create: () => false, update: () => false }, admin: { readOnly: true } },
        { name: 'providerIdempotencyKey', type: 'text', maxLength: 128, access: { read: () => false, create: () => false, update: () => false }, admin: { readOnly: true, hidden: true } },
        { name: 'providerStatus', type: 'text', maxLength: 80, access: { create: () => false, update: () => false }, admin: { readOnly: true } },
        { name: 'providerErrorCode', type: 'text', maxLength: 160, access: { create: () => false, update: () => false }, admin: { readOnly: true } },
        { name: 'providerSubmittedAt', type: 'date', access: { create: () => false, update: () => false }, admin: { readOnly: true } },
        { name: 'providerCompletedAt', type: 'date', access: { create: () => false, update: () => false }, admin: { readOnly: true } },
        { name: 'providerResultExpiresAt', type: 'date', access: { create: () => false, update: () => false }, admin: { readOnly: true } },
        { name: 'providerImageUrl', type: 'text', maxLength: 2000, access: { read: () => false, create: () => false, update: () => false }, admin: { readOnly: true, hidden: true } },
        { name: 'providerAudioUrl', type: 'text', maxLength: 2000, access: { read: () => false, create: () => false, update: () => false }, admin: { readOnly: true, hidden: true } },
        { name: 'providerInputDuration', type: 'number', min: 0, max: 15, access: { create: () => false, update: () => false }, admin: { readOnly: true } },
        { name: 'providerAttemptCount', type: 'number', min: 0, defaultValue: 0, access: { create: () => false, update: () => false }, admin: { readOnly: true } },
        { name: 'providerBillableAttemptCount', type: 'number', min: 0, defaultValue: 0, access: { create: () => false, update: () => false }, admin: { readOnly: true } },
        { name: 'providerLastHttpStatus', type: 'number', access: { create: () => false, update: () => false }, admin: { readOnly: true } },
        { name: 'providerIdempotencyReplayed', type: 'checkbox', defaultValue: false, access: { create: () => false, update: () => false }, admin: { readOnly: true } },
        { name: 'providerLastAttemptId', type: 'text', maxLength: 200, access: { create: () => false, update: () => false }, admin: { readOnly: true } },
        { name: 'audioKey', type: 'text', maxLength: 500 },
        { name: 'subtitleKey', type: 'text', maxLength: 500 },
        { name: 'ttsCacheKey', type: 'text', maxLength: 128, access: { create: () => false, update: () => false }, admin: { readOnly: true, hidden: true } },
        { name: 'ttsTimingMode', type: 'text', maxLength: 40, admin: { readOnly: true } },
        { name: 'videoKey', type: 'text', maxLength: 500 },
        { name: 'error', type: 'textarea', maxLength: 2000 },
        { name: 'renderedAt', type: 'date' },
      ],
      admin: { description: 'Scene narration is editable before rendering. Lip-sync scenes are capped for provider reliability.' },
    },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'draft',
      options: [
        'draft', 'script-ready', 'rendering', 'preview-ready', 'failed', 'lip-sync-failed',
        'approved', 'uploading', 'published',
      ],
      index: true,
    },
    { name: 'provider', type: 'text', maxLength: 80, access: { create: () => false, update: () => false } },
    { name: 'syncLabsQuotaConfirmedAt', type: 'date', access: { read: () => false, create: () => false, update: () => false }, admin: { readOnly: true, hidden: true } },
    { name: 'syncLabsQuotaConfirmedById', type: 'text', maxLength: 200, access: { read: () => false, create: () => false, update: () => false }, admin: { readOnly: true, hidden: true } },
    { name: 'syncLabsQuotaConfirmationToken', type: 'text', maxLength: 128, access: { read: () => false, create: () => false, update: () => false }, admin: { readOnly: true, hidden: true } },
    {
      name: 'syncLabsTest',
      type: 'group',
      admin: { description: 'Isolated 14.5-second Sync Labs test artifact; never used by production finalization.' },
      fields: [
        { name: 'label', type: 'text', maxLength: 80, defaultValue: '15-second Sync Labs Test', access: { create: () => false, update: () => false } },
        { name: 'sourceSceneIndex', type: 'number', min: 0, access: { create: () => false, update: () => false } },
        { name: 'sourceDuration', type: 'number', min: 0, access: { create: () => false, update: () => false } },
        { name: 'trimmedDuration', type: 'number', min: 0, max: 14.5, access: { create: () => false, update: () => false } },
        { name: 'provider', type: 'text', maxLength: 80, access: { create: () => false, update: () => false } },
        { name: 'providerGenerationId', type: 'text', maxLength: 200, access: { create: () => false, update: () => false } },
        { name: 'providerIdempotencyKey', type: 'text', maxLength: 128, access: { read: () => false, create: () => false, update: () => false } },
        { name: 'providerBillableAttemptCount', type: 'number', min: 0, max: 1, defaultValue: 0, access: { create: () => false, update: () => false } },
        { name: 'providerLastHttpStatus', type: 'number', access: { create: () => false, update: () => false } },
        { name: 'providerStatus', type: 'text', maxLength: 80, access: { create: () => false, update: () => false } },
        { name: 'providerErrorCode', type: 'text', maxLength: 160, access: { create: () => false, update: () => false } },
        { name: 'providerSubmittedAt', type: 'date', access: { create: () => false, update: () => false } },
        { name: 'providerCompletedAt', type: 'date', access: { create: () => false, update: () => false } },
        { name: 'providerResultExpiresAt', type: 'date', access: { create: () => false, update: () => false } },
        { name: 'providerImageUrl', type: 'text', maxLength: 2000, access: { read: () => false, create: () => false, update: () => false } },
        { name: 'providerAudioUrl', type: 'text', maxLength: 2000, access: { read: () => false, create: () => false, update: () => false } },
        { name: 'audioKey', type: 'text', maxLength: 500, access: { create: () => false, update: () => false } },
        { name: 'outputKey', type: 'text', maxLength: 500, access: { create: () => false, update: () => false } },
        { name: 'outputUrl', type: 'text', maxLength: 1000, access: { create: () => false, update: () => false } },
        { name: 'error', type: 'textarea', maxLength: 2000, access: { create: () => false, update: () => false } },
      ],
    },
    { name: 'lastError', type: 'textarea', maxLength: 3000 },
    { name: 'retryCount', type: 'number', min: 0, defaultValue: 0 },
    { name: 'outputKey', type: 'text', maxLength: 500, admin: { readOnly: true } },
    { name: 'outputUrl', type: 'text', maxLength: 1000, admin: { readOnly: true } },
    { name: 'subtitleKey', type: 'text', maxLength: 500, admin: { readOnly: true } },
    { name: 'thumbnailKey', type: 'text', maxLength: 500, admin: { readOnly: true } },
    { name: 'thumbnailUrl', type: 'text', maxLength: 1000, admin: { readOnly: true } },
    { name: 'approved', type: 'checkbox', defaultValue: false, admin: { readOnly: true } },
    { name: 'approvedAt', type: 'date', admin: { readOnly: true } },
    { name: 'approvedById', type: 'text', admin: { hidden: true, readOnly: true } },
    { name: 'approvedOutputKey', type: 'text', maxLength: 500, admin: { hidden: true, readOnly: true } },
    { name: 'sitePublishedAt', type: 'date', admin: { readOnly: true } },
    { name: 'sitePublishedPostId', type: 'text', maxLength: 100, admin: { readOnly: true } },
    { name: 'sitePublishedVideoId', type: 'text', maxLength: 100, admin: { readOnly: true } },
    { name: 'sitePublishedById', type: 'text', maxLength: 100, admin: { hidden: true, readOnly: true } },
    { name: 'videoAsset', type: 'relationship', relationTo: 'video-assets', admin: { readOnly: true } },
    { name: 'independentVideoPost', type: 'relationship', relationTo: 'posts', admin: { readOnly: true } },
    { name: 'uploadSessionUri', type: 'text', maxLength: 2000, admin: { hidden: true, readOnly: true } },
    { name: 'youtubeVideoId', type: 'text', maxLength: 100, admin: { readOnly: true } },
    { name: 'youtubeUrl', type: 'text', maxLength: 500, admin: { readOnly: true } },
    { name: 'uploadedAt', type: 'date', admin: { readOnly: true } },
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
    beforeChange: [
      ({ data, operation, originalDoc, req }: any) => {
        if (operation === 'create' && req?.user) {
          data.createdById = String(req.user.id || '')
          data.createdByEmail = String(req.user.email || '')
        }
        if (operation === 'update' && originalDoc?.voiceConfig?.provider) {
          data.voiceConfig = originalDoc.voiceConfig
        }
        if (data?.approved === true && req?.user?.role === 'useradmin') {
          data.approvedAt = data.approvedAt || new Date().toISOString()
          data.approvedById = String(req.user.id || '')
          data.status = 'approved'
        }
        return data
      },
    ],
  },
}
