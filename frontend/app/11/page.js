import "../globals.css";
import "../profile/profile.css";
import Page11Client from "./Page11Client";

const ASTRO_URL = "https://astro.aheadterra.com";
const RAGHU_OG = "https://aheadterra.com/images/Raghuvansh.jpg";

export const metadata = {
  metadataBase: new URL(ASTRO_URL),
  title: "2nd House – Dhana / Kutumb Bhava",
  description:
    "The Second House shows your wealth, family, voice, possessions, values, and how you express yourself.",
  keywords: [
    "2nd house dhana bhava",
    "kutumb bhava meaning",
    "wealth family voice astrology",
    "second house vedic astrology",
    "dhana house significance",
  ],
  alternates: { canonical: `${ASTRO_URL}/11` },
  openGraph: {
    title: "2nd House – Dhana / Kutumb Bhava",
    description: "Wealth, family, voice, possessions, values, and communication.",
    url: `${ASTRO_URL}/11`,
    siteName: "AheadTerra",
    type: "website",
    locale: "en_US",
    images: [
      {
        url: RAGHU_OG,
        width: 1200,
        height: 630,
        alt: "2nd House – Dhana / Kutumb Bhava",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "2nd House – Dhana / Kutumb Bhava",
    description: "Wealth, family, voice, possessions, values, and communication.",
    images: [RAGHU_OG],
  },
};

export default function Page11() {
  return <Page11Client />;
}
