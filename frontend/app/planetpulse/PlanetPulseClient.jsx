"use client"

import { useState, useEffect } from 'react'
import UniversalShareBar from '../components/UniversalShareBar.jsx'

function getFocusForYear(birthYear) {
  const now = new Date().getFullYear()
  const age = Math.max(0, now - birthYear)
  const index = age % 10
  const mapping = [
    { title: 'Career Visibility', action: 'Publish one case study or project update this month.' },
    { title: 'Relationship Boundaries', action: 'Schedule a 15-minute check-in with someone important.' },
    { title: 'Income Growth', action: 'List one new service or raise one price this quarter.' },
    { title: 'Learning & Skill-Building', action: 'Complete one short course or tutorial in 30 days.' },
    { title: 'Health & Routine', action: 'Start a 21-day small-habit streak (10 minutes/day).' },
    { title: 'Creative Output', action: 'Ship a tiny project: pick one idea and finish it this week.' },
    { title: 'Leadership & Visibility', action: 'Write one thoughtful post or thread this month.' },
    { title: 'Financial Planning', action: 'Set one clear saving goal and automate a transfer.' },
    { title: 'Home & Family', action: 'Plan one improvement or conversation this month.' },
    { title: 'Reflection & Next Steps', action: 'Journal one 20-minute review and set a single priority.' },
  ]
  const chosen = mapping[index] || mapping[0]
  return { title: chosen.title, action: chosen.action, age }
}

export default function PlanetPulseClient() {
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')
  const [activeRange, setActiveRange] = useState(null)

  const origin = (typeof window !== 'undefined' && window.location && window.location.origin) ? window.location.origin : 'https://aheadterra.com'
  const sharePageUrl = `${origin}/planetpulse`
  const shareImageUrl = `${origin}/images/focus1.png`
  const planetShareChoices = ['planetpulse-focus']
  const planetShareImages = {
    'planetpulse-focus': {
      label: 'Your 2026 Focus',
      title: 'Your 2026 Focus',
      description: 'One clear focus — no mysticism. Reveal your focus for 2026.',
      image: shareImageUrl,
      url: sharePageUrl,
      copy: result ? `${result.title} — ${result.action} ${sharePageUrl}` : `Discover your 2026 focus: ${sharePageUrl}`,
    },
  }

  useEffect(() => {
    const form = document.getElementById('pp-form')
    const yearSelect = document.getElementById('pp-year')
    const clearBtn = document.getElementById('pp-clear')
    const rangeBtns = Array.from(document.querySelectorAll('.pp-range-btn'))

    function handleSubmit(e) {
      if (e && e.preventDefault) e.preventDefault()
      setError('')
      const val = yearSelect ? yearSelect.value : ''
      const n = parseInt(val, 10)
      if (!n || n < 1900 || n > new Date().getFullYear()) {
        setError('Enter a valid birth year between 1900 and the current year.')
        return
      }

      const r = getFocusForYear(n)
      setResult(r)
      const endpoint = `/api/maturity/for-age?age=${r.age}`
      fetch(endpoint)
        .then((res) => res.json())
        .then((items) => {
          const maturities = Array.isArray(items) ? items : (items && Array.isArray(items.value) ? items.value : [])
          r.maturities = maturities
          setResult({ ...r })
        })
        .catch(() => {
          r.maturities = []
          setResult({ ...r })
        })
    }

    function handleClear() {
      if (yearSelect) yearSelect.value = ''
      setResult(null)
      setError('')
    }

    function handleRangeClick(e) {
      const btn = e.currentTarget
      const start = btn && btn.getAttribute && parseInt(btn.getAttribute('data-start'), 10)
      const end = btn && btn.getAttribute && parseInt(btn.getAttribute('data-end'), 10)
      if (!start || !end) return
      // open client-side active range UI
      setActiveRange({ start, end })
      // also set the select to the start for keyboard users
      if (yearSelect) {
        yearSelect.value = String(start)
        yearSelect.focus()
      }
    }

    if (form) form.addEventListener('submit', handleSubmit)
    if (clearBtn) clearBtn.addEventListener('click', handleClear)
    rangeBtns.forEach((b) => b.addEventListener('click', handleRangeClick))

    return () => {
      if (form) form.removeEventListener('submit', handleSubmit)
      if (clearBtn) clearBtn.removeEventListener('click', handleClear)
      rangeBtns.forEach((b) => b.removeEventListener('click', handleRangeClick))
    }
  }, [])

  return (
    <div id="pp-client-root" style={{ marginTop: 8 }}>
      <UniversalShareBar shareChoices={planetShareChoices} shareImages={planetShareImages} shareBaseUrl={sharePageUrl} />
      {activeRange && (
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', padding: '8px 4px', background: '#fff', border: '1px solid #e5e7eb', borderRadius: 8, marginTop: 8 }}>
          {Array.from({ length: activeRange.end - activeRange.start + 1 }, (_, i) => activeRange.start + i).map((y) => {
            const isSelected = typeof window !== 'undefined' && window.document && document.getElementById('pp-year') && document.getElementById('pp-year').value === String(y)
            const yearBtnStyle = {
              background: isSelected ? '#1f3f82' : '#fff',
              color: isSelected ? '#fff' : '#0b4ea6',
              border: '1px solid #e5e7eb',
              padding: '10px 20px',
              minWidth: 84,
              height: 48,
              borderRadius: 28,
              fontSize: 16,
              fontWeight: 700,
              cursor: 'pointer',
              boxShadow: isSelected ? '0 6px 14px rgba(31,63,130,0.18)' : 'none',
            }

            return (
              <button
                key={y}
                type="button"
                onClick={() => {
                  const sel = document.getElementById('pp-year')
                  if (sel) sel.value = String(y)
                  setActiveRange(null)
                }}
                className={isSelected ? 'profile-btn' : 'profile-btn profile-btn-outline'}
                style={yearBtnStyle}
              >
                {y}
              </button>
            )
          })}
          <button type="button" onClick={() => setActiveRange(null)} className="profile-btn profile-btn-outline" style={{ marginLeft: 'auto', background: '#fff', color: '#111827' }}>
            Close
          </button>
          <div style={{ width: '100%', textAlign: 'center', marginTop: 8 }}>
            <img src="/images/focus1.png" alt="focus small" style={{ width: 160, height: 'auto', borderRadius: 6 }} />
          </div>
        </div>
      )}
      {error && <div style={{ color: '#b91c1c' }}>{error}</div>}
      {result && (
        <article className="faq-item">
          <h2 style={{ margin: '0 0 8px 0' }}>{result.title}</h2>
          <p style={{ margin: '0 0 12px 0', color: '#374151' }}>Age: {result.age}</p>
          <p style={{ margin: '0 0 12px 0' }}>{result.action}</p>
          <div style={{ marginTop: 12 }}>
            <h3 style={{ margin: '0 0 8px 0' }}>Maturing Influences</h3>
            <p style={{ margin: '0 0 8px 0', color: '#374151' }}>Based on your age, the following planetary maturities may be relevant:</p>
            <ul style={{ margin: 0, paddingLeft: 18 }}>
              {(result.maturities && result.maturities.length > 0) ? (
                result.maturities.map((p) => (
                  <li key={p._id || p.name} style={{ marginBottom: 8 }}>
                    <strong>{p.name}:</strong> {p.note}
                  </li>
                ))
              ) : (
                <li>No planetary maturity ages match your current age range.</li>
              )}
            </ul>
          </div>
          <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
            <button className="profile-btn profile-btn-outline" onClick={() => navigator.clipboard && navigator.clipboard.writeText(result.action)} style={{ padding: '12px 18px' }}>
              Copy Action
            </button>
            <button className="profile-btn" onClick={() => alert('Try scheduling this action into your calendar for next week.')} style={{ padding: '12px 18px' }}>
              Schedule It
            </button>
            <a href="https://aheadterra.com/how-to-order" target="_blank" rel="noopener noreferrer" className="profile-btn profile-btn-outline" style={{ padding: '12px 18px', textDecoration: 'none' }}>
              Want to know more
            </a>
          </div>
        </article>
      )}
    </div>
  )
}
