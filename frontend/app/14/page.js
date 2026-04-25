import "../globals.css";
import "../profile/profile.css";
import Page14Client from "./Page14Client";
import BhavaQuickLinks from "../components/BhavaQuickLinks";

const ASTRO_URL = "https://astro.aheadterra.com";
const PUTRA_OG = "/images/putra.jpg";
const PAGE_URL = `${ASTRO_URL}/14`;
const PAGE_TITLE = "5th House – Putra Bhava";
const PAGE_DESCRIPTION = "Creativity, children, intelligence, learning, romance, and self-expression.";

export const metadata = {
  metadataBase: new URL(ASTRO_URL),
  title: PAGE_TITLE,
  description: PAGE_DESCRIPTION,
  keywords: [
    "5th house putra bhava",
    "children creativity astrology",
    "intelligence romance learning",
    "fifth house vedic astrology",
    "putra house meaning",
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
        url: PUTRA_OG,
        width: 1200,
        height: 630,
        alt: "5th House – Putra Bhava",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: PAGE_TITLE,
    description: PAGE_DESCRIPTION,
    images: [PUTRA_OG],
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
      primaryImageOfPage: { "@type": "ImageObject", url: `${ASTRO_URL}${PUTRA_OG}` },
    },
    {
      "@type": "Article",
      "@id": `${PAGE_URL}#article`,
      mainEntityOfPage: PAGE_URL,
      headline: PAGE_TITLE,
      description: PAGE_DESCRIPTION,
      image: [`${ASTRO_URL}${PUTRA_OG}`],
      author: { "@type": "Person", name: "Himanshu Tiwari" },
      publisher: { "@type": "Organization", name: "AheadTerra" },
    },
    {
      "@type": "BreadcrumbList",
      "@id": `${PAGE_URL}#breadcrumbs`,
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: "https://aheadterra.com/" },
        { "@type": "ListItem", position: 2, name: "Fifth House (Putra)", item: PAGE_URL },
      ],
    },
  ],
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <BhavaQuickLinks currentPath="/14" />
      <Page14Client />
    </>
  );
}