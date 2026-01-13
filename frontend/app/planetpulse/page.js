import PlanetPulseClient from './PlanetPulseClient'

const SITE_BASE = process.env.NEXT_PUBLIC_SITE_URL || 'https://aheadterra.com'

export const metadata = {
  metadataBase: new URL(SITE_BASE),
  title: 'Your 2026 Focus',
  description: 'Select your birth year to reveal a single, practical focus and one next step you can act on this year.',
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
    <main className="home-main" style={{ maxWidth: 960, margin: '24px auto' }}>
      <header style={{ marginBottom: 18 }}>
        <h1>Your 2026 Focus Areas for Today — {dateStr}</h1>
        <p style={{ marginTop: 8, color: '#374151' }}>
          Select your birth year to reveal a single area to focus on this year and one practical action to take.
        </p>
      </header>

      <section className="home-content-col">
        <PlanetPulseClient />
      </section>
    </main>
  )
}
