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

export function recordPatchForAiProposal(record, operation, proposal) {
  const text = String(proposal?.text || '').trim()
  if (operation === 'heading' && text) return { title: text }
  if (['paragraph', 'description'].includes(operation) && text) return { subtitle: text }
  if (operation === 'button_label' && text) return { ctaLabel: text }
  if (operation === 'new_section' && proposal?.section) {
    return { richContent: appendAiSectionToRichContent(record?.richContent, proposal.section) }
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
