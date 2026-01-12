import dynamic from 'next/dynamic'

const PlanetPulseClient = dynamic(() => import('./PlanetPulseClient'), { ssr: false })

export const metadata = {
  title: 'PlanetPulse — Your Focus Area',
  description:
    'Select your birth year to reveal a single, practical focus and one next step you can act on this year.',
}

export default function PlanetPulsePage() {
  return (
    <main style={{ minHeight: '80vh', padding: '24px', maxWidth: 960, margin: '0 auto' }}>
      <header style={{ marginBottom: 18 }}>
        <h1 style={{ fontSize: '2rem', margin: 0 }}>Your Focus Area Right Now</h1>
        <p style={{ marginTop: 8, color: '#374151' }}>
          Select your birth year to reveal a single area to focus on this year and one practical action to take.
        </p>
      </header>

      <section>
        <PlanetPulseClient />
      </section>
    </main>
  )
}
