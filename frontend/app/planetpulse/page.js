import dynamic from 'next/dynamic'

const PlanetPulseClient = dynamic(() => import('./PlanetPulseClient'), { ssr: false })

export const metadata = {
  title: 'PlanetPulse — Your Focus Area',
  description:
    'Select your birth year to reveal a single, practical focus and one next step you can act on this year.',
}

export default function PlanetPulsePage() {
  const now = new Date()
  const day = now.getUTCDate()
  const monthShort = now.toLocaleString('en-GB', { month: 'short', timeZone: 'UTC' })
  const yearTwo = String(now.getUTCFullYear()).slice(-2)
  const dateStr = `${day} ${monthShort} ${yearTwo} GMT`

  return (
    <main className="home-main" style={{ maxWidth: 960, margin: '24px auto' }}>
      <header style={{ marginBottom: 18 }}>
        <h1>Your Focus Area Right Now — {dateStr}</h1>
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
