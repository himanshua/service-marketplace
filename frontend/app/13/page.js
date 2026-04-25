import "../globals.css";
import "../profile/profile.css";
import Page13Client from "./Page13Client";

const ASTRO_URL = "https://astro.aheadterra.com";
const SUKHA_OG = "/images/sukha.jpg";

export const metadata = {
  metadataBase: new URL(ASTRO_URL),
  title: "4th House – Sukha Bhava",
  description: "Home, happiness, mother, property, inner peace, and emotional foundation.",
  keywords: [
    "4th house sukha bhava",
    "mother home property astrology",
    "inner peace emotional foundation",
    "fourth house vedic astrology",
    "sukha house meaning",
  ],
  alternates: {
    canonical: `${ASTRO_URL}/13`,
  },
  openGraph: {
    title: "4th House – Sukha Bhava",
    description: "Home, happiness, mother, property, inner peace, and emotional foundation.",
    url: `${ASTRO_URL}/13`,
    siteName: "AheadTerra",
    type: "website",
    locale: "en_US",
    images: [
      {
        url: SUKHA_OG,
        width: 1200,
        height: 630,
        alt: "4th House – Sukha Bhava",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "4th House – Sukha Bhava",
    description: "Home, happiness, mother, property, inner peace, and emotional foundation.",
    images: [SUKHA_OG],
    creator: "@aheadterra",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function Page13() {
  return <Page13Client />;
}