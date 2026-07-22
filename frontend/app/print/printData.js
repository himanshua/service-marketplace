export const sizes = [
  { id: "a5", label: "A5 (8 x 6 in)", noFrame: 170, frame: 250 },
  { id: "a5-large", label: "A5 Large (8 x 7 in)", noFrame: 190, frame: 280 },
  { id: "a4", label: "A4 (8.3 x 11.7 in)", noFrame: 220, frame: 320 },
  { id: "a3", label: "A3 (11.7 x 16.5 in)", noFrame: 300, frame: 420 },
  { id: "24x12", label: "24 x 12 in", noFrame: 360, frame: 500 },
  { id: "24x24", label: "24 x 24 in", noFrame: 450, frame: 650 },
  { id: "24x36", label: "24 x 36 in", noFrame: 650, frame: 900 },
  { id: "24x48", label: "24 x 48 in", noFrame: 850, frame: 1200 },
];

export const paperTypes = [
  { id: "photo", label: "Photo paper", add: 0 },
  { id: "pp-vinyl", label: "PP vinyl", add: 60 },
];

export const shippingUsdToInrRate = 96.5;

export const shippingMethods = [
  {
    id: "india-post-ems",
    label: "India Post Speed Post / EMS",
    description: "Most economical tracked option. Charges are mainly weight-based, suitable for lightweight prints and framed artwork.",
  },
  {
    id: "private-express",
    label: "Private Express Courier",
    description: "DHL, FedEx, or partner-network booking through local agents for faster door-to-door delivery and stronger tracking.",
  },
];

export const shippingRegions = [
  {
    id: "india",
    label: "India (Domestic)",
    estimates: {
      "india-post-ems": { noFrame: [0.4, 0.75], frame: [1.5, 2.1], delivery: "2 - 5 Working Days" },
      "private-express": { noFrame: [0.8, 1.55], frame: [2, 2.6], delivery: "1 - 3 Working Days" },
    },
  },
  {
    id: "uae-gulf",
    label: "UAE & Gulf",
    estimates: {
      "india-post-ems": { noFrame: [8.3, 11.4], frame: [14.5, 15.5], delivery: "5 - 8 Working Days" },
      "private-express": { noFrame: [15.5, 18.65], frame: [21.75, 25.9], delivery: "3 - 5 Working Days" },
    },
  },
  {
    id: "singapore-se-asia",
    label: "Singapore & SE Asia",
    estimates: {
      "india-post-ems": { noFrame: [7.25, 10.35], frame: [12.4, 14.5], delivery: "5 - 7 Working Days" },
      "private-express": { noFrame: [14.5, 17.6], frame: [20.7, 25.9], delivery: "3 - 5 Working Days" },
    },
  },
  {
    id: "china-east-asia",
    label: "China & East Asia",
    note: "For China, customs declaration should say: Personal Gift - Decorative Photo / Print (No Commercial Value).",
    estimates: {
      "india-post-ems": { noFrame: [11.5, 13.5], frame: [18.65, 22.8], delivery: "6 - 10 Working Days" },
      "private-express": { noFrame: [18.65, 21.75], frame: [29, 34.2], delivery: "3 - 6 Working Days" },
    },
  },
  {
    id: "uk-europe",
    label: "UK & Europe",
    estimates: {
      "india-post-ems": { noFrame: [12.4, 15.5], frame: [19.7, 21.75], delivery: "6 - 9 Working Days" },
      "private-express": { noFrame: [20.7, 24.85], frame: [29, 33.15], delivery: "4 - 6 Working Days" },
    },
  },
  {
    id: "russia-eastern-europe",
    label: "Russia & Eastern Europe",
    note: "India Post EMS is usually the most stable option for Russia; express may use Middle Eastern or regional partner routing.",
    estimates: {
      "india-post-ems": { noFrame: [13.5, 15.5], frame: [22.8, 25.9], delivery: "8 - 14 Working Days" },
      "private-express": { noFrame: [22.8, 26.95], frame: [35.2, 41.5], delivery: "6 - 12 Working Days" },
    },
  },
  {
    id: "africa",
    label: "Africa (South Africa, Kenya, etc.)",
    note: "India Post EMS can save about $12 - $15 versus private express for many African destinations.",
    estimates: {
      "india-post-ems": { noFrame: [14.5, 16.6], frame: [24.85, 29], delivery: "8 - 15 Working Days" },
      "private-express": { noFrame: [24.85, 29], frame: [37.3, 43.5], delivery: "4 - 7 Working Days" },
    },
  },
  {
    id: "australia-nz",
    label: "Australia & NZ",
    estimates: {
      "india-post-ems": { noFrame: [11.4, 14.5], frame: [18.65, 22.8], delivery: "7 - 11 Working Days" },
      "private-express": { noFrame: [22.8, 26.95], frame: [31.1, 36.25], delivery: "4 - 6 Working Days" },
    },
  },
  {
    id: "usa-canada",
    label: "USA & Canada",
    estimates: {
      "india-post-ems": { noFrame: [16.6, 18.85], frame: [25.9, 28], delivery: "7 - 12 Working Days" },
      "private-express": { noFrame: [24.85, 29], frame: [36.25, 41.25], delivery: "3 - 6 Working Days" },
    },
  },
];

export const products = [
  {
    slug: "mesh-aries-bright-red-rose",
    name: "Mesh (Aries) Bright Red Rose",
    theme: "Zodiac rose theme",
    description: "Professional Aries red rose art for premium wall printing and gifting.",
    image: "/images/aries-red-rose.png",
    shareImage: "/images/aries-red-rose-social.jpg",
    imageAlt: "Mesh Aries bright red rose print",
    imageFit: "cover",
    accent: "from-red-500 via-rose-500 to-orange-400",
  },
  {
    slug: "taurus-white-rose",
    name: "Vrishabha (Taurus) White Rose",
    theme: "Zodiac rose theme",
    description: "Premium AI-created Taurus white rose artwork with a serene ivory and moonlit green finish.",
    image: "/images/taurus-white-rose-ai.png",
    imageAlt: "Taurus white rose print",
    imageFit: "cover",
    accent: "from-slate-200 via-white to-emerald-200",
  },
  {
    slug: "gemini-peach-multicolor-rose",
    name: "Mithun (Gemini) Peach Multi-colored Rose",
    theme: "Zodiac rose theme",
    description: "Premium AI-created Gemini rose artwork with twin-petal peach, coral, and soft cyan tones.",
    image: "/images/gemini-peach-multicolor-rose-ai.png",
    imageAlt: "Gemini peach multi-colored rose print",
    imageFit: "cover",
    accent: "from-orange-200 via-rose-300 to-cyan-200",
  },
  {
    slug: "cancer-pure-white-rose",
    name: "Karka (Cancer) Pure White Rose",
    theme: "Zodiac rose theme",
    description: "Premium AI-created Cancer pure white rose artwork with pearl and silver water highlights.",
    image: "/images/cancer-pure-white-rose-ai.png",
    imageAlt: "Cancer pure white rose print",
    imageFit: "cover",
    accent: "from-slate-100 via-white to-blue-200",
  },
  {
    slug: "leo-orange-golden-rose",
    name: "Simha (Leo) Orange Golden Rose",
    theme: "Zodiac rose theme",
    description: "Premium AI-created Leo rose artwork with royal orange, molten gold, and warm sunlight.",
    image: "/images/leo-orange-golden-rose-ai.png",
    imageAlt: "Leo orange golden rose print",
    imageFit: "cover",
    accent: "from-amber-300 via-yellow-400 to-rose-500",
  },
  {
    slug: "virgo-light-pink-peach-rose",
    name: "Kanya (Virgo) Light Pink Peach Rose",
    theme: "Zodiac rose theme",
    description: "Premium AI-created Virgo rose artwork with clean blush pink and peach botanical tones.",
    image: "/images/virgo-light-pink-peach-rose-ai.png",
    imageAlt: "Virgo light pink peach rose print",
    imageFit: "cover",
    accent: "from-pink-200 via-rose-300 to-orange-200",
  },
  {
    slug: "libra-pink-rose",
    name: "Tula (Libra) Pink Rose",
    theme: "Zodiac rose theme",
    description: "Premium AI-created Libra pink rose artwork with balanced rose pink and elegant ivory.",
    image: "/images/libra-pink-rose-ai.png",
    imageAlt: "Libra pink rose print",
    imageFit: "cover",
    accent: "from-pink-400 via-rose-500 to-fuchsia-500",
  },
  {
    slug: "scorpio-dark-red-maroon-rose",
    name: "Vrishchika (Scorpio) Dark Red Maroon Rose",
    theme: "Zodiac rose theme",
    description: "Premium AI-created Scorpio rose artwork with deep crimson, maroon, and dramatic shadow.",
    image: "/images/scorpio-dark-red-maroon-rose-ai.png",
    imageAlt: "Scorpio dark red maroon rose print",
    imageFit: "cover",
    accent: "from-red-900 via-rose-800 to-slate-950",
  },
  {
    slug: "sagittarius-yellow-rose",
    name: "Dhanu (Sagittarius) Yellow Rose",
    theme: "Zodiac rose theme",
    description: "Premium AI-created Sagittarius yellow rose artwork with amber light and adventurous sky glow.",
    image: "/images/sagittarius-yellow-rose-ai.png",
    imageAlt: "Sagittarius yellow rose print",
    imageFit: "cover",
    accent: "from-yellow-300 via-amber-400 to-sky-300",
  },
  {
    slug: "capricorn-dark-purple-blue-rose",
    name: "Makar (Capricorn) Dark Purple Blue Rose",
    theme: "Zodiac rose theme",
    description: "Premium AI-created Capricorn rose artwork with midnight blue, dark violet, and crystal highlights.",
    image: "/images/capricorn-dark-purple-blue-rose-ai.png",
    imageAlt: "Capricorn dark purple blue rose print",
    imageFit: "cover",
    accent: "from-blue-950 via-violet-900 to-slate-700",
  },
  {
    slug: "aquarius-blue-lavender-rose",
    name: "Kumbha (Aquarius) Blue Lavender Rose",
    theme: "Zodiac rose theme",
    description: "Premium AI-created Aquarius rose artwork with electric blue, lavender, and airy light.",
    image: "/images/aquarius-blue-lavender-rose-ai.png",
    imageAlt: "Aquarius blue lavender rose print",
    imageFit: "cover",
    accent: "from-blue-400 via-indigo-300 to-violet-300",
  },
  {
    slug: "pisces-yellow-light-pink-rose",
    name: "Meen (Pisces) Yellow Light Pink Rose",
    theme: "Zodiac rose theme",
    description: "Premium AI-created Pisces rose artwork with dreamy yellow, light pink, and soft ocean shimmer.",
    image: "/images/pisces-yellow-light-pink-rose-ai.png",
    imageAlt: "Pisces yellow light pink rose print",
    imageFit: "cover",
    accent: "from-yellow-200 via-pink-200 to-cyan-200",
  },
  {
    slug: "aapki-yaad-photo-frame-studio",
    name: "Aapki Yaad Photo Frame Studio",
    theme: "Photo print and frame",
    description: "Hindi photo-frame studio poster for family photos, baby prints, pet portraits, wedding frames, and gift prints.",
    image: "/images/terraprintstudio1.png",
    shareImage: "/images/terraprintstudio1-social.jpg",
    imageAlt: "Aapki Yaad Terra Print Studio photo frame poster",
    imageFit: "cover",
    accent: "from-pink-500 via-rose-500 to-amber-300",
  },
  {
    slug: "custom-truck-windshield-rose-banner",
    name: "Custom Truck Windshield Rose Banner",
    theme: "Vehicle windshield print",
    description: "Personalized truck windshield banner design with rose artwork, Hindi text, and Terra Enterprises branding.",
    image: "/images/terraprintstudio2.png",
    shareImage: "/images/terraprintstudio2-social.jpg",
    imageAlt: "Custom truck windshield rose banner by Terra Enterprises",
    imageFit: "cover",
    accent: "from-red-600 via-black to-yellow-400",
  },
  {
    slug: "aapki-yaad-gift-print-poster",
    name: "Aapki Yaad Gift Print Poster",
    theme: "Gift and custom print",
    description: "Personalized gift poster for photo prints, wooden or premium frames, collage posters, canvas prints, and best-finish gifting.",
    image: "/images/terraprintstudio3.png",
    shareImage: "/images/terraprintstudio3-social.jpg",
    imageAlt: "Aapki Yaad gift print poster by Terra Print Studio",
    imageFit: "cover",
    accent: "from-rose-400 via-pink-500 to-yellow-300",
  },
  {
    slug: "custom-highway-truck-windshield-print",
    name: "Custom Highway Truck Windshield Print",
    theme: "Commercial vehicle branding",
    description: "Decorative highway truck windshield artwork for custom text, floral vehicle styling, and business contact branding.",
    image: "/images/terraprintstudio4.png",
    shareImage: "/images/terraprintstudio4-social.jpg",
    imageAlt: "Custom highway truck windshield print by Terra Enterprises",
    imageFit: "cover",
    accent: "from-orange-500 via-stone-700 to-rose-500",
  },
];

export const zodiacRoseMap = [
  ["Mesh (Aries)", "Bright Red Rose"],
  ["Vrishabha (Taurus)", "White Rose"],
  ["Mithun (Gemini)", "Peach or Multi-colored Rose"],
  ["Karka (Cancer)", "Pure White Rose"],
  ["Simha (Leo)", "Orange or Golden Rose"],
  ["Kanya (Virgo)", "Light Pink or Peach Rose"],
  ["Tula (Libra)", "Pink Rose"],
  ["Vrishchika (Scorpio)", "Dark Red or Maroon Rose"],
  ["Dhanu (Sagittarius)", "Yellow Rose"],
  ["Makar (Capricorn)", "Dark Purple or Blue Rose"],
  ["Kumbha (Aquarius)", "Blue or Lavender Rose"],
  ["Meen (Pisces)", "Yellow or Light Pink Rose"],
];

export function getPrintProductBySlug(slug) {
  return products.find((product) => product.slug === slug) || null;
}