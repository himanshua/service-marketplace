const SAFE_LINK = /^(?:#|\/(?!\/)|https?:\/\/|mailto:|tel:)/i
const SAFE_KEY = /^[a-z0-9-]{1,80}$/
const BLOCK_TYPES = new Set(['heroBlock', 'featuresBlock', 'contactFormBlock'])

function fail(message) {
  throw Object.assign(new Error(message), { code: 'invalid_blocks' })
}

function text(value, max, required = false) {
  const normalized = String(value ?? '').trim()
  if ((required && !normalized) || normalized.length > max) fail(`Block text must be between ${required ? 1 : 0} and ${max} characters.`)
  return normalized
}

function href(value, required = false) {
  const normalized = text(value, 500, required)
  if (normalized && !SAFE_LINK.test(normalized)) fail('Block link destinations must be relative, HTTP(S), email or telephone URLs.')
  return normalized
}

function media(value) {
  if (value == null || value === '') return null
  const id = typeof value === 'object'
    ? (typeof value.toHexString === 'function' ? value.toHexString() : value.id || value._id || value.$oid)
    : value
  if (!/^[a-f0-9]{24}$/i.test(String(id))) fail('Block images must use an approved PublicMedia relationship.')
  return String(id)
}

export function canonicalizePageBlocks(value) {
  if (value == null) return []
  if (!Array.isArray(value) || value.length > 12) fail('Blocks must be an array containing at most 12 entries.')
  return value.map((block, index) => {
    if (!block || !BLOCK_TYPES.has(block.blockType)) fail('Unsupported reusable block type.')
    const id = text(block.id || `block-${index + 1}`, 80) 
    const common = { id, blockType: block.blockType, blockName: text(block.blockName, 200) }
    if (block.blockType === 'heroBlock') {
      return {
        ...common,
        eyebrow: text(block.eyebrow, 200),
        heading: text(block.heading, 200, true),
        subtitle: text(block.subtitle, 1000, true),
        primaryLabel: text(block.primaryLabel, 100),
        primaryHref: href(block.primaryHref),
        secondaryLabel: text(block.secondaryLabel, 100),
        secondaryHref: href(block.secondaryHref),
        image: media(block.image),
        layout: ['split', 'centered', 'image-first'].includes(block.layout) ? block.layout : 'split',
      }
    }
    if (block.blockType === 'featuresBlock') {
      if (!Array.isArray(block.items) || block.items.length < 1 || block.items.length > 12) fail('Features blocks require 1 to 12 items.')
      return {
        ...common,
        heading: text(block.heading, 200, true),
        subtitle: text(block.subtitle, 1000),
        layout: ['grid', 'columns', 'stack'].includes(block.layout) ? block.layout : 'grid',
        items: block.items.map((item) => ({
          id: text(item.id || '', 80),
          title: text(item.title, 160, true),
          description: text(item.description, 1000, true),
          image: media(item.image),
          icon: text(item.icon, 40),
        })),
      }
    }
    if (block.showName !== undefined && ![true, false].includes(block.showName)) {
      // Payload checkbox values are normalized below; reject non-boolean input.
      fail('Contact form field settings must be booleans.')
    }
    const enquiryType = text(block.enquiryType, 80, true)
    if (!SAFE_KEY.test(enquiryType)) fail('Contact enquiry type must use a stable lowercase key.')
    return {
      ...common,
      heading: text(block.heading, 200, true),
      subtitle: text(block.subtitle, 1000),
      showName: block.showName !== false,
      showEmail: block.showEmail !== false,
      showPhone: block.showPhone !== false,
      showMessage: block.showMessage !== false,
      submitLabel: text(block.submitLabel || 'Send enquiry', 80, true),
      enquiryType,
      successMessage: text(block.successMessage || 'Thanks. Your enquiry has been sent.', 300, true),
    }
  })
}
