import Link from "next/link";
import DestinationBrowser from "./DestinationBrowser";
import { ALL_DESTINATIONS } from "./destinationData";

export const metadata = {
  title: "India & Nepal Destinations | States, Cities & Travel Places",
  description: "Explore destinations across all Indian states and Union Territories and Nepal's provinces. Browse travel places, cultural sites, mountains, wildlife and pilgrimage destinations with AheadTerra Travel.",
  alternates: { canonical: "https://travel.aheadterra.com/destinations" },
  openGraph: {
    title: "Explore India & Nepal Destinations",
    description: "Browse destination ideas and plan a custom India or Nepal trip.",
    url: "https://travel.aheadterra.com/destinations",
    type: "website",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1 },
  },
};

export default function DestinationsPage() {
  return (
    <main className="profile-main home-main astro-home-shell destination-directory-page">
      <section className="astro-home-banner destination-directory-banner">
        <nav className="destination-breadcrumb" aria-label="Breadcrumb">
          <Link href="/travel-home">Travel Home</Link>
          <span aria-hidden="true">/</span>
          <span>Destinations</span>
        </nav>
        <p className="astro-home-banner-kicker">Destination Directory</p>
        <h1 className="astro-home-banner-title">Explore Incredible Destinations Across India &amp; Nepal</h1>
        <p className="astro-home-banner-text">
          Discover beautiful cities, heritage sites, mountains, temples, beaches, wildlife and cultural experiences. Find your next destination and plan your journey with AheadTerra Travel.
        </p>
      </section>

      <div className="destination-directory-container">
        <DestinationBrowser destinations={ALL_DESTINATIONS} />
      </div>
    </main>
  );
}
