import Link from "next/link";
import { notFound } from "next/navigation";
import { ALL_DESTINATIONS, findDestination } from "../../destinationData";
import LucknowDetail from "./LucknowDetail";

export function generateStaticParams() {
  return ALL_DESTINATIONS.map((item) => ({ country: item.country, slug: item.slug }));
}

export function generateMetadata({ params }) {
  const item = findDestination(params.country, params.slug);
  if (!item) return {};
  const title = params.country === "india" && params.slug === "lucknow" ? "Lucknow Travel Guide | Places to Visit, Food & Itinerary | AheadTerra" : `${item.name}, ${item.stateOrProvince} Travel Guide | AheadTerra`;
  const description = params.country === "india" && params.slug === "lucknow" ? "Explore Lucknow with Bara Imambara, Rumi Darwaza, British Residency, Chota Imambara, Hazratganj, Awadhi food and a practical 2-day itinerary." : `${item.name} trip ideas in ${item.stateOrProvince}, ${item.countryName}. Request a custom itinerary and local travel support.`;
  const url = `https://travel.aheadterra.com/destinations/${item.country}/${item.slug}`;
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      title,
      description,
      url,
      type: "article",
      ...(item.image ? { images: [{ url: `https://travel.aheadterra.com${item.image}`, alt: `${item.name}, ${item.stateOrProvince}` }] } : {}),
    },
  };
}

export default function DestinationDetailPage({ params }) {
  const item = findDestination(params.country, params.slug);
  if (!item) notFound();

  const related = ALL_DESTINATIONS
    .filter((candidate) => candidate.country === item.country && candidate.slug !== item.slug)
    .filter((candidate) => candidate.stateOrProvince === item.stateOrProvince || candidate.category === item.category)
    .slice(0, 3);

  const whatsappUrl = `https://wa.me/919336254564?text=${encodeURIComponent(`Hello Himanshu, I am interested in planning a trip to ${item.name}, ${item.stateOrProvince}. Please share available options and an estimate.`)}`;

  if (params.country === "india" && params.slug === "lucknow") {
    return <LucknowDetail whatsappUrl={whatsappUrl} related={related} />;
  }

  return (
    <main
      className="min-h-screen"
      style={{ backgroundColor: "#ffffff", color: "#0f172a", isolation: "isolate" }}
    >
      <article className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
        <nav className="mb-6 text-sm text-slate-500" aria-label="Breadcrumb">
          <Link href="/" className="hover:text-emerald-700">Travel Home</Link>
          <span className="mx-2">/</span>
          <Link href="/destinations" className="hover:text-emerald-700">Destinations</Link>
          <span className="mx-2">/</span>
          <span>{item.name}</span>
        </nav>

        <header className="overflow-hidden rounded-[2rem] border border-slate-200 bg-white shadow-sm">
          {item.image ? (
            <img src={item.image} alt={`${item.name}, ${item.stateOrProvince}`} className="h-[300px] w-full object-cover sm:h-[430px]" />
          ) : (
            <div className="flex h-[300px] items-end bg-gradient-to-br from-sky-100 to-amber-50 px-6 py-6 sm:h-[430px]">
              <span className="border-l-4 border-sky-500 pl-3 font-black text-slate-700">{item.name}</span>
            </div>
          )}
          <div className="p-6 sm:p-9">
            <p className="text-sm font-bold uppercase tracking-[0.16em] text-emerald-700">
              {item.stateOrProvince} · {item.countryName}
            </p>
            <h1 className="mt-3 text-4xl font-black tracking-tight text-slate-950 sm:text-5xl">{item.name}</h1>
            <p className="mt-5 max-w-3xl text-lg leading-8 text-slate-600">{item.overview}</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className="rounded-full bg-emerald-700 px-6 py-3 font-bold text-white hover:bg-emerald-800">
                Plan this trip on WhatsApp
              </a>
              <Link href="/travel-home#travel-enquiry" className="rounded-full border border-slate-300 px-6 py-3 font-bold text-slate-800 hover:border-emerald-700">
                Send trip enquiry
              </Link>
            </div>
          </div>
        </header>

        <div className="mt-7 grid gap-7 lg:grid-cols-[minmax(0,1fr)_320px]">
          <section className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8">
            <h2 className="text-2xl font-black">Highlights to verify</h2>
            <ul className="mt-4 grid gap-3 sm:grid-cols-2">
              {item.attractions.map((entry) => <li key={entry} className="rounded-2xl bg-slate-50 p-4 text-slate-700">{entry}</li>)}
            </ul>

            <h2 className="mt-8 text-2xl font-black">Typical activities</h2>
            <ul className="mt-4 grid gap-3 sm:grid-cols-2">
              {item.activities.map((entry) => <li key={entry} className="rounded-2xl border border-slate-200 p-4 text-slate-700">{entry}</li>)}
            </ul>

            <h2 className="mt-8 text-2xl font-black">Travel notes</h2>
            <ul className="mt-4 list-disc space-y-2 pl-5 text-slate-700">
              {item.travelTips.map((entry) => <li key={entry}>{entry}</li>)}
            </ul>
          </section>

          <aside className="rounded-3xl border border-emerald-100 bg-emerald-50 p-6">
            <h2 className="text-xl font-black">Planning snapshot</h2>
            <dl className="mt-5 space-y-4 text-sm">
              <div><dt className="text-slate-500">Country</dt><dd className="mt-1 font-bold">{item.countryName}</dd></div>
              <div><dt className="text-slate-500">Region</dt><dd className="mt-1 font-bold">{item.region}</dd></div>
              <div><dt className="text-slate-500">Administration</dt><dd className="mt-1 font-bold">{item.stateOrProvince}</dd></div>
              <div><dt className="text-slate-500">Suggested duration</dt><dd className="mt-1 font-bold">{item.durationEstimate}</dd></div>
              <div><dt className="text-slate-500">Category</dt><dd className="mt-1 font-bold">{item.category}</dd></div>
            </dl>
            <p className="mt-5 text-xs leading-5 text-slate-500">Duration and availability are planning estimates, not a confirmed quote.</p>
          </aside>
        </div>

        {related.length > 0 && (
          <section className="mt-10">
            <h2 className="text-2xl font-black">Related destinations</h2>
            <div className="mt-5 grid gap-5 sm:grid-cols-3">
              {related.map((candidate) => (
                <Link key={`${candidate.country}-${candidate.slug}`} href={`/destinations/${candidate.country}/${candidate.slug}`} className="rounded-2xl border border-slate-200 bg-white p-5 font-bold hover:border-emerald-700">
                  {candidate.name}
                  <span className="mt-2 block text-sm font-normal text-slate-500">{candidate.stateOrProvince}</span>
                </Link>
              ))}
            </div>
          </section>
        )}
      </article>

      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({
        "@context": "https://schema.org",
        "@type": "TouristDestination",
        name: item.name,
        description: item.overview,
        url: `https://travel.aheadterra.com/destinations/${item.country}/${item.slug}`,
        ...(item.image ? { image: `https://travel.aheadterra.com${item.image}` } : {}),
        containedInPlace: { "@type": "AdministrativeArea", name: item.stateOrProvince },
      }) }} />
    </main>
  );
}
