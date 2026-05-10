import Link from "next/link";
import { Suspense } from "react";
import { Cinzel, Lora } from "next/font/google";
import PageClient from "../PageClient";
import styles from "./astro-home.module.css";

const displayFont = Cinzel({ subsets: ["latin"], weight: ["600", "700"] });
const bodyFont = Lora({ subsets: ["latin"], weight: ["400", "500", "600"] });

const SITE_URL = "https://astro.aheadterra.com";

const serviceCards = [
  {
    title: "Marriage And Relationship Clarity",
    prep: "Preparation: 2-4 days",
    session: "Consultation: Online, focused and actionable",
    price: "Starting from USD 21",
    href: "/marriage-prediction-by-date-of-birth",
  },
  {
    title: "Career And Business Timing",
    prep: "Preparation: 3-5 days",
    session: "Consultation: Decision support with timing windows",
    price: "Packages for focused and detailed analysis",
    href: "/online-astrology-consultation",
  },
  {
    title: "Gochara Transit Reading 2026",
    prep: "Preparation: Transit plus dasha review",
    session: "Consultation: Planetwise impact summary",
    price: "General and 2026 links included",
    href: "/gochara-transit-main-page",
  },
  {
    title: "Navagraha Core Learning",
    prep: "Preparation: Structured topic map",
    session: "Consultation: Practical life-area interpretation",
    price: "Self-study plus guided consultation",
    href: "/9-graha-in-jyotisha-main-page",
  },
];

const trustRows = [
  {
    number: "01",
    title: "Classical Jyotisha Foundation",
    description: "Birth chart, bhava, graha, dasha and transit logic are interpreted together, not in isolation.",
  },
  {
    number: "02",
    title: "Global Online Consultations",
    description: "Clients from India, the US, Europe, and beyond can book online sessions with clear preparation steps.",
  },
  {
    number: "03",
    title: "Practical Decision Guidance",
    description: "Each reading ends with concrete next actions for relationships, career, money, and personal direction.",
  },
  {
    number: "04",
    title: "Secure And Simple Booking",
    description: "Straightforward booking flow with secure checkout and support for international users.",
  },
];

const topicLinks = [
  {
    title: "Gochara Transit Main Page",
    text: "Planetwise transit overview with general and 2026 links.",
    href: "/gochara-transit-main-page",
  },
  {
    title: "9 Graha Main Page",
    text: "Navagraha meaning and life-area application map.",
    href: "/9-graha-in-jyotisha-main-page",
  },
  {
    title: "7th House Marriage Guide",
    text: "Marriage timing, patterns, and practical consultation context.",
    href: "/16-7th-house-marriage-vedic-astrology",
  },
  {
    title: "Online Consultation Hub",
    text: "Choose tarot, KP horary, numerology, or deep Vedic analysis.",
    href: "/online-astrology-consultation",
  },
];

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
  return (
    <main className={`${styles.pageShell} ${bodyFont.className}`}>
      <section className={styles.heroSection}>
        <div className={styles.heroText}>
          <p className={styles.kicker}>Astrology Services</p>
          <h1 className={`${styles.heroTitle} ${displayFont.className}`}>Guiding Life Decisions Through Jyotishavidya</h1>
          <p className={styles.heroDescription}>
            AheadTerra combines classical Vedic frameworks with practical modern consultation flow. Start from gochara transits, navagraha study, or direct decision support for marriage, career, and finance.
          </p>
          <div className={styles.heroActions}>
            <Link href="/online-astrology-consultation" className={styles.primaryCta}>Book Consultation</Link>
            <Link href="/gochara-transit-main-page" className={styles.secondaryCta}>Explore Gochara 2026</Link>
          </div>
        </div>

        <aside className={styles.signalPanel}>
          <p className={styles.signalLabel}>Live Focus</p>
          <h2 className={`${styles.signalTitle} ${displayFont.className}`}>2026 Transit Signal Board</h2>
          <ul className={styles.signalList}>
            <li>Shani, Guru, and Rahu-Ketu first</li>
            <li>Then map transit to active dasha</li>
            <li>Convert timing into actionable decisions</li>
          </ul>
          <Link href="/9-graha-in-jyotisha-main-page" className={styles.signalLink}>Open 9 Graha Main Page</Link>
        </aside>
      </section>

      <section className={styles.servicesSection}>
        <div className={styles.sectionHead}>
          <p className={styles.kicker}>Consultation Paths</p>
          <h2 className={`${styles.sectionTitle} ${displayFont.className}`}>Choose Your Reading Direction</h2>
        </div>
        <div className={styles.servicesGrid}>
          {serviceCards.map((service) => (
            <article key={service.title} className={styles.serviceCard}>
              <h3 className={styles.cardTitle}>{service.title}</h3>
              <p className={styles.cardMeta}>{service.prep}</p>
              <p className={styles.cardMeta}>{service.session}</p>
              <p className={styles.cardPrice}>{service.price}</p>
              <div className={styles.cardActions}>
                <Link href={service.href} className={styles.cardGhost}>Read Details</Link>
                <Link href="/online-astrology-consultation" className={styles.cardSolid}>Book Now</Link>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className={styles.whySection}>
        <div className={styles.sectionHead}>
          <p className={styles.kicker}>Why AheadTerra</p>
          <h2 className={`${styles.sectionTitle} ${displayFont.className}`}>Built For Accuracy And Action</h2>
        </div>
        <div className={styles.whyGrid}>
          {trustRows.map((row) => (
            <article key={row.number} className={styles.whyCard}>
              <p className={styles.whyNumber}>{row.number}</p>
              <h3 className={styles.whyTitle}>{row.title}</h3>
              <p className={styles.whyText}>{row.description}</p>
            </article>
          ))}
        </div>
      </section>

      <section className={styles.topicSection}>
        <div className={styles.sectionHead}>
          <p className={styles.kicker}>Core Knowledge Hubs</p>
          <h2 className={`${styles.sectionTitle} ${displayFont.className}`}>Go Deeper In Jyotisha</h2>
        </div>
        <div className={styles.topicGrid}>
          {topicLinks.map((item) => (
            <Link key={item.title} href={item.href} className={styles.topicCard}>
              <h3 className={styles.topicTitle}>{item.title}</h3>
              <p className={styles.topicText}>{item.text}</p>
            </Link>
          ))}
        </div>
      </section>

      <section className={styles.ctaSection}>
        <h2 className={`${styles.ctaTitle} ${displayFont.className}`}>Start Your Consultation Today</h2>
        <p className={styles.ctaText}>Book online and receive practical timing guidance for marriage, career, finance, and life direction.</p>
        <div className={styles.heroActions}>
          <Link href="/online-astrology-consultation" className={styles.primaryCta}>Start Booking</Link>
          <Link href="https://aheadterra.com/" className={styles.secondaryCta}>Go To Main Home</Link>
        </div>
      </section>

      <section className={styles.archiveSection}>
        <details className={styles.archiveDetails}>
          <summary>Open Detailed Knowledge Base View</summary>
          <div className={styles.archiveBody}>
            <Suspense fallback={<div className={styles.loading}>Loading detailed content...</div>}>
              <PageClient />
            </Suspense>
          </div>
        </details>
      </section>
    </main>
  );
}
