import Link from 'next/link'
import { notFound } from 'next/navigation'
import { blogCanonicalUrl, fetchAdjacentBlogPosts, fetchBlogPost, fetchBlogPreview, fetchRelatedBlogPosts } from '../../../lib/blog'
import { lexicalContentToSafeHtml, lexicalHeadings } from '../../../lib/lexicalContent'
import styles from '../blog.module.css'
import BlogArticleEnhancements from '../BlogArticleEnhancements'
import BlogCommentsClient from '../BlogCommentsClient'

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

  const [related, adjacent] = previewToken
    ? [[], { previous: null, next: null }]
    : await Promise.all([fetchRelatedBlogPosts(post), fetchAdjacentBlogPosts(post)])
  const articleBody = lexicalContentToSafeHtml(post.content, { withHeadingIds: true })
  const headings = lexicalHeadings(post.content).filter((heading) => heading.level >= 2 && heading.level <= 3)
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
  const breadcrumbData = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Blog', item: 'https://aheadterra.com/blog' },
      { '@type': 'ListItem', position: 2, name: post.title, item: canonical },
    ],
  }

  return (
    <main className={styles.article}>
      {previewToken ? <div className={styles.preview}>Private preview — visible only with a short-lived signed preview link.</div> : null}
      <nav className={styles.articleNav} aria-label="Blog breadcrumbs">
        <Link href="/blog">Blog</Link><span>/</span><Link href="/blog/archive">Archive</Link><span>/</span><span>{post.title}</span>
      </nav>
      <article className={styles.articleGrid}>
        <aside className={styles.articleRail}>
          {post.featuredImageUrl ? (
            <figure className={styles.articleFigure}>
              <img
                className={styles.featuredImage}
                src={post.featuredImageUrl}
                alt={post.featuredImage?.altText || post.title}
                fetchPriority="high"
              />
              {post.featuredImage?.caption ? <figcaption>{post.featuredImage.caption}</figcaption> : null}
            </figure>
          ) : null}
          <div className={styles.articleMeta}>
            <p className={styles.category}>
              {post.categories?.length
                ? post.categories.map((category, index) => <span key={category.slug}>{index ? ' · ' : ''}<Link href={`/blog/archive?category=${encodeURIComponent(category.slug)}`}>{category.name}</Link></span>)
                : 'AheadTerra'}
            </p>
            <div className={styles.authorRow}>
              {post.author?.avatarUrl ? <img className={styles.avatar} src={post.author.avatarUrl} alt={post.author.displayName} width="58" height="58" /> : null}
              <div>
                <Link href={`/blog/archive?author=${encodeURIComponent(post.author?.displayName || 'AheadTerra')}`}><strong>{post.author?.displayName || 'AheadTerra'}</strong></Link>
                {post.author?.bio ? <p>{post.author.bio}</p> : null}
              </div>
            </div>
            <dl>
              <div><dt>Published</dt><dd>{previewToken && !post.publishedAt ? 'Private draft' : dateLabel(post.publishedAt)}</dd></div>
              {post.updatedAt ? <div><dt>Updated</dt><dd>{dateLabel(post.updatedAt)}</dd></div> : null}
              <div><dt>Reading time</dt><dd>{post.readingTime || 1} min</dd></div>
            </dl>
            {post.tags?.length ? <div className={styles.tags} aria-label="Article tags">{post.tags.map((tag) => <Link key={tag.name} className={styles.tag} href={`/blog/archive?tag=${encodeURIComponent(tag.name)}`}>#{tag.name}</Link>)}</div> : null}
          </div>
          {headings.length > 2 ? (
            <nav className={styles.tableOfContents} aria-label="Table of contents">
              <h2>In this article</h2>
              <ol>{headings.map((heading) => <li key={heading.id} className={styles[`tocLevel${heading.level}`]}><a href={`#${heading.id}`}>{heading.text}</a></li>)}</ol>
            </nav>
          ) : null}
          {related.length ? (
            <section className={styles.relatedRail}>
              <h2>Related articles</h2>
              <ul>{related.map((item) => <li key={item.id}><Link href={`/blog/${encodeURIComponent(item.slug)}`}>{item.title}</Link></li>)}</ul>
            </section>
          ) : null}
        </aside>

        <div className={styles.articleContent}>
          <header className={styles.articleHeader}>
            <p className={styles.articleKicker}>{post.categories?.map((category) => category.name).join(' · ') || 'AheadTerra'}</p>
            <h1>{post.title}</h1>
            <p className={styles.articleSummary}>{post.excerpt}</p>
            {!previewToken ? <BlogArticleEnhancements title={post.title} canonicalUrl={canonical} whatsappContactEnabled={post.readerFeatures?.whatsappContactEnabled} whatsappContactNumber={post.readerFeatures?.whatsappContactNumber} /> : null}
          </header>
          {post.videos?.length ? (
            <section className={styles.articleVideos} aria-label="Published videos">
              {post.videos.map((video) => {
                const safeYouTubeId = /^[A-Za-z0-9_-]{6,20}$/.test(String(video.youtubeVideoId || '').trim())
                  ? String(video.youtubeVideoId).trim()
                  : ''
                return (
                  <article key={video.id || video.jobId} className={styles.articleVideo}>
                    <h2>{video.title || 'AheadTerra video'}</h2>
                    {safeYouTubeId ? (
                      <iframe
                        src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(safeYouTubeId)}`}
                        title={video.title || 'Published YouTube video'}
                        loading="lazy"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                        referrerPolicy="strict-origin-when-cross-origin"
                        allowFullScreen
                        style={{ width: '100%', aspectRatio: '16 / 9', border: 0, borderRadius: 12 }}
                      />
                    ) : (
                      <video
                        controls
                        preload="metadata"
                        poster={video.thumbnailUrl || undefined}
                        aria-label={video.title || 'Published article video'}
                      >
                        <source src={video.url} type="video/mp4" />
                        Your browser does not support embedded video.
                      </video>
                    )}
                    {video.publishedAt ? <p>Published {dateLabel(video.publishedAt)}</p> : null}
                  </article>
                )
              })}
            </section>
          ) : null}
          <div className={styles.articleBody} dangerouslySetInnerHTML={{ __html: articleBody }} />
          <nav className={styles.articleAdjacent} aria-label="Previous and next articles">
            {adjacent.previous ? <Link rel="prev" href={`/blog/${encodeURIComponent(adjacent.previous.slug)}`}><span>Previous</span>{adjacent.previous.title}</Link> : <span />}
            {adjacent.next ? <Link rel="next" href={`/blog/${encodeURIComponent(adjacent.next.slug)}`}><span>Next</span>{adjacent.next.title}</Link> : <span />}
          </nav>
          {!previewToken ? <BlogCommentsClient postId={post.id} enabled={post.readerFeatures?.commentsEnabled === true} /> : null}
        </div>
      </article>

      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, '\\u003c') }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbData).replace(/</g, '\\u003c') }} />
    </main>
  )
}
