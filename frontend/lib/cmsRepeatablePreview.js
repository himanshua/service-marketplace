export function applyRepeatablePreview(document, sectionKey, siteKey, items, escape) {
  if (!sectionKey || !Array.isArray(items) || !items.length) return

  const section = `[data-cms-section="${escape(sectionKey)}"]`
  const container = document.querySelector(`${section} [data-cms-repeatable="${escape(sectionKey)}"]`)
    || (siteKey === 'print' ? null : document.querySelector(section))
  if (!container) return

  container.replaceChildren(...items
    .slice()
    .sort((a, b) => Number(a.sortOrder || 0) - Number(b.sortOrder || 0))
    .map((item) => {
      const article = document.createElement('article')
      const heading = document.createElement('h3')
      const paragraph = document.createElement('p')
      heading.textContent = item.label || ''
      paragraph.textContent = item.text || ''
      article.append(heading, paragraph)
      return article
    }))
}
