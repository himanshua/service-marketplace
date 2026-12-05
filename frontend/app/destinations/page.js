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
    <main className="destination-directory-page min-h-screen overflow-hidden bg-[#f7f9f8] text-slate-900" style={{ isolation: "isolate" }}>
      <section className="destination-hero relative min-h-[420px] overflow-hidden sm:min-h-[440px]">
        <img src="/images/travel17.jpg" alt="India and Nepal travel landscape" className="absolute inset-0 h-full w-full object-cover object-[58%_center] sm:object-center" />
        <div className="absolute inset-0 bg-slate-950/55" />
        <div className="absolute inset-0 bg-gradient-to-b from-slate-950/70 via-slate-950/35 to-slate-950/80 sm:bg-gradient-to-r sm:from-slate-950/95 sm:via-slate-950/70 sm:to-slate-950/10" />
        <div className="relative mx-auto flex min-h-[420px] max-w-7xl items-end px-4 pb-24 pt-16 sm:min-h-[440px] sm:items-center sm:px-6 sm:pb-24 sm:pt-12 lg:px-8">
          <div className="max-w-3xl">
            <nav className="mb-4 flex flex-wrap items-center gap-2 text-sm font-bold" style={{ color: "#f8fafc" }} aria-label="Breadcrumb">
              <Link href="/travel-home" className="transition hover:text-amber-300">Travel Home</Link>
              <span aria-hidden="true" style={{ color: "#cbd5e1" }}>/</span>
              <span style={{ color: "#ffffff" }}>Destinations</span>
            </nav>
            <p className="inline-flex max-w-full rounded-full border border-white/30 bg-slate-950/45 px-3 py-1.5 text-[10px] font-black uppercase tracking-[0.14em] backdrop-blur sm:text-xs" style={{ color: "#fde68a" }}>Curated journeys across South Asia</p>
            <h1 className="mt-3 text-[38px] font-black leading-[1.05] tracking-tight sm:text-5xl lg:text-6xl" style={{ color: "#ffffff", textShadow: "0 3px 18px rgba(0,0,0,.75)" }}>Explore India &amp; Nepal</h1>
            <p className="mt-4 max-w-2xl text-[15px] leading-6 sm:text-lg sm:leading-8" style={{ color: "#f8fafc", textShadow: "0 2px 10px rgba(0,0,0,.85)" }}>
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
