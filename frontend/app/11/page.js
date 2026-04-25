import "../globals.css";
import "../profile/profile.css";
import Page11Client from "./Page11Client";
import BhavaQuickLinks from "../components/BhavaQuickLinks";

const ASTRO_URL = "https://astro.aheadterra.com";
const RAGHU_OG = "/images/Raghuvansh.jpg";
const PAGE_URL = `${ASTRO_URL}/11`;
const PAGE_TITLE = "2nd House – Dhana / Kutumb Bhava";
const PAGE_DESCRIPTION =
  "The Second House shows your wealth, family, voice, possessions, values, and how you express yourself.";

export const metadata = {
  metadataBase: new URL(ASTRO_URL),
  title: PAGE_TITLE,
  description: PAGE_DESCRIPTION,
  keywords: [
    "2nd house dhana bhava",
    "kutumb bhava meaning",
    "wealth family voice astrology",
    "second house vedic astrology",
    "dhana house significance",
  ],
  alternates: { canonical: PAGE_URL },
  openGraph: {
    title: PAGE_TITLE,
    description: "Wealth, family, voice, possessions, values, and communication.",
    url: PAGE_URL,
    siteName: "AheadTerra",
    type: "website",
    locale: "en_US",
    images: [
      {
        url: RAGHU_OG,
        width: 1200,
        height: 630,
        alt: "2nd House – Dhana / Kutumb Bhava",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: PAGE_TITLE,
    description: "Wealth, family, voice, possessions, values, and communication.",
    images: [RAGHU_OG],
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
      primaryImageOfPage: {
        "@type": "ImageObject",
        url: `${ASTRO_URL}${RAGHU_OG}`,
      },
    },
    {
      "@type": "Article",
      "@id": `${PAGE_URL}#article`,
      mainEntityOfPage: PAGE_URL,
      headline: PAGE_TITLE,
      description: PAGE_DESCRIPTION,
      image: [`${ASTRO_URL}${RAGHU_OG}`],
      author: { "@type": "Person", name: "Himanshu Tiwari" },
      publisher: { "@type": "Organization", name: "AheadTerra" },
    },
    {
      "@type": "BreadcrumbList",
      "@id": `${PAGE_URL}#breadcrumbs`,
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: "https://aheadterra.com/" },
        { "@type": "ListItem", position: 2, name: "Second House (Dhana)", item: PAGE_URL },
      ],
    },
  ],
};

export default function Page11() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <BhavaQuickLinks currentPath="/11" />
      <Page11Client />
    </>
  );
}
