import Image from "next/image";
import Link from "next/link";
import TravelGuideClient from "../travel-guide/TravelGuideClient";

const SITE_URL = "https://travel.aheadterra.com";
const PAGE_URL = `${SITE_URL}/taj-mahal-agra-from-lucknow`;

const SERVICE_JSON_LD = {
  "@context": "https://schema.org",
  "@type": "Service",
  name: "Taj Mahal and Agra trip planning from any city",
  provider: {
    "@type": "Person",
    name: "Himanshu Tiwari",
  },
  areaServed: [
    { "@type": "City", name: "Lucknow" },
    { "@type": "City", name: "Delhi" },
    { "@type": "City", name: "Agra" },
    { "@type": "City", name: "Nainital" },
    { "@type": "City", name: "Kathmandu" },
    { "@type": "Country", name: "India" },
    { "@type": "Country", name: "Nepal" },
  ],
  serviceType: [
    "Custom itinerary",
    "Car support",
    "Hotel guidance",
    "Security-focused travel planning",
  ],
  url: PAGE_URL,
};

const FAQ_JSON_LD = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: [
    {
      "@type": "Question",
      name: "Can I do Taj Mahal from any city in one day?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Yes, from nearby cities a same-day plan can work with early departure, while most travelers prefer overnight Agra for a more relaxed pace.",
      },
    },
    {
      "@type": "Question",
      name: "Do you help Indian and foreign travelers?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Yes, this planning support is designed for both Indian and international visitors with city-wise itinerary guidance.",
      },
    },
    {
      "@type": "Question",
      name: "Can I include other cities like Ayodhya, Varanasi, Nainital, or Kathmandu?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Yes, you can request a multi-city route based on your available days, including combinations with Ayodhya, Varanasi, Nainital, and Kathmandu.",
      },
    },
  ],
};

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: "Taj Mahal and Agra Tour from Any City | Custom Plan by Himanshu Tiwari",
  description:
    "Plan your Taj Mahal and Agra visit from any city with local support from Himanshu Tiwari. Get custom itinerary, car options, hotel suggestions, and security-focused guidance for Indian and foreign travelers, including Nainital and Kathmandu route extensions.",
  alternates: {
    canonical: "/taj-mahal-agra-from-lucknow",
  },
  keywords: [
    "Taj Mahal tour from Lucknow",
    "Agra trip from Lucknow",
    "Lucknow to Agra itinerary",
    "Himanshu Tiwari travel guide",
    "Taj Mahal planning for foreigners",
    "same day Agra from Lucknow",
    "Lucknow Agra car booking",
    "Nainital to Agra itinerary",
    "Kathmandu to India travel itinerary",
    "Taj Mahal tour from Delhi",
  ],
  openGraph: {
    title: "Taj Mahal and Agra Tour from Any City | AheadTerra",
    description:
      "Get a practical Taj Mahal and Agra travel plan from any city with car, itinerary, and support guidance.",
    url: PAGE_URL,
    type: "website",
    images: [
      {
        url: `${SITE_URL}/images/Travel10.jpg`,
        width: 1200,
        height: 630,
        alt: "Taj Mahal and Agra route planning from any city",
      },
    ],
  },
};

export default function TajMahalAgraFromLucknowPage() {
  return (
    <main className="home-main" style={{ maxWidth: 980, margin: "28px auto", padding: "0 14px" }}>
      <h1 style={{ marginBottom: 8 }}>Taj Mahal and Agra Trip from Any Place</h1>
      <p style={{ color: "#1f2a44", lineHeight: 1.7, marginTop: 0 }}>
        Want to visit the Taj Mahal without travel confusion? I am <strong>Himanshu Tiwari</strong>. I help Indian and
        foreign travelers plan a clean and practical route to Agra from <strong>any city</strong> with itinerary, car
        support, and all key essentials.
      </p>

      <section
        style={{
          marginTop: 18,
          padding: 16,
          border: "1px solid #cbd6e2",
          borderRadius: 12,
          background: "linear-gradient(125deg, #f4f8ff 0%, #fff6ef 100%)",
        }}
      >
        <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1.2fr) minmax(0, 1fr)", gap: 12, alignItems: "center" }}>
          <div>
            <h2 style={{ marginTop: 0, marginBottom: 8 }}>What I help you with</h2>
            <ul style={{ margin: 0, paddingLeft: 20, color: "#1f2a44", lineHeight: 1.8 }}>
              <li>Best route planning to Agra from any origin city based on your timeline.</li>
              <li>Car support options and practical stop suggestions.</li>
              <li>Hotel and stay guidance around Agra and nearby zones.</li>
              <li>Security-focused planning for families and international tourists, including Nepal visitors.</li>
            </ul>
          </div>
          <div style={{ borderRadius: 12, overflow: "hidden", border: "1px solid #cbd6e2" }}>
            <Image
              src="/images/Travel10.jpg"
              alt="Any-city to Agra trip planning and Taj Mahal visit support"
              width={640}
              height={420}
              style={{ width: "100%", height: "auto", display: "block" }}
              priority
            />
          </div>
        </div>
      </section>

      <section style={{ marginTop: 18, padding: 16, border: "1px solid #cbd6e2", borderRadius: 12, background: "#fff" }}>
        <h2 style={{ marginTop: 0 }}>Suggested plans</h2>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 10 }}>
          <div style={{ border: "1px solid #d7e1ec", borderRadius: 10, padding: "10px 12px", color: "#1f2a44", background: "#fcfdff" }}>
            <strong>Same-day express:</strong> Early Lucknow departure, Taj Mahal visit, evening return.
          </div>
          <div style={{ border: "1px solid #d7e1ec", borderRadius: 10, padding: "10px 12px", color: "#1f2a44", background: "#fcfdff" }}>
            <strong>2-day relaxed:</strong> Taj Mahal + Agra Fort + local market with overnight stay.
          </div>
          <div style={{ border: "1px solid #d7e1ec", borderRadius: 10, padding: "10px 12px", color: "#1f2a44", background: "#fcfdff" }}>
            <strong>Multi-city:</strong> Lucknow + Ayodhya + Varanasi + Agra custom route.
          </div>
          <div style={{ border: "1px solid #d7e1ec", borderRadius: 10, padding: "10px 12px", color: "#1f2a44", background: "#fcfdff" }}>
            <strong>Hills + heritage:</strong> Nainital + Lucknow + Agra with custom pacing.
          </div>
          <div style={{ border: "1px solid #d7e1ec", borderRadius: 10, padding: "10px 12px", color: "#1f2a44", background: "#fcfdff" }}>
            <strong>Nepal + India route:</strong> Kathmandu entry with North India city extension.
          </div>
        </div>
      </section>

      <section style={{ marginTop: 18, padding: 16, border: "1px solid #cbd6e2", borderRadius: 12, background: "#fff" }}>
        <h2 style={{ marginTop: 0 }}>Ask city-wise and get your custom itinerary</h2>
        <p style={{ marginTop: 0, color: "#4a6071", lineHeight: 1.65 }}>
          Share your origin city, traveler type, dates, and whether you need car, stay, or complete support. Your
          enquiry reaches directly through the same email/database/WhatsApp flow already configured.
        </p>
        <TravelGuideClient />
      </section>

      <section style={{ marginTop: 18, padding: 16, border: "1px solid #cbd6e2", borderRadius: 12, background: "#fff" }}>
        <h2 style={{ marginTop: 0 }}>Related travel links</h2>
        <ul style={{ margin: 0, paddingLeft: 20, lineHeight: 1.9, color: "#1f2a44" }}>
          <li>
            <Link href="/travel-guide" style={{ color: "#1976d2", textDecoration: "underline" }}>
              Complete Travel Guide
            </Link>
          </li>
          <li>
            <Link href="/travel" style={{ color: "#1976d2", textDecoration: "underline" }}>
              Travel Services Hub
            </Link>
          </li>
          <li>
            <Link href="/cab" style={{ color: "#1976d2", textDecoration: "underline" }}>
              Cab / Live Location
            </Link>
          </li>
        </ul>
      </section>

      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(SERVICE_JSON_LD) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(FAQ_JSON_LD) }} />
    </main>
  );
}
