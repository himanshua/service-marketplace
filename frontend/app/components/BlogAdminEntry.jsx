"use client"

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { getBrowserAheadTerraJwt } from '../../lib/cmsEndpoints'

export default function BlogAdminEntry() {
  const [isAdmin, setIsAdmin] = useState(false)
  useEffect(() => {
    const token = getBrowserAheadTerraJwt()
    if (!token) return
    fetch('/api/website-content/session', { headers: { Authorization: `Bearer ${token}` }, cache: 'no-store' })
      .then((response) => response.json().catch(() => ({})).then((payload) => ({ response, payload })))
      .then(({ response, payload }) => {
        if (response.ok && payload?.role === 'useradmin') setIsAdmin(true)
      })
      .catch(() => null)
  }, [])
  return isAdmin ? (
    <div style={{ maxWidth: 1240, margin: '0 auto', padding: '0 16px 16px', display: 'flex', justifyContent: 'flex-end' }}>
      <Link href="/admin/blog" style={{ display: 'inline-flex', border: '1px solid #0f766e', borderRadius: 8, padding: '8px 12px', color: '#0f766e', background: '#f0fdfa', fontWeight: 800, textDecoration: 'none' }}>Manage Blog</Link>
    </div>
  ) : null
}
