import CabLiveClient from "./CabLiveClient";

export const metadata = {
  title: "Live Cab Location — Lucknow, Agra, Varanasi | AheadTerra",
  description:
    "Track the live cab location and book instantly on WhatsApp. Private driver & travel rides for Lucknow, Agra, Varanasi and nearby routes.",
  alternates: {
    canonical: "/cab",
  },
  robots: {
    index: true,
    follow: true,
  },
  openGraph: {
    title: "Live Cab Location — Track & Book",
    description: "Track the live cab location and book instantly on WhatsApp.",
    url: "https://aheadterra.com/cab",
    type: "website",
  },
};

export default function CabPage() {
  return <CabLiveClient />;
}
