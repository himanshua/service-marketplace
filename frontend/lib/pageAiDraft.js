function lexicalRoot(value) {
  if (value?.root?.type === 'root' && Array.isArray(value.root.children)) return value.root
  return { type: 'root', children: [], direction: null, format: '', indent: 0, version: 1 }
}

function textNode(text) {
  return { type: 'text', text: String(text || ''), detail: 0, format: 0, mode: 'normal', style: '', version: 1 }
}

export function appendAiSectionToRichContent(existing, section) {
  if (!section?.heading || !Array.isArray(section.paragraphs) || !section.paragraphs.length) return existing
  const root = lexicalRoot(existing)
  const children = [
    ...root.children,
    { type: 'heading', tag: 'h2', children: [textNode(section.heading)], format: '', indent: 0, version: 1 },
    ...section.paragraphs.map((paragraph) => ({
      type: 'paragraph',
      children: [textNode(paragraph)],
      direction: null,
      format: '',
      indent: 0,
      version: 1,
    })),
  ]
  if (section.bullets?.length) {
    children.push({
      type: 'list',
      listType: 'bullet',
      tag: 'ul',
      start: 1,
      children: section.bullets.map((item, index) => ({
        type: 'listitem',
        value: index + 1,
        children: [textNode(item)],
        direction: null,
        format: '',
        indent: 0,
        version: 1,
      })),
      direction: null,
      format: '',
      indent: 0,
      version: 1,
    })
  }
  return { ...(existing && typeof existing === 'object' ? existing : {}), root: { ...root, children } }
}

export function reusableBlockFromAiSection(section, existingCount = 0) {
  if (!section?.heading || !section?.subtitle) return null
  const id = `${section.blockType === 'heroBlock' ? 'hero' : 'features'}-ai-${existingCount + 1}`
  if (section.blockType === 'heroBlock') {
    return {
      id,
      blockType: 'heroBlock',
      blockName: section.heading,
      eyebrow: '',
      heading: section.heading,
      subtitle: section.subtitle,
      primaryLabel: '',
      primaryHref: '',
      secondaryLabel: '',
      secondaryHref: '',
      image: section.image || null,
      layout: ['split', 'centered', 'image-first'].includes(section.layout) ? section.layout : 'split',
    }
  }
  const items = (section.items || []).filter((item) => item.title && item.description).slice(0, 5).map((item, index) => ({
    id: `${id}-item-${index + 1}`,
    title: item.title,
    description: item.description,
    image: index === 0 ? section.image || null : null,
    icon: '',
  }))
  if (!items.length) return null
  return {
    id,
    blockType: 'featuresBlock',
    blockName: section.heading,
    heading: section.heading,
    subtitle: section.subtitle,
    layout: ['grid', 'columns', 'stack'].includes(section.layout) ? section.layout : 'grid',
    items,
  }
}

export function recordPatchForAiProposal(record, operation, proposal) {
  const text = String(proposal?.text || '').trim()
  if (operation === 'heading' && text) return { title: text }
  if (['paragraph', 'description'].includes(operation) && text) return { subtitle: text }
  if (operation === 'button_label' && text) return { ctaLabel: text }
  if (operation === 'new_section' && proposal?.section) {
    const block = reusableBlockFromAiSection({
      ...proposal.section,
      image: proposal.selectedImage || null,
    }, record?.blocks?.length || 0)
    return block
      ? { blocks: [...(record?.blocks || []), block] }
      : { richContent: appendAiSectionToRichContent(record?.richContent, proposal.section) }
  }
  if (operation === 'image' && proposal?.selectedImage) {
    return { image: proposal.selectedImage }
  }
  if (operation === 'seo') {
    return {
      seo: {
        ...(record?.seo || {}),
        ...(proposal?.seo?.metaTitle ? { metaTitle: proposal.seo.metaTitle } : {}),
        ...(proposal?.seo?.metaDescription ? { metaDescription: proposal.seo.metaDescription } : {}),
        ...(proposal?.seo?.keywords ? { keywords: proposal.seo.keywords } : {}),
      },
    }
  }
  return null
}
