import Link from 'next/link'
import { notFound } from 'next/navigation'
import { blogCanonicalUrl, fetchBlogPost, fetchBlogPreview, fetchRelatedBlogPosts } from '../../../lib/blog'
import { lexicalContentToSafeHtml } from '../../../lib/lexicalContent'
import styles from '../blog.module.css'

export const dynamic = 'force-dynamic'
export const revalidate = 0

function dateLabel(value) {
  if (!value) return ''
  return new Intl.DateTimeFormat('en-IN', { dateStyle: 'long' }).format(new Date(value))
}
function absoluteImageUrl(value) {
  if (!value) return undefined
  try {
    return new URL(value, 'https://aheadterra.com').toString()
  } catch {
    return undefined
  }
}

export async function generateMetadata({ params, searchParams = {} }) {
  const token = String(searchParams.previewToken || '')
  const post = token
    ? await fetchBlogPreview(params.slug, token)
    : await fetchBlogPost(params.slug)
  if (!post) return { title: 'Article not found', robots: { index: false, follow: false } }

  const title = post.seo?.metaTitle || post.title
  const description = post.seo?.metaDescription || post.excerpt
  const image = absoluteImageUrl(post.seo?.openGraphImage?.url || post.featuredImageUrl)
  const canonical = blogCanonicalUrl(post)
  return {
    metadataBase: new URL('https://aheadterra.com'),
    title,
    description,
    keywords: post.seo?.keywords ? post.seo.keywords.split(',').map((value) => value.trim()).filter(Boolean) : undefined,
    alternates: { canonical },
    openGraph: {
      title,
      description,
      url: canonical,
      type: token ? 'website' : 'article',
      publishedTime: post.publishedAt || undefined,
      modifiedTime: post.updatedAt || undefined,
      images: image ? [{ url: image, alt: post.featuredImage?.altText || post.title }] : undefined,
    },
    twitter: {
      card: image ? 'summary_large_image' : 'summary',
      title,
      description,
      images: image ? [image] : undefined,
    },
    robots: token || post.noIndex
      ? { index: false, follow: false }
      : { index: true, follow: true, googleBot: { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1 } },
  }
}

export default async function BlogPostPage({ params, searchParams = {} }) {
  const previewToken = String(searchParams.previewToken || '')
  const post = previewToken
    ? await fetchBlogPreview(params.slug, previewToken)
    : await fetchBlogPost(params.slug)
  if (!post) notFound()

  const related = previewToken ? [] : await fetchRelatedBlogPosts(post)
  const articleBody = lexicalContentToSafeHtml(post.content)
  const canonical = blogCanonicalUrl(post)
  const structuredData = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: post.title,
    description: post.excerpt,
    datePublished: post.publishedAt || undefined,
    dateModified: post.updatedAt || undefined,
    mainEntityOfPage: canonical,
    author: {
      '@type': 'Person',
      name: post.author?.displayName || 'AheadTerra',
      description: post.author?.bio || undefined,
    },
    image: post.featuredImageUrl || undefined,
    publisher: {
      '@type': 'Organization',
      name: 'AheadTerra',
      url: 'https://aheadterra.com',
    },
  }

  return (
    <main className={styles.article}>
      {previewToken ? <div className={styles.preview}>Private preview — visible only with a short-lived signed preview link.</div> : null}
      <article>
        <header className={styles.articleHeader}>
          <p className={styles.category}>{post.categories?.map((category) => category.name).join(' · ') || 'AheadTerra'}</p>
          <h1>{post.title}</h1>
          <p className={styles.articleSummary}>{post.excerpt}</p>
          <div className={styles.authorRow}>
            {post.author?.avatarUrl ? <img className={styles.avatar} src={post.author.avatarUrl} alt={post.author.displayName} width="46" height="46" /> : null}
            <div>
              <strong>{post.author?.displayName || 'AheadTerra'}</strong>
              <div>{previewToken && !post.publishedAt ? 'Unpublished draft' : dateLabel(post.publishedAt)} · {post.readingTime || 1} min read</div>
            </div>
          </div>
        </header>
        {post.featuredImageUrl ? (
          <img
            className={styles.featuredImage}
            src={post.featuredImageUrl}
            alt={post.featuredImage?.altText || post.title}
            fetchPriority="high"
          />
        ) : null}
        <div className={styles.articleBody} dangerouslySetInnerHTML={{ __html: articleBody }} />
        {post.tags?.length ? (
          <div className={styles.tags} aria-label="Article tags">
            {post.tags.map((tag) => <span key={tag.name} className={styles.tag}>#{tag.name}</span>)}
          </div>
        ) : null}
      </article>

      {related.length ? (
        <aside className={styles.related}>
          <h2>Related articles</h2>
          <div className={styles.relatedGrid}>
            {related.map((item) => (
              <Link key={item.id} href={`/blog/${encodeURIComponent(item.slug)}`}>{item.title}</Link>
            ))}
          </div>
        </aside>
      ) : null}

      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, '\\u003c') }} />
    </main>
  )
}
