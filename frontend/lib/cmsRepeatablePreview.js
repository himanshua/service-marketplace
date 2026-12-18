export function applyRepeatablePreview(document, sectionKey, siteKey, items, escape) {
  if (!sectionKey || !Array.isArray(items)) return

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

export function applyPrintStoreRepeatablePreview(document, sectionKey, items) {
  if (!Array.isArray(items)) return
  const sorted = items.slice().sort((a, b) => Number(a.sortOrder || 0) - Number(b.sortOrder || 0))
  if (sectionKey === 'hero') {
    const container = document.querySelector('[data-cms-section="hero"] .hero-chips')
    if (!container) return
    container.replaceChildren(...sorted.filter((item) => item.label).map((item) => {
      const chip = document.createElement('span')
      chip.textContent = item.label
      return chip
    }))
  } else if (sectionKey === 'order-process') {
    const container = document.querySelector('[data-cms-section="order-process"] ol')
    if (!container) return
    container.replaceChildren(...sorted.filter((item) => item.text || item.label).map((item) => {
      const step = document.createElement('li')
      step.textContent = item.text || item.label
      return step
    }))
  } else if (sectionKey === 'zodiac-rose-mapping') {
    const container = document.querySelector('[data-cms-section="zodiac-rose-mapping"] .zodiac-grid')
    if (!container) return
    container.replaceChildren(...sorted.map((item) => {
      const card = document.createElement('div')
      const title = document.createElement('strong')
      const description = document.createElement('span')
      card.className = 'zodiac-card'
      title.textContent = item.label || ''
      description.textContent = item.text || ''
      card.append(title, description)
      return card
    }))
  }
}
