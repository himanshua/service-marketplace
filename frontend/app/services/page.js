import ServicesClient from "./ServicesClient";
import { Suspense } from "react";

const SITE_URL = "https://others.aheadterra.com";

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: "Psychic, Tarot & Astrology Services | AheadTerra",
  description:
    "Browse psychic, tarot, and Jyotish (Vedic astrology) services on AheadTerra. Order a reading or start a chat session.",
  keywords: [
    "psychic services online",
    "tarot reading booking",
    "vedic astrology services",
    "jyotish consultation",
    "aheadterra services",
  ],
  alternates: {
    canonical: "/",
  },
  openGraph: {
    title: "Psychic, Tarot & Astrology Services | AheadTerra",
    description:
      "Browse psychic, tarot, and Jyotish (Vedic astrology) services on AheadTerra. Order a reading or start a chat session.",
    url: SITE_URL,
    siteName: "AheadTerra",
    type: "website",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function ServicesPage() {
  return (
    <Suspense fallback={<main style={{ padding: 20 }}>Loading services…</main>}>
      <ServicesClient />
    </Suspense>
  );
}