import { HomeRow } from "../components/HomeRow";

const SITE_URL = "https://astro.aheadterra.com";
const PAGE_PATH = "/gochara-transit-main-page";
const PAGE_URL = `${SITE_URL}${PAGE_PATH}`;
const OG_IMAGE = "/images/nakshatra-wheel.png";

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: "Gochara Transit Main Page 2026 | Planetwise Transit Guide in Jyotisha | AheadTerra",
  description:
    "Understand gochara (transit) in Jyotisha with practical rules for Shani, Guru, Rahu-Ketu, bhava effects, and dasha coordination, with general and 2026 planetwise transit links.",
  keywords: [
    "gochara transit main page",
    "gochara transit 2026",
    "gochara in jyotisha",
    "planet transit 2026 vedic astrology",
    "surya transit 2026",
    "chandra transit 2026",
    "mangala transit 2026",
    "budha transit 2026",
    "guru transit 2026",
    "shukra transit 2026",
    "shani transit 2026",
    "rahu ketu transit 2026",
    "shani transit meaning",
    "guru transit effects",
    "rahu ketu transit",
    "transit and dasha timing",
    "vedic astrology transit guide",
  ],
  alternates: {
    canonical: PAGE_URL,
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
  category: "Vedic Astrology Transit",
  creator: "AheadTerra",
  publisher: "Terra Enterprises",
  applicationName: "AheadTerra",
  openGraph: {
    title: "Gochara Transit Main Page 2026 | AheadTerra",
    description:
      "A practical transit map with planetwise general sources and 2026 links: combine dasha + transit for stronger event windows.",
    url: PAGE_URL,
    type: "article",
    siteName: "AheadTerra",
    images: [
      {
        url: OG_IMAGE,
        width: 1200,
        height: 630,
        alt: "Gochara transit main page",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Gochara Transit Main Page 2026 | AheadTerra",
    description: "Track Surya to Rahu-Ketu with practical Jyotisha interpretation plus dedicated 2026 transit links.",
    images: [OG_IMAGE],
  },
};

export default function GocharaTransitMainPage() {
  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: "https://aheadterra.com/" },
      { "@type": "ListItem", position: 2, name: "Gochara Transit Main Page", item: PAGE_URL },
    ],
  };

  const articleJsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: "Gochara Transit Main Page",
    description:
      "Original practical framework for reading transits in Jyotisha using natal promise, dasha context, and graha movement.",
    mainEntityOfPage: PAGE_URL,
    image: [`${SITE_URL}${OG_IMAGE}`],
    author: { "@type": "Person", name: "Himanshu Tiwari" },
    publisher: { "@type": "Organization", name: "AheadTerra" },
  };

  const transitRows = [
    {
      title: "Surya Transit",
      pace: "~1 month per rashi",
      focus: "Authority, visibility, confidence, leadership themes.",
      generalTransitUrl: "https://barbarapijan.com/bpa/Gochara_Shani/1GocharaTransits_mainpage.htm#Surya",
      transit2026Url: "https://astromnc.blogspot.com/search?q=sun+transit+2026",
    },
    {
      title: "Chandra Transit",
      pace: "~2.25 days per rashi",
      focus: "Mood rhythm, family sensitivity, short-cycle mind fluctuations.",
      generalTransitUrl: "https://barbarapijan.com/bpa/Gochara_Shani/1GocharaTransits_mainpage.htm#Chandra",
      transit2026Url: "https://astromnc.blogspot.com/search?q=moon+transit+2026",
    },
    {
      title: "Mangala Transit",
      pace: "~45 days average (varies)",
      focus: "Action pressure, courage, conflict style, quick decisions.",
      generalTransitUrl: "https://barbarapijan.com/bpa/Gochara_Shani/1GocharaTransits_mainpage.htm#Mangala",
      transit2026Url: "https://astromnc.blogspot.com/search?q=mars+transit+2026",
    },
    {
      title: "Budha Transit",
      pace: "Fast and variable",
      focus: "Communication, paperwork, trade decisions, analysis speed.",
      generalTransitUrl: "https://barbarapijan.com/bpa/Gochara_Shani/1GocharaTransits_mainpage.htm#Budha",
      transit2026Url: "https://astromnc.blogspot.com/search?q=mercury+transit+2026",
    },
    {
      title: "Guru Transit",
      pace: "~1 year per rashi",
      focus: "Expansion, learning, blessings, mentorship and growth windows.",
      generalTransitUrl: "https://barbarapijan.com/bpa/Gochara_Shani/1GocharaTransits_mainpage.htm#Guru",
      transit2026Url: "https://astromnc.blogspot.com/search?q=jupiter+transit+2026",
    },
    {
      title: "Shukra Transit",
      pace: "~1 month average (varies)",
      focus: "Relationship tone, harmony, comfort, values and spending.",
      generalTransitUrl: "https://barbarapijan.com/bpa/Gochara_Shani/1GocharaTransits_mainpage.htm#Shukra",
      transit2026Url: "https://astromnc.blogspot.com/search?q=venus+transit+2026",
    },
    {
      title: "Shani Transit",
      pace: "~2.5 years per rashi",
      focus: "Responsibility, delays, maturity tests, stable long-term outcomes.",
      generalTransitUrl: "https://barbarapijan.com/bpa/Gochara_Shani/1GocharaTransits_mainpage.htm#Shani",
      transit2026Url: "https://astromnc.blogspot.com/search?q=saturn+transit+2026",
    },
    {
      title: "Rahu-Ketu Transit",
      pace: "~18 months per axis",
      focus: "Desire vs detachment axis, life redirection, sudden shifts.",
      generalTransitUrl: "https://barbarapijan.com/bpa/Gochara_Shani/1GocharaTransits_mainpage.htm#Rahu",
      transit2026Url: "https://astromnc.blogspot.com/search?q=rahu+ketu+transit+2026",
    },
  ];

  const interpretationSteps = [
    "Start with natal promise: transits activate what the birth chart already supports.",
    "Match transit with current mahadasha and antardasha for event strength.",
    "Track slow movers first: Shani, Guru, Rahu-Ketu before fast daily triggers.",
    "Read by bhava and rashi together, then confirm with practical life context.",
    "Use transit windows for timing decisions, not fear-based predictions.",
  ];

  return (
    <main style={{ width: "min(1080px, 96vw)", margin: "16px auto 28px", padding: "12px", background: "#ffffff" }}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(articleJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }} />

      <section data-cms-section="hero" style={{ border: "1px solid #dbe4f0", borderRadius: 12, overflow: "hidden", background: "#ffffff" }}>
        <HomeRow
          leftColWidth={240}
          minHeight={170}
          imgSrc="/images/nakshatra-wheel.png"
          imgAlt="Transit wheel in Jyotisha"
          imgStyle={{ height: 145, maxHeight: 145, objectFit: "contain" }}
          leftContent={<strong style={{ color: "#0f172a", fontSize: 14 }}>Gochara Transit</strong>}
        >
          <h1 data-cms-field="title" style={{ margin: "0 0 8px", color: "#111827", fontSize: 30, lineHeight: 1.2 }}>Gochara Transit Main Page</h1>
          <p data-cms-field="subtitle" style={{ margin: 0, color: "#334155", fontSize: 15, lineHeight: 1.65 }}>
            Gochara means the movement of graha through rashi and bhava over time. In practical Jyotisha reading, transit results become strongest when they align with dasha timing and natal chart promise.
          </p>
        </HomeRow>

        <HomeRow
          leftColWidth={240}
          minHeight={185}
          imgSrc="/images/career.jpg"
          imgAlt="Timing and transit analysis"
          imgStyle={{ height: 150, maxHeight: 150, objectFit: "cover", borderRadius: 8 }}
          leftContent={<strong style={{ color: "#0f172a", fontSize: 14 }}>How to Read Transit</strong>}
        >
          <h2 style={{ margin: "0 0 8px", color: "#111827", fontSize: 22, lineHeight: 1.25 }}>Transit Priority Framework</h2>
          <ul style={{ margin: 0, paddingLeft: 18, color: "#334155", lineHeight: 1.7 }}>
            {interpretationSteps.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ul>
        </HomeRow>

        <HomeRow leftColWidth={240} minHeight={210} leftContent={<strong style={{ color: "#0f172a", fontSize: 14 }}>Graha Transit Overview</strong>}>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 8 }}>
            {transitRows.map((row) => (
              <div key={row.title} style={{ border: "1px solid #e2e8f0", borderRadius: 10, padding: "8px 9px", background: "#f8fbff" }}>
                <p style={{ margin: "0 0 4px", fontWeight: 800, fontSize: 14, color: "#0f172a" }}>{row.title}</p>
                <p style={{ margin: "0 0 4px", color: "#1e3a8a", fontSize: 11, fontWeight: 700 }}>{row.pace}</p>
                <p style={{ margin: 0, color: "#334155", fontSize: 12, lineHeight: 1.55 }}>{row.focus}</p>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 7 }}>
                  <a
                    href={row.generalTransitUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      textDecoration: "none",
                      border: "1px solid #cbd5e1",
                      borderRadius: 999,
                      padding: "4px 8px",
                      color: "#1e3a8a",
                      fontWeight: 700,
                      fontSize: 11,
                      background: "#ffffff",
                    }}
                  >
                    General Transit Source
                  </a>
                  <a
                    href={row.transit2026Url}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      textDecoration: "none",
                      border: "1px solid #cbd5e1",
                      borderRadius: 999,
                      padding: "4px 8px",
                      color: "#0f766e",
                      fontWeight: 700,
                      fontSize: 11,
                      background: "#ffffff",
                    }}
                  >
                    2026 Transit Source
                  </a>
                </div>
              </div>
            ))}
          </div>
        </HomeRow>

        <HomeRow leftColWidth={240} minHeight={160} leftContent={<strong style={{ color: "#0f172a", fontSize: 14 }}>Core Gochara Links</strong>}>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 8 }}>
            <a href="/9-graha-in-jyotisha-main-page" style={{ textDecoration: "none", border: "1px solid #cbd5e1", borderRadius: 10, padding: "8px 10px", color: "#1e3a8a", fontWeight: 700, fontSize: 13, background: "#f8fafc" }}>
              Open 9 Graha Main Page
            </a>
            <a href="/16-7th-house-marriage-vedic-astrology" style={{ textDecoration: "none", border: "1px solid #cbd5e1", borderRadius: 10, padding: "8px 10px", color: "#1e3a8a", fontWeight: 700, fontSize: 13, background: "#f8fafc" }}>
              Read Bhava Application Page
            </a>
            <a href="https://astro.aheadterra.com/online-astrology-consultation" style={{ textDecoration: "none", border: "1px solid #cbd5e1", borderRadius: 10, padding: "8px 10px", color: "#1e3a8a", fontWeight: 700, fontSize: 13, background: "#f8fafc" }}>
              Book Transit Consultation
            </a>
          </div>
        </HomeRow>

        <HomeRow leftColWidth={240} minHeight={130} leftContent={<strong style={{ color: "#0f172a", fontSize: 14 }}>Navigation</strong>}>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            <a
              href="https://aheadterra.com/"
              style={{
                display: "inline-block",
                textDecoration: "none",
                background: "#0f766e",
                color: "#ffffff",
                borderRadius: 10,
                padding: "10px 14px",
                fontWeight: 800,
              }}
            >
              Back To Home Page
            </a>
            <a
              href="https://astro.aheadterra.com/"
              style={{
                display: "inline-block",
                textDecoration: "none",
                background: "#1d4ed8",
                color: "#ffffff",
                borderRadius: 10,
                padding: "10px 14px",
                fontWeight: 800,
              }}
            >
              Explore Astrology Home
            </a>
          </div>
        </HomeRow>
      </section>
    </main>
  );
}
