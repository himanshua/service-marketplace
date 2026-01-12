export const metadata = {
  title: 'Your 2026 Focus',
  description: 'One clear focus — no mysticism. Small, practical next step you can take right now.',
  openGraph: {
    title: 'Your 2026 Focus',
    description: 'Select your birth year to reveal a single, practical focus and one next step you can act on this year.',
    url: 'https://aheadterra.com/share/planetpulse',
    siteName: 'AheadTerra',
    images: [
      {
        url: 'https://aheadterra.com/images/focus1.png',
        width: 1200,
        height: 630,
        alt: 'Your 2026 Focus',
      },
    ],
    type: 'article',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Your 2026 Focus',
    description: 'One clear focus — no mysticism. Small, practical next step you can take right now.',
    images: ['https://aheadterra.com/images/focus1.png'],
  },
};

export default function SharePlanetPulse() {
  return (
    <main style={{ maxWidth: 900, margin: '24px auto', padding: 20 }}>
      <h1>Your 2026 Focus</h1>
      <p>One clear focus — no mysticism. Small, practical next step you can take right now.</p>
      <img src="/images/focus1.png" alt="Your 2026 Focus" style={{ maxWidth: '100%', borderRadius: 8 }} />
    </main>
  );
}
