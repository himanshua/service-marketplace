import Link from 'next/link'
import { fetchBlogCategories, fetchBlogPosts } from '../../lib/blog'
import styles from './blog.module.css'
import BlogAdminEntry from '../components/BlogAdminEntry'

export const dynamic = 'force-dynamic'
export const revalidate = 0

export const metadata = {
  metadataBase: new URL('https://aheadterra.com'),
  title: 'AheadTerra Blog',
  description: 'Practical articles and updates from AheadTerra on travel, property, printing, technology, astrology and professional services.',
  alternates: { canonical: '/blog' },
  openGraph: {
    title: 'AheadTerra Blog',
    description: 'Practical articles and updates from Across AheadTerra services and properties.',
    url: 'https://aheadterra.com/blog',
    type: 'website',
  },
}
function dateLabel(value) {
  if (!value) return ''
  return new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium' }).format(new Date(value))
}

function queryHref({ search, category, page }) {
  const params = new URLSearchParams()
  if (search) params.set('search', search)
  if (category) params.set('category', category)
  if (page > 1) params.set('page', String(page))
  const query = params.toString()
  return query ? `/blog?${query}` : '/blog'
}

export default async function BlogPage({ searchParams = {} }) {
  const search = String(searchParams.search || '').trim().slice(0, 100)
  const category = String(searchParams.category || '').trim().slice(0, 80)
  const page = Math.max(1, Number.parseInt(String(searchParams.page || '1'), 10) || 1)
  const [result, categories] = await Promise.all([
    fetchBlogPosts({ search, category, page, limit: 9 }),
    fetchBlogCategories(),
  ])

  return (
    <main className={styles.page}>
      <header className={styles.hero}>
        <p className={styles.eyebrow}>AheadTerra knowledge hub</p>
        <h1>Ideas, guides and practical updates</h1>
        <p>Browse published articles from across AheadTerra’s services, with new insights added through the centralized CMS.</p>
      </header>
      <BlogAdminEntry />
      <nav className={styles.blogDiscovery} aria-label="Blog discovery">
        <Link href="/blog">Latest posts</Link>
        <Link href="/blog/archive">Archive</Link>
        {categories.slice(0, 6).map((item) => <Link key={item.slug} href={`/blog/archive?category=${encodeURIComponent(item.slug)}`}>{item.name}</Link>)}
      </nav>

      <form className={styles.filters} action="/blog" method="get" role="search">
        <label>
          <span style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clipPath: 'inset(50%)' }}>Search articles</span>
          <input type="search" name="search" defaultValue={search} placeholder="Search articles" />
        </label>
        <label>
          <span style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clipPath: 'inset(50%)' }}>Category</span>
          <select name="category" defaultValue={category}>
            <option value="">All categories</option>
            {categories.map((item) => <option key={item.slug} value={item.slug}>{item.name}</option>)}
          </select>
        </label>
        <button type="submit">Filter</button>
      </form>

      {result.docs.length ? (
        <section className={styles.grid} aria-label="Published blog articles">
          {result.docs.map((post) => (
            <article key={post.id} className={styles.card}>
              {post.featuredImageUrl ? (
                <img className={styles.image} src={post.featuredImageUrl} alt={post.featuredImage?.altText || post.title} loading="lazy" />
              ) : null}
              <div className={styles.body}>
                <p className={styles.category}>{post.categories?.[0]?.name || 'AheadTerra'}</p>
                <h2><Link href={`/blog/${encodeURIComponent(post.slug)}`}>{post.title}</Link></h2>
                <p className={styles.excerpt}>{post.excerpt}</p>
                <div className={styles.meta}>
                  <span>{post.author?.displayName || 'AheadTerra'}</span>
                  <span>{dateLabel(post.publishedAt)}</span>
                  <span>{post.readingTime || 1} min read</span>
                </div>
              </div>
            </article>
          ))}
        </section>
      ) : (
        <section className={styles.empty}>
          <h2>No published articles found</h2>
          <p>Try a different search or category. New AheadTerra articles will appear here after publication.</p>
          {(search || category) ? <Link href="/blog">Clear filters</Link> : null}
        </section>
      )}

      {result.totalPages > 1 ? (
        <nav className={styles.pagination} aria-label="Blog pagination">
          {result.hasPrevPage ? <Link rel="prev" href={queryHref({ search, category, page: page - 1 })}>Previous</Link> : null}
          <span>Page {result.page} of {result.totalPages}</span>
          {result.hasNextPage ? <Link rel="next" href={queryHref({ search, category, page: page + 1 })}>Next</Link> : null}
        </nav>
      ) : null}
    </main>
  )
}
