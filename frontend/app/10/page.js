import "../globals.css";
import "../profile/profile.css";
import Page10Client from "./Page10Client";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://aheadterra.com";
const FIRST_OG = `${SITE_URL}/images/First.png`;

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: "First House (Lagna) Meaning | Lord Rama Swabhav",
  description:
    "First House (Lagna) in astrology explains identity, personality, health, and success. Learn Lord Rama's swabhav, chart, and Lagna influence.",
  alternates: { canonical: "/10" },
  openGraph: {
    title: "First House (Lagna) – AheadTerra",
    description: "Embodied identity, vitality, complexion, and the first impression you cast.",
    url: "/10",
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

export default function Page10() {
  return <Page10Client />;
}
