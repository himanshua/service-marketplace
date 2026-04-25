const DEFAULT_ORIGIN = "https://aheadterra.com";
const CANONICAL_ORIGIN = (() => {
  const raw = process.env.NEXT_PUBLIC_CANONICAL_ORIGIN || process.env.NEXT_PUBLIC_SITE_URL || DEFAULT_ORIGIN;
  try {
    return new URL(raw).origin;
  } catch (_error) {
    return DEFAULT_ORIGIN;
  }
})();

export const metadata = {
  metadataBase: new URL(CANONICAL_ORIGIN),
  title: "Terra – Psychic & Jyotishvidya Readings",
  description: "Discover Terra and connect with the best online psychic.",
  alternates: {
    canonical: "/share",
  },
  openGraph: {
    title: "Terra – Psychic & Jyotishvidya Readings",
    description: "Discover Terra and connect with the best online psychic.",
    url: `${CANONICAL_ORIGIN}/share`,
    images: [
      {
        url: "/images/himanshu-tiwari-og.jpg",
        width: 1200,
        height: 630,
        alt: "Himanshu Tiwari – Terra Psychic Reading",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Terra – Psychic & Jyotishvidya Readings",
    description: "Discover Terra and connect with the best online psychic.",
    images: ["/images/himanshu-tiwari-og1.jpg"],
  },
};

export default function SharePage() {
  return (
    <main style={{ padding: "4rem 1.5rem", maxWidth: 720, margin: "0 auto" }}>
      <h1>Terra – Psychic & Jyotishvidya Readings</h1>
      <p>Get your unique reading from Himanshu Tiwari! Connect now.</p>
      <a href="/images/himanshu-tiwari-og1.jpg" target="_self" rel="noopener noreferrer">Terra Psychic Reading</a>
    </main>
  );
}