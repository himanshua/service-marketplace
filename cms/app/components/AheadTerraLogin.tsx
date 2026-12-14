'use client'

import { FormEvent, useEffect, useState } from 'react'

export default function AheadTerraLogin() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [checking, setChecking] = useState(true)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    let active = true

    fetch('/api/cms-auth/me', { credentials: 'same-origin', cache: 'no-store' })
      .then(async (response) => {
        const data = await response.json().catch(() => ({}))
        if (active && response.ok && data?.canAccessAdmin) {
          window.location.replace('/admin')
        }
      })
      .finally(() => {
        if (active) setChecking(false)
      })

    return () => {
      active = false
    }
  }, [])

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setSubmitting(true)

    try {
      const loginResponse = await fetch('/api/cms-auth/login', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      })

      const loginData = await loginResponse.json().catch(() => ({}))
      if (!loginResponse.ok) {
        setError(loginData?.message || 'Unable to log in.')
        return
      }

      const sessionResponse = await fetch('/api/cms-auth/me', {
        credentials: 'same-origin',
        cache: 'no-store',
      })
      const sessionData = await sessionResponse.json().catch(() => ({}))

      if (!sessionResponse.ok || !sessionData?.canAccessAdmin) {
        await fetch('/api/cms-auth/logout', {
          method: 'POST',
          credentials: 'same-origin',
        })
        setError('Your account is not allowed to access the CMS.')
        return
      }

      window.location.replace('/admin')
    } catch (_error) {
      setError('The authentication service is unavailable.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main style={{ width: '100%', maxWidth: 420, margin: '48px auto', padding: '0 20px' }}>
      <section style={{
        background: '#ffffff',
        border: '1px solid #e5e7eb',
        borderRadius: 18,
        boxShadow: '0 18px 45px rgba(15, 23, 42, 0.12)',
        padding: 32,
      }}>
        <div style={{ marginBottom: 24, textAlign: 'center' }}>
          <div style={{ color: '#164e63', fontSize: 24, fontWeight: 800, letterSpacing: '-0.03em' }}>
            AheadTerra <span style={{ color: '#d97706' }}>CMS</span>
          </div>
          <p style={{ color: '#64748b', margin: '8px 0 0', fontSize: 14 }}>
            Sign in with your AheadTerra account
          </p>
        </div>

        {error ? (
          <div role="alert" style={{
            background: '#fff7ed',
            border: '1px solid #fed7aa',
            borderRadius: 10,
            color: '#9a3412',
            fontSize: 14,
            marginBottom: 16,
            padding: '10px 12px',
          }}>
            {error}
          </div>
        ) : null}

        <form onSubmit={submit}>
          <label style={{ display: 'grid', gap: 7, marginBottom: 16, color: '#334155', fontSize: 14, fontWeight: 700 }}>
            Email address
            <input
              type="email"
              name="email"
              autoComplete="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              style={{
                border: '1px solid #cbd5e1',
                borderRadius: 10,
                fontSize: 16,
                padding: '12px 14px',
                outline: 'none',
              }}
            />
          </label>

          <label style={{ display: 'grid', gap: 7, marginBottom: 20, color: '#334155', fontSize: 14, fontWeight: 700 }}>
            Password
            <input
              type="password"
              name="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              style={{
                border: '1px solid #cbd5e1',
                borderRadius: 10,
                fontSize: 16,
                padding: '12px 14px',
                outline: 'none',
              }}
            />
          </label>

          <button
            type="submit"
            disabled={checking || submitting}
            style={{
              width: '100%',
              border: 0,
              borderRadius: 10,
              background: '#0f766e',
              color: '#ffffff',
              cursor: checking || submitting ? 'not-allowed' : 'pointer',
              fontSize: 15,
              fontWeight: 800,
              opacity: checking || submitting ? 0.65 : 1,
              padding: '13px 16px',
            }}
          >
            {submitting ? 'Signing in…' : 'Sign in'}
          </button>
        </form>
      </section>
    </main>
  )
}
