import ServicesClient from "./ServicesClient";
import { Suspense } from "react";

const SITE_URL = "https://aheadterra.com";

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
  return (
    <main className="at-landing-shell">
      <section className="at-landing-banner" data-cms-contract-scope="services-hero">
        <p className="at-landing-banner-kicker">AheadTerra Landing</p>
        <h1 className="at-landing-banner-title">AheadTerra Consultation Services</h1>
        <p className="at-landing-banner-text">
          Browse service listings, compare offerings, and start chat or order flow with a cleaner modern experience.
        </p>
        <div className="at-landing-banner-actions">
          <a href="/services" className="at-cta-btn at-cta-primary">Start Now</a>
          <a href="https://astro.aheadterra.com/online-astrology-consultation" className="at-cta-btn at-cta-secondary">Explore More</a>
        </div>
      </section>

      <div className="at-landing-content-wrap">
        <Suspense fallback={<main style={{ padding: 20 }}>Loading services…</main>}>
          <ServicesClient />
        </Suspense>
      </div>
    </main>
  );
}