import "../globals.css";
import "../profile/profile.css";
import Page14Client from "./Page14Client";

const ASTRO_URL = "https://astro.aheadterra.com";
const PUTRA_OG = "/images/putra.jpg";

export const metadata = {
  metadataBase: new URL(ASTRO_URL),
  title: "5th House – Putra Bhava",
  description: "Creativity, children, intelligence, learning, romance, and self-expression.",
  keywords: [
    "5th house putra bhava",
    "children creativity astrology",
    "intelligence romance learning",
    "fifth house vedic astrology",
    "putra house meaning",
  ],
  alternates: {
    canonical: `${ASTRO_URL}/14`,
  },
  openGraph: {
    title: "5th House – Putra Bhava",
    description: "Creativity, children, intelligence, learning, romance, and self-expression.",
    url: `${ASTRO_URL}/14`,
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
    title: "5th House – Putra Bhava",
    description: "Creativity, children, intelligence, learning, romance, and self-expression.",
    images: [PUTRA_OG],
    creator: "@aheadterra",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function Page() {
  return <Page14Client />;
}