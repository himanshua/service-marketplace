import Link from "next/link";

const SITE_URL = "https://travel.aheadterra.com";
const PAGE_URL = `${SITE_URL}/travel`;

const TRAVEL_SERVICE_JSON_LD = {
  "@context": "https://schema.org",
  "@type": "TravelAgency",
  name: "AheadTerra Travel",
  url: PAGE_URL,
  areaServed: [
    { "@type": "City", name: "Lucknow" },
    { "@type": "State", name: "Uttar Pradesh" },
    { "@type": "Country", name: "India" },
  ],
  serviceType: ["Cab booking", "Outstation travel", "Hotel booking support", "Local tour discovery"],
  hasOfferCatalog: {
    "@type": "OfferCatalog",
    name: "Travel services in Lucknow and nearby areas",
    itemListElement: [
      { "@type": "Offer", itemOffered: { "@type": "Service", name: "Cab and live location support" } },
      { "@type": "Offer", itemOffered: { "@type": "Service", name: "Hotel booking request assistance" } },
      { "@type": "Offer", itemOffered: { "@type": "Service", name: "Guided tour reference links" } },
      { "@type": "Offer", itemOffered: { "@type": "Service", name: "Custom Lucknow and Uttar Pradesh itinerary guidance" } },
    ],
  },
};

const GOWITHGUIDE_ITEM_LIST_JSON_LD = {
  "@context": "https://schema.org",
  "@type": "ItemList",
  name: "GoWithGuide Links for Lucknow",
  itemListElement: [
    {
      "@type": "ListItem",
      position: 1,
      name: "Lucknow Evening Food Crawl Tour",
      url: "https://gowithguide.com/india/tour/lucknow-lucknow-evening-food-crawl-chowk-to-aminabad-22837",
    },
    {
      "@type": "ListItem",
      position: 2,
      name: "GoWithGuide Profile",
      url: "https://gowithguide.com/supplier/97371",
    },
  ],
};

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: "Travel in Lucknow, Uttar Pradesh | Cabs, Hotels and Tours | AheadTerra",
  description:
    "Book local and outstation travel support in Lucknow, Uttar Pradesh, and nearby areas. Request cabs, hotel bookings, trusted tour links, and complete city-wise itinerary guidance from one page.",
  alternates: {
    canonical: "/travel",
  },
  keywords: [
    "travel in Lucknow",
    "Lucknow cab booking",
    "Uttar Pradesh travel support",
    "hotel booking Lucknow",
    "outstation cab Lucknow",
    "Lucknow tour links",
    "GoWithGuide Lucknow",
    "Lucknow Evening Food Crawl",
    "GoWithGuide profile",
    "AheadTerra travel",
    "Lucknow travel guide",
    "Ayodhya Varanasi Agra itinerary",
  ],
  openGraph: {
    title: "Travel in Lucknow, Uttar Pradesh | AheadTerra",
    description:
      "Cab, hotel, and tour support for Lucknow and nearby Uttar Pradesh areas. Start with quick links and request help fast.",
    url: PAGE_URL,
    siteName: "AheadTerra",
    type: "website",
  },
  twitter: {
    card: "summary",
    title: "Travel in Lucknow, Uttar Pradesh | AheadTerra",
    description:
      "Request cabs, hotels, and local tour support for Lucknow and nearby areas from one travel hub.",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function TravelHubPage() {
  return (
    <main className="home-main" style={{ maxWidth: 980, margin: "28px auto", padding: "0 14px" }}>
      <h1 style={{ marginBottom: 8 }}>Travel & Booking</h1>
      <p style={{ color: "#1f2a44", lineHeight: 1.7, marginTop: 0 }}>
        Use one travel hub for Lucknow, Uttar Pradesh and nearby regions. Request cab support, hotel booking help,
        and trusted local tour links.
      </p>

      <section
        style={{
          marginTop: 18,
          padding: 18,
          border: "1px solid #cfd8e3",
          borderRadius: 14,
          background: "linear-gradient(125deg, #f4f8ff 0%, #f7fff7 100%)",
        }}
      >
        <h2 style={{ marginTop: 0, color: "#0d2a56" }}>Service area</h2>
        <p style={{ marginTop: 8, color: "#1f2a44", lineHeight: 1.7 }}>
          We currently support travel requests for <strong>Lucknow</strong>, <strong>Uttar Pradesh</strong>, and
          nearby areas. If your route starts in or around Lucknow, share your trip details and we will guide you on
          the best next step.
        </p>
        <div
          style={{
            marginTop: 10,
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
            gap: 10,
          }}
        >
          {["Lucknow local rides", "Outstation from Lucknow", "Uttar Pradesh nearby coverage"].map((item) => (
            <div
              key={item}
              style={{
                border: "1px solid #c6d5ea",
                borderRadius: 10,
                background: "#fff",
                padding: "10px 12px",
                color: "#1f2a44",
                fontWeight: 800,
              }}
            >
              {item}
            </div>
          ))}
        </div>
      </section>

      <section style={{ marginTop: 18, padding: 16, border: "1px solid #cbd6e2", background: "#fff" }}>
        <h2 style={{ marginTop: 0 }}>Quick links</h2>
        <ul style={{ color: "#1f2a44", lineHeight: 1.9, margin: 0, paddingLeft: 20 }}>
          <li>
            <Link href="/travel-guide" style={{ color: "#1976d2", textDecoration: "underline" }}>
              Complete Travel Guide (Lucknow, Kanpur, Ayodhya, Varanasi, Agra)
            </Link>
          </li>
          <li>
            <Link href="/taj-mahal-agra-from-lucknow" style={{ color: "#1976d2", textDecoration: "underline" }}>
              Taj Mahal & Agra from Lucknow (City-wise planning)
            </Link>
          </li>
          <li>
            <Link href="/cab" style={{ color: "#1976d2", textDecoration: "underline" }}>
              Cab / Live Location (Lucknow)
            </Link>
          </li>
          <li>
            <Link href="/hotels" style={{ color: "#1976d2", textDecoration: "underline" }}>
              Hotel Booking Request (Lucknow & nearby cities)
            </Link>
          </li>
        </ul>
      </section>

      <section style={{ marginTop: 18, padding: 16, border: "1px solid #cbd6e2", background: "#fff" }}>
        <h2 style={{ marginTop: 0 }}>GoWithGuide</h2>
        <p style={{ marginTop: 0, color: "#1f2a44", lineHeight: 1.7 }}>
          If you want a more local, culture-first experience in Lucknow, these two GoWithGuide links are the best
          place to start. One takes you directly to the evening food crawl, and the other opens the full guide
          profile so you can review background, style, and availability.
        </p>
        <ul style={{ color: "#1f2a44", lineHeight: 1.9, margin: 0, paddingLeft: 20 }}>
          <li>
            <a
              href="https://gowithguide.com/india/tour/lucknow-lucknow-evening-food-crawl-chowk-to-aminabad-22837"
              target="_blank"
              rel="noopener noreferrer"
              style={{ color: "#1976d2", textDecoration: "underline" }}
            >
              Lucknow Evening Food Crawl Tour
            </a>
          </li>
          <li>
            <a
              href="https://gowithguide.com/supplier/97371"
              target="_blank"
              rel="noopener noreferrer"
              style={{ color: "#1976d2", textDecoration: "underline" }}
            >
              GoWithGuide Profile
            </a>
          </li>
        </ul>
        <p style={{ margin: "10px 0 0 0", color: "#4a6071", lineHeight: 1.65 }}>
          Travelers usually find this page while searching for <strong>GoWithGuide Lucknow</strong>,
          <strong> Lucknow Evening Food Crawl Tour</strong>, or a direct <strong>GoWithGuide profile</strong> link,
          so we have kept these references here for quick access.
        </p>
      </section>

      <section style={{ marginTop: 18, padding: 16, border: "1px solid #cbd6e2", background: "#fff" }}>
        <h2 style={{ marginTop: 0 }}>How it works</h2>
        <ol style={{ color: "#1f2a44", lineHeight: 1.8, margin: 0, paddingLeft: 20 }}>
          <li>Choose cab, hotel, or tour link from the sections above.</li>
          <li>Share your route or stay details so we can respond faster.</li>
          <li>Confirm on call or WhatsApp and proceed with your booking plan.</li>
        </ol>
        <p style={{ margin: "10px 0 0 0", color: "#4a6071", lineHeight: 1.65 }}>
          Common searches this page serves: <strong>cab booking in Lucknow</strong>, <strong>hotel booking in
          Lucknow</strong>, <strong>travel support in Uttar Pradesh</strong>, and <strong>complete guide in
          Lucknow for Indians and foreign visitors</strong>.
        </p>
      </section>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "WebPage",
            name: "Travel in Lucknow, Uttar Pradesh | AheadTerra",
            url: PAGE_URL,
          }),
        }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(TRAVEL_SERVICE_JSON_LD) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(GOWITHGUIDE_ITEM_LIST_JSON_LD) }}
      />
    </main>
  );
}
