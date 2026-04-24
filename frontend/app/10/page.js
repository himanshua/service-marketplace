import "../globals.css";
import "../profile/profile.css";
import Page10Client from "./Page10Client";

const ASTRO_URL = "https://astro.aheadterra.com";
const FIRST_OG = "https://aheadterra.com/images/First.png";

export const metadata = {
  metadataBase: new URL(ASTRO_URL),
  title: "First House (Lagna) Meaning | Lord Rama Swabhav",
  description:
    "First House (Lagna) in astrology explains identity, personality, health, and success. Learn Lord Rama's swabhav, chart, and Lagna influence.",
  keywords: [
    "first house lagna meaning",
    "lagna bhava vedic astrology",
    "lord rama swabhav astrology",
    "tanu bhava significance",
    "ascendant personality health",
  ],
  alternates: { canonical: `${ASTRO_URL}/10` },
  openGraph: {
    title: "First House (Lagna) – AheadTerra",
    description: "Embodied identity, vitality, complexion, and the first impression you cast.",
    url: `${ASTRO_URL}/10`,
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
