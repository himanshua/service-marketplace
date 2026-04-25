const ASTRO_URL = "https://astro.aheadterra.com";

export const metadata = {
  metadataBase: new URL(ASTRO_URL),
  title: "Tenth House (Dasham Bhava) — Career & Karma | Web Development Company (Lucknow, UP, India) — Himanshu Tiwari",
  description:
    "Tenth House (Dasham Bhava / दशम भाव) relates to karma, career, status, and public reputation. Read a practical 10th house guide and contact Himanshu Tiwari (Lucknow, Uttar Pradesh, India) for web development services: Next.js/React, Node.js/Express, MongoDB. WhatsApp +91 9336254564.",
  alternates: {
    canonical: "/20",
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
    title: "Tenth House (Dasham Bhava) — Career & Karma | Web Development (Lucknow) — Himanshu Tiwari",
    description:
      "Dasham Bhava (10th house) is linked to career, achievements, authority, and public image. Also available: web development services in Lucknow, Uttar Pradesh, India by Himanshu Tiwari. WhatsApp +91 9336254564.",
    url: "https://astro.aheadterra.com/20",
    siteName: "AheadTerra",
    locale: "en_IN",
    type: "website",
    images: [
      {
        url: "/images/career.jpg",
        width: 1200,
        height: 630,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Tenth House (Dasham Bhava) — Career & Karma | Web Development (Lucknow)",
    description:
      "Dasham Bhava (10th house) relates to karma and career. Read the 10th house guide and contact Himanshu Tiwari (Lucknow, UP, India) for web development services. WhatsApp +91 9336254564.",
    images: ["/images/webdeveloper1.jpeg"],
  },
  keywords: [
    "Tenth House",
    "10th House",
    "Dasham Bhava",
    "दशम भाव",
    "Karma Bhava",
    "career astrology",
    "profession astrology",
    "public image",
    "status and authority",
    "web development",
    "web development Lucknow",
    "website developer Lucknow",
    "web development company Lucknow",
    "software company Lucknow",
    "Next.js developer",
    "Next.js developer Lucknow",
    "React developer",
    "React developer Lucknow",
    "Node.js developer",
    "Node.js developer Lucknow",
    "Express backend",
    "MongoDB",
    "MERN developer",
    "full stack developer Lucknow",
    "Himanshu Tiwari",
    "Lucknow",
    "Uttar Pradesh",
    "India",
  ],
};

import Page20Client from "./Page20Client";
import BhavaQuickLinks from "../components/BhavaQuickLinks";

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebPage",
      "@id": "https://astro.aheadterra.com/20#webpage",
      url: "https://astro.aheadterra.com/20",
      name: "Tenth House (Dasham Bhava) — Career & Karma | Web Development (Lucknow)",
      description:
        "Tenth House (Dasham Bhava) relates to career and public reputation. Also available: web development services in Lucknow by Himanshu Tiwari.",
      inLanguage: "en-IN",
      isPartOf: { "@id": "https://astro.aheadterra.com/#website" },
      primaryImageOfPage: {
        "@type": "ImageObject",
        url: "/images/layout.png",
      },
    },
    {
      "@type": "ProfessionalService",
      "@id": "https://astro.aheadterra.com/20#webdev",
      name: "Web Development Services — Himanshu Tiwari (Lucknow)",
      url: "https://astro.aheadterra.com/20",
      telephone: "+91 9336254564",
      areaServed: [
        { "@type": "City", name: "Lucknow" },
        { "@type": "State", name: "Uttar Pradesh" },
        { "@type": "Country", name: "India" },
      ],
      serviceType: ["Web development", "Next.js / React", "Node.js / Express", "MongoDB"],
      provider: {
        "@type": "Person",
        name: "Himanshu Tiwari",
        telephone: "+91 9336254564",
      },
    },
    {
      "@type": "BreadcrumbList",
      "@id": "https://astro.aheadterra.com/20#breadcrumbs",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: "https://aheadterra.com/" },
        { "@type": "ListItem", position: 2, name: "Tenth House (Dasham Bhava)", item: "https://astro.aheadterra.com/20" },
      ],
    },
    {
      "@type": "FAQPage",
      "@id": "https://astro.aheadterra.com/20#faq",
      mainEntity: [
        {
          "@type": "Question",
          name: "Do you build websites in Next.js/React?",
          acceptedAnswer: { "@type": "Answer", text: "Yes. Next.js/React development is available, along with backend APIs and database integration." },
        },
        {
          "@type": "Question",
          name: "Where are you based?",
          acceptedAnswer: { "@type": "Answer", text: "Lucknow, Uttar Pradesh, India." },
        },
        {
          "@type": "Question",
          name: "How can I contact you for a web development quote?",
          acceptedAnswer: { "@type": "Answer", text: "Use the contact form on the page or WhatsApp +91 9336254564." },
        },
      ],
    },
  ],
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <BhavaQuickLinks currentPath="/20" />
      <Page20Client />
    </>
  );
}
