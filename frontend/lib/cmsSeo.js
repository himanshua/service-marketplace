import { fetchWebsiteSection, getWebsiteContentImage } from './websiteContent.js'

export function keywordList(value) {
  return String(value || '')
    .split(',')
    .map((entry) => entry.trim())
    .filter(Boolean)
}

export function mergeCmsSeoMetadata(fallback, record) {
  const seo = record?.seo || {}
  const title = String(seo.metaTitle || record?.seoTitle || '').trim()
  const description = String(seo.metaDescription || record?.seoDescription || '').trim()
  const nativeKeywords = keywordList(seo.keywords)
  const keywords = nativeKeywords.length
    ? nativeKeywords
    : (record?.seoKeywords || []).map((entry) => typeof entry === 'string' ? entry : entry?.keyword || '').filter(Boolean)
  const openGraphImage = getWebsiteContentImage(
    { image: seo.openGraphImage },
    '',
  )
  const next = { ...fallback }
  if (title) next.title = title
  if (description) next.description = description
  if (keywords.length) next.keywords = keywords
  next.openGraph = {
    ...(fallback.openGraph || {}),
    ...(title ? { title } : {}),
    ...(description ? { description } : {}),
    ...(openGraphImage ? { images: [openGraphImage] } : {}),
  }
  next.twitter = {
    ...(fallback.twitter || {}),
    ...(title ? { title } : {}),
    ...(description ? { description } : {}),
    ...(openGraphImage ? { images: [openGraphImage] } : {}),
  }
  if (record?.canonicalUrl?.trim()) {
    next.alternates = {
      ...(fallback.alternates || {}),
      canonical: record.canonicalUrl.trim(),
    }
  }
  return next
}

export async function resolvePageMetadata({ siteKey, pageKey, fallback, fetchImpl, revalidate = 300 }) {
  const record = await fetchWebsiteSection({
    siteKey,
    pageKey,
    sectionKey: 'seo',
    fetchImpl,
    revalidate,
  })
  return mergeCmsSeoMetadata(fallback, record)
}
