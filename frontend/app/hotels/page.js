import HotelsClient from "./HotelsClient";

const SITE_URL = "https://travel.aheadterra.com";

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: "Hotel Booking Request — Lucknow & Nearby Cities | AheadTerra",
  description:
    "Send a hotel booking request for Lucknow and nearby cities. Share your dates, guests, budget, and preference — we’ll confirm availability on WhatsApp/call.",
  alternates: {
    canonical: "/hotels",
  },
  robots: {
    index: true,
    follow: true,
  },
  openGraph: {
    title: "Hotel Booking Request — Lucknow",
    description: "Send a hotel booking request and get confirmation on WhatsApp/call.",
    url: `${SITE_URL}/hotels`,
    type: "website",
  },
};

export default function HotelsPage() {
  return <HotelsClient />;
}
