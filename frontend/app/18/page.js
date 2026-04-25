import "../globals.css";
import "../profile/profile.css";
import Page18Client from "./Page18Client";

const ASTRO_URL = "https://astro.aheadterra.com";
const ASHTAM_OG = "/images/ashtam.jpg";

export const metadata = {
  metadataBase: new URL(ASTRO_URL),
  title: "8th House – Ashtam Bhava",
  description: "Transformation, shared resources, inheritances, occult knowledge, deep intimacy.",
  keywords: [
    "8th house ashtam bhava",
    "transformation occult astrology",
    "inheritance shared resources",
    "eighth house vedic astrology",
    "randhra bhava meaning",
  ],
  alternates: {
    canonical: `${ASTRO_URL}/18`,
  },
  openGraph: {
    title: "8th House – Ashtam Bhava",
    description: "Transformation, shared resources, inheritances, occult knowledge, deep intimacy.",
    url: `${ASTRO_URL}/18`,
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
    title: "8th House – Ashtam Bhava",
    description: "Transformation, shared resources, inheritances, occult knowledge, deep intimacy.",
    images: [ASHTAM_OG],
    creator: "@aheadterra",
  },
};

export default function Page() {
  return <Page18Client />;
}
