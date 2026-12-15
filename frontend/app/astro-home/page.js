import { Suspense } from "react";
import PageClient from "../PageClient";
import ReadingPromoModal from "../components/ReadingPromoModal";

const SITE_URL = "https://astro.aheadterra.com";
const isEnvEnabled = (value) => {
  const normalized = String(value || "").trim().toLowerCase();
  return normalized === "true" || normalized === "1" || normalized === "yes" || normalized === "on";
};

const ENABLE_READING_PROMO_MODAL = isEnvEnabled(
  process.env.NEXT_PUBLIC_ENABLE_READING_PROMO_MODAL_ASTRO_HOME ?? process.env.NEXT_PUBLIC_ENABLE_READING_PROMO_MODAL
);

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: "Astrology Home | Gochara Transit, 9 Graha, Tarot and Consultation | AheadTerra",
  description: "Astrology home for Jyotisha topics including gochara transit, 9 graha, bhava guidance, tarot support, and online consultation booking.",
  keywords: [
    "astrology readings",
    "tarot guidance",
    "vedic astrology consultation",
    "astrobhai aheadterra",
    "online astrology services",
    "gochara transit main page",
    "9 graha in jyotisha",
    "jyotisha topics",
    "shani guru rahu ketu transit",
    "online astrology consultation",
    "marriage timing astrology",
    "marriage prediction by date of birth",
    "relationship astrology guidance",
    "navagraha meanings",
    "D1 Lagna chart",
    "D9 Navamsa chart",
    "Vedic astrology online",
    "transit astrology reading",
    "tarot and astrology consultation",
  ],
  alternates: {
    canonical: "/",
  },
  openGraph: {
    title: "Astrology Home | Gochara Transit, 9 Graha, Tarot and Consultation",
    description: "Explore Jyotisha topics, gochara transit insights, navagraha learning, and consultation paths on AheadTerra astrology home.",
    url: SITE_URL,
    type: "website",
    siteName: "AheadTerra",
    images: [
      {
        url: "/images/nakshatra-wheel.png",
        width: 1200,
        height: 630,
        alt: "AheadTerra astrology home",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Astrology Home | Gochara Transit and 9 Graha",
    description: "Start with gochara transit and navagraha pages, then book practical astrology consultation.",
    images: ["/images/nakshatra-wheel.png"],
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function AstroHomePage() {
  const chatNext = "https://wa.me/919336254564?text=Hi%2C%20payment%20done.%20Please%20continue%20my%20first%20reading%20consultation.";
  const callNext = "tel:+919336254564";
  const chatCheckoutHref = `/pay/checkout?${new URLSearchParams({
    amount: "5",
    ref: "AT-FIRST-READING-ASTRO-CHAT",
    source: "astro_offer_first_reading_chat",
    title: "First Online Chat/Call",
    display: "$5",
    currency: "USD",
    next: chatNext,
  }).toString()}`;
  const callCheckoutHref = `/pay/checkout?${new URLSearchParams({
    amount: "5",
    ref: "AT-FIRST-READING-ASTRO-CALL",
    source: "astro_offer_first_reading_call",
    title: "First Online Chat/Call",
    display: "$5",
    currency: "USD",
    next: callNext,
  }).toString()}`;

  return (
    <main className="astro-home-shell">
      {ENABLE_READING_PROMO_MODAL ? (
        <ReadingPromoModal
          storageKey="at_reading_promo_astro"
          imageSrc="/images/womanreading.jpg"
          readingHref="/online-astrology-consultation"
          offerHeadline="Get your first reading at $5"
          chatCheckoutHref={chatCheckoutHref}
          callCheckoutHref={callCheckoutHref}
        />
      ) : null}

      <section data-cms-section="hero" className="astro-home-banner">
        <p className="astro-home-banner-kicker">AheadTerra Landing</p>
        <h1 data-cms-field="title" className="astro-home-banner-title">AheadTerra Astrology Services</h1>
        <p data-cms-field="subtitle" className="astro-home-banner-text">
          Explore gochara transit, 9 graha, marriage timing, and consultation paths with a modern experience.
        </p>
        <div className="astro-home-banner-actions">
          <a data-cms-field="cta-href" href="/online-astrology-consultation" className="at-cta-btn at-cta-primary">
            <span data-cms-field="cta-label">Start Now</span>
          </a>
          <a href="/gochara-transit-main-page" className="at-cta-btn at-cta-secondary">
            Explore More
          </a>
        </div>
        <p className="astro-home-banner-reading">
          Popular reading: <a href="/16-7th-house-marriage-vedic-astrology">7th House Marriage Timing (Vedic Astrology)</a>
        </p>
      </section>

      <div className="astro-home-content-wrap">
        <Suspense fallback={<div>Loading...</div>}>
          <PageClient />
        </Suspense>
      </div>
    </main>
  );
}
