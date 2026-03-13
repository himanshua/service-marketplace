import CabLiveClient from "./CabLiveClient";

export const metadata = {
  title: "Your Car Live Location — Lucknow Outstation | AheadTerra",
  description:
    "Track your car live location and book instantly on WhatsApp. Lucknow outstation car, nearby cities travel, airport pickup/drop and local rides.",
  keywords: [
    "your car",
    "your car live location",
    "car lucknow",
    "lucknow outstation car",
    "outstation car lucknow",
    "car booking lucknow",
    "lucknow nearby cities car",
    "lucknow to kanpur car",
    "lucknow to ayodhya car",
    "lucknow to varanasi car",
    "lucknow to agra car",
    "lucknow to prayagraj car",
  ],
  alternates: {
    canonical: "/cab",
  },
  robots: {
    index: true,
    follow: true,
  },
  openGraph: {
    title: "Your Car Live Location — Track & Book (Lucknow)",
    description: "Track your car live location and book instantly on WhatsApp. Lucknow outstation and nearby cities.",
    url: "https://aheadterra.com/cab",
    type: "website",
  },
};

export default function CabPage() {
  return <CabLiveClient />;
}
