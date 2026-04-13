import "../globals.css";
import "../profile/profile.css";
import Page1Client from "./Page1Client";

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebPage",
      "@id": "https://astro.aheadterra.com/1#webpage",
      url: "https://astro.aheadterra.com/1",
      name: "Sun (Surya) — Confidence & Power | Solar Panel Installation (Lucknow)",
      description:
        "Sun (Surya) in astrology relates to confidence, authority, and vitality. Also available: solar panel installation service in Lucknow by Himanshu Tiwari.",
      inLanguage: "en-IN",
      isPartOf: { "@id": "https://astro.aheadterra.com/#website" },
      primaryImageOfPage: {
        "@type": "ImageObject",
        url: "https://aheadterra.com/images/Sun.jpeg",
      },
    },
    {
      "@type": "LocalBusiness",
      "@id": "https://astro.aheadterra.com/1#solar",
      name: "Solar Panel Installation — Himanshu Tiwari (Lucknow)",
      url: "https://astro.aheadterra.com/1",
      telephone: "+91 9336254564",
      areaServed: [
        { "@type": "City", name: "Lucknow" },
        { "@type": "State", name: "Uttar Pradesh" },
        { "@type": "Country", name: "India" },
      ],
      serviceType: ["Solar panel installation", "Rooftop solar"],
      provider: {
        "@type": "Person",
        name: "Himanshu Tiwari",
        telephone: "+91 9336254564",
      },
    },
    {
      "@type": "BreadcrumbList",
      "@id": "https://astro.aheadterra.com/1#breadcrumbs",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: "https://aheadterra.com/" },
        { "@type": "ListItem", position: 2, name: "Sun (Surya)", item: "https://astro.aheadterra.com/1" },
      ],
    },
    {
      "@type": "FAQPage",
      "@id": "https://astro.aheadterra.com/1#faq",
      mainEntity: [
        {
          "@type": "Question",
          name: "Do you provide solar panel installation in Lucknow?",
          acceptedAnswer: { "@type": "Answer", text: "Yes. Solar panel installation service is available in Lucknow, Uttar Pradesh, India." },
        },
        {
          "@type": "Question",
          name: "How can I request a solar quote?",
          acceptedAnswer: { "@type": "Answer", text: "Use the contact form on the page or WhatsApp +91 9336254564." },
        },
      ],
    },
  ],
};

export const metadata = {
  title: "Sun (Surya) — Confidence & Power | Solar Panel Installation (Lucknow, UP, India) — Himanshu Tiwari",
  description:
    "Learn Sun (Surya) meanings in astrology: confidence, leadership, authority, and vitality. Also available: solar panel installation service in Lucknow, Uttar Pradesh, India by Himanshu Tiwari. WhatsApp +91 9336254564.",
  alternates: {
    canonical: "https://astro.aheadterra.com/1",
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
  openGraph: {
    title: "Sun (Surya) — Astrology | Solar Panel Installation (Lucknow) — Himanshu Tiwari",
    description:
      "Sun (Surya) represents confidence, leadership and authority. Contact Himanshu Tiwari in Lucknow, Uttar Pradesh, India for solar panel installation. WhatsApp +91 9336254564.",
    url: "https://astro.aheadterra.com/1",
    siteName: "AheadTerra",
    locale: "en_IN",
    type: "website",
    images: [
      {
        url: "https://aheadterra.com/images/Sun.jpeg",
        width: 1200,
        height: 630,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Sun (Surya) — Astrology | Solar Panel Installation (Lucknow)",
    description:
      "Sun (Surya): confidence, leadership, authority. Solar panel installation in Lucknow, UP, India by Himanshu Tiwari. WhatsApp +91 9336254564.",
    images: ["https://aheadterra.com/images/Sun.jpeg"],
  },
  keywords: [
    "Sun",
    "Surya",
    "Vedic astrology",
    "leadership",
    "authority",
    "confidence",
    "solar panel installation",
    "solar panel installation Lucknow",
    "solar company Lucknow",
    "rooftop solar Lucknow",
    "solar rooftop installation",
    "PV system",
    "photovoltaic",
    "Lucknow",
    "Uttar Pradesh",
    "India",
    "Himanshu Tiwari",
  ],
};

export default function Page1() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <Page1Client />
    </>
  );
}
