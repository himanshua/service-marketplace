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

export const products = [
  {
    slug: "ganesha-blessing-print",
    name: "Ganesha Blessing Print",
    theme: "Lord-first collection",
    description: "Devotional print to start the catalog with blessings and framed display options.",
    image: "/images/Ganesha1.JPG",
    imageAlt: "Ganesha blessing print",
    imageFit: "cover",
    accent: "from-amber-400 via-orange-500 to-rose-500",
  },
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
    description: "AI-created Taurus white rose art with a clean premium finish.",
    image: "/images/pflower2.jpg",
    imageAlt: "Taurus white rose print",
    imageFit: "cover",
    accent: "from-slate-200 via-white to-emerald-200",
  },
  {
    slug: "golden-temple-rose-print",
    name: "Golden Temple Rose Print",
    theme: "Spiritual rose theme",
    description: "Warm temple-inspired floral artwork with an AI-styled finish.",
    image: "/images/pflower3.jpg",
    imageAlt: "Golden temple rose print",
    imageFit: "cover",
    accent: "from-amber-300 via-yellow-400 to-rose-500",
  },
  {
    slug: "rose-garden-bouquet",
    name: "Rose Garden Bouquet",
    theme: "Floral collection",
    description: "Bouquet and garden art for home decor, gifting, and wall display.",
    image: "/images/Golden%20Orchid.jpg",
    imageAlt: "Rose garden bouquet print",
    imageFit: "cover",
    accent: "from-pink-400 via-rose-500 to-fuchsia-500",
  },
  {
    slug: "custom-photo-frame-print",
    name: "Custom Photo Frame Print",
    theme: "Upload your own photo",
    description: "Upload family, deity, or personal photos and choose a frame or no-frame finish.",
    image: "/images/womanreading.jpg",
    imageAlt: "Custom photo frame print",
    imageFit: "cover",
    accent: "from-blue-500 via-indigo-500 to-slate-800",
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