import D1LagnaChartClient from "./D1LagnaChartClient";

export const metadata = {
  metadataBase: new URL("https://aheadterra.com"),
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
    languages: {
      "en-IN": "/d1-lagna-chart",
      en: "/d1-lagna-chart",
    },
  },
  category: "Astrology",
  authors: [{ name: "Himanshu Tiwari" }],
  creator: "Himanshu Tiwari",
  publisher: "AheadTerra",
  openGraph: {
    title: "D1 Lagna Chart Calculator (Vedic Astrology): Ascendant, Moon and House Meanings",
    description:
      "Understand your D1 chart using ascendant-first house mapping, Moon interpretation, and marriage-focused Vedic astrology guidance.",
    url: "https://aheadterra.com/d1-lagna-chart",
    type: "article",
    siteName: "AheadTerra",
    locale: "en_IN",
    images: [
      {
        url: "https://aheadterra.com/images/charts/d1-aries-lagna-sample-share.svg",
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
    images: ["https://aheadterra.com/images/charts/d1-aries-lagna-sample-share.svg"],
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
  about: ["D1 Lagna chart", "Vedic astrology", "Ascendant", "Moon house", "Marriage astrology"],
  keywords: "D1 Lagna chart, Vedic astrology D1, ascendant chart, Moon house meaning, marriage astrology",
};

const d1BreadcrumbSchema = {
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: [
    {
      "@type": "ListItem",
      position: 1,
      name: "Home",
      item: "https://aheadterra.com/",
    },
    {
      "@type": "ListItem",
      position: 2,
      name: "D1 Lagna Chart",
      item: "https://aheadterra.com/d1-lagna-chart",
    },
  ],
};

const d1FaqSchema = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: [
    {
      "@type": "Question",
      name: "What is a D1 Lagna chart?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "The D1 Lagna chart is the main Vedic birth chart used to assess temperament, life direction, and core house strength based on ascendant and planetary placement.",
      },
    },
    {
      "@type": "Question",
      name: "Why is the ascendant important in D1?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "The ascendant is the sign rising at birth and sets the house framework for interpretation, so timing and location accuracy are essential.",
      },
    },
    {
      "@type": "Question",
      name: "How should D1 be used for marriage reading?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "D1 offers foundational indications for relationships, but final judgment should combine D1 with D9, dasha periods, and current transits.",
      },
    },
  ],
};

export default function D1LagnaChartPage() {
  return (
    <main style={{ width: "100%", background: "linear-gradient(180deg, #f8fafc 0%, #eff6ff 100%)" }}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(d1ChartSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(d1BreadcrumbSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(d1FaqSchema) }} />
      <D1LagnaChartClient />
    </main>
  );
}
