import CabLiveClient from "./CabLiveClient";

export const metadata = {
  title: "Live Cab Location — Car Rental Lucknow, Kanpur | AheadTerra",
  description:
    "Track the live cab location and book instantly on WhatsApp. Car rental & cab booking for Lucknow, Kanpur, Ayodhya, Varanasi, Agra, Prayagraj — local, airport pickup/drop, and outstation trips.",
  keywords: [
    "car rental lucknow",
    "cab rental lucknow",
    "taxi service lucknow",
    "outstation cab lucknow",
    "airport pickup lucknow",
    "car rental kanpur",
    "cab booking kanpur",
    "lucknow to kanpur cab",
    "lucknow to agra cab",
    "lucknow to varanasi cab",
    "ayodhya cab",
    "prayagraj cab",
  ],
  alternates: {
    canonical: "/cab",
  },
  robots: {
    index: true,
    follow: true,
  },
  openGraph: {
    title: "Live Cab Location — Track & Book (Lucknow / Kanpur)",
    description: "Track the live cab location and book instantly on WhatsApp. Car rental & cab booking for Lucknow, Kanpur and nearby routes.",
    url: "https://aheadterra.com/cab",
    type: "website",
  },
};

export default function CabPage() {
  return <CabLiveClient />;
}
