import "../globals.css";
import "../profile/profile.css";
import Page10Client from "./Page10Client";
import BhavaQuickLinks from "../components/BhavaQuickLinks";

const ASTRO_URL = "https://astro.aheadterra.com";
const FIRST_OG = "/images/First.png";
const PAGE_URL = `${ASTRO_URL}/10`;
const PAGE_TITLE = "First House (Lagna) Meaning | Lord Rama Swabhav";
const PAGE_DESCRIPTION =
  "First House (Lagna) in astrology explains identity, personality, health, and success. Learn Lord Rama's swabhav, chart, and Lagna influence.";

export const metadata = {
  metadataBase: new URL(ASTRO_URL),
  title: PAGE_TITLE,
  description: PAGE_DESCRIPTION,
  keywords: [
    "first house lagna meaning",
    "lagna bhava vedic astrology",
    "lord rama swabhav astrology",
    "tanu bhava significance",
    "ascendant personality health",
  ],
  alternates: { canonical: PAGE_URL },
  openGraph: {
    title: "First House (Lagna) – AheadTerra",
    description: "Embodied identity, vitality, complexion, and the first impression you cast.",
    url: PAGE_URL,
    siteName: "AheadTerra",
    type: "website",
    locale: "en_US",
    images: [
      {
        url: FIRST_OG,
        width: 1200,
        height: 630,
        alt: "First House – Lagna / Tanu Bhava",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "First House (Lagna) – AheadTerra",
    description: "Embodied identity, vitality, complexion, and the first impression you cast.",
    images: [FIRST_OG],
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
        url: `${ASTRO_URL}${FIRST_OG}`,
      },
    },
    {
      "@type": "Article",
      "@id": `${PAGE_URL}#article`,
      mainEntityOfPage: PAGE_URL,
      headline: PAGE_TITLE,
      description: PAGE_DESCRIPTION,
      image: [`${ASTRO_URL}${FIRST_OG}`],
      author: {
        "@type": "Person",
        name: "Himanshu Tiwari",
      },
      publisher: {
        "@type": "Organization",
        name: "AheadTerra",
      },
    },
    {
      "@type": "BreadcrumbList",
      "@id": `${PAGE_URL}#breadcrumbs`,
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: "https://aheadterra.com/" },
        { "@type": "ListItem", position: 2, name: "First House (Lagna)", item: PAGE_URL },
      ],
    },
  ],
};

export default function Page10() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <BhavaQuickLinks currentPath="/10" />
      <Page10Client />
    </>
  );
}
