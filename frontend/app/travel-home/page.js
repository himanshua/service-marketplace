import Link from "next/link";
import TravelHomeLeadClient from "./TravelHomeLeadClient";
import TripPlannerClient from "./TripPlannerClient";
import PrivateToursSection from "./PrivateToursSection";
import { HomeRow } from "../components/HomeRow";

const SITE_URL = "https://travel.aheadterra.com";

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: "Personal Local Guide & Travel Companion Across India & Nepal | Himanshu Tiwari",
  description:
    "Book Himanshu Tiwari in advance as your personal local guide and travel companion across India and Nepal. Custom family, spiritual, solo and overland trips with transparent local cabs, hotels and route planning.",
  keywords: [
    "personal local guide India",
    "travel companion India Nepal",
    "India Nepal private guide",
    "family tour companion",
    "spiritual yatra guide",
    "overland trip guide India Nepal",
    "Lucknow personal travel host",
    "Himanshu Tiwari GoWithGuide",
  ],
  alternates: { canonical: "/" },
  openGraph: {
    title: "Your Personal Local Guide & Travel Companion Across India & Nepal",
    description:
      "Advance bookings for family trips, spiritual yatras and overland road trips with one dedicated travel host.",
    url: SITE_URL,
    type: "website",
  },
};

export default function TravelHomePage() {
  return (
    <main className="profile-main home-main astro-home-shell">
      <section className="astro-home-banner">
        <p className="astro-home-banner-kicker">Personal India & Nepal Travel Host</p>
        <h1 className="astro-home-banner-title">
          Your Personal Local Guide & Travel Companion Across India & Nepal
        </h1>
        <p className="astro-home-banner-text">
          Planning a family trip, spiritual yatra, or overland road trip anywhere in India or Nepal? Book me in advance as your dedicated personal travel host—I travel to your starting city and handle your route, logistics, fair local prices, and hidden gems.
        </p>
        <div className="astro-home-banner-actions">
          <a href="#ai-trip-planner" className="at-cta-btn at-cta-primary">Plan My Trip</a>
          <a href="#advance-booking" className="at-cta-btn at-cta-secondary">Lock Travel Dates</a>
        </div>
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
        <PrivateToursSection />

        <HomeRow
          id="personal-travel-host"
          imgSrc="/images/bmw1.jpeg"
          imgAlt="Himanshu Tiwari personal travel host across India and Nepal"
          imgStyle={{ objectFit: "cover" }}
          leftColWidth={320}
        >
          <p style={{ margin: "0 0 6px", color: "#0d47a1", fontWeight: 900 }}>Verified personal travel host</p>
          <h2 style={{ margin: "0 0 8px" }}>Himanshu Tiwari</h2>
          <p style={{ color: "#1f2a44", lineHeight: 1.75, marginTop: 0 }}>
            <strong>Verified Local Tour Guide (GoWithGuide)</strong> · B.Tech/M.Tech Engineer · Founder of <strong>Terra Enterprises</strong>, GST Registered, Lucknow. Personally experienced across North India—Lucknow, Varanasi, Ayodhya, Agra, Jaipur and Uttarakhand—and Nepal, including Kathmandu and overland border routes.
          </p>
          <p style={{ color: "#14532d", lineHeight: 1.7, marginBottom: 0, fontWeight: 800 }}>
            Verified commercial AC cabs/SUVs and family-safe hotels arranged transparently at actual bills (zero hidden commission).
          </p>
        </HomeRow>

        <HomeRow
          id="ai-trip-planner"
          imgSrc="/images/travel11.jpeg"
          imgAlt="India and Nepal trip cost and route planner"
          imgStyle={{ objectFit: "cover" }}
          leftColWidth={320}
        >
          <p style={{ margin: "0 0 6px", color: "#0d47a1", fontWeight: 900 }}>AI-assisted trip planning</p>
          <h2 style={{ margin: "0 0 8px" }}>AI India & Nepal Trip + Companion Cost Estimator</h2>
          <p style={{ color: "#4a6071", lineHeight: 1.65, marginTop: 0 }}>
            Choose a circuit, duration and traveler group for a sample route and companion-fee estimate. Final plans, stops and costs are confirmed after a personal call.
          </p>
          <TripPlannerClient />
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
          <TravelHomeLeadClient />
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
              <strong style={{ color: "#0d366e" }}>Step 1 · Free 10-Minute Video Call & Custom Plan</strong>
              <p style={{ margin: "8px 0 0", color: "#4a6071", lineHeight: 1.65 }}>Discuss the route, travel pace, family needs, budget and starting city before any commitment.</p>
            </div>
            <div style={{ border: "1px solid #d7e1ec", borderRadius: 12, padding: 14, background: "#fcfdff" }}>
              <strong style={{ color: "#0d366e" }}>Step 2 · Lock Dates with 25% Token Advance</strong>
              <p style={{ margin: "8px 0 0", color: "#4a6071", lineHeight: 1.65 }}>UPI/Razorpay for India and PayPal/Card for international travelers.</p>
            </div>
            <div style={{ border: "1px solid #bfe0ca", borderRadius: 12, padding: 14, background: "#effaf4" }}>
              <strong style={{ color: "#14532d" }}>Step 3 · Stress-Free Travel Together</strong>
              <p style={{ margin: "8px 0 0", color: "#4a6071", lineHeight: 1.65 }}>100% refund if cancelled 7+ days before the confirmed start date, or free date rescheduling subject to availability.</p>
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
    </main>
  );
}
