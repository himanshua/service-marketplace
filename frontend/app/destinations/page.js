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
    <main
      className="min-h-screen"
      style={{ backgroundColor: "#ffffff", color: "#0f172a", isolation: "isolate" }}
    >
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <nav className="mb-6 text-sm text-slate-500" aria-label="Breadcrumb">
          <Link href="/" className="hover:text-emerald-700">Travel Home</Link>
          <span className="mx-2">/</span>
          <span>Destinations</span>
        </nav>
        <div className="max-w-3xl">
          <p className="text-sm font-bold uppercase tracking-[0.18em] text-emerald-700">Destination directory</p>
          <h1 className="mt-3 text-4xl font-black tracking-tight text-slate-950 sm:text-5xl">Explore India & Nepal</h1>
          <p className="mt-5 text-lg leading-8 text-slate-600">
            Browse destination ideas by country and region. Final routes, permits, opening hours and seasonal access should be confirmed before travel.
          </p>
        </div>
        <div className="mt-9">
          <DestinationBrowser destinations={ALL_DESTINATIONS} />
        </div>
      </section>
    </main>
  );
}
