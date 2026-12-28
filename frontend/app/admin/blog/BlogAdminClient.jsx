"use client"

import Link from 'next/link'
import { useEffect, useMemo, useState } from 'react'
import { getBrowserAheadTerraJwt } from '../../../lib/cmsEndpoints'
import { CMS_ADMIN_ORIGIN, cmsPostEditorUrl } from '../../../lib/blogAdmin'
import BlogVideoManager from './BlogVideoManager'
import UnifiedSeoModal from './UnifiedSeoModal'

const INITIAL_FILTERS = { search: '', status: '', category: '', author: '', language: '' }

function dateLabel(value) {
  if (!value) return 'Not set'
  return new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value))
}

export async function establishPayloadAdminSession(token) {
  const response = await fetch(`${CMS_ADMIN_ORIGIN}/api/cms-auth/establish-session`, {
    method: 'POST',
    credentials: 'include',
    headers: { Authorization: `Bearer ${token}` },
  })
  const payload = await response.json().catch(() => ({}))
  if (!response.ok || !payload?.ok) throw new Error(payload?.message || 'Unable to establish Payload admin session.')
  return true
}

export default function BlogAdminClient() {
  const [loading, setLoading] = useState(true)
  const [authorized, setAuthorized] = useState(false)
  const [working, setWorking] = useState('')
  const [posts, setPosts] = useState([])
  const [stats, setStats] = useState({ total: 0, published: 0, draft: 0, scheduled: 0 })
  const [categories, setCategories] = useState([])
  const [authors, setAuthors] = useState([])
  const [filters, setFilters] = useState(INITIAL_FILTERS)
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(0)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [deletePost, setDeletePost] = useState(null)
  const [deleteConfirmation, setDeleteConfirmation] = useState('')
  const [comments, setComments] = useState([])
  const [commentStatus, setCommentStatus] = useState('pending')
  const [editingComments, setEditingComments] = useState({})
  const [videoStudio, setVideoStudio] = useState({ open: false, post: null })
  const [seoEditorPost, setSeoEditorPost] = useState(null)

  const token = () => getBrowserAheadTerraJwt()

  const loadComments = async (status = commentStatus) => {
    const response = await fetch(`/api/admin/blog/comments?status=${encodeURIComponent(status)}`, {
      headers: { Authorization: `Bearer ${token()}` },
      cache: 'no-store',
    })
    const payload = await response.json().catch(() => ({}))
    if (!response.ok || !payload?.ok) throw new Error(payload?.message || 'Unable to load comment moderation.')
    setComments(payload.docs || [])
  }

  const load = async (nextPage = page, nextFilters = filters) => {
    setLoading(true)
    setError('')
    try {
      const session = await fetch('/api/website-content/session', {
        headers: { Authorization: `Bearer ${token()}` },
        cache: 'no-store',
      })
      const sessionPayload = await session.json().catch(() => ({}))
      if (!session.ok || sessionPayload?.role !== 'useradmin') {
        setAuthorized(false)
        setError('Blog management is restricted to useradmin accounts.')
        return
      }
      setAuthorized(true)
      const params = new URLSearchParams({ page: String(nextPage) })
      for (const [key, value] of Object.entries(nextFilters)) if (value) params.set(key, value)
      const response = await fetch(`/api/admin/blog?${params.toString()}`, {
        headers: { Authorization: `Bearer ${token()}` },
        cache: 'no-store',
      })
      const payload = await response.json().catch(() => ({}))
      if (!response.ok || !payload?.ok) throw new Error(payload?.message || 'Unable to load Blog posts.')
      setPosts(payload.docs || [])
      setStats(payload.stats || { total: 0, published: 0, draft: 0, scheduled: 0 })
      setCategories(payload.categories || [])
      setAuthors(payload.authors || [])
      setTotalPages(payload.totalPages || 0)
      await loadComments(commentStatus)
    } catch (loadError) {
      setError(loadError?.message || 'Unable to load Blog management.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [page]) // eslint-disable-line react-hooks/exhaustive-deps

  const filteredSummary = useMemo(() => posts.length, [posts])
  const hasFilters = useMemo(() => Object.values(filters).some(Boolean), [filters])

  const applyFilters = async () => {
    if (page === 1) await load(1, filters)
    else setPage(1)
  }

  const clearFilters = async () => {
    setFilters(INITIAL_FILTERS)
    if (page === 1) await load(1, INITIAL_FILTERS)
    else setPage(1)
  }

  const openPayload = async (id = '') => {
    setError('')
    try {
      await establishPayloadAdminSession(token())
      window.location.assign(cmsPostEditorUrl(id))
    } catch (openError) {
      setError(openError?.message || 'Unable to open the Payload Posts editor.')
    }
  }

  const mutate = async (id, action, confirmation = '') => {
    setWorking(`${action}:${id}`)
    setError('')
    setNotice('')
    try {
      const response = await fetch('/api/admin/blog', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token()}`,
        },
        body: JSON.stringify({ id, action, confirmation }),
      })
      const payload = await response.json().catch(() => ({}))
      if (!response.ok || !payload?.ok) throw new Error(payload?.message || 'Blog operation failed.')
      setNotice(action === 'delete'
        ? 'Post permanently deleted.'
        : action === 'publish'
          ? 'Post published.'
          : action === 'unpublish'
            ? 'Post unpublished.'
            : action === 'comments-on'
              ? 'Comments enabled.'
              : 'Comments disabled.')
      setDeletePost(null)
      setDeleteConfirmation('')
      await load()
    } catch (mutationError) {
      setError(mutationError?.message || 'Blog operation failed.')
    } finally {
      setWorking('')
    }

    const moderateComment = async (comment, action) => {
      setWorking(`${action}:${comment.id}`)
      setNotice('')
      try {
        const response = await fetch('/api/admin/blog/comments', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token()}`,
          },
          body: JSON.stringify({ id: comment.id, action, content: editingComments[comment.id] ?? comment.content }),
        })
        const payload = await response.json().catch(() => ({}))
        if (!response.ok || !payload?.ok) throw new Error(payload?.message || 'Comment moderation failed.')
        setNotice(`Comment ${action === 'approve' ? 'approved' : action === 'reject' ? 'rejected' : action === 'spam' ? 'marked as spam' : action === 'delete' ? 'deleted' : 'updated'}.`)
        await loadComments(commentStatus)
      } catch (moderationError) {
        setError(moderationError?.message || 'Comment moderation failed.')
      } finally {
        setWorking('')
      }
    }
  }

  if (loading) return <main className="blog-admin-loading"><h1>Blog Administration</h1><p>Loading…</p></main>
  if (!authorized) {
    return (
      <main className="blog-admin-denied">
        <h1>Blog Administration</h1>
        <p role="alert">{error || 'Admin access required.'}</p>
        <Link href="/login?redirect=/admin/blog">Admin Login</Link>
        <Link href="/blog">Return to public Blog</Link>
      </main>
    )
  }

  return (
    <main className="blog-admin-page">
      <header className="blog-admin-head">
        <div>
          <p className="blog-admin-eyebrow">AheadTerra CMS</p>
          <h1>Blog Administration</h1>
          <p>Manage Posts through the existing Payload CMS. Drafts stay private until explicitly published.</p>
        </div>
        <nav>
          <Link href="/blog">View public Blog</Link>
          <Link href="/admin">Admin dashboard</Link>
          <Link href="/admin/blog/ai-video-studio">AI Video Studio</Link>
          <button type="button" onClick={() => openPayload()}>Create Post</button>
        </nav>
      </header>

      <section className="blog-admin-stats" aria-label="Blog summary">
        {[
          ['Total posts', stats.total],
          ['Published', stats.published],
          ['Drafts', stats.draft],
          ['Scheduled', stats.scheduled],
        ].map(([label, value]) => <article key={label}><strong>{value}</strong><span>{label}</span></article>)}
      </section>

      {error ? <div className="blog-admin-error" role="alert">{error}</div> : null}
      {notice ? <div className="blog-admin-notice" role="status">{notice}</div> : null}

      <section className="blog-admin-filters" aria-label="Filter posts">
        <label>Search<input value={filters.search} onChange={(event) => setFilters({ ...filters, search: event.target.value })} placeholder="Title or excerpt" /></label>
        <label>Status<select value={filters.status} onChange={(event) => setFilters({ ...filters, status: event.target.value })}><option value="">All statuses</option><option value="draft">Draft</option><option value="scheduled">Scheduled</option><option value="published">Published</option></select></label>
        <label>Category<select value={filters.category} onChange={(event) => setFilters({ ...filters, category: event.target.value })}><option value="">All categories</option>{categories.map((item) => <option key={item.slug} value={item.slug}>{item.name}</option>)}</select></label>
        <label>Author<select value={filters.author} onChange={(event) => setFilters({ ...filters, author: event.target.value })}><option value="">All authors</option>{authors.map((item) => <option key={item} value={item}>{item}</option>)}</select></label>
        <label>Language<select value={filters.language} onChange={(event) => setFilters({ ...filters, language: event.target.value })}><option value="">All languages</option><option value="en">English</option><option value="hi">Hindi</option></select></label>
        <button type="button" onClick={applyFilters}>Apply filters</button>
        <button type="button" onClick={clearFilters}>Clear</button>
      </section>

      <div className="blog-admin-table-wrap">
        <table>
          <thead><tr><th>Post</th><th>Author</th><th>Language</th><th>Status</th><th>Updated</th><th>Actions</th></tr></thead>
          <tbody>
            {posts.map((post) => (
              <tr key={post.id}>
                <td>
                  <div className="blog-admin-post">
                    {post.featuredImage?.url ? <img src={post.featuredImage.url} alt={post.featuredImage.altText || post.title} /> : <span className="blog-admin-no-image">No image</span>}
                    <div><strong>{post.title}</strong><small>{post.categories.map((item) => item.name).filter(Boolean).join(' · ') || 'Uncategorized'}</small></div>
                  </div>
                </td>
                <td>{post.author}</td>
                <td>{post.language === 'hi' ? 'Hindi' : 'English'}</td>
                <td><span className={`blog-admin-status ${post.status}`}>{post.scheduledAt && post.status === 'draft' ? 'Scheduled' : post.status === 'published' ? 'Published' : 'Draft'}</span></td>
                <td>{dateLabel(post.updatedAt)}</td>
                <td>
                  <div className="blog-admin-actions">
                    <button type="button" onClick={() => openPayload(post.id)}>Edit / Preview / Reader settings</button>
                    <Link className="blog-admin-action-link" href={`/admin/blog/ai-video-studio?postId=${encodeURIComponent(post.id)}`}>Open Video Studio for this Post</Link>
                    <button type="button" onClick={() => setSeoEditorPost(post)}>Unified SEO (Blog + YouTube)</button>
                    <button type="button" onClick={() => mutate(post.id, post.commentsEnabled ? 'comments-off' : 'comments-on')}>{post.commentsEnabled ? 'Disable comments' : 'Enable comments'}</button>
                    {post.status === 'published'
                      ? <button type="button" disabled={working === `unpublish:${post.id}`} onClick={() => mutate(post.id, 'unpublish')}>Unpublish</button>
                      : <button type="button" disabled={working === `publish:${post.id}`} onClick={() => mutate(post.id, 'publish')}>Publish</button>}
                    <button type="button" className="blog-admin-delete" onClick={() => { setDeletePost(post); setDeleteConfirmation('') }}>Delete…</button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!posts.length ? <p className="blog-admin-empty">{stats.total === 0 ? 'No posts have been created yet. Use Create Post to open the Payload editor and AI Blog Writer.' : hasFilters ? 'No posts match these filters.' : 'No posts were returned for this page.'}</p> : null}
      </div>

      <footer className="blog-admin-pagination">
        <span>Showing {filteredSummary} posts</span>
        <button type="button" disabled={page <= 1} onClick={() => setPage((value) => value - 1)}>Previous</button>
        <span>Page {page} of {Math.max(1, totalPages)}</span>
        <button type="button" disabled={page >= totalPages} onClick={() => setPage((value) => value + 1)}>Next</button>
      </footer>

      <section className="blog-admin-comments" aria-labelledby="blog-admin-comments-title">
        <div className="blog-admin-comments-head">
          <div><p className="blog-admin-eyebrow">Moderation</p><h2 id="blog-admin-comments-title">Reader comments</h2></div>
          <label>Status<select value={commentStatus} onChange={async (event) => { setCommentStatus(event.target.value); await loadComments(event.target.value) }}><option value="pending">Pending</option><option value="approved">Approved</option><option value="rejected">Rejected</option><option value="spam">Spam</option></select></label>
        </div>
        {comments.length ? <div className="blog-admin-comment-list">{comments.map((comment) => (
          <article key={comment.id}>
            <header><div><strong>{comment.authorName}</strong><span>{comment.email} · {comment.postTitle}</span></div><span className={`blog-admin-status ${comment.status}`}>{comment.status}</span></header>
            {comment.website ? <a href={comment.website} target="_blank" rel="noopener noreferrer">{comment.website}</a> : null}
            <textarea aria-label={`Edit comment by ${comment.authorName}`} value={editingComments[comment.id] ?? comment.content} onChange={(event) => setEditingComments({ ...editingComments, [comment.id]: event.target.value })} />
            <div className="blog-admin-comment-actions">
              <button type="button" disabled={working === `edit:${comment.id}`} onClick={() => moderateComment(comment, 'edit')}>Save edit</button>
              <button type="button" disabled={comment.status === 'approved'} onClick={() => moderateComment(comment, 'approve')}>Approve</button>
              <button type="button" disabled={comment.status === 'rejected'} onClick={() => moderateComment(comment, 'reject')}>Reject</button>
              <button type="button" disabled={comment.status === 'spam'} onClick={() => moderateComment(comment, 'spam')}>Mark spam</button>
              <button type="button" className="blog-admin-delete" onClick={() => moderateComment(comment, 'delete')}>Delete</button>
            </div>
          </article>
        ))}</div> : <p className="blog-admin-empty">No {commentStatus} comments.</p>}
      </section>

      {videoStudio.open ? <BlogVideoManager post={videoStudio.post} posts={posts} onClose={() => setVideoStudio({ open: false, post: null })} /> : null}
      {seoEditorPost ? <UnifiedSeoModal post={seoEditorPost} onClose={() => setSeoEditorPost(null)} /> : null}

      {deletePost ? (
        <div className="blog-admin-modal" role="dialog" aria-modal="true" aria-labelledby="blog-delete-title">
          <section>
            <h2 id="blog-delete-title">Delete “{deletePost.title}”?</h2>
            <p>This is a permanent delete. Posts versions are not a recoverable trash record. Prefer Unpublish when you may need to restore this article later.</p>
            <label>Type DELETE to confirm<input value={deleteConfirmation} onChange={(event) => setDeleteConfirmation(event.target.value)} autoFocus /></label>
            <div>
              <button type="button" onClick={() => setDeletePost(null)}>Cancel</button>
              <button type="button" className="blog-admin-delete" disabled={deleteConfirmation !== 'DELETE' || working.startsWith('delete:')} onClick={() => mutate(deletePost.id, 'delete', 'DELETE')}>Permanently delete</button>
            </div>
          </section>
        </div>
      ) : null}

      <style jsx global>{`
        .blog-admin-page{max-width:1240px;margin:0 auto;padding:24px 16px 48px;color:#0f172a}
        .blog-admin-loading,.blog-admin-denied{max-width:760px;margin:40px auto;padding:24px}.blog-admin-denied{display:grid;gap:12px;border:1px solid #fecaca;border-radius:14px;background:#fff7f7}.blog-admin-denied a{font-weight:700}
        .blog-admin-head{display:flex;align-items:flex-start;justify-content:space-between;gap:20px}.blog-admin-head h1{margin:2px 0}.blog-admin-head p{max-width:720px;color:#475569}.blog-admin-eyebrow{text-transform:uppercase;letter-spacing:.12em;font-size:12px;font-weight:800;color:#0f766e}.blog-admin-head nav{display:flex;flex-wrap:wrap;gap:8px}.blog-admin-head nav a,.blog-admin-head nav button,.blog-admin-actions button,.blog-admin-pagination button,.blog-admin-filters button{border:1px solid #cbd5e1;border-radius:8px;background:#fff;padding:8px 10px;color:#0f172a;text-decoration:none;cursor:pointer}
        .blog-admin-stats{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin:20px 0}.blog-admin-stats article{border:1px solid #dbe3ee;border-radius:12px;padding:16px;background:#fff}.blog-admin-stats strong,.blog-admin-stats span{display:block}.blog-admin-stats strong{font-size:28px}.blog-admin-stats span{color:#64748b;font-size:13px}
        .blog-admin-error,.blog-admin-notice{margin:12px 0;padding:12px;border-radius:10px}.blog-admin-error{background:#fee2e2;color:#991b1b}.blog-admin-notice{background:#dcfce7;color:#166534}
        .blog-admin-filters{display:grid;grid-template-columns:2fr repeat(4,minmax(120px,1fr)) auto auto;gap:8px;align-items:end;margin:16px 0}.blog-admin-filters label{display:grid;gap:4px;font-size:12px;font-weight:700}.blog-admin-filters input,.blog-admin-filters select{min-width:0;border:1px solid #cbd5e1;border-radius:8px;padding:9px;background:#fff}
        .blog-admin-table-wrap{overflow-x:auto;border:1px solid #dbe3ee;border-radius:12px;background:#fff}.blog-admin-table-wrap table{width:100%;min-width:920px;border-collapse:collapse}.blog-admin-table-wrap th,.blog-admin-table-wrap td{padding:12px;border-bottom:1px solid #e2e8f0;text-align:left;vertical-align:middle}.blog-admin-table-wrap th{background:#f8fafc;font-size:12px;text-transform:uppercase;letter-spacing:.04em}
        .blog-admin-post{display:flex;align-items:center;gap:10px;min-width:280px}.blog-admin-post img,.blog-admin-no-image{width:72px;height:48px;border-radius:7px;object-fit:cover;background:#f1f5f9}.blog-admin-no-image{display:grid;place-items:center;color:#64748b;font-size:11px}.blog-admin-post strong,.blog-admin-post small{display:block}.blog-admin-post small{margin-top:3px;color:#64748b}
        .blog-admin-status{display:inline-flex;border-radius:999px;padding:4px 8px;font-size:12px;font-weight:800}.blog-admin-status.published{background:#dcfce7;color:#166534}.blog-admin-status.draft{background:#fef3c7;color:#92400e}.blog-admin-actions{display:flex;gap:6px;flex-wrap:wrap}.blog-admin-action-link{display:inline-flex;align-items:center;border:1px solid #cbd5e1;border-radius:8px;background:#fff;padding:8px 10px;color:#0f172a;font-size:13.33px;text-decoration:none;cursor:pointer}.blog-admin-delete{border-color:#fecaca!important;background:#fff1f2!important;color:#991b1b!important}.blog-admin-empty{padding:20px;color:#64748b}
        .blog-admin-pagination{display:flex;justify-content:flex-end;align-items:center;gap:10px;margin-top:14px}.blog-admin-pagination button:disabled{opacity:.45;cursor:not-allowed}
        .blog-admin-comments{margin-top:36px;border-top:1px solid #dbe3ee;padding-top:28px}.blog-admin-comments-head{display:flex;align-items:end;justify-content:space-between;gap:16px}.blog-admin-comments-head h2{margin:0}.blog-admin-comments-head label{display:grid;gap:4px;font-size:12px;font-weight:700}.blog-admin-comments-head select{border:1px solid #cbd5e1;border-radius:8px;background:#fff;padding:8px}.blog-admin-comment-list{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:16px}.blog-admin-comment-list article{display:grid;gap:10px;border:1px solid #dbe3ee;border-radius:12px;background:#fff;padding:16px}.blog-admin-comment-list header{display:flex;justify-content:space-between;gap:10px}.blog-admin-comment-list header strong,.blog-admin-comment-list header span{display:block}.blog-admin-comment-list header div span{color:#64748b;font-size:12px}.blog-admin-comment-list a{color:#075985;overflow-wrap:anywhere}.blog-admin-comment-list textarea{min-height:120px;width:100%;box-sizing:border-box;border:1px solid #64748b;border-radius:8px;padding:10px;resize:vertical}.blog-admin-comment-actions{display:flex;flex-wrap:wrap;gap:6px}.blog-admin-comment-actions button{border:1px solid #cbd5e1;border-radius:8px;background:#fff;padding:8px 10px;cursor:pointer}
        .blog-admin-modal{position:fixed;inset:0;z-index:10090;display:grid;place-items:center;padding:16px;background:rgba(15,23,42,.72)}.blog-admin-modal section{width:min(520px,100%);border-radius:14px;background:#fff;padding:20px;box-shadow:0 30px 90px rgba(0,0,0,.3)}.blog-admin-modal label{display:grid;gap:5px;font-weight:700;margin:16px 0}.blog-admin-modal input{border:1px solid #cbd5e1;border-radius:8px;padding:9px}.blog-admin-modal section>div{display:flex;justify-content:flex-end;gap:8px}.blog-admin-modal button{border:1px solid #cbd5e1;border-radius:8px;background:#fff;padding:8px 10px;cursor:pointer}
        @media(max-width:900px){.blog-admin-head{flex-direction:column}.blog-admin-stats{grid-template-columns:repeat(2,minmax(0,1fr))}.blog-admin-filters{grid-template-columns:1fr 1fr}.blog-admin-pagination{flex-wrap:wrap}.blog-admin-comment-list{grid-template-columns:1fr}}@media(max-width:560px){.blog-admin-page{padding:16px 10px}.blog-admin-filters{grid-template-columns:1fr}.blog-admin-stats{grid-template-columns:1fr 1fr}.blog-admin-comments-head{align-items:flex-start;flex-direction:column}}
      `}</style>
    </main>
  )
}
