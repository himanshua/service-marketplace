import "../globals.css";
import "../profile/profile.css";
import Page15Client from "./Page15Client";
import BhavaQuickLinks from "../components/BhavaQuickLinks";

const ASTRO_URL = "https://astro.aheadterra.com";
const PAGE_URL = `${ASTRO_URL}/15-6th-house-ari-bhava-vedic-astrology`;
const ARI_OG = "/images/ari.jpg";
const PAGE_TITLE = "Ari Bhava Meaning (6th House) in Vedic Astrology";
const PAGE_DESCRIPTION = "Enemies, health, service, debts, daily work, litigation, and overcoming obstacles.";
const DEFAULT_WHATSAPP_BASE_URL = "https://wa.me/919336254564";
const ENV_WHATSAPP_BASE_URL = process.env.NEXT_PUBLIC_WHATSAPP_URL || "";
const WHATSAPP_BASE_URL = ENV_WHATSAPP_BASE_URL.includes("9336254564")
  ? ENV_WHATSAPP_BASE_URL
  : DEFAULT_WHATSAPP_BASE_URL;
const BOOKING_LINK = `${WHATSAPP_BASE_URL}?text=${encodeURIComponent(
  "Hi, I want to book a paid Ari Bhava (6th House) consultation. Source: page_6th_house_top_cta"
)}`;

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
    images: ["/images/ari1.jpg"],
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
          Need help with debt, disputes, health, or job stress?
        </p>
        <p style={{ margin: "6px 0 10px", color: "#9a3412", fontSize: 14 }}>
          Book a paid Ari Bhava reading and get a clear step-by-step plan.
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
      <Page15Client />
    </>
  );
}