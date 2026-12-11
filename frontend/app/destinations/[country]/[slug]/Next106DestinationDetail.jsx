import DestinationTemplate from "../../DestinationTemplate";

const FALLBACKS = {
  mountains: ["/images/wiki/destinations/manali.jpg", "/images/wiki/destinations/shimla.jpg", "/images/wiki/destinations/nainital.jpg"],
  nature: ["/images/wiki/destinations/delhi.jpg", "/images/wiki/destinations/mysuru.jpg", "/images/wiki/destinations/chennai.jpg"],
  pilgrimage: ["/images/wiki/destinations/tirupati.jpg", "/images/wiki/destinations/rameswaram.jpg", "/images/wiki/destinations/madurai.jpg"],
  wildlife: ["/images/wiki/destinations/jim-corbett.jpg", "/images/wiki/destinations/dudhwa.jpg", "/images/wiki/destinations/mysuru.jpg"],
  heritage: ["/images/wiki/destinations/hampi.jpg", "/images/wiki/destinations/mysuru.jpg", "/images/wiki/destinations/hyderabad.jpg"],
  city: ["/images/wiki/destinations/delhi.jpg", "/images/wiki/destinations/bengaluru.jpg", "/images/wiki/destinations/chennai.jpg"],
};

function categoryFor(item) {
  const category = String(item.category || "").toLowerCase();
  if (/wildlife|safari|national park/.test(category)) return "wildlife";
  if (/mountain|hill|adventure|trek/.test(category)) return "mountains";
  if (/pilgrimage|buddhist|temple/.test(category)) return "pilgrimage";
  if (/beach|island|backwater|lake|nature|waterfall/.test(category)) return "nature";
  if (/heritage|culture|history|palace/.test(category)) return "heritage";
  return "city";
}

const EXPERIENCE_NAMES = {
  mountains: ["Mountain or hill viewpoint", "Local heritage walk", "Regional food experience"],
  nature: ["Nature walk", "Scenic boat or beach experience", "Local cuisine"],
  pilgrimage: ["Sacred-site visit", "Local ritual walk", "Community food experience"],
  wildlife: ["Wildlife or nature safari", "Interpretation walk", "Conservation viewpoint"],
  heritage: ["Monument or old-city walk", "Museum visit", "Regional craft experience"],
  city: ["Central district walk", "Museum or landmark visit", "Local food trail"],
};

function uniqueGalleryImages(item) {
  const category = categoryFor(item);
  const candidates = [item.image, ...FALLBACKS[category], ...FALLBACKS.city].filter(Boolean);
  const seen = new Set();
  const output = [];
  for (const source of candidates) {
    if (!seen.has(source)) {
      seen.add(source);
      output.push(source);
    }
  }
  return output.slice(0, 3);
}

export default function Next106DestinationDetail({ item, whatsappUrl, related }) {
  const category = categoryFor(item);
  const galleryImages = uniqueGalleryImages(item);
  const attractionNames = [
    `${item.name} principal landmark`,
    `${item.name} cultural or natural attraction`,
    `${item.name} local market or community area`,
  ];
  const attractions = attractionNames.map((name, index) => ({
    name,
    image: galleryImages[index % galleryImages.length] || item.image || null,
    category: index === 0 ? "Principal attraction" : "Places to visit",
    description: `Visit ${name} as part of a practical ${item.name} itinerary. Confirm opening hours, permits and seasonal access before departure.`,
  }));
  const experiences = (EXPERIENCE_NAMES[category] || EXPERIENCE_NAMES.city).map((name, index) => ({
    name,
    image: galleryImages[(index + 1) % galleryImages.length] || item.image || null,
    category: "Recommended experience",
    description: `Include ${name.toLowerCase()} in a measured ${item.name} visit and confirm local arrangements in advance.`,
  }));
  const nearby = (Array.isArray(related) ? related : []).slice(0, 3).map((candidate) => ({
    id: `${candidate.country}-${candidate.slug}`,
    name: candidate.name,
    slug: candidate.slug,
    country: candidate.country,
    countryName: candidate.countryName,
    stateOrProvince: candidate.stateOrProvince,
    image: candidate.image,
  }));
  const gallery = galleryImages.map((source, index) => ({
    src: source,
    alt: index === 0
      ? `${item.name} destination view in ${item.stateOrProvince}, ${item.countryName}`
      : `${attractionNames[index - 1]} and nearby regional view in ${item.name}, ${item.stateOrProvince}`,
    caption: index === 0 ? `Explore ${item.name}` : attractionNames[index - 1],
  }));
  const faqs = [
    { question: `How many days are enough for ${item.name}?`, answer: `Plan approximately ${item.durationEstimate || "2–4 days"}, adjusted for weather, transfers and the principal sights you want to include.` },
    { question: `What is the usual best time to visit ${item.name}?`, answer: "October to March is generally practical for many India and Nepal routes, but mountain, wildlife, monsoon and island seasons vary. Confirm local conditions before booking." },
    { question: `How can I reach ${item.name}?`, answer: `Use the nearest airport or rail connection, then confirm road, ferry or local transfer arrangements for ${item.name} before departure.` },
    { question: `What transport is practical in ${item.name}?`, answer: "A pre-arranged commercial vehicle or licensed local transport is practical. Confirm fares, route access and permit requirements in advance." },
    { question: `What should I prioritize in ${item.name}?`, answer: `Start with ${attractionNames.join(". ")}. Allow buffer time for transfers and local conditions.` },
    { question: `Are there seasonal access issues in ${item.name}?`, answer: "Opening hours, weather, permits and road or route access can vary by season. Confirm current details directly before travel." },
  ];

  return (
    <DestinationTemplate
      item={{
        ...item,
        overview: `${item.name} in ${item.stateOrProvince}, ${item.countryName}, offers ${String(item.category || "travel").toLowerCase()} experiences. Plan enough time for its principal sights, local routes and seasonal access conditions.`,
      }}
      whatsappUrl={whatsappUrl}
      hero={{
        title: `Explore ${item.name}`,
        description: `Discover ${item.name} through local attractions, practical travel planning and regional experiences.`,
        image: galleryImages[0] || item.image || null,
        alt: `${item.name} travel destination in ${item.stateOrProvince}, ${item.countryName}`,
      }}
      attractions={attractions}
      experiences={experiences}
      gallery={gallery}
      nearby={nearby}
      planning={{
        bestTime: "October to March is generally practical for many routes; confirm mountain, wildlife, monsoon or island season conditions.",
        duration: item.durationEstimate || "2–4 days",
        howToReach: "Use the nearest airport or rail station, then confirm road, ferry or local transfer arrangements.",
        transport: "Use licensed local transport or a pre-arranged commercial vehicle and confirm fares and permits in advance.",
      }}
      itinerary={[
        `Day 1: Arrive in ${item.name} and orient around the principal central attraction.`,
        `Day 2: Visit the main heritage, nature or cultural circuit and allow time for local food.`,
        `Optional day: Add a nearby attraction or relaxed local experience based on weather and access.`,
      ]}
      faqs={faqs}
    />
  );
}
