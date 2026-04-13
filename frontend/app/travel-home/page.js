import Image from "next/image";
import Link from "next/link";
import TravelHomeLeadClient from "./TravelHomeLeadClient";

const SITE_URL = "https://travel.aheadterra.com";

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: "Travel Home | AheadTerra",
  description:
    "Travel home with custom India itinerary planning by Himanshu Tiwari. Share where in India you want to go and get route, car, hotel, and support guidance by email and WhatsApp.",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    title: "Travel Home | AheadTerra",
    description:
      "Plan your India trip from any city with custom routes, car support, and practical local guidance.",
    url: SITE_URL,
    type: "website",
  },
};

export default function TravelHomePage() {
  return (
    <main className="home-main" style={{ maxWidth: 980, margin: "28px auto", padding: "0 14px" }}>
      <section
        style={{
          marginTop: 2,
          padding: 18,
          border: "1px solid #cbd6e2",
          borderRadius: 14,
          background: "linear-gradient(125deg, #f4f8ff 0%, #f8fff2 100%)",
        }}
      >
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "minmax(0, 1.2fr) minmax(0, 1fr)",
            gap: 12,
            alignItems: "center",
          }}
        >
          <div>
            <h1 style={{ margin: "0 0 8px 0" }}>Travel Home</h1>
            <p style={{ color: "#1f2a44", lineHeight: 1.7, marginTop: 0 }}>
              Travel planning is currently handled personally by <strong>Himanshu Tiwari</strong>. I provide practical
              route support for Indian and international visitors including itinerary, car options, stay suggestions,
              and security-focused planning.
            </p>
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
              {[
                "Single point of contact",
                "Custom city-wise planning",
                "Email + WhatsApp follow-up",
                "Family and foreign traveler support",
              ].map((item) => (
                <span
                  key={item}
                  style={{
                    border: "1px solid #c6d5ea",
                    borderRadius: 999,
                    background: "#fff",
                    padding: "6px 12px",
                    color: "#1f2a44",
                    fontWeight: 800,
                    fontSize: 13,
                  }}
                >
                  {item}
                </span>
              ))}
            </div>
          </div>
          <div style={{ borderRadius: 12, overflow: "hidden", border: "1px solid #cbd6e2" }}>
            <Image
              src="/images/Travel2.jpg"
              alt="Custom India travel planning with Himanshu Tiwari"
              width={640}
              height={420}
              style={{ width: "100%", height: "auto", display: "block" }}
              priority
            />
          </div>
        </div>
      </section>

      <section style={{ marginTop: 18, padding: 16, border: "1px solid #cbd6e2", borderRadius: 12, background: "#fff" }}>
        <h2 style={{ marginTop: 0 }}>Where in India do you want to go?</h2>
        <p style={{ color: "#4a6071", lineHeight: 1.65, marginTop: 0 }}>
          Share your destination ideas in one big message box and I will send a practical plan. This enquiry goes into
          the existing email/database flow and can be followed up on WhatsApp.
        </p>
        <TravelHomeLeadClient />
      </section>

      <section style={{ marginTop: 18, padding: 16, border: "1px solid #cbd6e2", borderRadius: 12, background: "#fff" }}>
        <h2 style={{ marginTop: 0 }}>Popular requests</h2>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 10 }}>
          {[
            "Lucknow + Ayodhya + Varanasi",
            "Taj Mahal Agra with city extension",
            "Nainital + plains city combo",
            "Kathmandu + North India route",
            "Family route with safety focus",
            "Flexible business + personal travel plan",
          ].map((item) => (
            <div
              key={item}
              style={{
                border: "1px solid #d7e1ec",
                borderRadius: 10,
                padding: "10px 12px",
                color: "#1f2a44",
                background: "#fcfdff",
                fontWeight: 700,
              }}
            >
              {item}
            </div>
          ))}
        </div>
      </section>

      <section style={{ marginTop: 18, padding: 16, border: "1px solid #cbd6e2", borderRadius: 12, background: "#fff" }}>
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
