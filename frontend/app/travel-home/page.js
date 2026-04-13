import Link from "next/link";

const SITE_URL = "https://travel.aheadterra.com";

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: "Travel Home | AheadTerra",
  description:
    "Travel home for Lucknow and nearby Uttar Pradesh areas. Start with cab support, hotel requests, and curated local tour links.",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    title: "Travel Home | AheadTerra",
    description:
      "Start your Lucknow travel plan with cabs, hotel support, and curated local experiences.",
    url: SITE_URL,
    type: "website",
  },
};

export default function TravelHomePage() {
  return (
    <main className="home-main" style={{ maxWidth: 980, margin: "28px auto", padding: "0 14px" }}>
      <h1 style={{ marginBottom: 8 }}>Travel Home</h1>
      <p style={{ color: "#1f2a44", lineHeight: 1.7, marginTop: 0 }}>
        Welcome to AheadTerra Travel. This is your quick starting point for Lucknow and nearby Uttar Pradesh travel
        support.
      </p>

      <section style={{ marginTop: 18, padding: 16, border: "1px solid #cbd6e2", background: "#fff" }}>
        <h2 style={{ marginTop: 0 }}>Start here</h2>
        <ul style={{ color: "#1f2a44", lineHeight: 1.9, margin: 0, paddingLeft: 20 }}>
          <li>
            <Link href="/travel" style={{ color: "#1976d2", textDecoration: "underline" }}>
              Travel Services Hub
            </Link>
          </li>
          <li>
            <Link href="/travel-guide" style={{ color: "#1976d2", textDecoration: "underline" }}>
              Complete Travel Guide (Ask City)
            </Link>
          </li>
          <li>
            <Link href="/taj-mahal-agra-from-lucknow" style={{ color: "#1976d2", textDecoration: "underline" }}>
              Taj Mahal & Agra from Lucknow
            </Link>
          </li>
          <li>
            <Link href="/travel-partner" style={{ color: "#1976d2", textDecoration: "underline" }}>
              Become a Travel Partner
            </Link>
          </li>
          <li>
            <Link href="/cab" style={{ color: "#1976d2", textDecoration: "underline" }}>
              Cab / Live Location
            </Link>
          </li>
          <li>
            <Link href="/hotels" style={{ color: "#1976d2", textDecoration: "underline" }}>
              Hotel Booking Request
            </Link>
          </li>
          <li>
            <a
              href="https://gowithguide.com/india/tour/lucknow-lucknow-evening-food-crawl-chowk-to-aminabad-22837"
              target="_blank"
              rel="noopener noreferrer"
              style={{ color: "#1976d2", textDecoration: "underline" }}
            >
              GoWithGuide: Lucknow Evening Food Crawl
            </a>
          </li>
        </ul>
      </section>
    </main>
  );
}
