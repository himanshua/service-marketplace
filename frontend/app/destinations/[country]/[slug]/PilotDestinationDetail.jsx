import DestinationTemplate from "../../DestinationTemplate";

const PILOT_CONFIG = {
  agra: {
    hero: { title: "Explore Agra", description: "Plan time for Mughal landmarks, riverfront views and the city's established craft traditions.", image: "/images/wiki/destinations/agra.jpg", alt: "Agra, Uttar Pradesh, India" },
    overview: "Agra in Uttar Pradesh is known for Mughal-era monuments, riverfront heritage and established craft traditions. Plan a measured two-day visit around monument entry times and central road traffic.",
    attractions: [
      { name: "Taj Mahal", image: "https://images.pexels.com/photos/11521892/pexels-photo-11521892.jpeg?auto=compress&cs=tinysrgb&w=1600", description: "Visit Agra's celebrated marble mausoleum, with time for the main building and its formal approach.", category: "UNESCO World Heritage monument" },
      { name: "Agra Fort", image: "https://images.pexels.com/photos/8112500/pexels-photo-8112500.jpeg?auto=compress&cs=tinysrgb&w=1600", description: "Explore the fortified Mughal complex and its historic halls, courtyards and river-facing views.", category: "Fort & heritage" },
      { name: "Mehtab Bagh", image: "/images/wiki/destinations/agra.jpg", description: "Add a quieter garden visit across the Yamuna for a different perspective on the Taj Mahal area.", category: "Garden & river view" },
    ],
    experiences: [
      { name: "Heritage Circuit", image: "https://images.pexels.com/photos/38068051/pexels-photo-38068051.jpeg?auto=compress&cs=tinysrgb&w=1600", description: "Combine the major monuments in one practical route with pre-booked transport and realistic travel time.", category: "Sightseeing" },
      { name: "Craft and Bazaar Visit", image: "/images/wiki/destinations/agra.jpg", description: "Visit established markets to understand Agra's marble inlay and local craft traditions; confirm purchases and delivery terms before paying.", category: "Local culture" },
    ],
    gallery: [
      { src: "https://images.pexels.com/photos/11521892/pexels-photo-11521892.jpeg?auto=compress&cs=tinysrgb&w=1600", alt: "Taj Mahal framed by gardens in Agra", caption: "Taj Mahal in Agra" },
      { src: "https://images.pexels.com/photos/8112500/pexels-photo-8112500.jpeg?auto=compress&cs=tinysrgb&w=1600", alt: "Musamman Burj tower at Agra Fort", caption: "Agra Fort architecture" },
      { src: "/images/wiki/destinations/agra.jpg", alt: "Taj Mahal destination view in Agra", caption: "Agra heritage" },
    ],
    planning: { bestTime: "October to March generally offers cooler, more comfortable sightseeing weather.", duration: "2 days", howToReach: "Agra is served by rail from major North Indian cities and road access from Delhi and nearby destinations. Confirm the nearest convenient station and monument approach before travel.", transport: "Use app-based or prepaid cabs and autos. Monument visits are easier with a reserved vehicle for the day." },
    itinerary: ["Day 1: Taj Mahal, Mehtab Bagh and a local craft or market visit.", "Day 2: Agra Fort, nearby heritage stops and a relaxed old-city or riverside circuit."],
  },
  jaipur: {
    hero: { title: "Explore Jaipur", description: "Discover Rajasthan's planned Pink City through forts, royal precincts and established bazaars.", image: "/images/wiki/destinations/jaipur.jpg", alt: "Jaipur, Rajasthan, India" },
    overview: "Jaipur in Rajasthan is known for planned city architecture, Rajput-era forts and royal landmarks. Allow time for major monuments, hill approaches and busy central markets.",
    attractions: [
      { name: "Amber Fort", image: "https://images.pexels.com/photos/39605923/pexels-photo-39605923.jpeg?auto=compress&cs=tinysrgb&w=1600", description: "Visit the hilltop fort complex with its courtyards and defensive architecture, allowing for the ascent and entry route.", category: "Fort & UNESCO heritage" },
      { name: "Hawa Mahal", image: "https://images.pexels.com/photos/39796988/pexels-photo-39796988.jpeg?auto=compress&cs=tinysrgb&w=1600", description: "Explore Jaipur's iconic five-storey palace facade and the surrounding old-city area.", category: "Palace landmark" },
      { name: "City Palace", image: "/images/wiki/destinations/jaipur.jpg", description: "Walk through a major royal complex with museums, courtyards and surviving palace sections.", category: "Royal heritage" },
    ],
    experiences: [
      { name: "Old-City Market Walk", image: "https://images.pexels.com/photos/39796988/pexels-photo-39796988.jpeg?auto=compress&cs=tinysrgb&w=1600", description: "Explore established bazaars for textiles, jewellery and local craft, with agreed vehicle collection points.", category: "Shopping & culture" },
      { name: "Fort Photography Walk", image: "https://images.pexels.com/photos/39605923/pexels-photo-39605923.jpeg?auto=compress&cs=tinysrgb&w=1600", description: "Plan the Amber Fort and surrounding viewpoints for morning light and comfortable walking.", category: "Photography" },
    ],
    gallery: [
      { src: "https://images.pexels.com/photos/39796988/pexels-photo-39796988.jpeg?auto=compress&cs=tinysrgb&w=1600", alt: "Hawa Mahal facade in Jaipur", caption: "Hawa Mahal" },
      { src: "https://images.pexels.com/photos/39605923/pexels-photo-39605923.jpeg?auto=compress&cs=tinysrgb&w=1600", alt: "Amer Fort near Jaipur", caption: "Amber Fort" },
      { src: "/images/wiki/destinations/jaipur.jpg", alt: "Jaipur Pink City destination view", caption: "Jaipur" },
    ],
    planning: { bestTime: "October to March usually has the most comfortable weather for forts and walking.", duration: "2–3 days", howToReach: "Jaipur is connected by air, rail and road. Confirm the airport or rail route and allow additional time for old-city traffic.", transport: "Use prepaid or app-based cabs and a reserved vehicle for Amber Fort and the outer monuments." },
    itinerary: ["Day 1: Amber Fort, nearby heritage viewpoints and an evening old-city walk.", "Day 2: City Palace, Jantar Mantar and bazaars around Hawa Mahal.", "Optional Day 3: Additional royal, craft or nearby Rajasthan stops by pre-arranged route."],
  },
  varanasi: {
    hero: { title: "Explore Varanasi", description: "Experience the Ganga ghats, historic lanes and living cultural traditions of Uttar Pradesh's ancient river city.", image: "/images/wiki/destinations/varanasi.jpg", alt: "Ghats and riverfront in Varanasi, Uttar Pradesh, India" },
    overview: "Varanasi in Uttar Pradesh is centred on the Ganga, its riverfront ghats and an established network of temples and old-city lanes. A practical visit balances dawn and evening river activity with traffic-restricted walking routes.",
    attractions: [
      { name: "Dashashwamedh Ghat", image: "https://images.pexels.com/photos/12112985/pexels-photo-12112985.jpeg?auto=compress&cs=tinysrgb&w=1600", description: "Begin with the central ghats and understand the riverfront through a guided walk or boat segment.", category: "Ghat & riverfront" },
      { name: "Kashi Vishwanath Corridor", image: "/images/wiki/destinations/varanasi.jpg", description: "Visit the major temple area after checking current entry rules, security procedures and permitted belongings.", category: "Temple & pilgrimage" },
      { name: "Sarnath", image: "/images/destinations/sarnath-buddhist-temple.jpg", description: "Add Sarnath to a second-day excursion for Buddhist museums, monuments and the established archaeological area.", category: "Buddhist heritage" },
    ],
    experiences: [
      { name: "Ganga Aarti", image: "https://images.pexels.com/photos/35868472/pexels-photo-35868472.jpeg?auto=compress&cs=tinysrgb&w=1600", description: "Arrange a respectful evening ghat visit and confirm viewing points, crowd conditions and transport access.", category: "Evening cultural experience" },
      { name: "Old-City Walking Route", image: "https://images.pexels.com/photos/19272051/pexels-photo-19272051.jpeg?auto=compress&cs=tinysrgb&w=1600", description: "Explore a selected part of the lanes and ghats with a local guide, keeping time for narrow streets and opening hours.", category: "Heritage walk" },
    ],
    gallery: [
      { src: "https://images.pexels.com/photos/35868472/pexels-photo-35868472.jpeg?auto=compress&cs=tinysrgb&w=1600", alt: "Crowd gathered near a temple and ghats in Varanasi", caption: "Varanasi Ganga ghats" },
      { src: "https://images.pexels.com/photos/12112985/pexels-photo-12112985.jpeg?auto=compress&cs=tinysrgb&w=1600", alt: "Traditional buildings along the Ganges in Varanasi", caption: "Ghat waterfront" },
      { src: "/images/wiki/destinations/varanasi.jpg", alt: "Varanasi destination riverfront", caption: "Varanasi" },
    ],
    planning: { bestTime: "October to March is generally preferred for walking and boat outings, subject to local fog and river conditions.", duration: "2–3 days", howToReach: "Varanasi has an airport and rail station, plus road access from nearby UP and Bihar destinations. Temple and ghat approaches may require walking or cycle-rickshaw transfers.", transport: "Use app-based cabs from the airport or rail station and licensed boats or local transport for selected ghats." },
    itinerary: ["Day 1: Morning ghat visit, old-city walk and evening Ganga Aarti.", "Day 2: Kashi Vishwanath area, museum or market visit and a boat route.", "Optional Day 3: Sarnath and nearby heritage stops."],
  },
  manali: {
    hero: { title: "Explore Manali", description: "Plan a balanced mountain stay around Manali town, valleys, short walks and seasonal road conditions.", image: "/images/wiki/destinations/manali.jpg", alt: "Manali and mountain scenery in Himachal Pradesh, India" },
    overview: "Manali in Himachal Pradesh combines a valley town base with nearby mountain scenery, local temples and seasonal outdoor routes. The stay is most practical when travel plans reflect weather and road conditions.",
    attractions: [
      { name: "Hadimba Devi Temple", image: "/images/wiki/destinations/manali.jpg", description: "Visit the timber-style temple in the deodar area and allow time for town traffic and local market access.", category: "Temple & local heritage" },
      { name: "Old Manali", image: "https://images.pexels.com/photos/29136342/pexels-photo-29136342.jpeg?auto=compress&cs=tinysrgb&w=1600", description: "Explore Old Manali's lanes, cafés and nearby walking routes at a relaxed pace.", category: "Town experience" },
      { name: "Solang Valley", image: "https://images.pexels.com/photos/17521689/pexels-photo-17521689.jpeg?auto=compress&cs=tinysrgb&w=1600", description: "Use an advance weather and road check before adding this mountain excursion to the itinerary.", category: "Valley & seasonal activities" },
    ],
    experiences: [
      { name: "Valley View Route", image: "https://images.pexels.com/photos/10915590/pexels-photo-10915590.jpeg?auto=compress&cs=tinysrgb&w=1600", description: "Plan a scenic valley circuit with a local driver and confirm closures before departure.", category: "Nature" },
      { name: "Local Cafés and Markets", image: "/images/wiki/destinations/manali.jpg", description: "Spend time in town markets and cafés, allowing for walking on sloped roads.", category: "Local culture" },
    ],
    gallery: [
      { src: "https://images.pexels.com/photos/29136342/pexels-photo-29136342.jpeg?auto=compress&cs=tinysrgb&w=1600", alt: "Mountain landscape in Manali, Himachal Pradesh", caption: "Manali mountain scenery" },
      { src: "https://images.pexels.com/photos/17521689/pexels-photo-17521689.jpeg?auto=compress&cs=tinysrgb&w=1600", alt: "Paraglider above a mountain valley near Solang Valley", caption: "Solang Valley adventure landscape" },
      { src: "/images/wiki/destinations/manali.jpg", alt: "Manali destination in Himachal Pradesh", caption: "Manali" },
    ],
    planning: { bestTime: "March to June and October to November are commonly used for a valley visit; snow travel depends on season and road conditions.", duration: "3–4 days", howToReach: "Road access is available from Delhi and nearby hill destinations. The nearest practical air route may require onward road transfer; confirm current access and weather before travel.", transport: "Use a local vehicle for valley and Solang routes. Confirm seasonal road closures and return timing." },
    itinerary: ["Day 1: Manali town, Hadimba area and evening market time.", "Day 2: Solang Valley or a weather-approved nearby valley route.", "Day 3: Old Manali and an easy local walking route.", "Optional Day 4: A longer nearby mountain excursion, only with confirmed roads and permits."],
  },
  kathmandu: {
    hero: { title: "Explore Kathmandu", description: "Explore temple squares, historic courtyards and Kathmandu's role as Nepal's principal cultural gateway.", image: "/images/wiki/destinations/kathmandu.jpg", alt: "Kathmandu, Bagmati Province, Nepal" },
    overview: "Kathmandu is Nepal's principal cultural and travel gateway, with historic squares, traditional courtyards and strong links to Himalayan routes. Plan a flexible city stay around entry areas, local traffic and onward permits.",
    attractions: [
      { name: "Kathmandu Durbar Square", image: "https://images.pexels.com/photos/36564714/pexels-photo-36564714.jpeg?auto=compress&cs=tinysrgb&w=1600", description: "Visit the historic palace square and pagoda architecture, allowing time for restoration or access restrictions.", category: "Historic square" },
      { name: "Swayambhunath", image: "https://images.pexels.com/photos/28831413/pexels-photo-28831413.jpeg?auto=compress&cs=tinysrgb&w=1600", description: "Visit the hilltop Buddhist complex and confirm stair, mobility and opening arrangements before departure.", category: "Buddhist heritage" },
      { name: "Boudhanath", image: "https://images.pexels.com/photos/35739391/pexels-photo-35739391.jpeg?auto=compress&cs=tinysrgb&w=1600", description: "Combine a visit to the large stupa area with respectful time around the surrounding courtyard and shops.", category: "Stupa & cultural district" },
    ],
    experiences: [
      { name: "Heritage Courtyard Walk", image: "https://images.pexels.com/photos/32343706/pexels-photo-32343706.jpeg?auto=compress&cs=tinysrgb&w=1600", description: "Explore a selected historic square and nearby market lanes with a local guide.", category: "Walking & culture" },
      { name: "Nepalese Food Visit", image: "/images/wiki/destinations/kathmandu.jpg", description: "Plan a local meal or cooking visit around the valley, confirming dietary preferences and restaurant arrangements.", category: "Food culture" },
    ],
    gallery: [
      { src: "https://images.pexels.com/photos/36564714/pexels-photo-36564714.jpeg?auto=compress&cs=tinysrgb&w=1600", alt: "Historic temple detail in Kathmandu Durbar Square", caption: "Kathmandu Durbar Square" },
      { src: "https://images.pexels.com/photos/35739391/pexels-photo-35739391.jpeg?auto=compress&cs=tinysrgb&w=1600", alt: "Boudhanath Stupa with prayer flags in Kathmandu", caption: "Boudhanath" },
      { src: "/images/wiki/destinations/kathmandu.jpg", alt: "Kathmandu destination view", caption: "Kathmandu" },
    ],
    planning: { bestTime: "October to April is commonly preferred for clear valley weather and comfortable walking.", duration: "3–4 days", howToReach: "Tribhuvan International Airport and road routes serve Kathmandu. Confirm onward route permits and local traffic time for arrival and excursions.", transport: "Use licensed taxis or pre-arranged vehicles. Walking is practical for selected heritage districts." },
    itinerary: ["Day 1: Kathmandu Durbar Square and old-city market area.", "Day 2: Swayambhunath and Boudhanath with a local transfer.", "Optional Day 3: Patan or Bhaktapur as a separately planned valley excursion.", "Optional Day 4: A Nepal trek or Himalayan route, only after permits and transport are confirmed."],
  },
};

export default function PilotDestinationDetail({ item, whatsappUrl, related }) {
  const config = PILOT_CONFIG[item.slug];
  if (!config) return null;

  const nearby = Array.isArray(related)
    ? related.slice(0, 3).map((candidate) => ({
        id: `${candidate.country}-${candidate.slug}`,
        name: candidate.name,
        slug: candidate.slug,
        country: candidate.country,
        countryName: candidate.countryName,
        stateOrProvince: candidate.stateOrProvince,
        image: candidate.image,
      }))
    : [];

  const faqs = [
    { question: `How many days are enough for ${item.name}?`, answer: config.planning?.duration ? `Plan around ${config.planning.duration} for the principal sights and a realistic transfer buffer.` : `Plan 2–3 days for ${item.name} and its principal sights.` },
    { question: `What is the usual best time to visit ${item.name}?`, answer: config.planning?.bestTime || "October to March is generally practical for comfortable sightseeing; confirm local weather and seasonal access before booking." },
    { question: `How can I reach ${item.name}?`, answer: config.planning?.howToReach || `Use the nearest airport or rail connection, then confirm road or local transfer arrangements for ${item.name}.` },
    { question: `What transport is practical in ${item.name}?`, answer: config.planning?.transport || "Use licensed local transport or a pre-arranged commercial vehicle and confirm fares and access before travel." },
    { question: `What should I prioritize in ${item.name}?`, answer: `Start with ${config.attractions.map((entry) => entry.name).join(", ")}, then add a local experience only if time and conditions allow.` },
    { question: `Are there seasonal access issues in ${item.name}?`, answer: "Opening hours, traffic, weather and seasonal route access can vary. Confirm current details and permitted entry arrangements before departure." },
  ];

  return (
    <DestinationTemplate
      item={{ ...item, overview: config.overview }}
      whatsappUrl={whatsappUrl}
      hero={config.hero}
      attractions={config.attractions}
      experiences={config.experiences}
      gallery={config.gallery}
      nearby={nearby}
      planning={config.planning}
      itinerary={config.itinerary}
      faqs={faqs}
    />
  );
}
