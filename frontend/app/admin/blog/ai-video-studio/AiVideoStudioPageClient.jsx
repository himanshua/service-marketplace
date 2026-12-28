"use client"

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { getBrowserAheadTerraJwt } from '../../../../lib/cmsEndpoints'
import BlogVideoManager from '../BlogVideoManager'

export default function AiVideoStudioPageClient() {
  const [loading, setLoading] = useState(true)
  const [authorized, setAuthorized] = useState(false)
  const [posts, setPosts] = useState([])
  const [initialPost, setInitialPost] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    const token = getBrowserAheadTerraJwt()
    const params = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : new URLSearchParams()
    const requestedPostId = String(params.get('postId') || '').trim()

    async function boot() {
      setLoading(true)
      setError('')
      try {
        const session = await fetch('/api/website-content/session', {
          headers: { Authorization: `Bearer ${token}` },
          cache: 'no-store',
        })
        const sessionPayload = await session.json().catch(() => ({}))
        if (!session.ok || sessionPayload?.role !== 'useradmin') {
          if (!cancelled) {
            setAuthorized(false)
            setError('AI Video Studio is restricted to useradmin accounts.')
          }
          return
        }
        const blogRes = await fetch('/api/admin/blog?page=1', {
          headers: { Authorization: `Bearer ${token}` },
          cache: 'no-store',
        })
        const blogPayload = await blogRes.json().catch(() => ({ docs: [], totalPages: 1 }))
        let docs = Array.isArray(blogPayload?.docs) ? blogPayload.docs : []
        let matched = requestedPostId
          ? docs.find((item) => String(item.id) === requestedPostId) || null
          : null
        const totalPages = Math.min(20, Math.max(1, Number(blogPayload?.totalPages || 1)))
        for (let page = 2; requestedPostId && !matched && page <= totalPages; page += 1) {
          const nextRes = await fetch(`/api/admin/blog?page=${page}`, {
            headers: { Authorization: `Bearer ${token}` },
            cache: 'no-store',
          })
          const nextPayload = await nextRes.json().catch(() => ({ docs: [] }))
          const nextDocs = Array.isArray(nextPayload?.docs) ? nextPayload.docs : []
          if (!nextDocs.length) break
          docs = [...docs, ...nextDocs]
          matched = nextDocs.find((item) => String(item.id) === requestedPostId) || null
        }
        if (!cancelled) {
          setAuthorized(true)
          setPosts(docs)
          setInitialPost(matched)
          if (requestedPostId && !matched) {
            setError('The requested Blog Post could not be found.')
          }
        }
      } catch (loadError) {
        if (!cancelled) {
          setError(loadError?.message || 'Unable to load AI Video Studio.')
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    boot()
    return () => { cancelled = true }
  }, [])

  if (loading) {
    return (
      <main style={{ maxWidth: 1440, margin: '0 auto', padding: '40px 16px', color: '#0f172a' }}>
        <p role="status">Loading AI Video Studio…</p>
      </main>
    )
  }

  if (!authorized) {
    return (
      <main style={{ maxWidth: 760, margin: '40px auto', padding: 24, border: '1px solid #fecaca', borderRadius: 14, background: '#fff7f7', color: '#0f172a', display: 'grid', gap: 12 }}>
        <h1 style={{ margin: 0 }}>AI Video Studio</h1>
        <p role="alert" style={{ margin: 0, color: '#991b1b' }}>{error || 'AI Video Studio is restricted to useradmin accounts.'}</p>
        <Link href="/admin/blog" style={{ fontWeight: 700, color: '#0369a1' }}>← Back to Blog Admin</Link>
      </main>
    )
  }

  return (
    <BlogVideoManager
      key={initialPost?.id || 'central'}
      mode="page"
      post={initialPost}
      posts={posts}
      onClose={null}
    />
  )
}
