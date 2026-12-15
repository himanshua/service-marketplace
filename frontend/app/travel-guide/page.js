import Image from "next/image";
import Link from "next/link";
import TravelGuideClient from "./TravelGuideClient";
import { HomeRow } from "../components/HomeRow";

const SITE_URL = "https://travel.aheadterra.com";
const PAGE_URL = `${SITE_URL}/travel-guide`;

const GUIDE_JSON_LD = {
  "@context": "https://schema.org",
  "@type": "TouristInformationCenter",
  name: "Himanshu Tiwari Travel Guide Support | AheadTerra",
  url: PAGE_URL,
  areaServed: [
    { "@type": "City", name: "Lucknow" },
    { "@type": "City", name: "Kanpur" },
    { "@type": "City", name: "Varanasi" },
    { "@type": "City", name: "Ayodhya" },
    { "@type": "City", name: "Agra" },
    { "@type": "City", name: "Nainital" },
    { "@type": "City", name: "Kathmandu" },
    { "@type": "Country", name: "India" },
    { "@type": "Country", name: "Nepal" },
  ],
  serviceType: [
    "Local travel guide",
    "Itinerary planning",
    "Verified commercial car and SUV support",
    "Family-safe hotel support",
  ],
};

const ITINERARY_JSON_LD = {
  "@context": "https://schema.org",
  "@type": "ItemList",
  name: "Popular North India + Nepal itinerary cities",
  itemListElement: [
    { "@type": "ListItem", position: 1, name: "Lucknow" },
    { "@type": "ListItem", position: 2, name: "Kanpur" },
    { "@type": "ListItem", position: 3, name: "Ayodhya" },
    { "@type": "ListItem", position: 4, name: "Varanasi" },
    { "@type": "ListItem", position: 5, name: "Agra (Taj Mahal)" },
    { "@type": "ListItem", position: 6, name: "Nainital" },
    { "@type": "ListItem", position: 7, name: "Kathmandu" },
  ],
};

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: "Complete Travel Guide: Lucknow, Ayodhya, Varanasi, Agra, Nainital, Kathmandu | Himanshu Tiwari",
  description:
    "Get a complete personal travel plan with Himanshu Tiwari from any city: Lucknow local guide support, verified commercial AC cab/SUV coordination, family-safe hotel help, and custom India and Nepal itineraries.",
  alternates: {
    canonical: "/travel-guide",
  },
  keywords: [
    "Lucknow travel guide",
    "Himanshu Tiwari travel guide",
    "Lucknow itinerary planner",
    "Ayodhya Varanasi Agra itinerary",
    "Taj Mahal visit from Lucknow",
    "travel companion for foreigners in India",
    "Delhi to Lucknow travel planner",
    "verified cab SUV itinerary India",
    "custom Uttar Pradesh travel plan",
    "Nainital travel itinerary",
    "Kathmandu India tour planner",
    "travel from any city in India",
  ],
  openGraph: {
    title: "Complete Travel Guide from Any City | Himanshu Tiwari",
    description:
      "Plan your visit across Lucknow, Kanpur, Ayodhya, Varanasi, Agra, Nainital and Kathmandu with local ground support and custom itinerary guidance.",
    url: PAGE_URL,
    type: "website",
    images: [
      {
        url: `${SITE_URL}/images/travel11.jpeg`,
        width: 1200,
        height: 630,
        alt: "Lucknow travel guide support by Himanshu Tiwari",
      },
    ],
  },
};

export default function TravelGuidePage() {
  return (
    <main data-cms-section="hero" className="profile-main home-main">
      <div className="home-container" style={{ flexDirection: "column", padding: 0 }}>
        <HomeRow id="travel-guide-hero" imgSrc="/images/bmw5.jpeg" imgAlt="Travel support and itinerary planning in Lucknow" imgStyle={{ objectFit: "cover" }} leftColWidth={320}>
          <h1 data-cms-field="title" style={{ marginBottom: 8 }}>Complete Travel Guide from Any Place</h1>
          <p data-cms-field="subtitle" style={{ color: "#1f2a44", lineHeight: 1.7, marginTop: 0 }}>
            I am <strong>Himanshu Tiwari</strong>. I help Indian and international visitors plan practical and comfortable
            trips across Lucknow, Kanpur, Ayodhya, Varanasi, Agra, Nainital, and Kathmandu including Taj Mahal visits.
            You can ask city-wise guidance from any origin city and get custom support by email and WhatsApp.
          </p>
          <h2 style={{ marginTop: 12, marginBottom: 8 }}>Why travelers book through me</h2>
          <ul style={{ margin: 0, paddingLeft: 20, color: "#1f2a44", lineHeight: 1.8 }}>
            <li>Experienced local coordination for families, solo travelers, and foreign tourists.</li>
            <li>Car options, route planning, hotel suggestions, and practical safety-first travel decisions.</li>
            <li>Clear day-wise itinerary so your visit does not feel rushed or confusing.</li>
            <li>Direct email and WhatsApp follow-up for updates, changes, and on-ground help.</li>
          </ul>
        </HomeRow>

        <HomeRow id="travel-guide-circuits" imgSrc="/images/Travel6.jpg" imgAlt="Popular travel circuits" imgStyle={{ objectFit: "cover" }} leftColWidth={320}>
          <h2 style={{ marginTop: 0 }}>Popular travel circuits</h2>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 10 }}>
            {[
              "Lucknow city heritage + food + evening market",
              "Lucknow to Ayodhya temple darshan route",
              "Lucknow to Varanasi spiritual corridor",
              "Lucknow to Agra Taj Mahal day or overnight plan",
              "Lucknow + Kanpur business or family route",
              "Delhi to Lucknow + Ayodhya + Varanasi + Agra custom itinerary",
              "Delhi or Mumbai to Nainital + Lucknow + Agra route",
              "Kathmandu to North India multi-city circuit",
            ].map((item) => (
              <div key={item} style={{ border: "1px solid #d7e1ec", borderRadius: 10, padding: "10px 12px", color: "#1f2a44", background: "#fcfdff", fontWeight: 700 }}>
                {item}
              </div>
            ))}
          </div>
        </HomeRow>

        <HomeRow id="travel-guide-itinerary" imgSrc="/images/bmw6.jpeg" imgAlt="Sample 5-day travel itinerary" imgStyle={{ objectFit: "cover" }} leftColWidth={320}>
          <h2 style={{ marginTop: 0 }}>Sample 5-day itinerary</h2>
          <ol style={{ color: "#1f2a44", lineHeight: 1.8, margin: 0, paddingLeft: 20 }}>
            <li>Day 1: Lucknow arrival, residency area, evening food walk.</li>
            <li>Day 2: Lucknow to Ayodhya, major temple circuit and return or night stay.</li>
            <li>Day 3: Lucknow to Varanasi, evening ghat experience.</li>
            <li>Day 4: Varanasi morning temples and transfer toward Agra route planning.</li>
            <li>Day 5: Taj Mahal and Agra highlights, onward departure support.</li>
          </ol>
          <p style={{ margin: "10px 0 0 0", color: "#4a6071", lineHeight: 1.65 }}>
            You can request a shorter or longer version based on family size, budget, and city preference.
          </p>
        </HomeRow>

        <HomeRow id="travel-guide-form" imgSrc="/images/travel11.jpeg" imgAlt="Ask your city and get travel plan" imgStyle={{ objectFit: "cover" }} leftColWidth={320}>
          <h2 style={{ marginTop: 0 }}>Ask your city and get your plan</h2>
          <p style={{ marginTop: 0, color: "#4a6071", lineHeight: 1.65 }}>
            Tell me where you are coming from and which cities you want to visit. I will share practical options for
            itinerary, verified commercial AC cab/SUV coordination and family-safe hotel support.
          </p>
          <TravelGuideClient />
        </HomeRow>

        <HomeRow id="travel-guide-links" imgSrc="/images/Travel8.jpg" imgAlt="Helpful travel links" imgStyle={{ objectFit: "cover" }} leftColWidth={320}>
          <h2 style={{ marginTop: 0 }}>Helpful next links</h2>
          <ul style={{ margin: 0, paddingLeft: 20, lineHeight: 1.9, color: "#1f2a44" }}>
            <li>
              <Link href="/taj-mahal-agra-from-lucknow" style={{ color: "#1976d2", textDecoration: "underline" }}>
                Taj Mahal & Agra from Lucknow
              </Link>
            </li>
            <li>
              <Link href="/travel" style={{ color: "#1976d2", textDecoration: "underline" }}>
                Travel Services Hub
              </Link>
            </li>
            <li>
              <Link href="/travel-partner" style={{ color: "#1976d2", textDecoration: "underline" }}>
                Become a Travel Partner
              </Link>
            </li>
            <li>
              <a href="https://gowithguide.com/supplier/97371" target="_blank" rel="noopener noreferrer" style={{ color: "#1976d2", textDecoration: "underline" }}>
                GoWithGuide Profile
              </a>
            </li>
          </ul>
        </HomeRow>
      </div>

      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(GUIDE_JSON_LD) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ITINERARY_JSON_LD) }} />
    </main>
  );
}
