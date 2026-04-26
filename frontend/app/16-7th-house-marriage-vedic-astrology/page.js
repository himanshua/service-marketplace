import "../globals.css";
import "../profile/profile.css";
import Page16Client from "./Page16Client";
import BhavaQuickLinks from "../components/BhavaQuickLinks";

const ASTRO_URL = "https://astro.aheadterra.com";
const PAGE_URL = `${ASTRO_URL}/16-7th-house-marriage-vedic-astrology`;
const SAPTAM_OG = "/images/saptam3.jpeg";
const PAGE_TITLE = "7th House Marriage Timing (Vedic Astrology) | Saptam Bhava Guide";
const PAGE_DESCRIPTION =
  "Learn 7th House marriage timing in Vedic astrology using dasha, transit, Navamsa, and practical filters. Includes celebrity examples such as Donald Trump relationship timeline in Saptam Bhava analysis.";
const DEFAULT_WHATSAPP_BASE_URL = "https://wa.me/919336254564";
const ENV_WHATSAPP_BASE_URL = process.env.NEXT_PUBLIC_WHATSAPP_URL || "";
const WHATSAPP_BASE_URL = ENV_WHATSAPP_BASE_URL.includes("9336254564")
  ? ENV_WHATSAPP_BASE_URL
  : DEFAULT_WHATSAPP_BASE_URL;
const BOOKING_LINK = `${WHATSAPP_BASE_URL}?text=${encodeURIComponent(
  "Hi, I want to book a paid Saptam Bhava (7th House) marriage timing consultation. Source: page_7th_house_top_cta"
)}`;

export const metadata = {
  metadataBase: new URL(ASTRO_URL),
  title: PAGE_TITLE,
  description: PAGE_DESCRIPTION,
  keywords: [
    "7th house marriage timing",
    "saptam bhava marriage timing",
    "vedic astrology marriage prediction",
    "navamsa marriage indicators",
    "moon transit marriage timing",
    "rahu ketu marriage triggers",
    "donald trump marriage astrology",
    "trump melania relationship astrology",
    "celebrity marriage timing vedic astrology",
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
        url: SAPTAM_OG,
        width: 1200,
        height: 630,
        alt: "7th House in Vedic Astrology - Marriage Timing",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: PAGE_TITLE,
    description: PAGE_DESCRIPTION,
    images: ["/images/saptam1.jpeg"],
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
      primaryImageOfPage: { "@type": "ImageObject", url: `${ASTRO_URL}${SAPTAM_OG}` },
    },
    {
      "@type": "Article",
      "@id": `${PAGE_URL}#article`,
      mainEntityOfPage: PAGE_URL,
      headline: PAGE_TITLE,
      description: PAGE_DESCRIPTION,
      image: [`${ASTRO_URL}${SAPTAM_OG}`],
      author: { "@type": "Person", name: "Himanshu Tiwari" },
      publisher: { "@type": "Organization", name: "AheadTerra" },
    },
    {
      "@type": "BreadcrumbList",
      "@id": `${PAGE_URL}#breadcrumbs`,
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: "https://aheadterra.com/" },
        { "@type": "ListItem", position: 2, name: "Seventh House (Saptam Bhava)", item: PAGE_URL },
      ],
    },
  ],
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <BhavaQuickLinks currentPath="/16-7th-house-marriage-vedic-astrology" />
      <section
        style={{
          margin: "10px auto 16px",
          maxWidth: 980,
          padding: "12px 14px",
          borderRadius: 12,
          border: "1px solid #fdba74",
          background: "#fff7ed",
        }}
      >
        <p style={{ margin: 0, color: "#7c2d12", fontWeight: 700, fontSize: 15 }}>
          Want clear marriage timing from your chart?
        </p>
        <p style={{ margin: "6px 0 10px", color: "#9a3412", fontSize: 14 }}>
          Book a paid Saptam Bhava reading. Get timing from dasha and transit.
        </p>
        <a
          href={BOOKING_LINK}
          target="_blank"
          rel="noopener noreferrer"
          style={{
            display: "inline-block",
            textDecoration: "none",
            background: "#15803d",
            color: "#fff",
            fontWeight: 700,
            fontSize: 14,
            padding: "9px 12px",
            borderRadius: 8,
          }}
        >
          Book on WhatsApp
        </a>
      </section>
      <Page16Client />
    </>
  );
}
