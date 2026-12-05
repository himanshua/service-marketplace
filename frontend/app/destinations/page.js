import Link from "next/link";
import DestinationBrowser from "./DestinationBrowser";
import { ALL_DESTINATIONS } from "./destinationData";

export const metadata = {
  title: "India & Nepal Destinations | AheadTerra Travel",
  description: "Explore destinations across India and Nepal, including states, Union Territories and Nepal provinces, with custom travel planning from Himanshu Tiwari.",
  alternates: { canonical: "https://travel.aheadterra.com/destinations" },
  openGraph: {
    title: "Explore India & Nepal Destinations",
    description: "Browse destination ideas and plan a custom India or Nepal trip.",
    url: "https://travel.aheadterra.com/destinations",
    type: "website",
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
        <h1 className="astro-home-banner-title">Explore India &amp; Nepal</h1>
        <p className="astro-home-banner-text">
          Discover memorable cities, spiritual sites, mountain escapes and wildlife journeys. Routes and availability are confirmed before travel.
        </p>
      </section>

      <div className="home-container destination-directory-container">
        <DestinationBrowser destinations={ALL_DESTINATIONS} />
      </div>
    </main>
  );
}
