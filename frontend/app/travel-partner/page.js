import TravelPartnerClient from "./TravelPartnerClient";
import { HomeRow } from "../components/HomeRow";

const SITE_URL = "https://travel.aheadterra.com";
const PAGE_URL = `${SITE_URL}/travel-partner`;

const PARTNER_JSON_LD = {
  "@context": "https://schema.org",
  "@type": "WebPage",
  name: "Become a Travel Partner in Lucknow | AheadTerra",
  url: PAGE_URL,
  description:
    "Join AheadTerra as a travel partner in Lucknow and nearby Uttar Pradesh areas for cab, hotel, and local experience leads.",
};

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: "Become a Travel Partner in Lucknow | AheadTerra",
  description:
    "Earn with AheadTerra Travel by joining as a cab operator, hotel partner, local guide, or tour organizer in Lucknow and nearby Uttar Pradesh locations.",
  alternates: {
    canonical: "/travel-partner",
  },
  keywords: [
    "travel partner Lucknow",
    "cab partner Lucknow",
    "hotel partner Lucknow",
    "local guide partner Uttar Pradesh",
    "tour partner opportunities",
    "earn with travel leads",
  ],
  openGraph: {
    title: "Become a Travel Partner in Lucknow | AheadTerra",
    description:
      "Join the AheadTerra partner network and receive qualified travel leads for Lucknow and nearby areas.",
    url: PAGE_URL,
    type: "website",
  },
};

export default function TravelPartnerPage() {
  return (
    <main data-cms-section="hero" className="profile-main home-main">
      <div className="home-container" style={{ flexDirection: "column", padding: 0 }}>
        <HomeRow id="travel-partner-intro" imgSrc="/images/Travel9.jpg" imgAlt="Become a travel partner in Lucknow" imgStyle={{ objectFit: "cover" }} leftColWidth={320}>
          <h1 data-cms-field="title" style={{ marginBottom: 8 }}>Become a Travel Partner</h1>
          <p data-cms-field="subtitle" style={{ color: "#1f2a44", lineHeight: 1.7, marginTop: 0 }}>
            We are building a reliable partner network in Lucknow and nearby Uttar Pradesh. If you run cabs, manage
            rooms, or offer local experiences, we can connect you with demand-focused travel leads.
          </p>
          <h2 style={{ marginTop: 10 }}>Why partner with AheadTerra</h2>
          <ul style={{ color: "#1f2a44", lineHeight: 1.9, margin: 0, paddingLeft: 20 }}>
            <li>Consistent incoming enquiries from users searching travel support in Lucknow.</li>
            <li>Clear lead context so response time and conversion quality improve.</li>
            <li>Flexible partner categories: cab, hotel, guide, and local experience operators.</li>
          </ul>
        </HomeRow>

        <HomeRow id="travel-partner-form" imgSrc="/images/bmw2.jpeg" imgAlt="Submit partner application" imgStyle={{ objectFit: "cover" }} leftColWidth={320}>
          <h2 style={{ marginTop: 0 }}>Partner application</h2>
          <p style={{ marginTop: 0, color: "#4a6071", lineHeight: 1.65 }}>
            Submit your details below. We review each request and get back with next steps for onboarding.
          </p>
          <TravelPartnerClient />
        </HomeRow>
      </div>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(PARTNER_JSON_LD) }}
      />
    </main>
  );
}
