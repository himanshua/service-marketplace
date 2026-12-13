import CabLiveClient from "./CabLiveClient";

const SITE_URL = "https://travel.aheadterra.com";
const PAGE_URL = `${SITE_URL}/cab`;
const PAGE_TITLE = "Lucknow Cab & Outstation Travel | Airport Pickup & Local Rides";
const PAGE_DESCRIPTION =
  "Book Lucknow airport pickup and drop, local rides and outstation travel to nearby cities through a personal travel companion. Confirm routes and actual transport costs on WhatsApp.";

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: PAGE_TITLE,
  description: PAGE_DESCRIPTION,
  keywords: [
    "Lucknow cab booking",
    "Lucknow airport pickup",
    "Lucknow airport drop",
    "Lucknow outstation cab",
    "Lucknow to Ayodhya cab",
    "Lucknow to Varanasi cab",
    "Lucknow to Agra cab",
    "Lucknow to Prayagraj cab",
  ],
  alternates: { canonical: PAGE_URL },
  robots: { index: true, follow: true },
  openGraph: {
    title: PAGE_TITLE,
    description: PAGE_DESCRIPTION,
    url: PAGE_URL,
    type: "website",
    images: [
      {
        url: `${SITE_URL}/images/travel13.jpeg`,
        width: 1200,
        height: 630,
        alt: "Lucknow cab and outstation travel service",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: PAGE_TITLE,
    description: PAGE_DESCRIPTION,
    images: [`${SITE_URL}/images/travel13.jpeg`],
  },
};

const cabStructuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "AheadTerra Travel", item: `${SITE_URL}/` },
        { "@type": "ListItem", position: 2, name: "Cab & Outstation Travel", item: PAGE_URL },
      ],
    },
    {
      "@type": "Service",
      "@id": `${PAGE_URL}#service`,
      name: "Lucknow Cab and Outstation Travel",
      description: PAGE_DESCRIPTION,
      url: PAGE_URL,
      provider: {
        "@type": "Organization",
        name: "Terra Enterprises",
        telephone: "+91-9336254564",
        address: {
          "@type": "PostalAddress",
          addressLocality: "Lucknow",
          addressRegion: "Uttar Pradesh",
          addressCountry: "IN",
        },
      },
      areaServed: [
        { "@type": "City", name: "Lucknow" },
        { "@type": "City", name: "Kanpur" },
        { "@type": "City", name: "Ayodhya" },
        { "@type": "City", name: "Varanasi" },
        { "@type": "City", name: "Agra" },
        { "@type": "City", name: "Prayagraj" },
      ],
      serviceType: "Local rides, airport pickup and drop, and outstation cab coordination",
    },
  ],
};

export default function CabPage() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(cabStructuredData) }} />
      <CabLiveClient />
    </>
  );
}
