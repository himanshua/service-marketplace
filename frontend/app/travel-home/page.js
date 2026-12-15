import Link from "next/link";
import TravelHomeLeadClient from "./TravelHomeLeadClient";
import TripPlannerClient from "./TripPlannerClient";
import PrivateToursSection from "./PrivateToursSection.compact";
import { HomeRow } from "../components/HomeRow";
import { RowShareMenu } from "../components/RowShareMenu";
import TravelHomeErrorBoundary from "./TravelHomeErrorBoundary";
import TravelHeroSearchClient from "./TravelHeroSearchClient";

const SITE_URL = "https://travel.aheadterra.com";
const PAGE_URL = `${SITE_URL}/`;
const PAGE_TITLE = "India & Nepal Private Tours | Personal Travel Companion";
const PAGE_DESCRIPTION =
  "Plan a practical India or Nepal trip with a personal travel companion. Compare routes, confirm hotels and transport costs directly, and book through WhatsApp.";

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: { absolute: PAGE_TITLE },
  description: PAGE_DESCRIPTION,
  keywords: [
    "personal local guide India",
    "travel companion India Nepal",
    "India Nepal private guide",
    "family tour companion India",
    "spiritual yatra guide India",
    "overland trip guide India Nepal",
    "Lucknow personal travel host",
    "Himanshu Tiwari local guide",
    "Himanshu Tiwari GoWithGuide",
    "Lucknow to Ayodhya Varanasi guide",
    "India Nepal custom itinerary",
    "foreign tourist guide India",
    "senior citizen family tour India",
    "advance booking private guide",
    "India private tour guide",
    "Nepal private tour guide",
    "Lucknow personal guide",
    "Lucknow Ayodhya Varanasi tour",
    "Taj Mahal Agra Jaipur tour",
    "India Nepal overland trip",
    "custom India tour planning",
    "family holiday guide India",
    "senior citizen India tour",
    "spiritual yatra guide",
  ],
  authors: [{ name: "Himanshu Tiwari" }],
  creator: "Himanshu Tiwari",
  publisher: "Terra Enterprises",
  category: "Travel and Tourism",
  alternates: { canonical: PAGE_URL },
  openGraph: {
    title: "India & Nepal Private Trips with a Personal Travel Companion",
    description:
      "Custom routes, practical hotel and transport planning, and WhatsApp booking support across India and Nepal.",
    url: PAGE_URL,
    siteName: "AheadTerra Travel",
    locale: "en_IN",
    type: "website",
    images: [
      {
        url: `${SITE_URL}/images/wiki/destinations/leh.jpg`,
        width: 1200,
        height: 630,
        alt: "Personal India and Nepal travel companion with Himanshu Tiwari",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Private India & Nepal Tours | Himanshu Tiwari",
    description: "Family tours, spiritual yatras, heritage circuits and custom overland travel with a local travel companion.",
    images: [`${SITE_URL}/images/wiki/destinations/leh.jpg`],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
};

const travelStructuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebPage",
      "@id": `${PAGE_URL}#webpage`,
      url: PAGE_URL,
      name: PAGE_TITLE,
      description: PAGE_DESCRIPTION,
      inLanguage: "en-IN",
      primaryImageOfPage: { "@type": "ImageObject", url: `${SITE_URL}/images/wiki/destinations/leh.jpg` },
      isPartOf: { "@type": "WebSite", url: "https://travel.aheadterra.com", name: "AheadTerra Travel" },
    },
    {
      "@type": "Person",
      "@id": `${PAGE_URL}#himanshu-tiwari`,
      name: "Himanshu Tiwari",
      alternateName: "Himanshu T.",
      jobTitle: "Personal Local Tour Guide and Travel Companion",
      image: `${SITE_URL}/images/Himanshuprofessional.jpeg`,
      url: `${SITE_URL}/`,
      worksFor: { "@type": "Organization", name: "Terra Enterprises", address: { "@type": "PostalAddress", addressLocality: "Lucknow", addressRegion: "Uttar Pradesh", addressCountry: "IN" } },
      sameAs: ["https://gowithguide.com/supplier/97371"],
    },
    {
      "@type": "TouristInformationCenter",
      "@id": `${PAGE_URL}#travel-service`,
      name: "Personal India & Nepal Travel Companion — Himanshu Tiwari",
      url: PAGE_URL,
      telephone: "+91-9336254564",
      image: `${SITE_URL}/images/wiki/destinations/leh.jpg`,
      address: { "@type": "PostalAddress", addressLocality: "Lucknow", addressRegion: "Uttar Pradesh", addressCountry: "IN" },
      areaServed: [
        { "@type": "Country", name: "India" },
        { "@type": "Country", name: "Nepal" },
      ],
      hasOfferCatalog: {
        "@type": "OfferCatalog",
        name: "Advance private travel planning services",
        itemListElement: [
          { "@type": "Offer", itemOffered: { "@type": "Service", name: "Personal local itinerary and guide support" } },
          { "@type": "Offer", itemOffered: { "@type": "Service", name: "Air ticket assistance" } },
          { "@type": "Offer", itemOffered: { "@type": "Service", name: "Family-safe hotel booking support" } },
          { "@type": "Offer", itemOffered: { "@type": "Service", name: "Commercial AC car or SUV with licensed driver arrangement" } },
          { "@type": "Offer", itemOffered: { "@type": "Service", name: "Airport and railway pickup coordination" } },
        ],
      },
    },
    {
      "@type": "Organization",
      "@id": "https://travel.aheadterra.com/#organization",
      name: "Terra Enterprises",
      url: "https://travel.aheadterra.com/",
      telephone: "+91-9336254564",
      address: { "@type": "PostalAddress", addressLocality: "Lucknow", addressRegion: "Uttar Pradesh", addressCountry: "IN" },
    },
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "AheadTerra", item: "https://aheadterra.com/" },
        { "@type": "ListItem", position: 2, name: "Travel", item: `${SITE_URL}/travel` },
        { "@type": "ListItem", position: 3, name: "Travel Home", item: PAGE_URL },
      ],
    },
  ],
};

export default function TravelHomePage() {
  return (
    <main className="profile-main home-main astro-home-shell">
      <link rel="preload" as="image" href="/images/wiki/destinations/leh.jpg" fetchPriority="high" />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(travelStructuredData) }} />
      <section data-cms-section="hero" className="astro-home-banner travel-home-hero-banner" style={{ position: "relative", isolation: "isolate", overflow: "hidden", minHeight: 360 }}>
        <img
          data-cms-field="image"
          src="/images/wiki/destinations/leh.jpg"
          alt="Panoramic Himalayan mountain landscape in Ladakh, India"
          width={1800}
          height={900}
          fetchPriority="high"
          decoding="async"
          className="travel-home-hero-image"
          style={{ position: "absolute", inset: 0, zIndex: -2, width: "100%", height: "100%", objectFit: "cover", objectPosition: "center 55%" }}
        />
        <div aria-hidden="true" style={{ position: "absolute", inset: 0, zIndex: -1, background: "linear-gradient(90deg, rgba(7,18,31,.82) 0%, rgba(7,18,31,.48) 58%, rgba(7,18,31,.18) 100%)" }} />
        <RowShareMenu
          url={PAGE_URL}
          title="Personal Local Guide & Travel Companion Across India & Nepal"
          description="Book Himanshu Tiwari in advance for custom family trips, spiritual yatras and overland travel across India and Nepal."
          image="/images/wiki/destinations/leh.jpg"
        />
        <p className="astro-home-banner-kicker">Personal India & Nepal Travel Host</p>
        <h1 data-cms-field="title" className="astro-home-banner-title">
          Plan Your India or Nepal Trip with a Personal Travel Companion
        </h1>
        <p data-cms-field="subtitle" className="astro-home-banner-text">
          Get a practical route, clear hotel and transport options, and WhatsApp support for a custom India or Nepal journey.
        </p>
        <div className="astro-home-banner-actions">
          <a data-cms-field="cta-href" href="https://wa.me/919336254564?text=Hello%20Himanshu%2C%20I%20want%20to%20plan%20a%20private%20India%20or%20Nepal%20trip." className="at-cta-btn at-cta-primary" target="_blank" rel="noopener noreferrer"><span data-cms-field="cta-label">Plan My Trip on WhatsApp</span></a>
          <a href="#travel-home-form" className="at-cta-btn at-cta-secondary">Send Trip Enquiry</a>
        </div>
        <div className="travel-hero-secondary-links">
          <a href="#ai-trip-planner">Check Trip Plan &amp; Companion Fee</a>
          <Link href="/destinations?src=travel_home_banner">Explore India &amp; Nepal Destinations</Link>
        </div>
        <div style={{ marginTop: 8, padding: "7px 10px", borderRadius: 8, border: "1px solid #bbf7d0", background: "rgba(240,253,244,.94)", color: "#14532d", fontSize: 12, lineHeight: 1.45, fontWeight: 800 }}>
          Cancellation and date-rescheduling terms are confirmed in writing before any advance payment.
        </div>
        <div style={{ display: "inline-flex", alignItems: "center", gap: 8, marginTop: 10, borderRadius: 999, background: "rgba(255,255,255,.94)", color: "#17324f", padding: "5px 10px 5px 5px", boxShadow: "0 8px 20px rgba(15,23,42,.18)" }}>
          <img src="/images/Himanshuprofessional.jpeg" alt="Himanshu T., verified local tour guide" width={38} height={38} style={{ width: 38, height: 38, borderRadius: 999, objectFit: "cover", objectPosition: "center 18%" }} />
          <span style={{ lineHeight: 1.1 }}><strong style={{ display: "block", fontSize: 13 }}>Himanshu T.</strong><small style={{ color: "#64748b", fontSize: 10, fontWeight: 800 }}>Verified Local Tour Guide</small></span>
        </div>
        <TravelHomeErrorBoundary><TravelHeroSearchClient /></TravelHomeErrorBoundary>
      </section>

      <div
        className="home-container"
        style={{
          flexDirection: "column",
          padding: 0,
          width: "100%",
          maxWidth: "1540px",
        }}
      >
        <TravelHomeErrorBoundary>
          <PrivateToursSection />
        </TravelHomeErrorBoundary>

        <HomeRow
          id="personal-travel-host"
          imgSrc="/images/Himanshuprofessional.jpeg"
          imgAlt="Himanshu Tiwari, verified personal travel guide"
          imgStyle={{ objectFit: "cover", objectPosition: "center 18%" }}
          leftColWidth={320}
        >
          <p style={{ margin: "0 0 6px", color: "#0d47a1", fontWeight: 900 }}>Why Travelers Trust Me</p>
          <h2 style={{ margin: "0 0 8px" }}>Himanshu Tiwari</h2>
          <p style={{ color: "#1f2a44", lineHeight: 1.75, marginTop: 0 }}>
            <strong>Verified Local Tour Guide (GoWithGuide)</strong> · B.Tech/M.Tech Engineer · Founder of <strong>Terra Enterprises</strong>, GST Registered, Lucknow. Personally experienced across Lucknow, Varanasi, Ayodhya, Agra, Jaipur, Uttarakhand and Nepal.
          </p>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 8, margin: "12px 0" }}>
            {[
              ["/images/wiki/destinations/lucknow.jpg", "Lucknow Heritage"],
              ["/images/wiki/destinations/nainital.jpg", "Uttarakhand"],
              ["/images/wiki/destinations/kathmandu.jpg", "Nepal"],
            ].map(([src, label]) => (
              <figure key={label} style={{ margin: 0 }}>
                <img src={src} alt={`${label} travel photo`} style={{ width: "100%", height: 118, objectFit: "cover", borderRadius: 10, border: "1px solid #dbe4ef", display: "block" }} />
                <figcaption style={{ color: "#64748b", fontSize: 11, textAlign: "center", marginTop: 5, fontWeight: 800 }}>{label}</figcaption>
              </figure>
            ))}
          </div>
          <div style={{ padding: "12px 14px", borderRadius: 12, border: "1px solid #bbf7d0", background: "#f0fdf4", color: "#14532d", lineHeight: 1.65, fontWeight: 800 }}>
            <strong>Zero Hidden Commission</strong><br />You pay hotels and verified commercial AC cabs directly at actual bills. You only pay my transparent daily companion fee.
          </div>
          <a href="https://wa.me/919336254564?text=Hello%20Himanshu%2C%20please%20share%20your%20intro%20video%20and%20my%20trip%20call%20slots." target="_blank" rel="noopener noreferrer" style={{ display: "inline-block", marginTop: 12, color: "#0d47a1", fontWeight: 900, textDecoration: "underline" }}>
            60-second Intro Video — request via WhatsApp
          </a>
          <p style={{ margin: "10px 0", color: "#36515f", lineHeight: 1.65 }}>
            For trips starting outside Lucknow, the host's actual train/bus transit and simple stay are shared upfront with no hidden markup.
          </p>
        </HomeRow>

        <HomeRow
          id="ai-trip-planner"
          imgSrc="/images/travel11.jpeg"
          imgAlt="India and Nepal trip cost and route planner"
          imgStyle={{ objectFit: "cover" }}
          leftColWidth={320}
        >
          <p style={{ margin: "0 0 6px", color: "#0d47a1", fontWeight: 900 }}>Instant trip planning</p>
          <h2 style={{ margin: "0 0 8px" }}>Instant India & Nepal Trip + Companion Fee Estimator</h2>
          <p style={{ color: "#4a6071", lineHeight: 1.65, marginTop: 0 }}>
            Choose a circuit, duration and traveler group for a sample route and companion-fee estimate. Final plans, stops and costs are confirmed after a personal call.
          </p>
          <TravelHomeErrorBoundary>
            <TripPlannerClient />
          </TravelHomeErrorBoundary>
        </HomeRow>

        <HomeRow
          id="travel-booking-process"
          imgSrc="/images/travel11.jpeg"
          imgAlt="A clear process for planning and confirming a private India or Nepal trip"
          imgStyle={{ objectFit: "cover" }}
          leftColWidth={320}
        >
          <p style={{ margin: "0 0 6px", color: "#0d47a1", fontWeight: 900 }}>How booking works</p>
          <h2 style={{ marginTop: 0 }}>From enquiry to confirmed booking</h2>
          <div className="travel-booking-process-grid">
            <div className="travel-booking-process-step"><span>1</span><strong>Send your enquiry</strong><p>Share starting city, destinations, dates, group size and travel style.</p></div>
            <div className="travel-booking-process-step"><span>2</span><strong>Discuss your requirements</strong><p>Review route, pace, stays, transport and any family or senior-citizen needs.</p></div>
            <div className="travel-booking-process-step"><span>3</span><strong>Receive a written plan</strong><p>Get a practical route and clear cost breakdown for the agreed services.</p></div>
            <div className="travel-booking-process-step"><span>4</span><strong>Confirm before booking</strong><p>Confirm inclusions and payment terms in writing before your trip is booked.</p></div>
          </div>
          <p style={{ margin: "10px 0 0", color: "#4a6071", lineHeight: 1.55, fontSize: 13 }}>
            An optional free 10-minute introductory call may be arranged on WhatsApp. No booking payment or commitment is required for an enquiry.
          </p>
        </HomeRow>

        <HomeRow
          id="travel-home-form"
          imgSrc="/images/travel12.jpeg"
          imgAlt="Share your destination and request a custom India or Nepal plan"
          imgStyle={{ objectFit: "cover" }}
          leftColWidth={320}
        >
          <h2 style={{ marginTop: 0 }}>Tell me your starting city and route</h2>
          <p style={{ color: "#4a6071", lineHeight: 1.65, marginTop: 0 }}>
            Send a custom India or Nepal trip enquiry. I will follow up with a practical route, advance dates and transparent cost structure.
          </p>
          <a
            href="https://wa.me/919336254564?text=Hello%20Himanshu%2C%20I%20want%20to%20send%20a%20trip%20enquiry.%20Please%20guide%20me%20with%20availability%2C%20route%20options%20and%20the%20next%20step."
            target="_blank"
            rel="noopener noreferrer"
            className="travel-enquiry-whatsapp"
          >
            Send Enquiry on WhatsApp
          </a>
          <TravelHomeErrorBoundary>
            <TravelHomeLeadClient />
          </TravelHomeErrorBoundary>
        </HomeRow>

        <HomeRow
          id="advance-booking"
          imgSrc="/images/bmw2.jpeg"
          imgAlt="Advance travel booking and cancellation policy"
          imgStyle={{ objectFit: "cover" }}
          leftColWidth={320}
        >
          <p style={{ margin: "0 0 6px", color: "#0d47a1", fontWeight: 900 }}>Simple 3-step advance booking</p>
          <h2 style={{ marginTop: 0 }}>Plan with clarity. Travel with peace of mind.</h2>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: 12 }}>
            <div style={{ border: "1px solid #d7e1ec", borderRadius: 12, padding: 14, background: "#fcfdff" }}>
              <strong style={{ color: "#0d366e" }}>Step 1 · Free 10-Minute Video Call</strong>
              <p style={{ margin: "8px 0 0", color: "#4a6071", lineHeight: 1.65 }}>Discuss dates, family or senior-citizen needs, route, budget and preferences before paying anything.</p>
            </div>
            <div style={{ border: "1px solid #d7e1ec", borderRadius: 12, padding: 14, background: "#fcfdff" }}>
              <strong style={{ color: "#0d366e" }}>Step 2 · Confirm Your Advance Payment Terms</strong>
              <p style={{ margin: "8px 0 0", color: "#4a6071", lineHeight: 1.65 }}>UPI/Razorpay for India and PayPal/Card for international travelers.</p>
            </div>
            <div style={{ border: "1px solid #bfe0ca", borderRadius: 12, padding: 14, background: "#effaf4" }}>
              <strong style={{ color: "#14532d" }}>Step 3 · Stress-Free Travel Together</strong>
              <p style={{ margin: "8px 0 0", color: "#4a6071", lineHeight: 1.65 }}>I meet you at your starting or destination city and coordinate the agreed route, stays and local support.</p>
            </div>
          </div>
        </HomeRow>

        <HomeRow
          id="travel-home-popular"
          imgSrc="/images/bmw3.jpeg"
          imgAlt="Popular private guide circuits across India and Nepal"
          imgStyle={{ objectFit: "cover" }}
          leftColWidth={320}
        >
          <h2 style={{ marginTop: 0 }}>Popular advance-booking circuits</h2>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 10 }}>
            {[
              "Lucknow + Ayodhya + Varanasi",
              "Taj Mahal Agra + Jaipur extension",
              "Nainital, Uttarakhand and hill-family routes",
              "Kathmandu + Nepal overland border circuit",
              "Senior-citizen or family-friendly spiritual yatra",
              "Custom route from your starting city",
            ].map((item) => (
              <div key={item} style={{ border: "1px solid #d7e1ec", borderRadius: 10, padding: "10px 12px", color: "#1f2a44", background: "#fcfdff", fontWeight: 700 }}>{item}</div>
            ))}
          </div>
        </HomeRow>

        <HomeRow
          id="travel-home-links"
          imgSrc="/images/travel12.jpeg"
          imgAlt="Helpful links for personal guide and travel planning"
          imgStyle={{ objectFit: "cover" }}
          leftColWidth={320}
        >
          <h2 style={{ marginTop: 0 }}>Start here</h2>
          <ul style={{ color: "#1f2a44", lineHeight: 1.9, margin: 0, paddingLeft: 20 }}>
            <li><Link href="#personal-travel-host" style={{ color: "#1976d2", textDecoration: "underline" }}>Pan-India & Nepal Private Guide</Link></li>
            <li><Link href="#ai-trip-planner" style={{ color: "#1976d2", textDecoration: "underline" }}>AI Trip & Cost Planner</Link></li>
            <li><Link href="/travel-guide" style={{ color: "#1976d2", textDecoration: "underline" }}>Complete Travel Guide</Link></li>
            <li><Link href="/taj-mahal-agra-from-lucknow" style={{ color: "#1976d2", textDecoration: "underline" }}>Taj Mahal & Agra from Lucknow</Link></li>
            <li><Link href="/cab" style={{ color: "#1976d2", textDecoration: "underline" }}>Cab Booking</Link></li>
            <li><Link href="/hotels" style={{ color: "#1976d2", textDecoration: "underline" }}>Property & Hotels</Link></li>
            <li><a href="https://gowithguide.com/india/tour/lucknow-lucknow-evening-food-crawl-chowk-to-aminabad-22837" target="_blank" rel="noopener noreferrer" style={{ color: "#1976d2", textDecoration: "underline" }}>GoWithGuide: Lucknow Evening Food Crawl</a></li>
            <li><a href="https://gowithguide.com/supplier/97371" target="_blank" rel="noopener noreferrer" style={{ color: "#1976d2", textDecoration: "underline" }}>GoWithGuide Profile</a></li>
          </ul>
        </HomeRow>
      </div>

      <div className="travel-mobile-sticky-actions">
        <a
          href="https://wa.me/919336254564?text=Hello%20Himanshu%2C%20I%20want%20to%20book%20a%20free%2010-minute%20intro%20call%20for%20my%20India%20or%20Nepal%20trip."
          target="_blank"
          rel="noopener noreferrer"
          className="travel-mobile-sticky-whatsapp"
        >WhatsApp Now</a>
        <a
          href="https://wa.me/919336254564?text=Hello%20Himanshu%2C%20please%20share%20a%20slot%20for%20a%20free%2010-minute%20video%20call."
          target="_blank"
          rel="noopener noreferrer"
          className="travel-mobile-sticky-call"
        >Free 10-Min Call</a>
      </div>

      <noscript>
        <div style={{ margin: "12px", padding: "12px", borderRadius: 10, border: "1px solid #bfdbfe", background: "#eff6ff", color: "#1e3a8a", lineHeight: 1.6 }}>
          Trip planning and WhatsApp booking are available. Contact Himanshu Tiwari at <a href="https://wa.me/919336254564" style={{ color: "#166534", fontWeight: 900 }}>+91 9336254564</a>.
        </div>
      </noscript>
    </main>
  );
}
