import Link from 'next/link'
import { archiveDateRange, fetchBlogArchive } from '../../../lib/blog'
import styles from '../blog.module.css'

export const dynamic = 'force-dynamic'
export const revalidate = 0

export async function generateMetadata({ searchParams = {} }) {
  const page = Math.max(1, Number.parseInt(String(searchParams.page || '1'), 10) || 1)
  const hasFilters = ['search', 'category', 'tag', 'author', 'year', 'month']
    .some((key) => String(searchParams[key] || '').trim())
  const suffix = page > 1 ? ` — Page ${page}` : ''
  const canonical = hasFilters || page === 1
    ? 'https://aheadterra.com/blog/archive'
    : `https://aheadterra.com/blog/archive?page=${page}`
  return {
    metadataBase: new URL('https://aheadterra.com'),
    title: `Blog Archive${suffix}`,
    description: 'Browse published AheadTerra articles by date, category, tag, author and search.',
    alternates: { canonical },
    robots: { index: !hasFilters, follow: true },
  }
}

function archiveHref(filters, overrides = {}) {
  const merged = { ...filters, ...overrides }
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(merged)) {
    if (value && !(key === 'page' && Number(value) === 1)) params.set(key, String(value))
  }
  const query = params.toString()
  return `/blog/archive${query ? `?${query}` : ''}`
}

export default async function BlogArchivePage({ searchParams = {} }) {
  const filters = {
    search: String(searchParams.search || '').trim().slice(0, 100),
    category: String(searchParams.category || '').trim().slice(0, 80),
    tag: String(searchParams.tag || '').trim().slice(0, 80),
    author: String(searchParams.author || '').trim().slice(0, 120),
    year: String(searchParams.year || '').trim().slice(0, 4),
    month: String(searchParams.month || '').trim().slice(0, 2),
    page: Math.max(1, Number.parseInt(String(searchParams.page || '1'), 10) || 1),
  }
  const result = await fetchBlogArchive({
    ...filters,
    ...archiveDateRange(filters.year, filters.month),
    limit: 12,
  })
  const years = Array.from(new Set(result.months.map((month) => month.slice(0, 4))))

  return (
    <main className={styles.page}>
      <header className={styles.hero}>
        <p className={styles.eyebrow}>Article library</p>
        <h1>Blog Archive</h1>
        <p>Browse published AheadTerra articles by date, category, tag, author or keyword.</p>
      </header>
      <nav className={styles.blogDiscovery} aria-label="Blog navigation">
        <Link href="/blog">Latest posts</Link>
        <Link href="/blog/archive">Archive</Link>
      </nav>

      <form className={styles.archiveFilters} action="/blog/archive" method="get" role="search">
        <label>Search<input type="search" name="search" defaultValue={filters.search} placeholder="Title or article text" /></label>
        <label>Year<select name="year" defaultValue={filters.year}><option value="">All years</option>{years.map((year) => <option key={year} value={year}>{year}</option>)}</select></label>
        <label>Month<select name="month" defaultValue={filters.month}><option value="">All months</option>{Array.from({ length: 12 }, (_, index) => <option key={index + 1} value={String(index + 1).padStart(2, '0')}>{new Intl.DateTimeFormat('en', { month: 'long' }).format(new Date(2020, index, 1))}</option>)}</select></label>
        <label>Category<select name="category" defaultValue={filters.category}><option value="">All categories</option>{result.categories.map((item) => <option key={item.slug} value={item.slug}>{item.name}</option>)}</select></label>
        <label>Tag<select name="tag" defaultValue={filters.tag}><option value="">All tags</option>{result.tags.map((tag) => <option key={tag} value={tag}>{tag}</option>)}</select></label>
        <label>Author<select name="author" defaultValue={filters.author}><option value="">All authors</option>{result.authors.map((author) => <option key={author} value={author}>{author}</option>)}</select></label>
        <button type="submit">Apply filters</button>
        <Link className={styles.archiveClear} href="/blog/archive">Clear</Link>
      </form>

      <p className={styles.archiveResultCount}>{result.totalDocs} published article{result.totalDocs === 1 ? '' : 's'}</p>
      {result.docs.length ? (
        <section className={styles.archiveList} aria-label="Archive results">
          {result.docs.map((post) => (
            <article key={post.id}>
              <div>
                <p className={styles.category}>{post.categories?.[0]?.name || 'AheadTerra'}</p>
                <h2><Link href={`/blog/${encodeURIComponent(post.slug)}`}>{post.title}</Link></h2>
                <p>{post.excerpt}</p>
              </div>
              <dl>
                <div><dt>Published</dt><dd>{new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium' }).format(new Date(post.publishedAt))}</dd></div>
                <div><dt>Author</dt><dd>{post.author?.displayName || 'AheadTerra'}</dd></div>
                <div><dt>Reading</dt><dd>{post.readingTime || 1} min</dd></div>
              </dl>
            </article>
          ))}
        </section>
      ) : <section className={styles.empty}><h2>No articles match these filters</h2><p>Try another year, month, category, tag, author or search.</p><Link href="/blog/archive">Clear filters</Link></section>}

      {result.totalPages > 1 ? <nav className={styles.pagination} aria-label="Archive pagination">
        {result.hasPrevPage ? <Link rel="prev" href={archiveHref(filters, { page: filters.page - 1 })}>Previous</Link> : null}
        <span>Page {result.page} of {result.totalPages}</span>
        {result.hasNextPage ? <Link rel="next" href={archiveHref(filters, { page: filters.page + 1 })}>Next</Link> : null}
      </nav> : null}
    </main>
  )
}
