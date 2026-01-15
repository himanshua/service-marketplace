"use client"

import { useState, useRef, useEffect } from 'react'
import UniversalShareBar from '../components/UniversalShareBar.jsx'

function formatUST(date = new Date()) {
  const MON = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']
  const d = date.getUTCDate().toString().padStart(2,'0')
  const m = MON[date.getUTCMonth()] || ''
  const y = date.getUTCFullYear()
  const hh = String(date.getUTCHours()).padStart(2,'0')
  const mm = String(date.getUTCMinutes()).padStart(2,'0')
  const ss = String(date.getUTCSeconds()).padStart(2,'0')
  return `${d} ${m} ${y} ${hh}:${mm}:${ss} UST`
}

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

const PLANET_MATURITY = [
  { name: 'Jupiter', start: 15, end: 20, note: "May bring opportunities for education, family growth (marriage/children), or increases in wealth." },
  { name: 'Sun', start: 21, end: 22, note: "May bring career advancement and uncovering life path." },
  { name: 'Moon', start: 23, end: 24, note: "May bring a residential move or changes in home life." },
  { name: 'Venus', start: 25, end: 27, note: "May bring romantic relationships or marriage; can increase wealth depending on placement." },
  { name: 'Mars', start: 28, end: 31, note: "May bring opportunities for land acquisition or property purchase; younger siblings may see growth." },
  { name: 'Mercury', start: 32, end: 35, note: "May further learning, education, and expand friendship circles and networks." },
  { name: 'Saturn', start: 36, end: 39, note: "May bring career development, new career paths, security and stability." },
  { name: 'North Node (Rahu)', start: 42, end: 47, note: "May bring sudden events that cause forced change in life circumstances in the chart area affected." },
  { name: 'South Node (Ketu)', start: 48, end: 54, note: "May bring sudden events that cause forced change in life circumstances in the chart area affected." },
]

export default function PlanetPulseClient() {
  const [year, setYear] = useState('')
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')
  const [activeRange, setActiveRange] = useState(null)
  const selectRef = useRef(null)
  const [isNarrow, setIsNarrow] = useState(false)

  useEffect(() => {
    function update() {
      const w = (typeof window !== 'undefined' && window.innerWidth) ? window.innerWidth : 0
      setIsNarrow(w < 720)
    }
    // run on mount (keeps image hidden during initial paint)
    update()
    window.addEventListener('resize', update)
    return () => window.removeEventListener('resize', update)
  }, [])

  // Client-side DOM correction: some browsers initially render the hero image
  // on the right due to CSS/hydration timing. Instead of reloading, fix the DOM
  // ordering and flex sizes once on mount so the initial visible layout matches
  // the intended design (image left, content right).
  useEffect(() => {
    if (typeof window === 'undefined') return
    const t = setTimeout(() => {
      try {
        const imgCol = document.querySelector('.home-image-col')
        const textCol = imgCol ? imgCol.nextElementSibling : document.querySelector('.home-image-col + div')
        if (!imgCol || !textCol) return
        const imgRect = imgCol.getBoundingClientRect()
        const textRect = textCol.getBoundingClientRect()
        // If image is positioned to the right of the text, correct ordering
        if (imgRect.left > textRect.left) {
          imgCol.style.order = '0'
          textCol.style.order = '1'
          imgCol.style.flex = '0 0 420px'
          imgCol.style.minWidth = '320px'
          textCol.style.flex = '1 1 520px'
          // add a diagnostic class so we can observe corrections in devtools
          try { imgCol.classList.add('planetpulse-corrected') } catch (e) {}
        }
        // Ensure header and text content are visible and not obscured by image
        try {
          const header = document.querySelector('.home-main header') || document.querySelector('main header')
          if (header) {
            header.style.position = header.style.position || 'relative'
            header.style.zIndex = '2'
            header.style.display = header.style.display || 'block'
            header.style.visibility = 'visible'
          }
          // lower image z-index so header/text remain visible
          imgCol.style.zIndex = imgCol.style.zIndex || '0'
          textCol.style.zIndex = '1'
        } catch (e) {}
        // If text column appears collapsed (width 0), try forcing visibility
        try {
          const tcRect = textCol.getBoundingClientRect()
          if (tcRect.width === 0 || tcRect.height === 0) {
            textCol.style.minWidth = '280px'
            textCol.style.display = 'block'
            textCol.style.visibility = 'visible'
          }
        } catch (e) {}
      } catch (e) {
        // ignore errors — avoid crashing client UI
      }
    }, 120)
    return () => clearTimeout(t)
  }, [])
  // Build share URLs for this page — prefer client origin, fallback to aheadterra.com
  const origin = (typeof window !== 'undefined' && window.location && window.location.origin) ? window.location.origin : 'https://aheadterra.com'
  // Use the page URL so social share opens the actual page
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
    // Build API URL — prefer NEXT_PUBLIC_API_BASE if set (for deployed backend)
    const apiBase = process.env.NEXT_PUBLIC_API_BASE || ''
    const endpoint = `/api/maturity/for-age?age=${r.age}`
    const url = apiBase ? `${apiBase.replace(/\/$/, '')}${endpoint}` : endpoint

    fetch(url)
      .then((res) => res.json())
      .then((items) => {
        const maturities = Array.isArray(items)
          ? items
          : (items && Array.isArray(items.value) ? items.value : [])
        r.maturities = maturities
        setResult({ ...r })
      })
      .catch(() => {
        // fallback: no maturities
        r.maturities = []
        setResult({ ...r })
      })
  }

  function clear() {
    setYear('')
    setResult(null)
    setError('')
  }

  function chooseRange(start, end) {
    setActiveRange({ start, end })
    setYear('')
    // focus select to the start after render
    setTimeout(() => {
      if (selectRef.current) {
        selectRef.current.focus()
        const idx = start - 1925 + 1 // account for empty option
        if (selectRef.current.options && selectRef.current.options.length > idx) selectRef.current.selectedIndex = idx
      }
    }, 50)
  }
  return (
    <div className="home-container" style={{ flexDirection: 'column', padding: 0, width: '90%', maxWidth: '1200px', margin: '0 auto', border: 'none', boxShadow: 'none' }}>
      <section style={{ display: 'flex', flexWrap: isNarrow ? 'wrap' : 'nowrap', minHeight: 300, background: '#fff', width: '100%', maxWidth: '100%', alignItems: 'flex-start', gap: isNarrow ? 12 : 24, padding: isNarrow ? '8px 0' : '12px 0' }}>
        <div
          className="home-image-col"
          style={isNarrow ? { order: 0, flex: '0 0 100%', padding: 8, display: 'flex', flexDirection: 'column', gap: 8, justifyContent: 'flex-start', background: 'transparent', borderRight: 'none', minWidth: 0 } : { order: 0, flex: '0 0 60%', padding: 8, display: 'flex', flexDirection: 'column', gap: 12, justifyContent: 'flex-start', background: 'transparent', borderRight: 'none', minWidth: 360 }}
        >
          <figure style={{ margin: 0, width: '100%', display: 'flex', justifyContent: 'center' }}>
            <img
              src="/images/focus1.png"
              alt="Your 2026 Focus"
              className="home-hero-image"
              loading="eager"
              style={isNarrow ? { width: '100%', maxWidth: '100%', height: 'auto', objectFit: 'contain', borderRadius: 12 } : { width: '100%', maxWidth: 520, height: 'auto', objectFit: 'contain', borderRadius: 12 }}
            />
          </figure>
        </div>

        <div style={isNarrow ? { order: 1, flex: '1 1 100%', padding: '12px 8px', background: 'transparent' } : { order: 1, flex: '1 1 40%', padding: '20px 16px', background: 'transparent' }}>
          <h1 style={{ marginBottom: 8 }}>Your {formatUST(new Date())} — Horoscope just by your Year of birth</h1>
          <p style={{ marginBottom: 12, color: '#385072', lineHeight: 1.6 }}>Select your birth year to reveal a single area to focus on this year and one practical action to take.</p>
          <UniversalShareBar shareChoices={planetShareChoices} shareImages={planetShareImages} shareBaseUrl={sharePageUrl} />
          <main style={{ display: 'grid', gap: 16, paddingTop: 8 }}>
            <div style={{ position: 'relative', paddingTop: 12 }}>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                <span style={{ color: '#374151', fontWeight: 600 }}>Quick ranges:</span>
                <button type="button" onClick={() => chooseRange(1925, 1950)} className="profile-btn profile-btn-outline" style={{ background: '#fff', color: '#111827', border: '1px solid #e5e7eb' }}>
                  1925–1950
                </button>
                <button type="button" onClick={() => chooseRange(1951, 1980)} className="profile-btn profile-btn-outline" style={{ background: '#fff', color: '#111827', border: '1px solid #e5e7eb' }}>
                  1951–1980
                </button>
                <button type="button" onClick={() => chooseRange(1981, 2000)} className="profile-btn profile-btn-outline" style={{ background: '#fff', color: '#111827', border: '1px solid #e5e7eb' }}>
                  1981–2000
                </button>
                <button type="button" onClick={() => chooseRange(2001, 2026)} className="profile-btn profile-btn-outline" style={{ background: '#fff', color: '#111827', border: '1px solid #e5e7eb' }}>
                  2001–2026
                </button>
              </div>

              {activeRange && (
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', padding: '8px 4px', background: '#fff', border: '1px solid #e5e7eb', borderRadius: 8 }}>
                  {Array.from({ length: activeRange.end - activeRange.start + 1 }, (_, i) => activeRange.start + i).map((y) => (
                    <button
                      key={y}
                      type="button"
                      onClick={() => { setYear(String(y)); setActiveRange(null); }}
                      className={year === String(y) ? 'profile-btn' : 'profile-btn profile-btn-outline'}
                      style={{ background: year === String(y) ? undefined : '#fff', color: '#111827', border: '1px solid #e5e7eb' }}
                    >
                      {y}
                    </button>
                  ))}
                  <button type="button" onClick={() => setActiveRange(null)} className="profile-btn profile-btn-outline" style={{ marginLeft: 'auto', background: '#fff', color: '#111827' }}>
                    Close
                  </button>
                </div>
              )}

              <form onSubmit={handleSubmit} className="" style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                <label style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <span style={{ color: '#374151' }}>Birth year</span>
                  <select
                    ref={selectRef}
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
                  <div style={{ display: 'flex', gap: 8 }}>
                    <a href="#" onClick={(e)=>{e.preventDefault(); navigator.clipboard && navigator.clipboard.writeText(result.action)}}
                       className="profile-btn profile-btn-outline" style={{ textDecoration: 'none', color: '#111827', border: '1px solid #e5e7eb', padding: '8px 10px' }}>
                      Copy Action
                    </a>
                    <a href="#" onClick={(e)=>{e.preventDefault(); alert('Try scheduling this action into your calendar for next week.') }}
                       className="profile-btn" style={{ textDecoration: 'none' }}>
                      Schedule It
                    </a>
                    <a href="https://aheadterra.com/how-to-order" target="_blank" rel="noopener noreferrer"
                       className="profile-btn profile-btn-outline" style={{ textDecoration: 'none', color: '#111827', border: '1px solid #e5e7eb', padding: '8px 10px' }}>
                      Want to know more
                    </a>
                  </div>
                </article>
              )}

              <footer style={{ color: '#6b7280', fontSize: 13 }}>
                One clear focus — no mysticism. Small, practical next step you can take right now.
              </footer>
            </div>
          </main>
        </div>
      </section>
    </div>
  )
}
