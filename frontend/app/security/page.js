import { HomeRow } from "../components/HomeRow";

const SITE_URL = "https://security.aheadterra.com";

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: "Security Services | AheadTerra",
  description:
    "Security services enquiry page. Share your requirements and location to get a callback/quote.",
  keywords: [
    "security services enquiry",
    "security consulting aheadterra",
    "site security callback quote",
    "risk and protection services",
    "security support india",
  ],
  alternates: {
    canonical: "/",
  },
  openGraph: {
    title: "Security Services | AheadTerra",
    description: "Security services enquiry page. Share your requirements and location to get a callback/quote.",
    url: SITE_URL,
    siteName: "AheadTerra",
    type: "website",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function SecurityPage() {
  return (
    <main className="profile-main home-main at-landing-shell">
      <section data-cms-section="hero" className="at-landing-banner">
        <p className="at-landing-banner-kicker">AheadTerra Landing</p>
        <h1 data-cms-field="title" className="at-landing-banner-title">AheadTerra Security Services</h1>
        <p data-cms-field="subtitle" className="at-landing-banner-text">
          Share your security-related requirements and get guided support with practical next steps.
        </p>
        <div className="at-landing-banner-actions">
          <a href="mailto:himanshu@aheadterra.com" className="at-cta-btn at-cta-primary">Start Now</a>
          <a href="/standards" className="at-cta-btn at-cta-secondary">Explore More</a>
        </div>
      </section>

      <div className="home-container" style={{ flexDirection: "column", padding: 0 }}>
        <HomeRow
          id="security-main"
          imgSrc="/images/Himanshu-Tiwari.png"
          imgAlt="Security services by AheadTerra"
          leftColWidth={320}
          imgStyle={{ objectFit: "cover" }}
        >
          <h1 style={{ marginBottom: 8 }}>Security Services</h1>
          <p style={{ color: "#1f2a44", lineHeight: 1.7, marginTop: 0 }}>
            For security-related requirements, share your details and we will respond with availability and next steps.
          </p>

          <h2 style={{ marginTop: 14 }}>Contact</h2>
          <p style={{ color: "#1f2a44", lineHeight: 1.7, marginTop: 0 }}>
            Email: <a href="mailto:himanshu@aheadterra.com" style={{ color: "#1976d2" }}>himanshu@aheadterra.com</a>
          </p>
        </HomeRow>
      </div>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "WebPage",
            name: "Security Services | AheadTerra",
            url: SITE_URL,
          }),
        }}
      />
    </main>
  );
}
