import PlanetPulseClient from './PlanetPulseClient'
import { HomeRow } from '../components/HomeRow'

const SITE_BASE = 'https://astro.aheadterra.com'

export const metadata = {
  metadataBase: new URL(SITE_BASE),
  title: 'Your 2026 Focus',
  description: 'Select your birth year to reveal a single, practical focus and one next step you can act on this year.',
  keywords: [
    '2026 astrology focus',
    'birth year focus tool',
    'planet pulse aheadterra',
    'yearly guidance by birth year',
    'practical astrology action step',
  ],
  openGraph: {
    title: 'Your 2026 Focus',
    description: 'Select your birth year to reveal a single, practical focus and one next step you can act on this year.',
    url: `${SITE_BASE}/planetpulse`,
    images: [
      {
        url: `${SITE_BASE}/images/focus1.png`,
        width: 1200,
        height: 630,
        alt: 'Your 2026 Focus',
      },
    ],
    type: 'article',
  },
}

export default function PlanetPulsePage() {
  const now = new Date()
  const day = now.getUTCDate()
  const monthShort = now.toLocaleString('en-GB', { month: 'short', timeZone: 'UTC' })
  const yearTwo = String(now.getUTCFullYear()).slice(-2)
  const dateStr = `${day} ${monthShort} ${yearTwo} UTC`

  return (
    <main className="profile-main home-main">
      <div className="home-container" style={{ flexDirection: 'column', padding: 0 }}>
        <HomeRow
          id="planetpulse-main"
          imgSrc="/images/focus1.png"
          imgAlt="Your 2026 focus"
          leftColWidth={320}
          imgStyle={{ objectFit: 'contain', background: '#fff' }}
        >
          <header style={{ marginBottom: 18 }}>
            <h1>Your 2026 Focus Areas for Today — {dateStr}</h1>
            <p style={{ marginTop: 8, color: '#374151' }}>
              Select your birth year to reveal a single area to focus on this year and one practical action to take.
            </p>
          </header>

          <section style={{ width: '100%' }}>
            <div id="pp-controls" style={{ marginBottom: 12 }}>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                <span style={{ color: '#374151', fontWeight: 600 }}>Quick ranges:</span>
                <button type="button" data-start="1925" data-end="1950" className="profile-btn profile-btn-outline pp-range-btn" style={{ background: '#fff', color: '#111827', border: '1px solid #e5e7eb' }}>1925–1950</button>
                <button type="button" data-start="1951" data-end="1980" className="profile-btn profile-btn-outline pp-range-btn" style={{ background: '#fff', color: '#111827', border: '1px solid #e5e7eb' }}>1951–1980</button>
                <button type="button" data-start="1981" data-end="2000" className="profile-btn profile-btn-outline pp-range-btn" style={{ background: '#fff', color: '#111827', border: '1px solid #e5e7eb' }}>1981–2000</button>
                <button type="button" data-start="2001" data-end="2026" className="profile-btn profile-btn-outline pp-range-btn" style={{ background: '#fff', color: '#111827', border: '1px solid #e5e7eb' }}>2001–2026</button>
              </div>

              <form id="pp-form" style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', marginTop: 12 }}>
                <label style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <span style={{ color: '#374151' }}>Birth year</span>
                  <select id="pp-year" aria-label="birth-year" name="birthYear" style={{ padding: '8px 10px', borderRadius: 6, border: '1px solid #e5e7eb', width: 160 }}>
                    <option value="">Select year</option>
                    {Array.from({ length: 2026 - 1925 + 1 }, (_, i) => 1925 + i).map((y) => (
                      <option key={y} value={String(y)}>{y}</option>
                    ))}
                  </select>
                </label>
                <button id="pp-reveal" type="submit" className="profile-btn">Reveal</button>
                <button id="pp-clear" type="button" className="profile-btn profile-btn-outline" style={{ background: '#fff', color: '#111827', border: '1px solid #e5e7eb' }}>Clear</button>
              </form>

              <div id="pp-form-message" style={{ color: '#6b7280', fontSize: 13, marginTop: 8 }}>One clear focus — no mysticism. Small, practical next step you can take right now.</div>
            </div>

            <PlanetPulseClient />
          </section>
        </HomeRow>
      </div>
    </main>
  )
}
