import "../globals.css";
import "../profile/profile.css";
import Page18Client from "./Page18Client";
import BhavaQuickLinks from "../components/BhavaQuickLinks";

const ASTRO_URL = "https://astro.aheadterra.com";
const ASHTAM_OG = "/images/ashtam.jpg";
const PAGE_URL = `${ASTRO_URL}/18`;
const PAGE_TITLE = "8th House – Ashtam Bhava";
const PAGE_DESCRIPTION = "Transformation, shared resources, inheritances, occult knowledge, deep intimacy.";

export const metadata = {
  metadataBase: new URL(ASTRO_URL),
  title: PAGE_TITLE,
  description: PAGE_DESCRIPTION,
  keywords: [
    "8th house ashtam bhava",
    "transformation occult astrology",
    "inheritance shared resources",
    "eighth house vedic astrology",
    "randhra bhava meaning",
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
        url: ASHTAM_OG,
        width: 1200,
        height: 630,
        alt: "8th House – Ashtam Bhava",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: PAGE_TITLE,
    description: PAGE_DESCRIPTION,
    images: [ASHTAM_OG],
    creator: "@aheadterra",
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
      primaryImageOfPage: { "@type": "ImageObject", url: `${ASTRO_URL}${ASHTAM_OG}` },
    },
    {
      "@type": "Article",
      "@id": `${PAGE_URL}#article`,
      mainEntityOfPage: PAGE_URL,
      headline: PAGE_TITLE,
      description: PAGE_DESCRIPTION,
      image: [`${ASTRO_URL}${ASHTAM_OG}`],
      author: { "@type": "Person", name: "Himanshu Tiwari" },
      publisher: { "@type": "Organization", name: "AheadTerra" },
    },
    {
      "@type": "BreadcrumbList",
      "@id": `${PAGE_URL}#breadcrumbs`,
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: "https://aheadterra.com/" },
        { "@type": "ListItem", position: 2, name: "Eighth House (Ashtam)", item: PAGE_URL },
      ],
    },
  ],
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <BhavaQuickLinks currentPath="/18" />
      <Page18Client />
    </>
  );
}
