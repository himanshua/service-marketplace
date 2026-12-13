import Link from "next/link";
import { notFound } from "next/navigation";
import { ALL_DESTINATIONS, findDestination } from "../../destinationData";
import LucknowDetail from "./LucknowDetail";
import PilotDestinationDetail from "./PilotDestinationDetail";
import Next50DestinationDetail from "./Next50DestinationDetail";
import Next75DestinationDetail from "./Next75DestinationDetail";
import Next106DestinationDetail from "./Next106DestinationDetail";
import NagarkotDetail from "./NagarkotDetail";

const TRAVEL_ORIGIN = "https://travel.aheadterra.com";

function destinationImageUrl(imagePath) {
  if (!imagePath) return null;
  if (/^https?:\/\//i.test(imagePath)) return imagePath;
  if (imagePath.startsWith("/")) return `${TRAVEL_ORIGIN}${imagePath}`;
  return `${TRAVEL_ORIGIN}/${imagePath}`;
}

function buildDestinationJsonLd(item) {
  const url = `${TRAVEL_ORIGIN}/destinations/${item.country}/${item.slug}`;
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        "@id": `${url}#breadcrumb`,
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Travel Home", item: `${TRAVEL_ORIGIN}/` },
          { "@type": "ListItem", position: 2, name: "Destinations", item: `${TRAVEL_ORIGIN}/destinations` },
          { "@type": "ListItem", position: 3, name: item.name, item: url },
        ],
      },
      {
        "@type": "TouristDestination",
        "@id": `${url}#destination`,
        name: item.name,
        description: item.overview,
        url,
        ...(item.image ? { image: destinationImageUrl(item.image) } : {}),
        touristType: item.category,
        containedInPlace: {
          "@type": "AdministrativeArea",
          name: item.stateOrProvince,
          containedInPlace: { "@type": "Country", name: item.countryName },
        },
      },
    ],
  };
}

function trimMetadataText(value, limit) {
  const text = String(value || "").replace(/\s+/g, " ").trim();
  if (!text) return "";
  if (text.length <= limit) return text;
  const clipped = text.slice(0, limit - 1);
  const lastSpace = clipped.lastIndexOf(" ");
  return `${clipped.slice(0, lastSpace > limit * 0.65 ? lastSpace : limit - 1).trim()}…`;
}

export function generateStaticParams() {
  return ALL_DESTINATIONS.map((item) => ({ country: item.country, slug: item.slug }));
}

export function generateMetadata({ params }) {
  const item = findDestination(params.country, params.slug);
  if (!item) return {};

  const isLucknow = params.country === "india" && params.slug === "lucknow";
  const isNagarkot = params.country === "nepal" && params.slug === "nagarkot";
  const pilotTitles = {
    agra: "Agra Travel Guide | Taj Mahal, Agra Fort & Itinerary",
    jaipur: "Jaipur Travel Guide | Amber Fort, Hawa Mahal & Itinerary",
    varanasi: "Varanasi Travel Guide | Ghats, Temples & Itinerary",
    manali: "Manali Travel Guide | Valleys, Solang & Itinerary",
    kathmandu: "Kathmandu Travel Guide | Durbar Square, Swayambhunath & Stupas",
    nagarkot: "Nagarkot Travel Guide | Sunrise, Hiking & Valley Views",
  };
  const pilotDescriptions = {
    agra: "Plan Agra with the Taj Mahal, Agra Fort, Mehtab Bagh, local crafts and practical 2-day itinerary guidance.",
    jaipur: "Explore Jaipur's forts, royal palaces, Pink City bazaars and practical 2–3 day travel planning.",
    varanasi: "Discover Varanasi's Ganga ghats, Kashi Vishwanath area, Sarnath and practical 2–3 day itinerary guidance.",
    manali: "Plan Manali around the Beas valley, Hadimba Temple, Solang Valley, weather and practical 3–4 day travel.",
    kathmandu: "Explore Kathmandu's historic squares, Swayambhunath, Boudhanath and practical 3–4 day valley planning.",
    nagarkot: "Experience Nagarkot's stunning sunrises, hiking trails, and panoramic valley views near Kathmandu.",
  };
  const pilotTitle = pilotTitles[item.slug];
  const pilotDescription = pilotDescriptions[item.slug];
  const title = isLucknow
    ? "Lucknow Travel Guide | Places to Visit, Food & Itinerary"
    : pilotTitle || `${item.name} Travel Guide | ${item.stateOrProvince}, ${item.countryName}`;
  const description = isLucknow
    ? "Explore Lucknow with Bara Imambara, Rumi Darwaza, British Residency, Chota Imambara, Hazratganj, Awadhi food and a practical 2-day itinerary."
    : pilotDescription || `${item.name} in ${item.stateOrProvince}, ${item.countryName}: ${item.category || "travel"} ideas, local experiences and practical trip planning with AheadTerra Travel. ${item.durationEstimate || "Custom duration"}.`;
  const uniqueTitle = trimMetadataText(title, 60);
  const uniqueDescription = trimMetadataText(description, 155);
  const url = `${TRAVEL_ORIGIN}/destinations/${item.country}/${item.slug}`;
  const imageUrl = destinationImageUrl(item.image);
  const imageAlt = `${item.name} travel destination in ${item.stateOrProvince}, ${item.countryName}`;

  return {
    title: uniqueTitle,
    description: uniqueDescription,
    keywords: [item.name, `${item.name} travel guide`, item.stateOrProvince, item.countryName, item.category, "India Nepal travel", "AheadTerra Travel"].filter(Boolean),
    alternates: {
      canonical: url,
      languages: { "en-IN": url },
    },
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        "max-image-preview": "large",
        "max-snippet": -1,
        "max-video-preview": -1,
      },
    },
    openGraph: {
      title: uniqueTitle,
      description: uniqueDescription,
      url,
      siteName: "AheadTerra Travel",
      locale: "en_IN",
      type: "article",
      ...(imageUrl ? { images: [{ url: imageUrl, secureUrl: imageUrl, width: 1200, height: 630, type: "image/jpeg", alt: imageAlt }] } : {}),
    },
    twitter: {
      card: "summary_large_image",
      title: uniqueTitle,
      description: uniqueDescription,
      ...(imageUrl ? { images: [{ url: imageUrl, alt: imageAlt }] } : {}),
      creator: "@aheadterra",
    },
  };
}

export default function DestinationDetailPage({ params }) {
  const item = findDestination(params.country, params.slug);
  if (!item) notFound();

  const related = ALL_DESTINATIONS
    .filter((candidate) => candidate.country === item.country && candidate.slug !== item.slug)
    .filter((candidate) => candidate.stateOrProvince === item.stateOrProvince || candidate.category === item.category)
    .slice(0, 3)
    .map((candidate) => ({
      ...candidate,
      image: candidate.image || `/images/wiki/destinations/${candidate.slug}.jpg`,
    }));

  const whatsappUrl = `https://wa.me/919336254564?text=${encodeURIComponent(`Hello Himanshu, I am interested in planning a trip to ${item.name}, ${item.stateOrProvince}. Please share available options and an estimate.`)}`;

  if (params.country === "nepal" && params.slug === "nagarkot") {
    return (
      <>
        <NagarkotDetail item={item} whatsappUrl={whatsappUrl} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(buildDestinationJsonLd(item)) }} />
      </>
    );
  }

  if (params.country === "india" && params.slug === "lucknow") {
    return (
      <>
        <LucknowDetail whatsappUrl={whatsappUrl} related={related} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(buildDestinationJsonLd(item)) }} />
      </>
    );
  }

  if (
    (params.country === "india" && ["agra", "jaipur", "varanasi", "manali"].includes(params.slug)) ||
    (params.country === "nepal" && params.slug === "kathmandu")
  ) {
    return (
      <>
        <PilotDestinationDetail item={item} whatsappUrl={whatsappUrl} related={related} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(buildDestinationJsonLd(item)) }} />
      </>
    );
  }

  const next50Ids = new Set([
    "india:srinagar","india:gulmarg","india:pahalgam","india:sonamarg","india:vaishno-devi-katra","india:shimla","india:dharamshala","india:dalhousie","india:spiti-valley","india:kasol","india:amritsar","india:chandigarh-punjab","india:pathankot","india:anandpur-sahib","india:jalandhar","india:kurukshetra","india:gurugram","india:panchkula","india:morni-hills","india:surajkund","india:rishikesh","india:haridwar","india:nainital","india:mussoorie","india:kedarnath","india:badrinath","india:auli","india:jim-corbett","india:ayodhya","india:prayagraj","india:mathura","india:vrindavan","india:chitrakoot","india:dudhwa","india:kushinagar","india:delhi","india:old-delhi","india:new-delhi","india:humayun-tomb","india:qutub-minar","india:leh","india:nubra-valley","india:pangong-lake","india:kargil","india:tso-moriri","india:chandigarh","india:rock-garden","india:sukhna-lake","india:capitol-complex","india:rose-garden"
  ]);

  if (next50Ids.has(`${params.country}:${params.slug}`)) {
    return (
      <>
        <Next50DestinationDetail item={item} whatsappUrl={whatsappUrl} related={related} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(buildDestinationJsonLd(item)) }} />
      </>
    );
  }

  const next75Ids = new Set(
    ALL_DESTINATIONS
      .filter((candidate) => ![
        "india:lucknow",
        "india:agra",
        "india:jaipur",
        "india:varanasi",
        "india:manali",
        "nepal:kathmandu",
        ...[...next50Ids].map((id) => id),
      ].includes(`${candidate.country}:${candidate.slug}`))
      .slice(0, 75)
      .map((candidate) => `${candidate.country}:${candidate.slug}`)
  );

  if (next75Ids.has(`${params.country}:${params.slug}`)) {
    return (
      <>
        <Next75DestinationDetail item={item} whatsappUrl={whatsappUrl} related={related} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(buildDestinationJsonLd(item)) }} />
      </>
    );
  }

  const next106Ids = new Set(
    ALL_DESTINATIONS
      .filter((candidate) => ![
        "india:lucknow",
        "india:agra",
        "india:jaipur",
        "india:varanasi",
        "india:manali",
        "nepal:kathmandu",
        ...[...next50Ids].map((id) => id),
        ...[...next75Ids].map((id) => id),
      ].includes(`${candidate.country}:${candidate.slug}`))
      .map((candidate) => `${candidate.country}:${candidate.slug}`)
  );

  if (next106Ids.has(`${params.country}:${params.slug}`)) {
    return (
      <>
        <Next106DestinationDetail item={item} whatsappUrl={whatsappUrl} related={related} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(buildDestinationJsonLd(item)) }} />
      </>
    );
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
            <img src={item.image} alt={`${item.name} travel destination in ${item.stateOrProvince}, ${item.countryName}`} className="h-[300px] w-full object-cover sm:h-[430px]" />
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
              <Link href="/travel-home#travel-home-form" className="rounded-full border border-slate-300 px-6 py-3 font-bold text-slate-800 hover:border-emerald-700">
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
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(buildDestinationJsonLd(item)) }} />
    </main>
  );
}
