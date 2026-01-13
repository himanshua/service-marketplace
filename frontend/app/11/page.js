import "../globals.css";
import "../profile/profile.css";
import Page11Client from "./Page11Client";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://aheadterra.com";
const RAGHU_OG = `${SITE_URL}/images/Raghuvansh.jpg`;

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: "2nd House – Dhana / Kutumb Bhava",
  description:
    "The Second House shows your wealth, family, voice, possessions, values, and how you express yourself.",
  alternates: { canonical: "/11" },
  openGraph: {
    title: "2nd House – Dhana / Kutumb Bhava",
    description: "Wealth, family, voice, possessions, values, and communication.",
    url: `${SITE_URL}/11`,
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
