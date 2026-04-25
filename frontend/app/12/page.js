import "../globals.css";
import "../profile/profile.css";
import Page12Client from "./Page12Client";
import BhavaQuickLinks from "../components/BhavaQuickLinks";

const ASTRO_URL = "https://astro.aheadterra.com";
const SAHAJA_OG = "/images/sahaj1.jpg";
const PAGE_URL = `${ASTRO_URL}/12`;
const PAGE_TITLE = "3rd House – Sahaja Bhava";
const PAGE_DESCRIPTION = "Effort, courage, skills, siblings, and progress through one’s own actions.";

export const metadata = {
  metadataBase: new URL(ASTRO_URL),
  title: PAGE_TITLE,
  description: PAGE_DESCRIPTION,
  keywords: [
    "3rd house sahaja bhava",
    "courage effort astrology",
    "siblings communication house",
    "third house vedic astrology",
    "parakram bhava meaning",
  ],
  alternates: {
    canonical: PAGE_URL,
  },
  openGraph: {
    title: PAGE_TITLE,
    description: PAGE_DESCRIPTION,
    url: PAGE_URL,
    siteName: "AheadTerra",
    type: "website",
    locale: "en_US",
    images: [
      {
        url: SAHAJA_OG,
        width: 1200,
        height: 630,
        alt: "3rd House – Sahaja Bhava",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: PAGE_TITLE,
    description: PAGE_DESCRIPTION,
    images: [SAHAJA_OG],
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
      primaryImageOfPage: {
        "@type": "ImageObject",
        url: `${ASTRO_URL}${SAHAJA_OG}`,
      },
    },
    {
      "@type": "Article",
      "@id": `${PAGE_URL}#article`,
      mainEntityOfPage: PAGE_URL,
      headline: PAGE_TITLE,
      description: PAGE_DESCRIPTION,
      image: [`${ASTRO_URL}${SAHAJA_OG}`],
      author: { "@type": "Person", name: "Himanshu Tiwari" },
      publisher: { "@type": "Organization", name: "AheadTerra" },
    },
    {
      "@type": "BreadcrumbList",
      "@id": `${PAGE_URL}#breadcrumbs`,
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: "https://aheadterra.com/" },
        { "@type": "ListItem", position: 2, name: "Third House (Sahaja)", item: PAGE_URL },
      ],
    },
  ],
};

export default function Page12() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <BhavaQuickLinks currentPath="/12" />
      <Page12Client />
    </>
  );
}
