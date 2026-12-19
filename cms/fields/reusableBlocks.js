const safeLink = (value) => typeof value === 'string' && (
  value.startsWith('/') || value.startsWith('#') || /^(https?:|mailto:|tel:)/i.test(value)
)

function textField(name, label, options = {}) {
  return { name, label, type: 'text', maxLength: options.maxLength || 500, required: Boolean(options.required) }
}

export const reusableBlocks = {
  name: 'blocks',
  type: 'blocks',
  required: false,
  admin: {
    description: 'Optional reusable layout blocks. Existing page rendering is unchanged when this field is empty.',
  },
  blocks: [
    {
      slug: 'heroBlock',
      labels: { singular: 'Reusable Hero', plural: 'Reusable Heroes' },
      fields: [
        textField('eyebrow', 'Eyebrow / Kicker'),
        textField('heading', 'Heading', { required: true, maxLength: 200 }),
        { name: 'subtitle', type: 'textarea', maxLength: 1000, required: true },
        textField('primaryLabel', 'Primary button label', { maxLength: 100 }),
        { name: 'primaryHref', type: 'text', maxLength: 500, validate: (value) => !value || safeLink(value) || 'Use a relative, HTTP(S), email or telephone destination.' },
        textField('secondaryLabel', 'Secondary button label', { maxLength: 100 }),
        { name: 'secondaryHref', type: 'text', maxLength: 500, validate: (value) => !value || safeLink(value) || 'Use a relative, HTTP(S), email or telephone destination.' },
        { name: 'image', type: 'relationship', relationTo: 'public-media', hasMany: false },
        { name: 'layout', type: 'select', defaultValue: 'split', options: [{ label: 'Split', value: 'split' }, { label: 'Centered', value: 'centered' }, { label: 'Image first', value: 'image-first' }] },
      ],
    },
    {
      slug: 'featuresBlock',
      labels: { singular: 'Reusable Features', plural: 'Reusable Features' },
      fields: [
        textField('heading', 'Heading', { required: true, maxLength: 200 }),
        { name: 'subtitle', type: 'textarea', maxLength: 1000 },
        { name: 'layout', type: 'select', defaultValue: 'grid', options: [{ label: 'Grid', value: 'grid' }, { label: 'Columns', value: 'columns' }, { label: 'Stack', value: 'stack' }] },
        {
          name: 'items',
          type: 'array',
          minRows: 1,
          maxRows: 12,
          fields: [
            textField('title', 'Title', { required: true, maxLength: 160 }),
            { name: 'description', type: 'textarea', required: true, maxLength: 1000 },
            { name: 'image', type: 'relationship', relationTo: 'public-media', hasMany: false },
            textField('icon', 'Optional icon label', { maxLength: 40 }),
          ],
        },
      ],
    },
    {
      slug: 'contactFormBlock',
      labels: { singular: 'Reusable Contact Form', plural: 'Reusable Contact Forms' },
      fields: [
        textField('heading', 'Heading', { required: true, maxLength: 200 }),
        { name: 'subtitle', type: 'textarea', maxLength: 1000 },
        { name: 'showName', type: 'checkbox', defaultValue: true },
        { name: 'showEmail', type: 'checkbox', defaultValue: true },
        { name: 'showPhone', type: 'checkbox', defaultValue: true },
        { name: 'showMessage', type: 'checkbox', defaultValue: true },
        textField('submitLabel', 'Submit label', { required: true, maxLength: 80 }),
        textField('enquiryType', 'Enquiry type', { required: true, maxLength: 80 }),
        textField('successMessage', 'Success message', { maxLength: 300 }),
      ],
    },
  ],
}
