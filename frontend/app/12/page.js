import "../globals.css";
import "../profile/profile.css";
import Page12Client from "./Page12Client";

const ASTRO_URL = "https://astro.aheadterra.com";
const SAHAJA_OG = "/images/sahaj1.png";

export const metadata = {
  metadataBase: new URL(ASTRO_URL),
  title: "3rd House – Sahaja Bhava",
  description: "Effort, courage, skills, siblings, and progress through one’s own actions.",
  keywords: [
    "3rd house sahaja bhava",
    "courage effort astrology",
    "siblings communication house",
    "third house vedic astrology",
    "parakram bhava meaning",
  ],
  alternates: {
    canonical: `${ASTRO_URL}/12`,
  },
  openGraph: {
    title: "3rd House – Sahaja Bhava",
    description: "Effort, courage, skills, siblings, and progress through one’s own actions.",
    url: `${ASTRO_URL}/12`,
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
    title: "3rd House – Sahaja Bhava",
    description: "Effort, courage, skills, siblings, and progress through one’s own actions.",
    images: [SAHAJA_OG],
    creator: "@aheadterra",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function Page12() {
  return <Page12Client />;
}
