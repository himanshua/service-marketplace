const SITE_BASE = process.env.NEXT_PUBLIC_SITE_URL || 'https://aheadterra.com';

export const metadata = {
  metadataBase: new URL(SITE_BASE),
  title: 'Your 2026 Focus',
  description: 'One clear focus — no mysticism. Small, practical next step you can take right now.',
  keywords: [
    'your 2026 focus',
    'planetpulse share page',
    'birth year focus insight',
    'practical yearly focus guidance',
    'aheadterra focus tool',
  ],
  alternates: { canonical: `${SITE_BASE}/share/planetpulse` },
  openGraph: {
    title: 'Your 2026 Focus',
    description: 'Select your birth year to reveal a single, practical focus and one next step you can act on this year.',
    url: `${SITE_BASE}/share/planetpulse`,
    siteName: 'AheadTerra',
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
  twitter: {
    card: 'summary_large_image',
    title: 'Your 2026 Focus',
    description: 'One clear focus — no mysticism. Small, practical next step you can take right now.',
    images: [`${SITE_BASE}/images/focus1.png`],
  },
};

export default function SharePlanetPulse() {
  const targetUrl = `${SITE_BASE}/planetpulse`;
  const redirectScript = `window.location.replace(${JSON.stringify(targetUrl)});`;

  return (
    <main style={{ maxWidth: 900, margin: '24px auto', padding: 20 }}>
      <script dangerouslySetInnerHTML={{ __html: redirectScript }} />
      <h1>Your 2026 Focus</h1>
      <p>One clear focus — no mysticism. Small, practical next step you can take right now.</p>
      <div style={{ marginTop: 12, textAlign: 'center' }}>
        <img src="/images/focus1.png" alt="focus small" style={{ width: 160, height: 'auto', borderRadius: 6 }} />
      </div>
      <p style={{ marginTop: 18 }}>
        <a href={targetUrl} style={{ color: '#fff', background: '#6b46c1', padding: '10px 14px', borderRadius: 8, textDecoration: 'none', fontWeight: 700 }}>View the interactive page</a>
      </p>
      
    </main>
  );
}
