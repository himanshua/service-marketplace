import Link from "next/link";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://aheadterra.com";

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: "Travel & Booking | AheadTerra",
  description:
    "Cab/outstation travel and hotel booking requests. Track live car location and request booking confirmation on WhatsApp/call.",
  alternates: {
    canonical: "/travel",
  },
  openGraph: {
    title: "Travel & Booking | AheadTerra",
    description:
      "Cab/outstation travel and hotel booking requests. Track live car location and request booking confirmation on WhatsApp/call.",
    url: `${SITE_URL}/travel`,
    siteName: "AheadTerra",
    type: "website",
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
        Use these tools to request travel/hotel bookings or track a live car location.
      </p>

      <section style={{ marginTop: 18, padding: 16, border: "1px solid #cbd6e2", background: "#fff" }}>
        <h2 style={{ marginTop: 0 }}>Quick links</h2>
        <ul style={{ color: "#1f2a44", lineHeight: 1.9, margin: 0, paddingLeft: 20 }}>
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

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "WebPage",
            name: "Travel & Booking | AheadTerra",
            url: "https://aheadterra.com/travel",
          }),
        }}
      />
    </main>
  );
}
