import D1LagnaChartClient from "./D1LagnaChartClient";

export const metadata = {
  title: "D1 Lagna Chart Calculator (Vedic Astrology): Ascendant, Moon and House Meanings",
  description:
    "Generate your D1 Lagna chart and learn ascendant, Moon house, sign placement, and marriage indicators in Vedic astrology with practical sample interpretations.",
  keywords: [
    "D1 Lagna chart",
    "D1 chart calculator",
    "Lagna calculator",
    "D1 birth chart calculator",
    "Vedic astrology D1",
    "Lagna chart meaning",
    "ascendant chart",
    "Moon house meaning",
    "marriage astrology",
    "birth chart Vedic",
  ],
  alternates: {
    canonical: "/d1-lagna-chart",
  },
  openGraph: {
    title: "D1 Lagna Chart Calculator (Vedic Astrology): Ascendant, Moon and House Meanings",
    description:
      "Understand your D1 chart using ascendant-first house mapping, Moon interpretation, and marriage-focused Vedic astrology guidance.",
    url: "/d1-lagna-chart",
    type: "article",
    siteName: "AheadTerra",
    locale: "en_IN",
    images: [
      {
        url: "/images/charts/d1-aries-lagna-sample-share.svg",
        width: 1200,
        height: 630,
        alt: "D1 Lagna chart and Vedic astrology guidance",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "D1 Lagna Chart Calculator (Vedic Astrology)",
    description:
      "Generate and read your D1 Lagna chart for ascendant, Moon house, sign placement, and marriage context in Vedic astrology.",
    images: ["/images/charts/d1-aries-lagna-sample-share.svg"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
};

const d1ChartSchema = {
  "@context": "https://schema.org",
  "@type": "Article",
  headline: "D1 Lagna Chart Calculator (Vedic Astrology): Ascendant, Moon and House Meanings",
  description:
    "D1 Lagna chart guide and calculator for ascendant, Moon placement, house interpretation, and marriage context in Vedic astrology.",
  inLanguage: "en",
  mainEntityOfPage: {
    "@type": "WebPage",
    "@id": "https://aheadterra.com/d1-lagna-chart",
  },
  author: {
    "@type": "Person",
    name: "Himanshu Tiwari",
  },
  publisher: {
    "@type": "Organization",
    name: "AheadTerra",
    logo: {
      "@type": "ImageObject",
      url: "https://aheadterra.com/favicon.png",
    },
  },
  image: ["https://aheadterra.com/images/charts/d1-aries-lagna-sample-share.svg"],
};

export default function D1LagnaChartPage() {
  return (
    <main style={{ width: "100%", background: "linear-gradient(180deg, #f8fafc 0%, #eff6ff 100%)" }}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(d1ChartSchema) }} />
      <D1LagnaChartClient />
    </main>
  );
}
