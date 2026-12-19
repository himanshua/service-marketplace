export function nativeSeoFields() {
  return {
    name: 'seo',
    type: 'group',
    admin: {
      description: 'Optional native page SEO. Empty fields fall back to the existing page metadata.',
    },
    fields: [
      {
        name: 'metaTitle',
        type: 'text',
        maxLength: 100,
        admin: { description: 'Overrides the existing page title only when populated.' },
      },
      {
        name: 'metaDescription',
        type: 'textarea',
        maxLength: 320,
        admin: { description: 'Overrides the existing page description only when populated.' },
      },
      {
        name: 'keywords',
        type: 'text',
        maxLength: 500,
        admin: { description: 'Comma-separated keywords. Empty uses the existing page keywords.' },
      },
      {
        name: 'openGraphImage',
        type: 'relationship',
        relationTo: 'public-media',
        hasMany: false,
        required: false,
        filterOptions: {
          mimeType: { in: ['image/jpeg', 'image/png', 'image/webp', 'image/avif'] },
        },
        admin: { description: 'Approved PublicMedia image. Empty uses the existing Open Graph and Twitter image.' },
      },
    ],
  }
}
