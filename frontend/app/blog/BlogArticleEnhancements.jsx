"use client"

import { useEffect, useState } from 'react'
import styles from './blog.module.css'

export default function BlogArticleEnhancements({ title, canonicalUrl, whatsappContactNumber = '', whatsappContactEnabled = false }) {
  const [progress, setProgress] = useState(0)
  const [notice, setNotice] = useState('')

  useEffect(() => {
    const update = () => {
      const maximum = Math.max(1, document.documentElement.scrollHeight - window.innerHeight)
      setProgress(Math.min(100, Math.max(0, (window.scrollY / maximum) * 100)))
    }
    update()
    window.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    return () => {
      window.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
    }
  }, [])

  const copy = async () => {
    await navigator.clipboard.writeText(canonicalUrl).catch(() => null)
    setNotice('Article link copied.')
  }

  const nativeShare = async () => {
    if (!navigator.share) {
      await copy()
      return
    }
    await navigator.share({ title, url: canonicalUrl }).catch(() => {})
  }

  const encodedUrl = encodeURIComponent(canonicalUrl)
  const encodedText = encodeURIComponent(title)
  const shareLinks = [
    ['WhatsApp', `https://wa.me/?text=${encodeURIComponent(`${title}\n${canonicalUrl}`)}`],
    ['Facebook', `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`],
    ['LinkedIn', `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`],
    ['X', `https://twitter.com/intent/tweet?text=${encodedText}&url=${encodedUrl}`],
  ]
  const contactHref = whatsappContactEnabled && whatsappContactNumber
    ? `https://wa.me/${whatsappContactNumber.replace(/\D/g, '')}?text=${encodedText}`
    : ''

  return (
    <>
      <div className={styles.readingProgress} aria-hidden="true"><span style={{ width: `${progress}%` }} /></div>
      <div className={styles.articleActions} aria-label="Share this article">
        <button type="button" onClick={copy}>Copy link</button>
        <button type="button" onClick={nativeShare}>Share</button>
        {shareLinks.map(([label, href]) => (
          <a key={label} href={href} target="_blank" rel="noopener noreferrer">{label}</a>
        ))}
        {contactHref ? <a className={styles.whatsappContact} href={contactHref} target="_blank" rel="noopener noreferrer">Contact on WhatsApp</a> : null}
      </div>
      {notice ? <p className={styles.actionNotice} role="status">{notice}</p> : null}
    </>
  )
}
