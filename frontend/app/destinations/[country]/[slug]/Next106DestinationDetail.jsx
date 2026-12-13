import DestinationTemplate from "../../DestinationTemplate";
import { NEXT106_CONTENT } from "../../Next106Content";

const FALLBACKS = {
  mountains: ["/images/wiki/destinations/manali.jpg", "/images/wiki/destinations/shimla.jpg", "/images/wiki/destinations/nainital.jpg"],
  nature: ["/images/wiki/destinations/cherrapunji.jpg", "/images/wiki/destinations/mawsynram.jpg", "/images/wiki/destinations/dawki.jpg"],
  beach: ["/images/wiki/destinations/goa-north.jpg", "/images/wiki/destinations/goa-south.jpg", "/images/wiki/destinations/palolem.jpg"],
  pilgrimage: ["/images/wiki/destinations/tirupati.jpg", "/images/wiki/destinations/rameswaram.jpg", "/images/wiki/destinations/madurai.jpg"],
  wildlife: ["/images/wiki/destinations/jim-corbett.jpg", "/images/wiki/destinations/dudhwa.jpg", "/images/wiki/destinations/barnawapara.jpg"],
  heritage: ["/images/wiki/destinations/hampi.jpg", "/images/wiki/destinations/mysuru.jpg", "/images/wiki/destinations/hyderabad.jpg"],
  city: ["/images/wiki/destinations/delhi.jpg", "/images/wiki/destinations/bengaluru.jpg", "/images/wiki/destinations/chennai.jpg"],
};

function categoryFor(item) {
  const category = String(item.category || "").toLowerCase();
  if (/wildlife|safari|national park/.test(category)) return "wildlife";
  if (/beach|island|coast/.test(category)) return "beach";
  if (/mountain|hill|adventure|trek/.test(category)) return "mountains";
  if (/pilgrimage|buddhist|temple/.test(category)) return "pilgrimage";
  if (/heritage|culture|history|palace/.test(category)) return "heritage";
  if (/lake|nature|waterfall|river/.test(category)) return "nature";
  return "city";
}

const EXPERIENCE_NAMES = {
  mountains: ["Mountain viewpoint walk", "Local hill-town walk", "Regional mountain food"],
  nature: ["Nature walk", "Scenic valley or lake viewpoint", "Local village experience"],
  beach: ["Coastal beach walk", "Sunset viewpoint", "Local coastal cuisine"],
  pilgrimage: ["Temple or sacred-site visit", "Pilgrimage route walk", "Local prasad or community meal"],
  wildlife: ["Wildlife safari", "Nature interpretation walk", "Conservation viewpoint"],
  heritage: ["Monument or old-city walk", "Museum visit", "Regional craft experience"],
  city: ["Central district walk", "Museum or landmark visit", "Local food trail"],
};

function localDestinationImage(item) {
  if (item.slug === "deva-ka-smruti") return "/images/wiki/destinations/vaishali.jpg";
  if (item.slug === "tamdil") return "/images/wiki/destinations/mawlai.jpg";
  if (item.slug === "tinjure-milke") return "/images/wiki/destinations/kathmandu-koshi.jpg";
  if (item.slug === "sinja") return "/images/wiki/destinations/dolpo.jpg";
  if (item.image) return item.image;
  const category = categoryFor(item);
  if (category === "nature") return `/images/wiki/destinations/${item.slug}.jpg`;
  return `/images/wiki/destinations/${item.slug}.jpg`;
}

function candidateImage(candidate) {
  if (candidate?.image) return candidate.image;
  if (!candidate?.slug) return null;
  if (candidate.slug === "deva-ka-smruti") return "/images/wiki/destinations/vaishali.jpg";
  if (candidate.slug === "tamdil") return "/images/wiki/destinations/mawlai.jpg";
  if (candidate.slug === "tinjure-milke") return "/images/wiki/destinations/kathmandu-koshi.jpg";
  if (candidate.slug === "sinja") return "/images/wiki/destinations/dolpo.jpg";
  return `/images/wiki/destinations/${candidate.slug}.jpg`;
}

function uniqueImages(item) {
  const category = categoryFor(item);
  const candidates = [localDestinationImage(item), ...FALLBACKS[category], ...FALLBACKS.city];
  const seen = new Set();
  const output = [];
  for (const source of candidates) {
    if (source && !seen.has(source)) {
      seen.add(source);
      output.push(source);
    }
  }
  return output.slice(0, 6);
}

export default function Next106DestinationDetail({ item, whatsappUrl, related }) {
  const category = categoryFor(item);
  const landmarkNames = NEXT106_CONTENT[item.slug] || [item.name];
  const imageCandidates = uniqueImages(item);
  const attractionNames = landmarkNames.slice(0, 3);

  const attractions = attractionNames.map((name, index) => ({
    name,
    image: imageCandidates[index % imageCandidates.length] || localDestinationImage(item),
    category: index === 0 ? "Principal attraction" : "Places to visit",
    description: `Visit ${name} as part of a practical ${item.name} itinerary. Confirm opening hours, seasonal access and local transfer arrangements before departure.`,
  }));

  const experiences = EXPERIENCE_NAMES[category].map((name, index) => ({
    name,
    image: imageCandidates[(index + 3) % imageCandidates.length] || localDestinationImage(item),
    category: "Recommended experience",
    description: `Include ${name.toLowerCase()} in a measured ${item.name} visit. Arrange a suitable local guide or transport and confirm current weather and access conditions.`,
  }));

  const nearby = (Array.isArray(related) ? related : []).slice(0, 3).map((candidate) => ({
    id: `${candidate.country}-${candidate.slug}`,
    name: candidate.name,
    slug: candidate.slug,
    country: candidate.country,
    countryName: candidate.countryName,
    stateOrProvince: candidate.stateOrProvince,
    image: candidateImage(candidate),
  }));

  const gallerySources = uniqueImages(item).slice(0, 4);
  const gallery = gallerySources.map((source, index) => {
    const caption = index === 0
      ? `Explore ${item.name}`
      : attractionNames[index - 1] || `${item.name} regional view`;
    return {
      src: source,
      alt: index === 0
        ? `${item.name} destination view in ${item.stateOrProvince}, ${item.countryName}`
        : `${caption} near ${item.name}, ${item.stateOrProvince}`,
      caption,
    };
  });

  const faqAnswers = {
    wildlife: `Allow 1–2 safari or park days around ${item.name}, with separate travel buffer time. Reserve entry and guide arrangements through approved operators before departure.`,
    mountains: `Plan 2–4 days around ${item.name}, with an extra weather buffer for hill roads, viewpoints and seasonal closures.`,
    nature: `Allow 2–4 days for ${item.name}, depending on walks, weather, road access and optional nearby routes.`,
    beach: `Plan 2–4 days for ${item.name}. Adjust the stay around tides, monsoon conditions and the nearest transfer point.`,
    pilgrimage: `Plan 1–3 days for ${item.name}, allowing time for temple or sacred-site visits, queues and local travel.`,
    heritage: `Plan 1–3 days for ${item.name}, including monuments, museums or old-city walking with local opening-time checks.`,
    city: `Plan 1–3 days for ${item.name}, with separate time for central districts, museums, markets and local food.`,
  };

  const faqs = [
    { question: `How many days are enough for ${item.name}?`, answer: faqAnswers[category] },
    { question: `What is the usual best time to visit ${item.name}?`, answer: category === "wildlife" ? "The suitable park season depends on the sanctuary opening cycle and monsoon closures. Confirm current safari and entry availability before booking." : category === "mountains" ? "October to April is commonly practical for many hill routes. Carry cold-weather clothing and confirm roads, snow and seasonal access before departure." : "October to March is commonly practical for comfortable sightseeing, while monsoon and local festival conditions vary. Confirm weather and route access before booking." },
    { question: `How can I reach ${item.name}?`, answer: `Use the nearest airport or rail connection shown for ${item.stateOrProvince}, then confirm road or local transfer arrangements for ${item.name} before departure.` },
    { question: `What transport is practical in ${item.name}?`, answer: "Use licensed local transport or a pre-arranged commercial vehicle. Confirm route access, entry points and fares before travel." },
    { question: `What should I prioritize in ${item.name}?`, answer: `Start with ${attractionNames.join(", ")}. Add only the activities that suit current weather, access and available time.` },
    { question: `Are there seasonal access issues in ${item.name}?`, answer: "Opening hours, weather, permits and road or route access can vary by season. Confirm current details directly before travel." },
  ];

  const itinerary = [
    `Day 1: Arrive in ${item.name} and visit ${attractionNames[0]}.`,
    `Day 2: Explore ${attractionNames[1]} and allow time for ${EXPERIENCE_NAMES[category][0].toLowerCase()}.`,
    `Optional day: Add ${attractionNames[2]} or a nearby route according to weather and access.`,
  ];

  const planning = {
    bestTime: category === "wildlife" ? "Confirm the sanctuary opening season, safari availability and monsoon closures before booking." : category === "mountains" ? "October to April is commonly practical; confirm cold, snow and road conditions." : "October to March is commonly practical; confirm monsoon, festival and route conditions.",
    duration: item.durationEstimate || "2–4 days",
    howToReach: `Use the nearest airport or rail connection for ${item.stateOrProvince}, then confirm local road or commercial transfer arrangements.`,
    transport: "Use licensed local transport or a pre-arranged commercial vehicle and confirm fares and permits in advance.",
  };

  return (
    <DestinationTemplate
      item={{
        ...item,
        overview: `${item.name} in ${item.stateOrProvince}, ${item.countryName}, is known for ${String(item.category || "travel").toLowerCase()} experiences around ${attractionNames.join(", ")}. Plan enough time for local routes and seasonal access conditions.`,
      }}
      whatsappUrl={whatsappUrl}
      hero={{
        title: `Explore ${item.name}`,
        description: `Discover ${attractionNames.join(", ")} and plan practical ${item.name} experiences with local travel support.`,
        image: localDestinationImage(item),
        alt: `${item.name} travel destination in ${item.stateOrProvince}, ${item.countryName}`,
      }}
      attractions={attractions}
      experiences={experiences}
      gallery={gallery}
      nearby={nearby}
      planning={planning}
      itinerary={itinerary}
      faqs={faqs}
    />
  );
}
