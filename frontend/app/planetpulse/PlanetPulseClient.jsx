"use client"

import { useState } from 'react'

function getFocusForYear(birthYear) {
  const now = new Date().getFullYear()
  const age = Math.max(0, now - birthYear)
  const index = age % 10

  const mapping = [
    {
      title: 'Career Visibility',
      action: 'Publish one case study or project update this month.',
    },
    { title: 'Relationship Boundaries', action: 'Schedule a 15-minute check-in with someone important.' },
    { title: 'Income Growth', action: 'List one new service or raise one price this quarter.' },
    { title: 'Learning & Skill-Building', action: 'Complete one short course or tutorial in 30 days.' },
    { title: 'Health & Routine', action: 'Start a 21-day small-habit streak (10 minutes/day).'},
    { title: 'Creative Output', action: 'Ship a tiny project: pick one idea and finish it this week.' },
    { title: 'Leadership & Visibility', action: 'Write one thoughtful post or thread this month.' },
    { title: 'Financial Planning', action: 'Set one clear saving goal and automate a transfer.' },
    { title: 'Home & Family', action: 'Plan one improvement or conversation this month.' },
    { title: 'Reflection & Next Steps', action: 'Journal one 20-minute review and set a single priority.' },
  ]

  return { age, ...mapping[index] }
}

export default function PlanetPulseClient() {
  const [year, setYear] = useState('')
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')

  function handleSubmit(e) {
    e.preventDefault()
    setError('')
    const n = parseInt(year, 10)
    if (!n || n < 1900 || n > new Date().getFullYear()) {
      setError('Enter a valid birth year between 1900 and the current year.')
      return
    }

    const r = getFocusForYear(n)
    setResult(r)
  }

  function clear() {
    setYear('')
    setResult(null)
    setError('')
  }

  return (
    <div className="" style={{ display: 'grid', gap: 16 }}>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
        <span style={{ color: '#374151', fontWeight: 600 }}>Quick ranges:</span>
        <button type="button" onClick={() => setYear('1938')} className="profile-btn profile-btn-outline" style={{ background: '#fff', color: '#111827', border: '1px solid #e5e7eb' }}>
          1925–1950
        </button>
        <button type="button" onClick={() => setYear('1965')} className="profile-btn profile-btn-outline" style={{ background: '#fff', color: '#111827', border: '1px solid #e5e7eb' }}>
          1951–1980
        </button>
        <button type="button" onClick={() => setYear('1990')} className="profile-btn profile-btn-outline" style={{ background: '#fff', color: '#111827', border: '1px solid #e5e7eb' }}>
          1981–2000
        </button>
        <button type="button" onClick={() => setYear('2014')} className="profile-btn profile-btn-outline" style={{ background: '#fff', color: '#111827', border: '1px solid #e5e7eb' }}>
          2001–2026
        </button>
      </div>

      <form onSubmit={handleSubmit} className="" style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
        <label style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <span style={{ color: '#374151' }}>Birth year</span>
          <select
            aria-label="birth-year"
            value={year}
            onChange={(e) => setYear(e.target.value)}
            style={{ padding: '8px 10px', borderRadius: 6, border: '1px solid #e5e7eb', width: 160 }}
          >
            <option value="">Select year</option>
            {Array.from({ length: 2026 - 1925 + 1 }, (_, i) => 1925 + i).map((y) => (
              <option key={y} value={String(y)}>
                {y}
              </option>
            ))}
          </select>
        </label>
        <button type="submit" className="profile-btn">
          Reveal
        </button>
        <button type="button" onClick={clear} className="profile-btn profile-btn-outline" style={{ background: '#fff', color: '#111827', border: '1px solid #e5e7eb' }}>
          Clear
        </button>
      </form>

      {error && <div style={{ color: '#b91c1c' }}>{error}</div>}

      {result && (
        <article className="faq-item">
          <h2 style={{ margin: '0 0 8px 0' }}>{result.title}</h2>
          <p style={{ margin: '0 0 12px 0', color: '#374151' }}>Age: {result.age}</p>
          <p style={{ margin: '0 0 12px 0' }}>{result.action}</p>
          <div style={{ display: 'flex', gap: 8 }}>
            <a href="#" onClick={(e)=>{e.preventDefault(); navigator.clipboard && navigator.clipboard.writeText(result.action)}}
               className="profile-btn profile-btn-outline" style={{ textDecoration: 'none', color: '#111827', border: '1px solid #e5e7eb', padding: '8px 10px' }}>
              Copy Action
            </a>
            <a href="#" onClick={(e)=>{e.preventDefault(); alert('Try scheduling this action into your calendar for next week.') }}
               className="profile-btn" style={{ textDecoration: 'none' }}>
              Schedule It
            </a>
          </div>
        </article>
      )}

      <footer style={{ color: '#6b7280', fontSize: 13 }}>
        One clear focus — no mysticism. Small, practical next step you can take right now.
      </footer>
    </div>
  )
}
