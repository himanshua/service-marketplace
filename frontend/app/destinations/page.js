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
    <main className="min-h-screen overflow-hidden bg-[#f7f9f8] text-slate-900" style={{ isolation: "isolate" }}>
      <section className="relative min-h-[360px] overflow-hidden sm:min-h-[420px]">
        <img src="/images/travel17.jpg" alt="India and Nepal travel landscape" className="absolute inset-0 h-full w-full object-cover object-center" />
        <div className="absolute inset-0 bg-gradient-to-r from-slate-950/90 via-slate-900/65 to-sky-900/20" />
        <div className="relative mx-auto flex min-h-[360px] max-w-7xl items-center px-4 pb-20 pt-8 sm:min-h-[420px] sm:px-6 sm:pb-24 lg:px-8">
          <div className="max-w-3xl">
            <nav className="mb-5 flex items-center gap-2 text-sm font-semibold text-white/75" aria-label="Breadcrumb">
              <Link href="/travel-home" className="transition hover:text-white">Travel Home</Link>
              <span aria-hidden="true">/</span>
              <span className="text-white">Destinations</span>
            </nav>
            <p className="inline-flex rounded-full border border-white/25 bg-white/10 px-3 py-1.5 text-xs font-black uppercase tracking-[0.18em] text-amber-300 backdrop-blur">Curated journeys across South Asia</p>
            <h1 className="mt-4 max-w-2xl text-4xl font-black leading-[1.02] tracking-tight text-white drop-shadow-sm sm:text-5xl lg:text-6xl">Explore India &amp; Nepal</h1>
            <p className="mt-5 max-w-2xl text-base leading-7 text-slate-100 sm:text-lg">
              Discover memorable cities, spiritual sites, mountain escapes and wildlife journeys. Routes and availability are confirmed before travel.
            </p>
          </div>
        </div>
      </section>

      <section className="relative mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
        <DestinationBrowser destinations={ALL_DESTINATIONS} />
      </section>
    </main>
  );
}
