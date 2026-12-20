"use client"

import { useEffect, useMemo, useState } from 'react'
import styles from './blog.module.css'

const INITIAL_FORM = { authorName: '', email: '', website: '', content: '', companyWebsite: '' }

function dateLabel(value) {
  if (!value) return ''
  return new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium' }).format(new Date(value))
}

export default function BlogCommentsClient({ postId, enabled }) {
  const [comments, setComments] = useState([])
  const [form, setForm] = useState(INITIAL_FORM)
  const [replyTo, setReplyTo] = useState(null)
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')
  const [sending, setSending] = useState(false)

  useEffect(() => {
    if (!enabled) return
    fetch(`/api/blog/comments?postId=${encodeURIComponent(postId)}`, { cache: 'no-store' })
      .then(async (response) => ({ response, payload: await response.json().catch(() => ({})) }))
      .then(({ response, payload }) => {
        if (response.ok && payload.ok) setComments(payload.docs || [])
      })
      .catch(() => {})
  }, [enabled, postId])

  const commentsByParent = useMemo(() => {
    const grouped = new Map()
    for (const comment of comments) {
      const parent = String(comment.parent || '')
      grouped.set(parent, [...(grouped.get(parent) || []), comment])
    }
    return grouped
  }, [comments])

  const submit = async (event) => {
    event.preventDefault()
    setError('')
    setStatus('')
    setSending(true)
    const response = await fetch('/api/blog/comments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...form, postId, parentId: replyTo?.id || '' }),
    }).catch(() => null)
    const payload = await response?.json?.().catch(() => ({}))
    setSending(false)
    if (!response?.ok || !payload?.ok) {
      const messages = {
        rate_limited: 'Too many comments were submitted recently. Please try again later.',
        duplicate_comment: 'This comment appears to have already been submitted.',
        comments_disabled: 'Comments are currently closed for this article.',
      }
      setError(messages[payload?.reason] || 'Unable to submit your comment. Please check the fields and try again.')
      return
    }
    setStatus(replyTo ? 'Your reply is awaiting moderation.' : 'Your comment is awaiting moderation.')
    setForm(INITIAL_FORM)
    setReplyTo(null)
  }

  const renderComment = (comment, nested = false) => (
    <li key={comment.id} className={nested ? styles.commentReply : ''}>
      <div className={styles.commentHead}>
        <strong>{comment.authorName}</strong>
        <time dateTime={comment.createdAt}>{dateLabel(comment.createdAt)}</time>
      </div>
      <p>{comment.content}</p>
      <button type="button" className={styles.replyButton} onClick={() => setReplyTo(comment)}>Reply</button>
      {commentsByParent.get(String(comment.id))?.length ? (
        <ul>{commentsByParent.get(String(comment.id)).map((reply) => renderComment(reply, true))}</ul>
      ) : null}
    </li>
  )

  if (!enabled) return null
  return (
    <section className={styles.comments} aria-labelledby="reader-comments-title">
      <div className={styles.commentsHeading}>
        <div>
          <p className={styles.eyebrow}>Reader discussion</p>
          <h2 id="reader-comments-title">Comments</h2>
        </div>
        <span>{comments.length} approved</span>
      </div>
      {commentsByParent.get('')?.length ? (
        <ul className={styles.commentList}>{commentsByParent.get('').map((comment) => renderComment(comment))}</ul>
      ) : <p className={styles.commentEmpty}>No approved comments yet. Start a thoughtful discussion.</p>}

      <form className={styles.commentForm} onSubmit={submit}>
        <h3>{replyTo ? `Reply to ${replyTo.authorName}` : 'Leave a comment'}</h3>
        {replyTo ? <button type="button" onClick={() => setReplyTo(null)}>Cancel reply</button> : null}
        <div className={styles.commentFields}>
          <label>Name<input name="authorName" autoComplete="name" minLength={2} maxLength={80} required value={form.authorName} onChange={(event) => setForm({ ...form, authorName: event.target.value })} /></label>
          <label>Email<input name="email" type="email" autoComplete="email" maxLength={200} required value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} /></label>
        </div>
        <label className={styles.commentHoneypot} aria-hidden="true">Company website<input name="companyWebsite" tabIndex={-1} autoComplete="off" value={form.companyWebsite} onChange={(event) => setForm({ ...form, companyWebsite: event.target.value })} /></label>
        <label>Website (optional)<input name="website" type="url" autoComplete="url" maxLength={300} value={form.website} onChange={(event) => setForm({ ...form, website: event.target.value })} /></label>
        <label>Comment<textarea name="content" minLength={2} maxLength={3000} rows={6} required value={form.content} onChange={(event) => setForm({ ...form, content: event.target.value })} /></label>
        <p className={styles.commentPrivacy}>Your email is used only for moderation and is never shown publicly. Comments require administrator approval.</p>
        <button type="submit" disabled={sending}>{sending ? 'Submitting…' : 'Submit for moderation'}</button>
        {status ? <p className={styles.commentStatus} role="status">{status}</p> : null}
        {error ? <p className={styles.commentError} role="alert">{error}</p> : null}
      </form>
    </section>
  )
}
