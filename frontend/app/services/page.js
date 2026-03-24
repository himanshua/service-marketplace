import ServicesClient from "./ServicesClient";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://aheadterra.com";

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: "Psychic, Tarot & Astrology Services | AheadTerra",
  description:
    "Browse psychic, tarot, and Jyotish (Vedic astrology) services on AheadTerra. Order a reading or start a chat session.",
  alternates: {
    canonical: "/services",
  },
  openGraph: {
    title: "Psychic, Tarot & Astrology Services | AheadTerra",
    description:
      "Browse psychic, tarot, and Jyotish (Vedic astrology) services on AheadTerra. Order a reading or start a chat session.",
    url: `${SITE_URL}/services`,
    siteName: "AheadTerra",
    type: "website",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function ServicesPage() {
  return <ServicesClient />;
}