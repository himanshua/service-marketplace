import "../globals.css";
import "../profile/profile.css";
import Page15Client from "./Page15Client";
import BhavaQuickLinks from "../components/BhavaQuickLinks";

const ASTRO_URL = "https://astro.aheadterra.com";
const PAGE_URL = `${ASTRO_URL}/15-6th-house-ari-bhava-vedic-astrology`;
const ARI_OG = "/images/ari.png";
const PAGE_TITLE = "Ari Bhava Meaning (6th House) in Vedic Astrology";
const PAGE_DESCRIPTION = "Enemies, health, service, debts, daily work, litigation, and overcoming obstacles.";

export const metadata = {
  metadataBase: new URL(ASTRO_URL),
  title: PAGE_TITLE,
  description: PAGE_DESCRIPTION,
  keywords: [
    "ari bhava meaning",
    "6th house vedic astrology",
    "sixth house enemies debt disease",
    "ripu bhava significance",
    "6th house remedies",
    "6th house career service",
  ],
  alternates: {
    canonical: PAGE_URL,
  },
  openGraph: {
    title: PAGE_TITLE,
    description: PAGE_DESCRIPTION,
    url: PAGE_URL,
    images: [
      {
        url: ARI_OG,
        width: 1200,
        height: 630,
        alt: "6th House – Ari Bhava",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: PAGE_TITLE,
    description: PAGE_DESCRIPTION,
    images: ["/images/ari1.png"],
    creator: "@aheadterra",
  },
  robots: {
    index: true,
    follow: true,
  },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebPage",
      "@id": `${PAGE_URL}#webpage`,
      url: PAGE_URL,
      name: PAGE_TITLE,
      description: PAGE_DESCRIPTION,
      inLanguage: "en-IN",
      primaryImageOfPage: { "@type": "ImageObject", url: `${ASTRO_URL}${ARI_OG}` },
    },
    {
      "@type": "Article",
      "@id": `${PAGE_URL}#article`,
      mainEntityOfPage: PAGE_URL,
      headline: PAGE_TITLE,
      description: PAGE_DESCRIPTION,
      image: [`${ASTRO_URL}${ARI_OG}`],
      author: { "@type": "Person", name: "Himanshu Tiwari" },
      publisher: { "@type": "Organization", name: "AheadTerra" },
    },
    {
      "@type": "BreadcrumbList",
      "@id": `${PAGE_URL}#breadcrumbs`,
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: "https://aheadterra.com/" },
        { "@type": "ListItem", position: 2, name: "Sixth House (Ari Bhava)", item: PAGE_URL },
      ],
    },
  ],
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <BhavaQuickLinks currentPath="/15-6th-house-ari-bhava-vedic-astrology" />
      <Page15Client />
    </>
  );
}