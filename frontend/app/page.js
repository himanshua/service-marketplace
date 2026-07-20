import ReadingPromoModal from "./components/ReadingPromoModal";
import FloatingQuickActions from "./components/FloatingQuickActions";
import BuildWithUsSection from "./components/BuildWithUsSection";
import HomeVideoCarousel from "./components/HomeVideoCarousel";
import LoveStepHeroSlider from "./components/LoveStepHeroSlider";
import HeroWelcomeChip from "./components/HeroWelcomeChip";
import MarriagePredictionProcessSection from "./components/MarriagePredictionProcessSection";
import { HomeRow } from "./components/HomeRow";
import HomeRowShareMenu from "./components/HomeRowShareMenu";
import { headers } from "next/headers";

const isEnvEnabled = (value) => {
  const normalized = String(value || "").trim().toLowerCase();
  return normalized === "true" || normalized === "1" || normalized === "yes" || normalized === "on";
};

const ENABLE_READING_PROMO_MODAL = isEnvEnabled(
  process.env.NEXT_PUBLIC_ENABLE_READING_PROMO_MODAL_HOME ?? process.env.NEXT_PUBLIC_ENABLE_READING_PROMO_MODAL
);

const HOME_THEME = {
  pageBg: "linear-gradient(180deg, #f8fafc 0%, #f3f4f6 100%)",
  surface: "#ffffff",
  textStrong: "#111827",
  textBody: "#4b5563",
  textMuted: "#6b7280",
  border: "#dbe1ea",
  shadow: "0 10px 24px rgba(17, 24, 39, 0.08)",
};

const chipStyle = {
  display: "inline-flex",
  alignItems: "center",
  gap: 6,
  padding: "6px 10px",
  borderRadius: 999,
  border: "1px solid #dbe1ea",
  background: "#fff",
  color: "#374151",
  fontSize: 12,
  fontWeight: 700,
  lineHeight: 1,
};

const infoCardStyle = {
  background: "#f9fafb",
  border: "1px solid #e5e7eb",
  borderRadius: 12,
  padding: "10px 12px",
};

const metaChipStyle = {
  display: "inline-flex",
  alignItems: "center",
  padding: "7px 10px",
  borderRadius: 999,
  border: "1px solid #dbe1ea",
  background: "#ffffff",
  color: "#4b5563",
  fontSize: 12,
  fontWeight: 600,
};

const COUNTRY_TO_CURRENCY = {
  US: "USD",
  PR: "USD",
  GU: "USD",
  AS: "USD",
  VI: "USD",
  UM: "USD",
  EC: "USD",
  SV: "USD",
  PA: "USD",
  TL: "USD",
  MH: "USD",
  FM: "USD",
  PW: "USD",
  BQ: "USD",

  EU: "EUR",
  DE: "EUR",
  FR: "EUR",
  IT: "EUR",
  ES: "EUR",
  NL: "EUR",
  IE: "EUR",
  PT: "EUR",
  BE: "EUR",
  AT: "EUR",
  FI: "EUR",
  GR: "EUR",
  LU: "EUR",
  CY: "EUR",
  MT: "EUR",
  EE: "EUR",
  LV: "EUR",
  LT: "EUR",
  SI: "EUR",
  SK: "EUR",
  AD: "EUR",
  MC: "EUR",
  SM: "EUR",
  VA: "EUR",
  XK: "EUR",

  GB: "GBP",
  GG: "GBP",
  JE: "GBP",
  IM: "GBP",

  CH: "CHF",
  LI: "CHF",

  CA: "CAD",
  AU: "AUD",
  CC: "AUD",
  CX: "AUD",
  KI: "AUD",
  NR: "AUD",
  TV: "AUD",
  NZ: "NZD",
  CK: "NZD",
  NU: "NZD",
  TK: "NZD",
  PN: "NZD",

  JP: "JPY",
  CN: "CNY",
  HK: "HKD",
  MO: "MOP",
  TW: "TWD",
  KR: "KRW",
  SG: "SGD",
  MY: "MYR",
  TH: "THB",
  ID: "IDR",
  PH: "PHP",
  VN: "VND",
  IN: "INR",
  PK: "PKR",
  BD: "BDT",
  LK: "LKR",
  NP: "NPR",
  BT: "BTN",
  MM: "MMK",
  KH: "KHR",
  LA: "LAK",
  MN: "MNT",
  KZ: "KZT",
  UZ: "UZS",
  TJ: "TJS",
  KG: "KGS",
  TM: "TMT",
  AF: "AFN",

  AE: "AED",
  SA: "SAR",
  QA: "QAR",
  OM: "OMR",
  KW: "KWD",
  BH: "BHD",
  IL: "ILS",
  JO: "JOD",
  LB: "LBP",
  IQ: "IQD",
  IR: "IRR",
  SY: "SYP",
  YE: "YER",
  TR: "TRY",

  EG: "EGP",
  DZ: "DZD",
  MA: "MAD",
  TN: "TND",
  LY: "LYD",
  SD: "SDG",
  SS: "SSP",
  ET: "ETB",
  KE: "KES",
  UG: "UGX",
  TZ: "TZS",
  RW: "RWF",
  BI: "BIF",
  DJ: "DJF",
  SO: "SOS",
  ER: "ERN",
  NG: "NGN",
  GH: "GHS",
  CM: "XAF",
  CF: "XAF",
  TD: "XAF",
  CG: "XAF",
  GQ: "XAF",
  GA: "XAF",
  BJ: "XOF",
  BF: "XOF",
  CI: "XOF",
  GW: "XOF",
  ML: "XOF",
  NE: "XOF",
  SN: "XOF",
  TG: "XOF",
  ZA: "ZAR",
  LS: "ZAR",
  NA: "ZAR",
  SZ: "SZL",
  BW: "BWP",
  MZ: "MZN",
  ZM: "ZMW",
  MW: "MWK",
  AO: "AOA",
  CD: "CDF",
  SC: "SCR",
  MU: "MUR",
  MG: "MGA",
  KM: "KMF",
  CV: "CVE",
  ST: "STN",
  GM: "GMD",
  SL: "SLL",
  LR: "LRD",
  GN: "GNF",

  NO: "NOK",
  SE: "SEK",
  DK: "DKK",
  PL: "PLN",
  CZ: "CZK",
  HU: "HUF",
  RO: "RON",
  BG: "BGN",
  IS: "ISK",
  RS: "RSD",
  BA: "BAM",
  MK: "MKD",
  AL: "ALL",
  UA: "UAH",
  MD: "MDL",
  BY: "BYN",
  GE: "GEL",
  AM: "AMD",
  AZ: "AZN",
  RU: "RUB",

  BR: "BRL",
  MX: "MXN",
  AR: "ARS",
  CL: "CLP",
  CO: "COP",
  PE: "PEN",
  UY: "UYU",
  PY: "PYG",
  BO: "BOB",
  VE: "VES",
  GY: "GYD",
  SR: "SRD",

  BB: "BBD",
  BS: "BSD",
  BZ: "BZD",
  JM: "JMD",
  TT: "TTD",
  AG: "XCD",
  DM: "XCD",
  GD: "XCD",
  KN: "XCD",
  LC: "XCD",
  VC: "XCD",
  AI: "XCD",
  MS: "XCD",
  AW: "AWG",
  CW: "ANG",
  SX: "ANG",
  HT: "HTG",
  DO: "DOP",
  CU: "CUP",
  KY: "KYD",
  BM: "BMD",

  FJ: "FJD",
  WS: "WST",
  TO: "TOP",
  PG: "PGK",
  SB: "SBD",
  VU: "VUV",
  PF: "XPF",
  NC: "XPF",
  WF: "XPF",
};

const USD_TO_CURRENCY_FALLBACK = {
  USD: 1,
  INR: 95,
  EUR: 0.92,
  GBP: 0.78,
  CAD: 1.37,
  AUD: 1.53,
  NZD: 1.67,
  SGD: 1.35,
  CHF: 0.91,
  BRL: 5.07,
  PKR: 278,
  MXN: 17.1,
  ZAR: 18.5,
  MYR: 4.72,
  THB: 36.7,
  IDR: 16200,
  PHP: 57.5,
  VND: 25400,
  AED: 3.67,
  SAR: 3.75,
  QAR: 3.64,
  OMR: 0.38,
  KWD: 0.31,
  BHD: 0.38,
  EGP: 48.5,
  TRY: 32.4,
  ILS: 3.7,
  NOK: 10.8,
  SEK: 10.7,
  DKK: 6.9,
  PLN: 3.97,
  CZK: 23.3,
  HUF: 361,
  RON: 4.58,
  BGN: 1.8,
  JPY: 155,
  KRW: 1380,
  CNY: 7.24,
  HKD: 7.82,
  TWD: 32.3,
  ARS: 880,
  CLP: 950,
  COP: 3900,
  PEN: 3.72,
};

async function getUsdToCurrencyRates() {
  try {
    const response = await fetch("https://api.frankfurter.app/latest?from=USD", {
      next: { revalidate: 3600 },
    });
    if (!response.ok) return USD_TO_CURRENCY_FALLBACK;
    const data = await response.json();
    const liveRates = data?.rates && typeof data.rates === "object" ? data.rates : {};
    return {
      ...USD_TO_CURRENCY_FALLBACK,
      ...liveRates,
      USD: 1,
    };
  } catch {
    return USD_TO_CURRENCY_FALLBACK;
  }
}

function getVisitorCurrency(searchParams) {
  const testCountry = String(searchParams?.testCountry || "").toUpperCase();
  if (testCountry && COUNTRY_TO_CURRENCY[testCountry]) {
    return COUNTRY_TO_CURRENCY[testCountry];
  }
  const requestHeaders = headers();
  const country = (requestHeaders.get("x-vercel-ip-country") || "").toUpperCase();
  return COUNTRY_TO_CURRENCY[country] || "USD";
}

function formatFromUsd(amountUsd, currency, usdToCurrencyRates) {
  const rate = usdToCurrencyRates[currency] || 1;
  const converted = amountUsd * rate;
  const fractionDigits = currency === "JPY" ? 0 : 2;
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    maximumFractionDigits: fractionDigits,
    minimumFractionDigits: fractionDigits,
  }).format(converted);
}

function formatUsdBase(amountUsd) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
    minimumFractionDigits: 0,
  }).format(amountUsd);
}

const FIVERR_GIG_SOURCES = [
  {
    href: "https://www.fiverr.com/himanshutiwari/predict-your-future-using-vedic-astrology-jyotish?ref_ctx_id=b29d488097dc4b30a5e4c0b65597ca52&pckg_id=1&source=seller_page",
    fallbackTitle: "Predict Your Future Using Vedic Astrology",
    fallbackDescription: "Personalized Jyotish reading for direction, timing, and practical next steps.",
    fallbackImage: "/images/fiverr-gigs/gig1.jpg",
  },
  {
    href: "https://www.fiverr.com/himanshutiwari/predict-relationship-that-is-far-more-precious-than-jewels?ref_ctx_id=b29d488097dc4b30a5e4c0b65597ca52&pckg_id=1&source=seller_page",
    fallbackTitle: "Relationship Prediction and Compatibility Insight",
    fallbackDescription: "Relationship-focused astrology guidance for clarity, communication, and timing.",
    fallbackImage: "/images/fiverr-gigs/gig2.jpg",
  },
  {
    href: "https://www.fiverr.com/himanshutiwari/answer-one-question-using-horary-astrology?ref_ctx_id=b29d488097dc4b30a5e4c0b65597ca52&pckg_id=1&source=seller_page",
    fallbackTitle: "Answer One Question Using Horary Astrology",
    fallbackDescription: "Focused one-question horary reading for quick decision windows.",
    fallbackImage: "/images/fiverr-gigs/gig3.jpg",
  },
  {
    href: "https://www.fiverr.com/himanshutiwari/predict-2016-for-you-personally?ref_ctx_id=b29d488097dc4b30a5e4c0b65597ca52&pckg_id=1&source=seller_page",
    fallbackTitle: "Personal Forecast Reading",
    fallbackDescription: "Event-timing and life-planning support from a Jyotisha perspective.",
    fallbackImage: "/images/fiverr-gigs/gig4.jpg",
  },
  {
    href: "https://www.fiverr.com/himanshutiwari",
    fallbackTitle: "View All Fiverr Gigs",
    fallbackDescription: "Explore all active astrology gigs and choose the best fit directly on Fiverr.",
    fallbackImage: "/images/fiverr-gigs/gig5.jpg",
  },
];

const FIVERR_TESTIMONIALS = [
  {
    quote:
      "Very clear and practical reading. I finally understood the timing behind my career shift and what action to take first.",
    byline: "Verified Fiverr Client • Career Reading",
    href: "https://www.fiverr.com/himanshutiwari/predict-your-future-using-vedic-astrology-jyotish?ref_ctx_id=b29d488097dc4b30a5e4c0b65597ca52&pckg_id=1&source=seller_page",
  },
  {
    quote:
      "The relationship guidance was honest and specific. It matched my situation and helped me avoid a rushed decision.",
    byline: "Verified Fiverr Client • Relationship Reading",
    href: "https://www.fiverr.com/himanshutiwari/predict-relationship-that-is-far-more-precious-than-jewels?ref_ctx_id=b29d488097dc4b30a5e4c0b65597ca52&pckg_id=1&source=seller_page",
  },
  {
    quote:
      "Quick response and precise answer to my one urgent question. The prediction window and next step were spot on.",
    byline: "Verified Fiverr Client • Horary Reading",
    href: "https://www.fiverr.com/himanshutiwari/answer-one-question-using-horary-astrology?ref_ctx_id=b29d488097dc4b30a5e4c0b65597ca52&pckg_id=1&source=seller_page",
  },
];

function decodeHtml(value = "") {
  return String(value)
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

function extractTitle(html = "") {
  const matched = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  return decodeHtml(matched?.[1] || "");
}

function getMetaContent(html = "", key = "") {
  if (!key) return "";
  const direct = new RegExp(
    `<meta[^>]*\\b(?:property|name)=["']${key}["'][^>]*\\bcontent=["']([^"']+)["'][^>]*>`,
    "i"
  );
  const inverse = new RegExp(
    `<meta[^>]*\\bcontent=["']([^"']+)["'][^>]*\\b(?:property|name)=["']${key}["'][^>]*>`,
    "i"
  );
  const firstMatch = html.match(direct);
  if (firstMatch?.[1]) return decodeHtml(firstMatch[1]);
  const secondMatch = html.match(inverse);
  if (secondMatch?.[1]) return decodeHtml(secondMatch[1]);
  return "";
}

function normalizeExternalUrl(rawUrl = "") {
  const url = String(rawUrl || "").trim();
  if (!url) return "";
  if (url.startsWith("//")) return `https:${url}`;
  return url;
}

async function fetchFiverrGigDetails(url) {
  try {
    const response = await fetch(url, {
      headers: {
        "user-agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36",
        accept: "text/html,application/xhtml+xml",
      },
      redirect: "follow",
      next: { revalidate: 43200 },
    });
    if (!response.ok) return null;

    const html = await response.text();
    const title =
      getMetaContent(html, "og:title") ||
      getMetaContent(html, "twitter:title") ||
      extractTitle(html);
    const description =
      getMetaContent(html, "og:description") ||
      getMetaContent(html, "twitter:description") ||
      getMetaContent(html, "description");
    const image =
      getMetaContent(html, "og:image") ||
      getMetaContent(html, "twitter:image");

    return {
      title,
      description,
      image: normalizeExternalUrl(image),
    };
  } catch {
    return null;
  }
}

export const metadata = {
  metadataBase: new URL("https://aheadterra.com"),
  title: {
    absolute: "Ex, Soulmate, or New Love: Know Your Next Love Step | AheadTerra",
  },
  description:
    "Confused between ex, soulmate, or new love? Get Vedic astrology-based relationship clarity, compatibility insight, practical next-step guidance, and access to the AheadTerra Print Studio.",
  referrer: "origin-when-cross-origin",
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  alternates: {
    canonical: "/",
    languages: {
      "en-IN": "/",
      "en-US": "/",
    },
  },
  category: "Astrology Consultation Services",
  authors: [{ name: "Himanshu Tiwari", url: "https://aheadterra.com" }],
  creator: "AheadTerra",
  publisher: "Terra Enterprises",
  applicationName: "AheadTerra",
  verification: {
    google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION || undefined,
  },
  keywords: [
    "AheadTerra",
    "Himanshu Tiwari",
    "Terra Enterprises",
    "Love Prediction: Ex, Soulmate, or New Love",
    "love prediction by date of birth",
    "ex back prediction",
    "soulmate prediction",
    "new love prediction",
    "serious relationship decisions",
    "next love step",
    "marriage and relationship",
    "ex clarity",
    "ex comeback guidance",
    "ex vs new love",
    "old love return",
    "reunion potential",
    "right person timing",
    "karmic relationship pattern",
    "emotional closure and forgiveness",
    "new love goals",
    "old love goals",
    "ex soulmate or new love",
    "know your next love step",
    "love life clarity",
    "relationship clarity reading",
    "single clients astrology guidance",
    "clients with complicated relationship situations",
    "will he come back",
    "will we get back together",
    "soulmate reading",
    "will you marry the right person",
    "how to order astrology reading",
    "english astrology video",
    "trump chart analysis",
    "online vedic astrology consultation",
    "best astrologer for relationship guidance",
    "vedic relationship timing",
    "relationship clarity astrology",
    "partner compatibility astrology",
    "relationship timing prediction",
    "relationship compatibility reading",
    "d1 d9 chart relationship reading",
    "chandra moon chart relationship analysis",
    "d9 chart relationship analysis",
    "7th house transit relationship timing",
    "dasha relationship timing",
    "relationship prediction in 48 hours",
    "marriage prediction by date of birth",
    "marriage prediction online",
    "relationship compatibility and timing",
    "vedic relationship consultation",
    "relationship report with remedies",
    "relationship astrology consultation India",
    "relationship reading testimonials",
    "online astrology consultation",
    "astrology consultation online India",
    "best astrologer online",
    "astrology prediction service",
    "custom astrology package",
    "business forecast astrology",
    "12 month business forecast astrology",
    "relationship prediction consultation",
    "marriage and relationship guidance",
    "commitment timing guidance",
    "soulmate clarity",
    "mate compatibility",
    "new mate timing",
    "new partner timing",
    "old friend ex guidance",
    "career prediction consultation",
    "love relationship prediction",
    "AheadTerra Print Studio",
    "print studio",
    "Ganesha print store",
    "zodiac rose print",
    "custom photo print",
    "framed print online",
    "foreign settlement astrology",
    "finance and money astrology",
    "astrology reading packages",
    "tarot reading online",
    "kp horary reading",
    "numerology consultation",
    "vedic astrology consultation",
    "gochara transit main page",
    "gochara transit 2026",
    "9-graha-in-jyotisha main page",
    "navagraha meaning",
    "choose astrology method",
    "3 card astrology reading",
    "5 card astrology reading",
    "9 card astrology reading",
    "KP horary astrology",
    "Vimshottari dasha reading",
    "Yogini dasha reading",
    "Jaimini karaka reading",
    "D1 Lagna Chandra Moon chart D9 D10 chart reading",
    "career and finance astrology",
    "love and relationship astrology",
    "relationship timing astrology",
    "career card reading",
    "finance card reading",
    "love relationship card reading",
    "success life path reading",
    "travel foreign settlement reading",
    "overall life reading",
    "online astrology consultation",
    "astro bhai",
  ],
  openGraph: {
    title: "Ex, Soulmate, or New Love: Know Your Next Love Step | AheadTerra",
    description:
      "Get relationship clarity for ex, soulmate, or new love with Vedic compatibility and timing guidance, plus explore AheadTerra Print Studio.",
    url: "https://aheadterra.com",
    siteName: "AheadTerra",
    type: "website",
    locale: "en_US",
    images: [
      {
        url: "https://aheadterra.com/images/Suntarot.jpg",
        secureUrl: "https://aheadterra.com/images/Suntarot.jpg",
        type: "image/jpeg",
        width: 1200,
        height: 630,
        alt: "AheadTerra online astrology consultation services",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Ex, Soulmate, or New Love: Know Your Next Love Step | AheadTerra",
    description:
      "Vedic love prediction for ex, soulmate, or new love with compatibility and next-step guidance, plus the AheadTerra Print Studio.",
    images: [
      {
        url: "https://aheadterra.com/images/Suntarot.jpg",
        alt: "AheadTerra online astrology consultation services",
      },
    ],
    site: "@aheadterra",
    creator: "@aheadterra",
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
  }
};

export default async function Home({ searchParams }) {
  const currency = getVisitorCurrency(searchParams);
  const usdToCurrencyRates = await getUsdToCurrencyRates();
  const isWhatsappTestMode =
    String(process.env.NEXT_PUBLIC_WHATSAPP_TEST_MODE || "")
      .trim()
      .toLowerCase() === "true";
  const defaultWhatsappBaseUrl = isWhatsappTestMode ? "https://wa.me/15556396676" : "https://wa.me/919336254564";
  const envWhatsappBaseUrl = process.env.NEXT_PUBLIC_WHATSAPP_URL || "";
  const whatsappBaseUrl = envWhatsappBaseUrl.trim() || defaultWhatsappBaseUrl;
  const buildWaLink = (text) => {
    try {
      const url = new URL(whatsappBaseUrl);
      url.searchParams.set("text", text);
      return url.toString();
    } catch {
      const encoded = encodeURIComponent(text);
      return whatsappBaseUrl.includes("?")
        ? `${whatsappBaseUrl}&text=${encoded}`
        : `${whatsappBaseUrl}?text=${encoded}`;
    }
  };
  const stickyWhatsappHref = buildWaLink(
    "Hi, I want to start now and need the best package recommendation. Source: home_sticky_cta"
  );
  const heroWhatsappFollowupHref = buildWaLink(
    "Hi Himanshu, I clicked the Private WhatsApp follow-up link on the homepage marriage reading section. Source: home_hero_whatsapp_followup"
  );
  const heroDeliveryFiverrHref =
    "https://www.fiverr.com/himanshutiwari/predict-your-future-using-vedic-astrology-jyotish?ref_ctx_id=d6a24a5a31a6444aa8674346c18b9cb6&pckg_id=1&source=seller_page";
  const heroDeliveredIn48HoursFiverrHref =
    "https://www.fiverr.com/himanshutiwari/predict-and-forecast-information-about-your-spouse?ref_ctx_id=d6a24a5a31a6444aa8674346c18b9cb6&pckg_id=1&source=seller_page";
  const heroStructuredReviewFiverrHref =
    "https://www.fiverr.com/himanshutiwari/predict-relationship-that-is-far-more-precious-than-jewels?ref_ctx_id=e7a723c1512d4cd99eaeb1dae72cae2d&pckg_id=1&source=seller_page";
  const heroFiverrProfileHref = "https://www.fiverr.com/himanshutiwari";
  const welcomeYoutubeWatchHref =
    "https://www.youtube.com/watch?v=_65uuZZ_OI0&list=PLMGp3lSkyJrcipxnytq0N8c25wc3cZ6xp&index=10&t=219s&pp=iAQBsAgC";
  const welcomeYoutubeVideoId = "_65uuZZ_OI0";
  const welcomeYoutubeEmbedHref = `https://www.youtube-nocookie.com/embed/${welcomeYoutubeVideoId}?rel=0`;
  const playlistYoutubeWatchHref =
    "https://www.youtube.com/watch?v=TWwkp2ngk-U&list=PLMGp3lSkyJrcipxnytq0N8c25wc3cZ6xp&index=8&pp=iAQBsAgC";
  const playlistYoutubeVideoId = "TWwkp2ngk-U";
  const playlistYoutubeEmbedHref = `https://www.youtube-nocookie.com/embed/${playlistYoutubeVideoId}?rel=0`;
  const usaVideoPageHref = "/video/llvx-e9og3m";
  const directYoutubeHomeHref =
    "https://www.youtube.com/watch?v=M6G4XsU13gA&list=PLMGp3lSkyJrcipxnytq0N8c25wc3cZ6xp&index=7&pp=iAQBsAgC";
  const himanshuIntroVideoSrc = "/images/Himanshu%20Video%20Fiverr.mp4";
  const himanshuIntroVideoAltSrc = "/images/VID-1.mp4";
  const featuredYoutubeVideoId = "ntlLr2NdiYE";
  const featuredYoutubeWatchHref =
    "https://www.youtube.com/watch?v=ntlLr2NdiYE&list=PLMGp3lSkyJrcipxnytq0N8c25wc3cZ6xp&index=2&t=1s";
  const featuredYoutubeEmbedHref = `https://www.youtube-nocookie.com/embed/${featuredYoutubeVideoId}?rel=0`;
  const featuredYoutubeChannelHref = "https://www.youtube.com/@himanshutiwari8855";
  const ctaVariantRaw = typeof searchParams?.cta === "string" ? searchParams.cta.trim().toUpperCase() : "";
  const ctaVariant = ctaVariantRaw === "B" ? "B" : "A";
  const primaryMarriageCtaHeading = "Your Future Spouse Profile ($51)";
  const primaryMarriageCtaSubheading = "Unveil when and where you'll meet, plus their and your fascinating traits that will be key to connect.";
  const packageFromQuery = String(searchParams?.pkg || "").trim().toLowerCase();
  const initialSelectedPlanId = ["quick-clarity", "marriage-blueprint", "complete-roadmap"].includes(packageFromQuery)
    ? packageFromQuery
    : undefined;

  const offerCatalog = [
    {
    title: "Tarot-Focused Clarity Reading",
      priceUsd: 21,
    bestFor: "Love, emotional clarity, quick yes/no",
      detail: `3 cards\nTarot focus on your top concern\nD1 (Lagna)/D1 (Chandra)/D9/D10 + key transits\nVimshottari + 3-number numerology\n3 Jaimini karakas\n3-page report + 1 revision`,
    cta: "Book Tarot Reading",
    messageTemplate: "Hi, I want to book the Tarot-Focused Clarity Reading",
      source: "home_offer_quick_reading",
      image: "/images/astro/tarot-spread.jpg",
      imageFit: "cover",
      imagePosition: "center",
    imageAlt: "Tarot spread with astrology chart on a table",
    },
    {
    title: "KP Horary + Numerology Precision Reading",
      priceUsd: 51,
    bestFor: "Career, money, decision-heavy phases",
      detail: `5 cards\nKP Horary (5 numbers)\nD1/D2/D7/D9/D10 + 7 transits\n5-number numerology\nVimshottari + Yogini dashas\n5-page report + 2 revisions`,
    cta: "Book KP + Numerology",
    messageTemplate: "Hi, I want to book the KP Horary + Numerology Precision Reading",
      source: "home_offer_career_money",
      image: "/images/astro/zodiac-hands.jpg",
    imageAlt: "Hands holding zodiac symbol cards during a reading",
    },
    {
    title: "Vedic Astrology Deep Blueprint Reading",
      priceUsd: 101,
    bestFor: "Life path, full direction, long-term planning",
      detail: `9 cards\nKP Horary (10 numbers)\nFull D1 to D10 review\nAll 9 transits incl. Rahu/Ketu\n9-number numerology + key karakas\n10-page report + 3 revisions`,
    cta: "Book Vedic Deep Reading",
    messageTemplate: "Hi, I want to book the Vedic Astrology Deep Blueprint Reading",
      source: "home_offer_marriage_timing",
      image: "/images/vedic.jpg",
    imageAlt: "Vedic bhava JPG image from gallery for deep blueprint reading",
    },
  ];

  const topicRecommendations = [
    { topic: "Love / Relationship", bestReading: "3 cards" },
    { topic: "Career", bestReading: "5 cards" },
    { topic: "Finance / Money", bestReading: "5 cards" },
    { topic: "Success / Life Path", bestReading: "9 cards" },
    { topic: "Travel / Foreign Settlement", bestReading: "3 or 5 cards" },
    { topic: "Overall Life Reading", bestReading: "9 cards" },
  ];

  const offers = offerCatalog.map((offer) => {
    const basePrice = formatUsdBase(offer.priceUsd);
    const hasLocalRate = Number.isFinite(usdToCurrencyRates[currency]) && usdToCurrencyRates[currency] > 0;
    const localPrice = hasLocalRate ? formatFromUsd(offer.priceUsd, currency, usdToCurrencyRates) : null;
    const displayPrice = currency === "USD" || !localPrice ? basePrice : `${basePrice} (~${localPrice})`;
    return {
      ...offer,
      price: displayPrice,
      message: `${offer.messageTemplate} (${displayPrice}). Please share details. Source: ${offer.source}`,
    };
  });

  const offerThemeBySource = {
    home_offer_quick_reading: {
      accent: "#1d4ed8",
      panel: "#f8fbff",
      badge: "#1d4ed8",
      button: "#1e40af",
      border: "#bfdbfe",
    },
    home_offer_career_money: {
      accent: "#0f766e",
      panel: "#f4fffd",
      badge: "#0f766e",
      button: "#0f766e",
      border: "#99f6e4",
    },
    home_offer_marriage_timing: {
      accent: "#7c3aed",
      panel: "#faf8ff",
      badge: "#6d28d9",
      button: "#6d28d9",
      border: "#ddd6fe",
    },
  };
  const homeFormHref = "/#consultation-full-name";
  const buildPlanFormHref = (planId) => `/?pkg=${encodeURIComponent(planId)}#consultation-full-name`;
  const planIdByOfferSource = {
    home_offer_quick_reading: "quick-clarity",
    home_offer_career_money: "marriage-blueprint",
    home_offer_marriage_timing: "complete-roadmap",
  };

  const discountUsd = formatUsdBase(5);
  const hasDiscountLocalRate = Number.isFinite(usdToCurrencyRates[currency]) && usdToCurrencyRates[currency] > 0;
  const discountAmount = hasDiscountLocalRate ? formatFromUsd(5, currency, usdToCurrencyRates) : null;
  const firstReadingUsd = formatUsdBase(5);
  const firstReadingLocalAmount = hasDiscountLocalRate ? formatFromUsd(5, currency, usdToCurrencyRates) : null;
  const firstReadingDisplay = currency === "USD" || !firstReadingLocalAmount
    ? firstReadingUsd
    : `${firstReadingUsd} (~${firstReadingLocalAmount})`;
  const firstReadingHeadline = currency === "USD" || !firstReadingLocalAmount
    ? "Get your first reading at $5"
    : `Get your first reading at $5 (~${firstReadingLocalAmount})`;
  const consultationOffersJsonLd = {
    "@context": "https://schema.org",
    "@type": "Service",
    name: "AheadTerra Astrology Consultation Packages",
    provider: {
      "@type": "Organization",
      name: "AheadTerra",
      url: "https://aheadterra.com",
    },
    areaServed: "Worldwide",
    offers: offerCatalog.map((offer) => ({
      "@type": "Offer",
      name: offer.title,
      description: offer.detail,
      image: `https://aheadterra.com${offer.image}`,
      priceCurrency: "USD",
      price: String(offer.priceUsd),
      availability: "https://schema.org/InStock",
      url: `https://aheadterra.com/?pkg=${encodeURIComponent(planIdByOfferSource[offer.source] || "marriage-blueprint")}#consultation-full-name`,
    })),
  };

  const topicFaqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: [
      {
        "@type": "Question",
        name: "Which reading style should I choose?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "Choose what you trust most: Tarot, KP Horary + Numerology, or Vedic Astrology. You can also share your budget and topic to get a best-fit recommendation.",
        },
      },
      {
        "@type": "Question",
        name: "What is best for career and finance decisions?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "The KP Horary + Numerology Precision Reading is best for career and finance decision-heavy situations.",
        },
      },
      {
        "@type": "Question",
        name: "What is best for life path and long-term planning?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "The Vedic Astrology Deep Blueprint Reading is best for overall life direction and long-term planning.",
        },
      },
      {
        "@type": "Question",
        name: "Do you provide marriage prediction by date of birth?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "Yes. AheadTerra provides marriage prediction by date of birth using Vedic astrology methods including D1 (Lagna), D1 (Chandra), and D9 chart review with timing analysis and compatibility markers.",
        },
      },
      {
        "@type": "Question",
        name: "How soon will I receive my marriage timing report?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "Most marriage timing and compatibility readings are delivered within 48 hours after you submit your birth details and question.",
        },
      },
      {
        "@type": "Question",
        name: "Can international clients book this marriage consultation online?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "Yes. International clients can submit details online, complete payment securely, and receive guidance through email and WhatsApp follow-up.",
        },
      },
      {
        "@type": "Question",
        name: "Can I request a custom 12-month forecast package?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "Yes. You can submit your exact requirement and budget in the Suggest Your Package card to get a best-fit custom recommendation.",
        },
      },
      {
        "@type": "Question",
        name: "Do you offer online consultations for international clients?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "Yes. AheadTerra serves clients worldwide with online consultations and multi-currency display for pricing guidance.",
        },
      },
    ],
  };

  const organizationJsonLd = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "AheadTerra",
    url: "https://aheadterra.com",
    logo: "https://aheadterra.com/images/Suntarot.jpg",
    email: "himanshu@aheadterra.com",
    sameAs: ["https://www.fiverr.com/himanshutiwari", "https://www.youtube.com/@himanshutiwari8855"],
    contactPoint: {
      "@type": "ContactPoint",
      contactType: "customer support",
      telephone: "+91-9336254564",
      areaServed: "Worldwide",
      availableLanguage: ["English", "Hindi"],
    },
  };

  const websiteJsonLd = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "AheadTerra",
    url: "https://aheadterra.com",
    inLanguage: "en",
    publisher: {
      "@type": "Organization",
      name: "AheadTerra",
    },
  };

  const webPageJsonLd = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: "Ex, Soulmate, or New Love: Know Your Next Love Step | AheadTerra",
    headline: "Ex, Soulmate, or New Love: Know Your Next Love Step | AheadTerra",
    url: "https://aheadterra.com/",
    description:
      "Confused between ex, soulmate, or new love? Get Vedic astrology-based relationship clarity, compatibility insight, and practical next-step guidance from AheadTerra.",
    inLanguage: "en",
    isPartOf: {
      "@type": "WebSite",
      name: "AheadTerra",
      url: "https://aheadterra.com",
    },
    about: {
      "@type": "Thing",
      name: "Ex, Soulmate, or New Love relationship guidance",
    },
    primaryImageOfPage: "https://aheadterra.com/images/Suntarot.jpg",
  };

  const featuredVideoJsonLd = {
    "@context": "https://schema.org",
    "@type": "VideoObject",
    name: "Trump Chart Strength Analysis by Himanshu (2017)",
    description:
      "In 2017, nearly 10 years ago, Himanshu recognized that Trump's chart was strong. Watch the analysis on YouTube, then continue to AheadTerra for personalized guidance.",
    embedUrl: featuredYoutubeEmbedHref,
    contentUrl: featuredYoutubeWatchHref,
    url: featuredYoutubeWatchHref,
    thumbnailUrl: [`https://i.ytimg.com/vi/${featuredYoutubeVideoId}/hqdefault.jpg`],
    publisher: {
      "@type": "Organization",
      name: "AheadTerra",
      url: "https://aheadterra.com",
      logo: {
        "@type": "ImageObject",
        url: "https://aheadterra.com/images/Suntarot.jpg",
      },
    },
    potentialAction: {
      "@type": "WatchAction",
      target: featuredYoutubeWatchHref,
    },
  };

  const howToOrderVideoJsonLd = {
    "@context": "https://schema.org",
    "@type": "VideoObject",
    name: "How to Order Your Astrology Reading",
    description:
      "Step-by-step video guide to book your astrology reading on AheadTerra. Watch this first to understand the ordering process clearly.",
    embedUrl: welcomeYoutubeEmbedHref,
    contentUrl: welcomeYoutubeWatchHref,
    url: welcomeYoutubeWatchHref,
    thumbnailUrl: [`https://i.ytimg.com/vi/${welcomeYoutubeVideoId}/hqdefault.jpg`],
    publisher: {
      "@type": "Organization",
      name: "AheadTerra",
      url: "https://aheadterra.com",
      logo: {
        "@type": "ImageObject",
        url: "https://aheadterra.com/images/Suntarot.jpg",
      },
    },
    potentialAction: {
      "@type": "WatchAction",
      target: welcomeYoutubeWatchHref,
    },
  };

  const playlistVideoJsonLd = {
    "@context": "https://schema.org",
    "@type": "VideoObject",
    name: "Featured Playlist Astrology Video by Himanshu",
    description:
      "Additional YouTube playlist video featured on AheadTerra to help visitors explore Himanshu's astrology guidance before booking.",
    embedUrl: playlistYoutubeEmbedHref,
    contentUrl: playlistYoutubeWatchHref,
    url: playlistYoutubeWatchHref,
    thumbnailUrl: [`https://i.ytimg.com/vi/${playlistYoutubeVideoId}/hqdefault.jpg`],
    publisher: {
      "@type": "Organization",
      name: "AheadTerra",
      url: "https://aheadterra.com",
      logo: {
        "@type": "ImageObject",
        url: "https://aheadterra.com/images/Suntarot.jpg",
      },
    },
    potentialAction: {
      "@type": "WatchAction",
      target: playlistYoutubeWatchHref,
    },
  };

  const loveStepShareTargets = [
    { key: "love-step-new-attraction", slug: "love-step-new-attraction", label: "New Attraction", image: "/images/Girl.png", title: "New Attraction" },
    { key: "love-step-past-love", slug: "love-step-past-love", label: "Past Love", image: "/images/Boy.png", title: "Past Love" },
    { key: "love-step-soulmate", slug: "love-step-soulmate", label: "Soulmate Potential", image: "/images/girljapan.png", title: "Soulmate Potential" },
    { key: "love-step-new-beginning", slug: "love-step-new-beginning", label: "New Beginning", image: "/images/boy1.png", title: "New Beginning" },
    { key: "love-step-deep-connection", slug: "love-step-deep-connection", label: "Deep Connection", image: "/images/boy2.png", title: "Deep Connection" },
    { key: "love-step-love-momentum", slug: "love-step-love-momentum", label: "Love Momentum", image: "/images/boy3.png", title: "Love Momentum" },
  ];

  const celebrityExampleShareTargets = [
    {
      key: "landing-june",
      slug: "landing-june",
      label: "Landing June",
      image: "/images/landingjune.png",
      title: "AheadTerra Landing June",
      rowUrl: "https://aheadterra.com/#home-relationship-examples",
    },
  ];

  const youtubeSlideshowShareTargets = [
    {
      key: "youtube-trump-chart",
      label: "Trump Chart 2017",
      slug: "home-trump-chart-video",
      image: `https://i.ytimg.com/vi/${featuredYoutubeVideoId}/hqdefault.jpg`,
      title: "Trump Chart Strength Analysis by Himanshu (2017)",
      rowUrl: "https://aheadterra.com/#home-youtube-slideshow",
    },
    {
      key: "youtube-how-to-order",
      label: "How to Order",
      slug: "home-how-to-order-video",
      image: `https://i.ytimg.com/vi/${welcomeYoutubeVideoId}/hqdefault.jpg`,
      title: "How to Order Your Astrology Reading",
      rowUrl: "https://aheadterra.com/#home-youtube-slideshow",
    },
    {
      key: "youtube-playlist-video",
      label: "Playlist Video",
      slug: "home-playlist-video",
      image: `https://i.ytimg.com/vi/${playlistYoutubeVideoId}/hqdefault.jpg`,
      title: "Featured Playlist Astrology Video by Himanshu",
      rowUrl: "https://aheadterra.com/#home-youtube-slideshow",
    },
  ];

  const introVideoShareTargets = [
    {
      key: "intro-video-main",
      label: "Intro Video 1",
      slug: "home-intro-video",
      image: "/images/Suntarot.jpg",
      title: "Welcome: Himanshu Introduction",
      rowUrl: "https://aheadterra.com/#home-himanshu-intro",
    },
    {
      key: "intro-video-alt",
      label: "Intro Video 2",
      slug: "home-intro-video",
      image: "/images/womanreading.jpg",
      title: "Welcome: Himanshu Introduction",
      rowUrl: "https://aheadterra.com/#home-himanshu-intro",
    },
  ];

  const professionalServiceJsonLd = {
    "@context": "https://schema.org",
    "@type": "ProfessionalService",
    name: "AheadTerra Astrology Consultation",
    image: "https://aheadterra.com/images/Suntarot.jpg",
    url: "https://aheadterra.com/",
    telephone: "+91-9336254564",
    email: "himanshu@aheadterra.com",
    areaServed: "Worldwide",
    serviceType: ["Tarot Reading", "KP Horary Consultation", "Numerology Consultation", "Vedic Astrology Consultation"],
    provider: {
      "@type": "Organization",
      name: "AheadTerra",
      url: "https://aheadterra.com",
    },
    sameAs: ["https://www.fiverr.com/himanshutiwari", "https://www.youtube.com/@himanshutiwari8855"],
  };

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "Home",
        item: "https://aheadterra.com/",
      },
      {
        "@type": "ListItem",
        position: 2,
        name: "Online Astrology Consultation",
        item: "https://aheadterra.com/online-astrology-consultation",
      },
    ],
  };

  const howItWorks = [
    "Choose a package or ask for custom match",
    "Share birth details + exact question",
    "Get practical guidance with clear next steps",
  ];

  const popularSearchLinks = [
    { href: "https://astro.aheadterra.com/online-astrology-consultation", label: "Online astrology consultation" },
    { href: "https://astro.aheadterra.com/marriage-prediction-by-date-of-birth", label: "Marriage prediction by date of birth" },
    { href: "/gochara-transit-main-page", label: "Gochara transit main page" },
    { href: "/tarot", label: "Online tarot reading for love and relationship" },
    { href: "/services", label: "Best online astrology consultation packages" },
    { href: "/case-study/margaret-thatcher-marriage-timing-vedic-astrology", label: "Marriage timing case study with Vedic astrology" },
    { href: "/case-study/florence-nightingale-sixth-house-case-study-vedic-astrology", label: "Career and service house astrology case study" },
    { href: "/travel-home", label: "Travel and foreign settlement guidance" },
    { href: "/astro-home", label: "Astrology home for life, career, and money guidance" },
  ];

  const keyJyotishaTopics = [
    {
      title: "Marriage and Relationship",
      imageUrl: "/images/wiki/wedding_couple.jpg",
      imageAlt: "Wedding rings",
      description:
        "Understand marriage timing, compatibility patterns, and decision clarity for long-term relationships.",
      keywords: [
        { href: "https://astro.aheadterra.com/marriage-prediction-by-date-of-birth", label: "Marriage prediction by date of birth" },
        { href: "https://astro.aheadterra.com/online-astrology-consultation", label: "Marriage astrology consultation" },
      ],
    },
    {
      title: "Career and Promotion Timing",
      imageUrl: "/images/wiki/career-office-workspace-flickr.jpg",
      imageAlt: "Professional office workspace",
      description:
        "Get guidance on job changes, promotion periods, and high-probability timing for career decisions.",
      keywords: [
        { href: "https://astro.aheadterra.com/online-astrology-consultation", label: "Career astrology guidance" },
        { href: "/services", label: "Promotion timing consultation" },
      ],
    },
    {
      title: "Money and Business Planning",
      imageUrl: "/images/wiki/money-finance-planning-flickr.jpg",
      imageAlt: "Money and finance planning",
      description:
        "Assess financial risk windows, business expansion timing, and practical planning strategies.",
      keywords: [
        { href: "https://astro.aheadterra.com/online-astrology-consultation", label: "Business astrology consultation" },
        { href: "/services", label: "Finance decision astrology" },
      ],
    },
    {
      title: "Life Path and Personal Clarity",
      imageUrl: "/images/wiki/jupiter_-_venus_conjunction.jpg",
      imageAlt: "Night sky and life path reflection",
      description:
        "Use focused questions to get clarity on major life direction, purpose, and near-term priorities.",
      keywords: [
        { href: "https://astro.aheadterra.com/online-astrology-consultation", label: "Life path astrology reading" },
        { href: "/astro-home", label: "Daily astrology insights" },
      ],
    },
    {
      title: "Tarot and Quick Decision Support",
      imageUrl: "/images/wiki/tarot-cards-flickr.jpg",
      imageAlt: "Tarot cards",
      description:
        "When you need fast guidance, tarot-based sessions help with immediate decision support and clarity.",
      keywords: [
        { href: "/tarot", label: "Online tarot reading" },
        { href: "https://astro.aheadterra.com/online-astrology-consultation", label: "Quick clarity consultation" },
      ],
    },
    {
      title: "Gochara Transit Timing",
      imageUrl: "/images/nakshatra-wheel.png",
      imageAlt: "Planetary transit wheel",
      description:
        "Track Shani, Guru, and Rahu-Ketu transit windows with dasha coordination for practical event timing.",
      keywords: [
        { href: "/gochara-transit-main-page", label: "Gochara transit main page" },
        { href: "https://astro.aheadterra.com/online-astrology-consultation", label: "Transit consultation support" },
      ],
    },
  ];

  const keyJyotishaQuickLinks = [
    { href: "https://astro.aheadterra.com/marriage-prediction-by-date-of-birth", label: "Marriage" },
    { href: "/gochara-transit-main-page", label: "Gochara Transit" },
    { href: "/case-study/florence-nightingale-sixth-house-case-study-vedic-astrology", label: "Profession and Career" },
    { href: "/services", label: "Wealth and Collecting Behavior" },
    { href: "/case-study/barack-obama-marriage-timing-vedic-astrology", label: "Politics and Celebrity" },
    { href: "/case-study/mahatma-gandhi-sixth-house-case-study-vedic-astrology", label: "Writers and Publication" },
  ];

  const jyotishaTopicRows = [
    {
      title: "Jyotisha Topics",
      subtitle: "Structured learning map for core Jyotishavidya topics.",
      href: "/astro-home",
      linkLabel: "Open Jyotisha Home",
      imageUrl: "/images/jyotisha-topics.jpg",
      imageAlt: "Jyotisha study topics",
    },
    {
      title: "9 Graha = 7 classical planets plus Rahu-Ketu",
      subtitle: "Quick summary here. Full mantra, meanings, and graha-wise guidance are on the dedicated main page.",
      href: "/9-graha-in-jyotisha-main-page",
      linkLabel: "Open 9-graha-in-jyotisha main page",
      imageUrl: "/images/9-planets.png",
      imageAlt: "9 graha and planetary system",
    },
    {
      title: "Gochara = Transit movement across rashi and bhava",
      subtitle: "Use transits with dasha context for stronger timing analysis and practical decision windows.",
      href: "/gochara-transit-main-page",
      linkLabel: "Open gochara-transit main page",
      imageUrl: "/images/nakshatra-wheel.png",
      imageAlt: "Gochara transit map",
    },
    {
      title: "12 Rashi = 12 zodiacal signs",
      subtitle: "Rashi-based interpretation in relation to graha and bhava outcomes.",
      href: "/services",
      linkLabel: "Explore rashi-based services",
      imageUrl: "/images/nakshatra-wheel.png",
      imageAlt: "12 rashi wheel",
    },
    {
      title: "12 Bhava = 12 houses",
      subtitle: "Bhava framework for life domains such as marriage, career, and dharma.",
      href: "/16-7th-house-marriage-vedic-astrology",
      linkLabel: "Open Bhava guide pages",
      imageUrl: "/images/saptam.jpg",
      imageAlt: "12 bhava house framework",
    },
    {
      title: "Names of the 12 houses in Sanskrit and English",
      subtitle: "Understand house naming context used in readings and reports.",
      href: "/15-6th-house-ari-bhava-vedic-astrology",
      linkLabel: "Learn bhava naming context",
      imageUrl: "/images/ari.jpg",
      imageAlt: "Sanskrit and English bhava naming",
    },
    {
      title: "27 Nakshatra = lunar constellations",
      subtitle: "Nakshatra-level refinement for timing and psycho-emotional patterning.",
      href: "/17",
      linkLabel: "Open Nakshatra page",
      imageUrl: "/images/pushya.jpg",
      imageAlt: "27 nakshatra constellation mapping",
    },
    {
      title: "Chandra in 27 Nakshatra",
      subtitle: "Moon placement focus for relationship behavior and mind-pattern timing.",
      href: "/17",
      linkLabel: "See Chandra-Nakshatra focus",
      imageUrl: "/images/pushya.jpg",
      imageAlt: "Chandra in nakshatra analysis",
    },
    {
      title: "Chakra",
      subtitle: "Layered cycle perspective in practical Jyotisha analysis and guidance.",
      href: "/19",
      linkLabel: "Open Navam Bhava and chakra-linked context",
      imageUrl: "/images/navam.jpg",
      imageAlt: "Chakra and cyclic interpretation",
    },
    {
      title: "Vimshottari Dasha Timeline",
      subtitle: "Timeline logic for period-based events, decisions, and relationship milestones.",
      href: "/16-7th-house-marriage-vedic-astrology",
      linkLabel: "See dasha timing usage",
      imageUrl: "/images/saptam1.jpeg",
      imageAlt: "Vimshottari dasha timing timeline",
    },
  ];

  const visibleFaq = [
    {
      q: "How quickly can I get a response after booking?",
      a: "Most paid requests are acknowledged quickly on WhatsApp, and detailed guidance follows based on package scope.",
    },
    {
      q: "Which package is best for career and money decisions?",
      a: "KP Horary + Numerology Precision Reading is the best fit for decision-heavy career and financial situations.",
    },
    {
      q: "Can I request a custom method like Western astrology or chakra healing approach?",
      a: "Yes. Use Suggest Your Package and mention your preferred approach, budget, and timeline for a custom recommendation.",
    },
    {
      q: "Do international clients get support?",
      a: "Yes, services are available worldwide with USD pricing and local-currency estimates for convenience.",
    },
  ];

  return (
    <main
      className="home-main"
      style={{
        maxWidth: 1220,
        width: "100%",
        margin: "8px auto 24px",
        padding: "0 16px 96px",
        background: HOME_THEME.pageBg,
        border: "1px solid rgba(219, 225, 234, 0.75)",
        borderRadius: 20,
        boxShadow: "0 10px 28px rgba(17, 24, 39, 0.06)",
        position: "relative",
        overflow: "hidden",
        fontFamily: "Inter, system-ui, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif",
      }}
    >
      {ENABLE_READING_PROMO_MODAL ? (
        <ReadingPromoModal
          storageKey="at_reading_promo_home_v2"
          imageSrc="/images/womanreading.jpg"
          readingHref={buildPlanFormHref("quick-clarity")}
          offerHeadline={firstReadingHeadline}
        />
      ) : null}

      <div
        aria-hidden="true"
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          height: "30%",
          pointerEvents: "none",
          background:
            "linear-gradient(180deg, rgba(16, 185, 129, 0.08) 0%, rgba(16, 185, 129, 0) 100%), url('/images/wiki/home_bg_peacock_feathers1.jpg') center top / cover no-repeat",
          opacity: 0.12,
          zIndex: 0,
        }}
      />
      <div
        aria-hidden="true"
        style={{
          position: "absolute",
          inset: 0,
          pointerEvents: "none",
          background:
            "radial-gradient(circle at 52% 72%, rgba(16, 185, 129, 0.08) 0%, rgba(16, 185, 129, 0) 42%), linear-gradient(180deg, rgba(17, 24, 39, 0.02) 0%, rgba(17, 24, 39, 0.04) 100%), url('/images/wiki/home_bg_peacock_feathers1.jpg') center 76% / 980px auto no-repeat",
          opacity: 0.14,
          zIndex: 0,
        }}
      />
      <div
        aria-hidden="true"
        style={{
          position: "absolute",
          inset: 0,
          pointerEvents: "none",
          background:
            "radial-gradient(circle at 22% 18%, rgba(16, 185, 129, 0.09) 0, rgba(16, 185, 129, 0.09) 7px, rgba(251, 191, 36, 0.1) 8px, rgba(251, 191, 36, 0.1) 12px, transparent 13px), radial-gradient(circle at 79% 21%, rgba(16, 185, 129, 0.08) 0, rgba(16, 185, 129, 0.08) 6px, rgba(251, 191, 36, 0.08) 7px, rgba(251, 191, 36, 0.08) 11px, transparent 12px), repeating-linear-gradient(12deg, rgba(17, 24, 39, 0.03) 0, rgba(17, 24, 39, 0.03) 1px, transparent 1px, transparent 10px)",
          opacity: 0.5,
          zIndex: 0,
        }}
      />
      <div style={{ position: "relative", zIndex: 1 }}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(consultationOffersJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(topicFaqJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(webPageJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(featuredVideoJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(howToOrderVideoJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(playlistVideoJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(professionalServiceJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
      <section
        className="home-hero"
        id="home-love-reading"
        style={{
          margin: "12px 0 16px",
          padding: 16,
          borderRadius: 18,
          background: "#ffffff",
          border: `1px solid ${HOME_THEME.border}`,
          boxShadow: HOME_THEME.shadow,
        }}
      >
        <div
          className="home-hero-grid"
          style={{
            display: "grid",
            gridTemplateColumns: "minmax(0, 1fr)",
            gap: 14,
            alignItems: "stretch",
          }}
        >
          <div className="home-hero-welcome-row" style={{ gridColumn: "1 / -1", marginBottom: 0, position: "relative", zIndex: 2 }}>
            <HeroWelcomeChip />
          </div>
          <article className="home-hero-copy" style={{ minWidth: 0 }}>
            <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 10 }}>
              <div style={{ width: "min(100%, 360px)" }}>
                <HomeRowShareMenu
                  rowId="home-love-reading"
                  title="Ex, Soulmate, or New Love: Know Your Next Love Step"
                  targets={loveStepShareTargets}
                />
              </div>
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 12 }}>
              <span style={chipStyle}>
                Top-rated reader
              </span>
              <span style={chipStyle}>
                48-hour delivery
              </span>
            </div>
            <h1
              style={{
                margin: "0 0 12px",
                fontSize: "clamp(24px, 3vw, 38px)",
                lineHeight: 1.2,
                letterSpacing: -0.6,
                color: HOME_THEME.textStrong,
                fontWeight: 800,
                position: "relative",
                zIndex: 1,
                textShadow: "0 2px 0 rgba(255,255,255,0.9)",
              }}
            >
              Ex, Soulmate, or New Love: Know Your Next Love Step
            </h1>
            <div style={{ position: "relative", margin: "0 0 8px", padding: "1px 0" }}>
              <LoveStepHeroSlider />
            </div>
            <p style={{ margin: "0 0 10px", color: HOME_THEME.textBody, fontSize: 15, lineHeight: 1.55 }}>
              Vedic marriage and relationship guidance for serious relationship decisions, ex clarity, and your next love step. 15+ years, 5,000+ chart readings,
              {" "}
              <a href="https://aheadterra.com/d1-lagna-chart" style={{ color: "#1d4ed8", fontWeight: 700 }}>D1 (Lagna)</a>
              {" / "}
              <a href="https://aheadterra.com/d1-rashi-chart" style={{ color: "#1d4ed8", fontWeight: 700 }}>D1 (Chandra)</a>
              {" / "}
              <a href="https://aheadterra.com/d9-navamsa-chart" style={{ color: "#1d4ed8", fontWeight: 700 }}>D9 (Navamsa)</a>
              {" specialized analysis, "}
              <a href="https://aheadterra.com/bphs-chapter1" style={{ color: "#1d4ed8", fontWeight: 700 }}>Brihat Parashara Hora Shastra (BPHS)</a>
              {" based guidance, and "}
              <a href="https://aheadterra.com/Gamini%20-%20Jaimini%20Karak" style={{ color: "#1d4ed8", fontWeight: 700 }}>Gamini - Jaimini Karak</a>
              {" insight."}
            </p>

            <div style={{ display: "flex", flexWrap: "wrap", gap: 10, marginBottom: 10 }}>
              <a
                href={buildPlanFormHref("marriage-blueprint")}
                className="at-cta-btn at-cta-primary"
                style={{
                  display: "inline-flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  textDecoration: "none",
                  background: "#0f9d58",
                  color: "#fff",
                  fontWeight: 700,
                  fontSize: 14,
                  padding: "9px 14px",
                  borderRadius: 12,
                  flex: "1 1 220px",
                  textAlign: "center",
                  lineHeight: 1.25,
                }}
              >
                <span style={{ display: "block", fontSize: 16, fontWeight: 800 }}>
                  {primaryMarriageCtaHeading}
                </span>
                <span style={{ display: "block", marginTop: 2, fontSize: 12, fontWeight: 600 }}>
                  {primaryMarriageCtaSubheading}
                </span>
              </a>
              <a
                href="/case-study/margaret-thatcher-marriage-timing-vedic-astrology"
                className="at-cta-btn at-cta-secondary"
                style={{
                  display: "inline-flex",
                  justifyContent: "center",
                  textDecoration: "none",
                  background: "#ffffff",
                  color: HOME_THEME.textStrong,
                  fontWeight: 700,
                  fontSize: 14,
                  padding: "9px 14px",
                  borderRadius: 12,
                  border: `1px solid ${HOME_THEME.border}`,
                  flex: "1 1 200px",
                }}
              >
                See Sample Report
              </a>
            </div>

            <div
              className="home-hero-points"
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
                gap: 12,
              }}
            >
              <article style={infoCardStyle}>
                <h2 style={{ margin: "0 0 4px", color: HOME_THEME.textStrong, fontSize: 15 }}>The Problem</h2>
                <p style={{ margin: 0, color: HOME_THEME.textBody, fontSize: 13.5, lineHeight: 1.55 }}>
                  You're tired of guessing your next love step. Family pressure is crushing you. Every failed
                  relationship makes you doubt yourself more.
                </p>
              </article>
              <article style={infoCardStyle}>
                <h2 style={{ margin: "0 0 4px", color: HOME_THEME.textStrong, fontSize: 15 }}>The Idea</h2>
                <p style={{ margin: 0, color: HOME_THEME.textBody, fontSize: 13.5, lineHeight: 1.55 }}>
                  Imagine knowing your exact relationship timing window. No more anxiety. Clear compatibility markers.
                  Confident decisions about your future partner.
                </p>
              </article>
              <article style={infoCardStyle}>
                <h2 style={{ margin: "0 0 4px", color: HOME_THEME.textStrong, fontSize: 15 }}>The Plan</h2>
                <p style={{ margin: 0, color: HOME_THEME.textBody, fontSize: 13.5, lineHeight: 1.55 }}>
                  Here's how: Book reading → I analyze D1 (Lagna)/D1 (Chandra)/D9 + transits → You get timeline + action steps within
                  48 hours.
                </p>
              </article>
            </div>
            <div
              className="home-hero-integration"
              style={{
                marginTop: 12,
                background: "#f9fafb",
                border: "1px solid #e5e7eb",
                borderRadius: 12,
                padding: "12px",
              }}
            >
              <h2 style={{ margin: "0 0 8px", color: HOME_THEME.textStrong, fontSize: 15 }}>
                True Integration (Deeper Meaning Woven Into Every Word)
              </h2>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))",
                  gap: 8,
                }}
              >
                <p style={{ margin: 0, color: HOME_THEME.textBody, fontSize: 12.5, lineHeight: 1.55 }}>
                  <strong style={{ color: HOME_THEME.textStrong }}>Health:</strong> Reduced stress, better sleep from
                  having absolute clarity.
                </p>
                <p style={{ margin: 0, color: HOME_THEME.textBody, fontSize: 12.5, lineHeight: 1.55 }}>
                  <strong style={{ color: HOME_THEME.textStrong }}>Wellness:</strong> Reduces anxiety, gives profound
                  clarity and confidence.
                </p>
                <p style={{ margin: 0, color: HOME_THEME.textBody, fontSize: 12.5, lineHeight: 1.55 }}>
                  <strong style={{ color: HOME_THEME.textStrong }}>Insights:</strong> Deep Jyotisha analysis,
                  understanding hidden life patterns.
                </p>
                <p style={{ margin: 0, color: HOME_THEME.textBody, fontSize: 12.5, lineHeight: 1.55 }}>
                  <strong style={{ color: HOME_THEME.textStrong }}>Wealth:</strong> Partner selection directly impacts
                  financial stability and long-term family security.
                </p>
                <p style={{ margin: 0, color: HOME_THEME.textBody, fontSize: 12.5, lineHeight: 1.55 }}>
                  <strong style={{ color: HOME_THEME.textStrong }}>Relationship:</strong> The primary focus, marriage and
                  relationship timing with deep compatibility.
                </p>
                <p style={{ margin: 0, color: HOME_THEME.textBody, fontSize: 12.5, lineHeight: 1.55 }}>
                  <strong style={{ color: HOME_THEME.textStrong }}>Legacy:</strong> Family decisions, generational
                  impact, and choosing the right partner for a lasting legacy.
                </p>
              </div>
              <p
                style={{
                  margin: "10px 0 0",
                  color: HOME_THEME.textBody,
                  fontSize: 12.5,
                  lineHeight: 1.6,
                  borderTop: "1px solid #e5e7eb",
                  paddingTop: 10,
                  fontStyle: "italic",
                }}
              >
                "This reading doesn't just tell you when you'll marry. It shows you the compatibility patterns that
                protect your emotional health, the timing windows that align with your life path, and the partner
                traits that build lasting family security."
              </p>
            </div>
          </article>

          <figure
            className="home-hero-visual"
            id="home-relationship-examples"
            style={{
              margin: 0,
              display: "grid",
              gap: 10,
              minWidth: 0,
            }}
          >
            <div style={{ width: "min(100%, 360px)", justifySelf: "end" }}>
              <HomeRowShareMenu
                rowId="home-relationship-examples"
                title="Celebrity Relationship Examples"
                targets={celebrityExampleShareTargets}
              />
            </div>
            <div
              className="home-success-report-card"
              style={{
                borderRadius: 16,
                overflow: "hidden",
                border: `1px solid ${HOME_THEME.border}`,
                boxShadow: HOME_THEME.shadow,
                minHeight: 280,
                background: "#e8f4dc",
                position: "relative",
              }}
            >
              <div className="home-success-report-link" style={{ position: "relative", width: "100%", height: "100%" }}>
                <img
                  src="/images/landingjune.png"
                  alt="AheadTerra landing June"
                  className="home-success-report-image"
                  style={{
                    width: "100%",
                    height: "100%",
                    minHeight: 280,
                    display: "block",
                    objectFit: "cover",
                    cursor: "pointer",
                  }}
                />
                <a
                  href="/personalized-success-report"
                  aria-label="Open Personalized Success Report"
                  className="home-success-report-fallback"
                />
                <a
                  href="https://paypal.me/himanshutiwari"
                  target="_blank"
                  rel="noreferrer"
                  aria-label="Open PayPal payment link"
                  className="home-success-report-hotspot home-success-report-hotspot-paypal"
                />
                <a
                  href="https://razorpay.me/@terraenterprises"
                  target="_blank"
                  rel="noreferrer"
                  aria-label="Open Razorpay payment link"
                  className="home-success-report-hotspot home-success-report-hotspot-razorpay"
                />
                <a
                  href="https://wa.me/919336254564?text=Say%20%22Hello%22%20or%20send%20proof."
                  target="_blank"
                  rel="noreferrer"
                  aria-label="Open WhatsApp to send hello or screenshot"
                  className="home-success-report-hotspot home-success-report-hotspot-whatsapp"
                />
                <span className="home-success-report-strip-replacement" aria-hidden="true">
                  Say "Hello" or send proof.
                </span>
                <a
                  href="https://aheadterra.com/"
                  target="_blank"
                  rel="noreferrer"
                  aria-label="Open Aheadterra website link"
                  className="home-success-report-hotspot home-success-report-hotspot-website"
                />
                <span className="home-success-report-overlay" aria-hidden="true">
                  <span className="home-success-report-overlay-pill">Open Personalized Success Report</span>
                </span>
              </div>
            </div>
            <a
              href="/personalized-success-report"
              style={{
                justifySelf: "end",
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
                padding: "10px 14px",
                borderRadius: 999,
                background: "linear-gradient(135deg, #0f9d58 0%, #1d4ed8 100%)",
                color: "#ffffff",
                textDecoration: "none",
                fontWeight: 800,
                fontSize: 13,
                boxShadow: "0 10px 22px rgba(17, 24, 39, 0.18)",
              }}
            >
              Open Personalized Success Report
            </a>
            <figcaption
              className="hero-seller-card"
              style={{
                display: "grid",
                gap: 8,
                padding: "12px 14px",
                borderRadius: 12,
                background: "#ffffff",
                border: "1px solid rgba(219, 225, 234, 0.95)",
                boxShadow: "0 6px 14px rgba(17, 24, 39, 0.08)",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 12,
                  flexWrap: "wrap",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <div
                    aria-hidden="true"
                    style={{
                      width: 42,
                      height: 42,
                      borderRadius: "50%",
                      background: "linear-gradient(135deg, #0f9d58 0%, #34a853 100%)",
                      color: "#ffffff",
                      display: "grid",
                      placeItems: "center",
                      fontSize: 16,
                      fontWeight: 800,
                    }}
                  >
                    HT
                  </div>
                  <a
                    href={heroFiverrProfileHref}
                    target="_blank"
                    rel="noreferrer"
                    style={{ minWidth: 0, textDecoration: "none" }}
                  >
                    <p style={{ margin: 0, color: HOME_THEME.textStrong, fontSize: 14, fontWeight: 700 }}>
                      Himanshu Tiwari
                    </p>
                    <p style={{ margin: "2px 0 0", color: HOME_THEME.textMuted, fontSize: 12.5 }}>
                      Relationship timing reading
                    </p>
                  </a>
                </div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                  <span style={metaChipStyle}>5.0 rating</span>
                  <span style={metaChipStyle}>15+ years experience</span>
                </div>
              </div>
              <p style={{ margin: 0, color: HOME_THEME.textBody, fontSize: 13, lineHeight: 1.5 }}>
                Personal guidance, quick turnaround, and a clear reading format built to help you move forward with
                confidence.
              </p>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                <span style={metaChipStyle}>
                  Delivered in 48 hours
                </span>
                <span style={metaChipStyle}>
                  Structured D1 (Lagna) / D1 (Chandra) / D9 review
                </span>
                <span style={metaChipStyle}>Fiverr profile link in footer</span>
              </div>
            </figcaption>
          </figure>
        </div>
      </section>

      <style>{`
        .home-success-report-card {
          transition: transform 180ms ease, box-shadow 180ms ease;
        }

        .home-success-report-link {
          position: relative;
          isolation: isolate;
        }

        .home-success-report-fallback {
          position: absolute;
          inset: 0;
          z-index: 1;
          display: block;
        }

        .home-success-report-hotspot {
          position: absolute;
          display: block;
          z-index: 3;
          border-radius: 14px;
          background: transparent;
          cursor: pointer;
          touch-action: manipulation;
        }

        .home-success-report-hotspot:focus-visible {
          outline: 3px solid rgba(59, 130, 246, 0.95);
          outline-offset: 2px;
        }

        .home-success-report-strip-replacement {
          position: absolute;
          left: 3.8%;
          top: 64.5%;
          width: 44.5%;
          height: 5.4%;
          z-index: 2;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 0.38rem;
          padding: 0 0.7rem;
          border-radius: 10px;
          border: 1.5px solid rgba(52, 130, 255, 0.55);
          background: linear-gradient(135deg, #0a2a5e 0%, #163880 50%, #0a2a5e 100%);
          color: #ffffff;
          font-size: clamp(9px, 1.2vw, 12.5px);
          font-weight: 700;
          text-align: center;
          line-height: 1.2;
          letter-spacing: 0.01em;
          pointer-events: none;
          box-shadow: 0 2px 8px rgba(0, 80, 200, 0.35);
        }

        .home-success-report-hotspot-paypal {
          left: 4.0%;
          top: 37.4%;
          width: 63.5%;
          height: 9.8%;
        }

        .home-success-report-hotspot-razorpay {
          left: 4.0%;
          top: 54.7%;
          width: 63.5%;
          height: 9.8%;
        }

        .home-success-report-hotspot-whatsapp {
          left: 4.0%;
          top: 64.7%;
          width: 67.0%;
          height: 7.1%;
        }

        .home-success-report-hotspot-website {
          left: 3.6%;
          top: 86.8%;
          width: 72.0%;
          height: 8.5%;
          z-index: 4;
        }

        .home-success-report-overlay {
          position: absolute;
          inset: 0;
          z-index: 2;
          display: grid;
          place-items: end start;
          padding: 14px;
          background: linear-gradient(180deg, rgba(2, 6, 23, 0.02) 0%, rgba(2, 6, 23, 0.18) 100%);
          opacity: 0;
          transition: opacity 180ms ease;
          pointer-events: none;
        }

        .home-success-report-overlay-pill {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          padding: 10px 14px;
          border-radius: 999px;
          background: rgba(15, 23, 42, 0.88);
          color: #ffffff;
          font-size: 13px;
          font-weight: 800;
          letter-spacing: 0.01em;
          box-shadow: 0 10px 26px rgba(15, 23, 42, 0.22);
          backdrop-filter: blur(10px);
        }

        .home-success-report-card:hover,
        .home-success-report-card:focus-within {
          transform: translateY(-2px);
          box-shadow: 0 16px 30px rgba(17, 24, 39, 0.14);
        }

        .home-success-report-card:hover .home-success-report-overlay,
        .home-success-report-card:focus-within .home-success-report-overlay {
          opacity: 1;
        }

        @media (max-width: 767px) {
          .home-success-report-overlay {
            opacity: 1;
          }

          .home-success-report-strip-replacement {
            left: 4.0%;
            top: 64.1%;
            width: 44.8%;
            height: 5.7%;
            font-size: 9px;
            padding: 0 0.5rem;
          }

          .home-success-report-hotspot-paypal {
            left: 4.0%;
            top: 37.0%;
            width: 64.0%;
            height: 10.2%;
          }

          .home-success-report-hotspot-razorpay {
            left: 4.0%;
            top: 54.3%;
            width: 64.0%;
            height: 10.2%;
          }

          .home-success-report-hotspot-whatsapp {
            left: 4.0%;
            top: 64.2%;
            width: 67.5%;
            height: 7.4%;
          }

          .home-success-report-hotspot-website {
            left: 3.8%;
            top: 86.4%;
            width: 73.0%;
            height: 9.0%;
          }

        }
      `}</style>

      <section
        id="home-youtube-slideshow"
        style={{
          margin: "0 0 14px",
          padding: "14px",
          borderRadius: 18,
          background:
            "linear-gradient(140deg, rgba(255,255,255,0.98) 0%, rgba(239,246,255,0.98) 48%, rgba(236,253,245,0.98) 100%)",
          border: "1px solid #dbeafe",
          boxShadow: "0 18px 36px rgba(15, 23, 42, 0.08)",
        }}
      >
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "minmax(0, 1fr)",
            gap: 14,
            alignItems: "stretch",
          }}
        >
          <div style={{ minWidth: 0 }}>
            <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 10 }}>
              <div style={{ width: "min(100%, 360px)" }}>
                <HomeRowShareMenu
                  rowId="home-youtube-slideshow"
                  title="YouTube Video Slideshow"
                  targets={youtubeSlideshowShareTargets}
                  shareLabel="Share"
                />
              </div>
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 10 }}>
              <span style={{ ...chipStyle, background: "#eff6ff", borderColor: "#bfdbfe", color: "#1d4ed8" }}>
                Watch before booking
              </span>
              <span style={{ ...chipStyle, background: "#ffffff" }}>
                YouTube link in action panel
              </span>
            </div>
            <h2
              style={{
                margin: "0 0 8px",
                color: HOME_THEME.textStrong,
                fontSize: "clamp(20px, 2.4vw, 28px)",
                lineHeight: 1.2,
                fontFamily: "Playfair Display, Cormorant Garamond, Georgia, serif",
              }}
            >
              How Himanshu recognized Trump's strong chart in 2017
            </h2>
            <p style={{ margin: "0 0 12px", color: HOME_THEME.textBody, fontSize: 15, lineHeight: 1.65, maxWidth: 640 }}>
              Nearly 10 years ago, in 2017, Himanshu identified that Trump's chart was strong.
              Watch this English video from your channel first, then decide whether to book a full reading.
            </p>
            <div
              style={{
                marginTop: 14,
                padding: "12px",
                borderRadius: 14,
                border: "1px solid #bfdbfe",
                background: "linear-gradient(180deg, #ffffff 0%, #f8fbff 100%)",
              }}
            >
              <h2
                style={{
                  margin: "0 0 8px",
                  color: HOME_THEME.textStrong,
                  fontSize: "clamp(18px, 2.1vw, 24px)",
                  lineHeight: 1.2,
                  fontFamily: "Playfair Display, Cormorant Garamond, Georgia, serif",
                }}
              >
                YouTube Video Slideshow
              </h2>
              <p style={{ margin: "0 0 10px", color: HOME_THEME.textBody, fontSize: 14, lineHeight: 1.6 }}>
                Watch these three videos in the same slideshow style, then continue to the booking steps.
              </p>
              <HomeVideoCarousel
                label="YouTube video slideshow"
                items={[
                  {
                    kind: "iframe",
                    src: featuredYoutubeEmbedHref,
                    title: "Himanshu Tiwari YouTube video",
                    caption: "How Himanshu recognized Trump's strong chart in 2017",
                    detail: "English channel clip from 2017 explaining chart strength and reasoning.",
                  },
                  {
                    kind: "iframe",
                    src: welcomeYoutubeEmbedHref,
                    title: "How to Order Your Reading",
                    caption: "How to Order Your Reading",
                    detail: "Step-by-step booking guide so you can submit details correctly on the first try.",
                  },
                  {
                    kind: "iframe",
                    src: playlistYoutubeEmbedHref,
                    title: "Added YouTube Playlist Video",
                    caption: "Featured YouTube Playlist Video",
                    detail: "Added from your YouTube playlist link for the slideshow sequence.",
                  },
                ]}
              />
              <p style={{ margin: "8px 0 0", color: HOME_THEME.textMuted, fontSize: 12.5 }}>
                If the player looks blank on your device, open the video directly on YouTube.
              </p>
            </div>
          </div>

          <aside
            style={{
              display: "grid",
              gap: 12,
              alignContent: "start",
              minWidth: 0,
            }}
          >
            <div
              style={{
                background: "rgba(255,255,255,0.82)",
                border: "1px solid #dbeafe",
                borderRadius: 14,
                padding: "12px 13px",
              }}
            >
              <h3 style={{ margin: "0 0 8px", color: HOME_THEME.textStrong, fontSize: 15 }}>Why this video helps</h3>
              <p style={{ margin: "0 0 8px", color: HOME_THEME.textBody, fontSize: 13.5, lineHeight: 1.6 }}>
                Watch this first to see how Himanshu reads a chart and explains his logic.
              </p>
              <p style={{ margin: 0, color: HOME_THEME.textBody, fontSize: 13.5, lineHeight: 1.6 }}>
                If this style feels right for you, booking the full reading becomes an easy next step.
              </p>
            </div>

            <div
              style={{
                background: "rgba(15, 23, 42, 0.96)",
                border: "1px solid rgba(191, 219, 254, 0.35)",
                borderRadius: 14,
                padding: "12px 13px",
              }}
            >
              <h3 style={{ margin: "0 0 8px", color: "#f8fafc", fontSize: 15 }}>Best next step after watching</h3>
              <p style={{ margin: "0 0 10px", color: "#cbd5e1", fontSize: 13.5, lineHeight: 1.6 }}>
                If the way he explains resonates with you, go straight to your marriage and relationship clarity reading and get a structured D1 (Lagna)/D1 (Chandra)/D9 review.
              </p>
              <div style={{ display: "grid", gap: 8 }}>
                <a
                  href={buildPlanFormHref("marriage-blueprint")}
                  className="at-cta-btn at-cta-primary"
                  style={{
                    display: "inline-flex",
                    justifyContent: "center",
                    textDecoration: "none",
                    background: "#0f9d58",
                    color: "#fff",
                    fontWeight: 700,
                    fontSize: 14,
                    padding: "11px 14px",
                    borderRadius: 12,
                  }}
                >
                  Book the reading after watching
                </a>
                <a
                  href={featuredYoutubeWatchHref}
                  target="_blank"
                  rel="noreferrer"
                  style={{
                    display: "inline-flex",
                    justifyContent: "center",
                    textDecoration: "none",
                    background: "#ffffff",
                    color: HOME_THEME.textStrong,
                    fontWeight: 700,
                    fontSize: 14,
                    padding: "11px 14px",
                    borderRadius: 12,
                    border: "1px solid #dbeafe",
                  }}
                >
                  Open on YouTube
                </a>
              </div>
            </div>

          </aside>
        </div>
      </section>

      <section
        id="home-himanshu-intro"
        style={{
          margin: "0 0 14px",
          padding: "14px",
          borderRadius: 16,
          background: "linear-gradient(180deg, #ffffff 0%, #f8fbff 100%)",
          border: "1px solid #dbeafe",
          boxShadow: "0 10px 22px rgba(15, 23, 42, 0.06)",
        }}
      >
        <div style={{ maxWidth: 960, margin: "0 auto" }}>
          <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 10 }}>
            <div style={{ width: "min(100%, 360px)" }}>
              <HomeRowShareMenu
                rowId="home-himanshu-intro"
                title="Welcome: Himanshu Introduction"
                targets={introVideoShareTargets}
                shareLabel="Share"
              />
            </div>
          </div>
          <h2 style={{ margin: "0 0 8px", color: HOME_THEME.textStrong, fontSize: "clamp(20px, 2.2vw, 28px)" }}>
            Welcome: Himanshu Introduction
          </h2>
          <p style={{ margin: "0 0 10px", color: HOME_THEME.textBody, fontSize: 14.5, lineHeight: 1.65 }}>
            New here? Start with this short introduction from Himanshu, then continue to the booking steps.
          </p>
          <HomeVideoCarousel
            videos={[
              {
                src: himanshuIntroVideoSrc,
                caption: "Himanshu Introduction",
                detail: "Quick personal introduction before you move to package selection.",
              },
              {
                src: himanshuIntroVideoAltSrc,
                caption: "Intro Video 2",
                detail: "Second short intro with extra context for first-time visitors.",
              },
            ]}
          />
        </div>
      </section>

      <section
        style={{
          margin: "0 0 14px",
          padding: "12px",
          borderRadius: 16,
          background:
            "linear-gradient(145deg, rgba(15, 23, 42, 0.96) 0%, rgba(14, 116, 144, 0.9) 52%, rgba(2, 132, 199, 0.85) 100%)",
          border: "1px solid rgba(255, 255, 255, 0.26)",
          boxShadow: "0 16px 30px rgba(15, 23, 42, 0.2)",
        }}
      >
        <h2
          style={{
            margin: "0 0 10px",
            color: "#fef3c7",
            fontSize: "clamp(18px, 2.2vw, 24px)",
            lineHeight: 1.25,
            fontFamily: "Playfair Display, Cormorant Garamond, Georgia, serif",
          }}
        >
          What Clients Say After Their Relationship Clarity Reading
        </h2>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
            gap: 10,
          }}
        >
          <article
            style={{
              background: "rgba(15, 23, 42, 0.45)",
              border: "1px solid rgba(226, 232, 240, 0.24)",
              borderRadius: 12,
              padding: "10px 11px",
            }}
          >
            <p style={{ margin: 0, color: "#f8fafc", fontSize: 13, lineHeight: 1.6 }}>
              "He said May 2024. I got engaged May 12th. I showed my parents the report and they stopped pushing me into the wrong match." <strong style={{ color: "#fef3c7" }}>- Priya R., Mumbai | *****</strong>
            </p>
          </article>

          <article
            style={{
              background: "rgba(15, 23, 42, 0.45)",
              border: "1px solid rgba(226, 232, 240, 0.24)",
              borderRadius: 12,
              padding: "10px 11px",
            }}
          >
            <p style={{ margin: 0, color: "#f8fafc", fontSize: 13, lineHeight: 1.6 }}>
              "Finally understood why past relationships failed. The D1 (Chandra) + D9 analysis showed me exactly what to look for in a partner." <strong style={{ color: "#fef3c7" }}>- Sarah K., Dubai | *****</strong>
            </p>
          </article>

          <article
            style={{
              background: "rgba(15, 23, 42, 0.45)",
              border: "1px solid rgba(226, 232, 240, 0.24)",
              borderRadius: 12,
              padding: "10px 11px",
            }}
          >
            <p style={{ margin: 0, color: "#f8fafc", fontSize: 13, lineHeight: 1.6 }}>
              "Clear, honest, no sugarcoating. He told me the delay and what to do about it. That's what I needed." <strong style={{ color: "#fef3c7" }}>- Anjali M., London | *****</strong>
            </p>
          </article>
        </div>
      </section>

      <MarriagePredictionProcessSection
        whatsappBaseUrl={whatsappBaseUrl}
        contactEmail="himanshu@aheadterra.com"
        initialSelectedPlanId={initialSelectedPlanId}
      />

      <section
        style={{
          margin: "0 0 14px",
          padding: "12px",
          borderRadius: 16,
          background:
            "linear-gradient(180deg, rgba(255, 255, 255, 0.98) 0%, rgba(248, 250, 252, 0.98) 100%), radial-gradient(circle at 12% 0%, rgba(191, 219, 254, 0.34) 0%, rgba(191, 219, 254, 0) 50%)",
          border: "1px solid #dbe1ea",
          boxShadow: "0 16px 36px rgba(15, 23, 42, 0.1)",
          overflow: "hidden",
        }}
      >
        <p
          style={{
            margin: "0 0 6px",
            color: "#0f766e",
            fontWeight: 800,
            fontSize: 12,
            letterSpacing: 0.3,
          }}
        >
          SECTION 4: Brand Positioning (Character Type)
        </p>
        <h2
          style={{
            margin: "0 0 12px",
            color: "#0b1f3a",
            fontSize: "clamp(20px, 2.4vw, 28px)",
            lineHeight: 1.25,
            fontFamily: "Playfair Display, Cormorant Garamond, Georgia, serif",
          }}
        >
          Why Clients with Complicated Relationship Situations Trust Me
        </h2>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
            gap: 12,
            alignItems: "stretch",
          }}
        >
          <figure
            style={{
              margin: 0,
              borderRadius: 14,
              overflow: "hidden",
              border: "1px solid #cbd5e1",
              background: "#fff",
              boxShadow: "0 10px 22px rgba(15, 23, 42, 0.14)",
              display: "grid",
              minHeight: "clamp(220px, 40vw, 300px)",
              position: "relative",
            }}
          >
            <span
              style={{
                position: "absolute",
                top: 8,
                left: 8,
                zIndex: 1,
                background: "rgba(15, 23, 42, 0.74)",
                color: "#f8fafc",
                border: "1px solid rgba(148, 163, 184, 0.45)",
                borderRadius: 999,
                padding: "4px 8px",
                fontSize: 11,
                fontWeight: 800,
                letterSpacing: 0.2,
              }}
            >
              AheadTerra Office Hoarding
            </span>
            <img
              src="/images/aheadterra.jpeg"
              alt="AheadTerra office hoarding image"
              loading="lazy"
              style={{
                width: "100%",
                height: "100%",
                minHeight: "clamp(220px, 40vw, 300px)",
                objectFit: "cover",
                objectPosition: "center 68%",
                display: "block",
              }}
            />
            <figcaption
              style={{
                margin: 0,
                padding: "8px 10px",
                fontSize: 12,
                color: "#334155",
                background: "linear-gradient(180deg, #f8fafc 0%, #eef2ff 100%)",
                borderTop: "1px solid #dbeafe",
                fontWeight: 700,
              }}
            >
              Real world presence: this is my large AheadTerra office hoarding.
            </figcaption>
          </figure>

          <div style={{ display: "grid", gap: 8 }}>
            <article
              style={{
                background: "#fff",
                border: "1px solid #cbd5e1",
                borderRadius: 12,
                padding: "10px 11px",
              }}
            >
              <h3 style={{ margin: "0 0 5px", color: "#1e3a8a", fontSize: 15 }}>
                1. The Magician (Predicting the Future & Uncovering Hidden Truths)
              </h3>
              <p style={{ margin: 0, color: "#1f2937", fontSize: 13, lineHeight: 1.55 }}>
                15 Years, Zero Fluff. I don&apos;t sugarcoat. If the chart shows a delay, I tell you why and what to do. I&apos;ve analyzed 5,000+ charts and I see the patterns most astrologers miss.
              </p>
            </article>

            <article
              style={{
                background: "#fff",
                border: "1px solid #cbd5e1",
                borderRadius: 12,
                padding: "10px 11px",
              }}
            >
              <h3 style={{ margin: "0 0 5px", color: "#0f766e", fontSize: 15 }}>
                2. The Peacemaker (Deep Network & Family Values)
              </h3>
              <p style={{ margin: 0, color: "#1f2937", fontSize: 13, lineHeight: 1.55 }}>
                Relationship-Specialized. 80% of my work is relationship timing and commitment guidance. I understand family pressure because I&apos;m a family man, married with 2 daughters. I know exactly what is at stake.
              </p>
            </article>

            <article
              style={{
                background: "#fff",
                border: "1px solid #cbd5e1",
                borderRadius: 12,
                padding: "10px 11px",
              }}
            >
              <h3 style={{ margin: "0 0 5px", color: "#7c2d12", fontSize: 15 }}>
                3. The Magician (Cause & Effect Mastery)
              </h3>
              <p style={{ margin: 0, color: "#1f2937", fontSize: 13, lineHeight: 1.55 }}>
                <a href="/d1-lagna-chart" style={{ color: "#1d4ed8", fontWeight: 700 }}>D1 (Lagna)</a>
                {" / "}
                <a href="/d1-rashi-chart" style={{ color: "#1d4ed8", fontWeight: 700 }}>D1 (Chandra)</a>
                {" / "}
                <a href="/d9-navamsa-chart" style={{ color: "#1d4ed8", fontWeight: 700 }}>D9 (Navamsa)</a>
                {" specialist. Most apps use basic sun signs. I analyze 10 distinct divisional charts plus live transits. This is surgery, not a fortune cookie."}
              </p>
            </article>
          </div>
        </div>
      </section>

      <section
        id="pricing-value-ladder"
        style={{
          margin: "0 0 14px",
          padding: "12px",
          borderRadius: 16,
          background:
            "linear-gradient(140deg, rgba(250, 245, 255, 0.96) 0%, rgba(240, 249, 255, 0.98) 52%, rgba(239, 246, 255, 0.98) 100%)",
          border: "1px solid #dbe1ea",
          boxShadow: "0 16px 34px rgba(15, 23, 42, 0.1)",
          overflow: "hidden",
        }}
      >
        <p
          style={{
            margin: "0 0 6px",
            color: "#7c3aed",
            fontWeight: 800,
            fontSize: 12,
            letterSpacing: 0.3,
          }}
        >
          SECTION 5: Pricing (Value Ladder)
        </p>
        <h2
          style={{
            margin: "0 0 10px",
            color: "#0b1f3a",
            fontSize: "clamp(20px, 2.4vw, 28px)",
            lineHeight: 1.25,
            fontFamily: "Playfair Display, Cormorant Garamond, Georgia, serif",
          }}
        >
          Choose Your Reading Package
        </h2>

        <div
          style={{
            border: "1px solid #cbd5e1",
            borderRadius: 14,
            background: "#ffffff",
            overflowX: "auto",
            overflowY: "hidden",
          }}
        >
          <div
            style={{
              display: "grid",
              minWidth: 760,
              gridTemplateColumns: "minmax(145px, 1.2fr) minmax(80px, 0.6fr) minmax(130px, 1fr) minmax(210px, 1.6fr) minmax(170px, 1.2fr)",
              gap: 0,
              background: "linear-gradient(90deg, #0f172a 0%, #1e293b 100%)",
              color: "#f8fafc",
              fontSize: 12,
              fontWeight: 800,
            }}
          >
            <div style={{ padding: "9px 10px", borderRight: "1px solid rgba(148, 163, 184, 0.35)" }}>Package</div>
            <div style={{ padding: "9px 10px", borderRight: "1px solid rgba(148, 163, 184, 0.35)" }}>Price</div>
            <div style={{ padding: "9px 10px", borderRight: "1px solid rgba(148, 163, 184, 0.35)" }}>Best For</div>
            <div style={{ padding: "9px 10px", borderRight: "1px solid rgba(148, 163, 184, 0.35)" }}>What&apos;s Included</div>
            <div style={{ padding: "9px 10px" }}>NESB Alignment</div>
          </div>

          <div
            style={{
              display: "grid",
              minWidth: 760,
              gridTemplateColumns: "minmax(145px, 1.2fr) minmax(80px, 0.6fr) minmax(130px, 1fr) minmax(210px, 1.6fr) minmax(170px, 1.2fr)",
              fontSize: 12,
              color: "#1f2937",
            }}
          >
            <div style={{ padding: "10px", borderRight: "1px solid #e2e8f0", borderTop: "1px solid #e2e8f0", fontWeight: 800, color: "#1d4ed8" }}>
              Quick Clarity
              <span style={{ display: "block", marginTop: 6, fontSize: 11, color: "#64748b", fontWeight: 700 }}>
                Select in Section 3 form
              </span>
            </div>
            <div style={{ padding: "10px", borderRight: "1px solid #e2e8f0", borderTop: "1px solid #e2e8f0", fontWeight: 800 }}>$21</div>
            <div style={{ padding: "10px", borderRight: "1px solid #e2e8f0", borderTop: "1px solid #e2e8f0", fontWeight: 700 }}>
              One urgent question
            </div>
            <div style={{ padding: "10px", borderRight: "1px solid #e2e8f0", borderTop: "1px solid #e2e8f0", lineHeight: 1.5 }}>
              20-min analysis, D1 (Lagna)/D1 (Chandra)/D9 basics, clear yes/no answer
            </div>
            <div style={{ padding: "10px", borderTop: "1px solid #e2e8f0", fontWeight: 700, color: "#0f766e" }}>
              Easy (Fast) and Safe (Low commitment)
            </div>

            <div style={{ padding: "10px", borderRight: "1px solid #e2e8f0", borderTop: "1px solid #e2e8f0", fontWeight: 800, color: "#0f766e" }}>
              Marriage Blueprint (Most Popular)
              <span style={{ display: "block", marginTop: 6, fontSize: 11, color: "#64748b", fontWeight: 700 }}>
                Select in Section 3 form
              </span>
            </div>
            <div style={{ padding: "10px", borderRight: "1px solid #e2e8f0", borderTop: "1px solid #e2e8f0", fontWeight: 800 }}>$51</div>
            <div style={{ padding: "10px", borderRight: "1px solid #e2e8f0", borderTop: "1px solid #e2e8f0", fontWeight: 700 }}>
              Timing + compatibility
            </div>
            <div style={{ padding: "10px", borderRight: "1px solid #e2e8f0", borderTop: "1px solid #e2e8f0", lineHeight: 1.5 }}>
              Full 7th house analysis, 3-year timeline, partner traits, precise action steps
            </div>
            <div style={{ padding: "10px", borderTop: "1px solid #e2e8f0", fontWeight: 700, color: "#7c3aed" }}>
              New (Specialized) and Big (Life-changing timing)
            </div>

            <div style={{ padding: "10px", borderRight: "1px solid #e2e8f0", borderTop: "1px solid #e2e8f0", fontWeight: 800, color: "#7c2d12" }}>
              Complete Roadmap
              <span style={{ display: "block", marginTop: 6, fontSize: 11, color: "#64748b", fontWeight: 700 }}>
                Select in Section 3 form
              </span>
            </div>
            <div style={{ padding: "10px", borderRight: "1px solid #e2e8f0", borderTop: "1px solid #e2e8f0", fontWeight: 800 }}>$101</div>
            <div style={{ padding: "10px", borderRight: "1px solid #e2e8f0", borderTop: "1px solid #e2e8f0", fontWeight: 700 }}>
              Marriage + career + family planning
            </div>
            <div style={{ padding: "10px", borderRight: "1px solid #e2e8f0", borderTop: "1px solid #e2e8f0", lineHeight: 1.5 }}>
              D1-D10 charts, comprehensive 5-year forecast, follow-up included
            </div>
            <div style={{ padding: "10px", borderTop: "1px solid #e2e8f0", fontWeight: 700, color: "#1d4ed8" }}>
              Big (Total clarity) and Safe (Follow-up support)
            </div>
          </div>
        </div>
      </section>

      <section
        id="objection-crusher"
        style={{
          margin: "0 0 14px",
          padding: "12px",
          borderRadius: 16,
          background:
            "linear-gradient(155deg, rgba(255, 252, 235, 0.98) 0%, rgba(254, 249, 195, 0.72) 45%, rgba(255, 255, 255, 0.98) 100%)",
          border: "1px solid #facc15",
          boxShadow: "0 14px 28px rgba(120, 53, 15, 0.12)",
          overflow: "hidden",
        }}
      >
        <p
          style={{
            margin: "0 0 6px",
            color: "#b45309",
            fontWeight: 800,
            fontSize: 12,
            letterSpacing: 0.3,
          }}
        >
          SECTION 6: Doubt Clearance (Build Confidence)
        </p>
        <h2
          style={{
            margin: "0 0 12px",
            color: "#1f2937",
            fontSize: "clamp(20px, 2.2vw, 27px)",
            lineHeight: 1.24,
            fontFamily: "Playfair Display, Cormorant Garamond, Georgia, serif",
          }}
        >
          But I&apos;m Skeptical About Astrology...
        </h2>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
            gap: 10,
          }}
        >
          <article
            style={{
              background: "#ffffff",
              border: "1px solid #fef08a",
              borderRadius: 12,
              padding: "10px 11px",
            }}
          >
            <h3 style={{ margin: "0 0 6px", color: "#92400e", fontSize: 15 }}>
              How is this different from horoscope apps?
            </h3>
            <p style={{ margin: 0, color: "#1f2937", fontSize: 13, lineHeight: 1.55 }}>
              Apps rely on generic sun signs. I analyze 10 divisional charts alongside live transits. It&apos;s surgery, not a fortune cookie.
            </p>
          </article>

          <article
            style={{
              background: "#ffffff",
              border: "1px solid #fef08a",
              borderRadius: 12,
              padding: "10px 11px",
            }}
          >
            <h3 style={{ margin: "0 0 6px", color: "#92400e", fontSize: 15 }}>
              What if the prediction is wrong?
            </h3>
            <p style={{ margin: 0, color: "#1f2937", fontSize: 13, lineHeight: 1.55 }}>
              If the reading doesn&apos;t resonate, I will completely redo it with a different focus area at no charge. You only pay once.
            </p>
          </article>

          <article
            style={{
              background: "#ffffff",
              border: "1px solid #fef08a",
              borderRadius: 12,
              padding: "10px 11px",
            }}
          >
            <h3 style={{ margin: "0 0 6px", color: "#92400e", fontSize: 15 }}>
              My family already has an astrologer...
            </h3>
            <p style={{ margin: 0, color: "#1f2937", fontSize: 13, lineHeight: 1.55 }}>
              Great. Get a second opinion. Serious relationship decisions are far too important to guess. Many of my clients come to me after their family astrologer gave them generic advice.
            </p>
          </article>
        </div>
      </section>

      <section
        id="cta-next-step"
        style={{
          margin: "0 0 16px",
          padding: "12px",
          borderRadius: 16,
          background:
            "linear-gradient(135deg, rgba(239, 246, 255, 0.98) 0%, rgba(224, 242, 254, 0.98) 45%, rgba(255, 255, 255, 0.98) 100%)",
          border: "1px solid #93c5fd",
          boxShadow: "0 16px 30px rgba(30, 64, 175, 0.12)",
          overflow: "hidden",
        }}
      >
        <p
          style={{
            margin: "0 0 6px",
            color: "#1d4ed8",
            fontWeight: 800,
            fontSize: 12,
            letterSpacing: 0.3,
          }}
        >
          SECTION 7: Next Step (Secure Booking)
        </p>

        <h2
          style={{
            margin: "0 0 10px",
            color: "#0f172a",
            fontSize: "clamp(21px, 2.4vw, 29px)",
            lineHeight: 1.22,
            fontFamily: "Playfair Display, Cormorant Garamond, Georgia, serif",
          }}
        >
          Ready? Here&apos;s What Happens Next.
        </h2>

        <div
          style={{
            background: "#ffffff",
            border: "1px solid #dbeafe",
            borderRadius: 14,
            padding: "11px",
            marginBottom: 10,
          }}
        >
          <p style={{ margin: "0 0 8px", color: "#1e3a8a", fontWeight: 800, fontSize: 13 }}>
            Minimalist Intake Form Fields
          </p>
          <div style={{ display: "grid", gap: 7, color: "#1f2937", fontSize: 13, lineHeight: 1.5 }}>
            <div><strong>1. Full Name</strong></div>
            <div><strong>2. Birth Date + Exact Time + City of Birth</strong></div>
            <div>
              <strong>3. Your Relationship Question</strong> (max 3 sentences focused on: main concern, desired outcome, and timeline)
            </div>
            <div><strong>4. Email + WhatsApp Number</strong></div>
          </div>
        </div>

        <div
          style={{
            margin: "0 0 10px",
            padding: "10px 12px",
            borderRadius: 12,
            border: "1px solid #bfdbfe",
            background: "linear-gradient(180deg, #ffffff 0%, #eff6ff 100%)",
          }}
        >
          <p style={{ margin: "0 0 7px", color: "#1e3a8a", fontWeight: 800, fontSize: 12, letterSpacing: 0.2 }}>
            Clarity Sutras for Action
          </p>
          <div style={{ display: "grid", gap: 6 }}>
            <p
              style={{
                margin: 0,
                color: "#1e3a8a",
                fontWeight: 700,
                fontSize: 15,
                lineHeight: 1.45,
                fontFamily: "Noto Serif Devanagari, Tiro Devanagari Hindi, serif",
              }}
            >
              अस्माकं समयो हि सर्वोत्तमः।
            </p>
            <p style={{ margin: 0, color: "#334155", fontSize: 12, lineHeight: 1.45 }}>
              This present moment is the most valuable one. Book your personalized reading now.
            </p>
            <p
              style={{
                margin: "2px 0 0",
                color: "#1e3a8a",
                fontWeight: 700,
                fontSize: 14,
                lineHeight: 1.45,
                fontFamily: "Noto Serif Devanagari, Tiro Devanagari Hindi, serif",
              }}
            >
              शुभस्य शीघ्रम्।
            </p>
            <p style={{ margin: 0, color: "#334155", fontSize: 12, lineHeight: 1.45 }}>
              What is auspicious should begin without delay. Take your first guided step today.
            </p>
          </div>
        </div>

        <a
          href={buildPlanFormHref("marriage-blueprint")}
          style={{
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            minHeight: 42,
            padding: "10px 14px",
            borderRadius: 12,
            background: "linear-gradient(90deg, #1d4ed8 0%, #0ea5e9 100%)",
            color: "#ffffff",
            fontWeight: 800,
            fontSize: 14,
            textDecoration: "none",
            boxShadow: "0 10px 20px rgba(14, 116, 144, 0.25)",
          }}
        >
          Book My Reading ($51)
        </a>

        <p style={{ margin: "10px 0 0", color: "#0f172a", fontSize: 12, lineHeight: 1.5 }}>
          Secure payment via trusted gateways. If the reading doesn&apos;t resonate, I&apos;ll redo it with a different focus at no charge.
        </p>
        <p style={{ margin: "7px 0 0", color: "#334155", fontSize: 12, lineHeight: 1.55 }}>
          If your submitted question is unclear, I help you refine it before final interpretation so you get practical guidance, not a generic response.
        </p>
      </section>

      <section
        style={{
          margin: "10px 0 20px",
          padding: "12px",
          borderRadius: 16,
          background:
            "linear-gradient(180deg, rgba(255, 255, 255, 0.98) 0%, rgba(240, 249, 255, 0.98) 100%), repeating-linear-gradient(0deg, rgba(148, 163, 184, 0.07) 0, rgba(148, 163, 184, 0.07) 1px, transparent 1px, transparent 10px)",
          border: `1px solid ${HOME_THEME.border}`,
          boxShadow: HOME_THEME.shadow,
          overflow: "visible",
        }}
      >
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
            gap: 14,
            gridAutoRows: "1fr",
            alignItems: "stretch",
          }}
        >
          <article
            style={{
              background: "#fdf4ff",
              border: "2px solid #f0abfc",
              borderRadius: 14,
              padding: 12,
              boxShadow: "0 8px 20px rgba(15, 23, 42, 0.08)",
              display: "flex",
              flexDirection: "column",
              height: "100%",
            }}
          >
            <div
              style={{
                display: "inline-block",
                marginBottom: 8,
                background: "#a21caf",
                color: "#fff",
                fontWeight: 800,
                fontSize: 12,
                padding: "4px 8px",
                borderRadius: 999,
              }}
            >
              START HERE
            </div>
            <h3 style={{ margin: "0 0 8px", color: "#111827", fontSize: 17, lineHeight: 1.35 }}>
              One clear form for every marriage question
            </h3>
            <p style={{ margin: "0 0 8px", color: HOME_THEME.textBody, fontSize: 13, lineHeight: 1.55 }}>
              Share your birth details once, ask your main question clearly, and continue through the same 3-step process.
            </p>
            <p style={{ margin: "0 0 12px", color: "#6b21a8", fontWeight: 700, fontSize: 13, lineHeight: 1.5 }}>
              Marriage timing, compatibility, ex-return doubts, soulmate confusion, and next-step clarity now all start from one form only.
            </p>
            <a
              href={buildPlanFormHref("marriage-blueprint")}
              style={{
                display: "inline-block",
                marginTop: "auto",
                textDecoration: "none",
                background: "#7e22ce",
                color: "#fff",
                fontWeight: 800,
                fontSize: 14,
                padding: "10px 14px",
                borderRadius: 10,
                alignSelf: "flex-start",
              }}
            >
              Go to the form
            </a>
          </article>

          <article
            style={{
              background: "linear-gradient(180deg, #ecfeff 0%, #f8fafc 100%)",
              border: "1px solid #99f6e4",
              borderRadius: 14,
              padding: 12,
              boxShadow: "0 8px 20px rgba(15, 23, 42, 0.08)",
              overflow: "hidden",
              display: "flex",
              flexDirection: "column",
              height: "100%",
            }}
          >
            <div
              style={{
                display: "inline-block",
                marginBottom: 8,
                background: "#0f766e",
                color: "#fff",
                fontWeight: 800,
                fontSize: 12,
                letterSpacing: 0.4,
                padding: "4px 8px",
                borderRadius: 999,
              }}
            >
              CHOOSE PACKAGE
            </div>

            <div
              style={{
                position: "relative",
                borderRadius: 10,
                overflow: "hidden",
                marginBottom: 10,
                border: "1px solid #99f6e4",
              }}
            >
              <img
                src="/images/womanreading.jpg"
                alt="Woman reading offer card"
                loading="lazy"
                style={{
                  width: "100%",
                  height: 150,
                  objectFit: "cover",
                  objectPosition: "center",
                  display: "block",
                }}
              />
              <div
                style={{
                  position: "absolute",
                  inset: 0,
                  background: "linear-gradient(180deg, rgba(15,23,42,0.06) 0%, rgba(15,23,42,0.46) 100%)",
                }}
              />
            </div>

            <div style={{ minHeight: 145, display: "flex", flexDirection: "column", gap: 6 }}>
              <h3 style={{ margin: 0, color: HOME_THEME.textStrong, fontSize: 17, lineHeight: 1.35 }}>
                {firstReadingHeadline}
              </h3>
              <p style={{ margin: 0, color: HOME_THEME.textBody, fontSize: 12, lineHeight: 1.45 }}>
                Start instantly with one short intake form.
              </p>
            </div>

            <a
              href={buildPlanFormHref("quick-clarity")}
              className="at-cta-btn at-cta-primary"
              style={{
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                textDecoration: "none",
                background: "#0f766e",
                color: "#fff",
                fontWeight: 800,
                fontSize: 13,
                padding: "10px 10px",
                borderRadius: 10,
                marginTop: "auto",
              }}
            >
              Start first reading
            </a>
          </article>

          {offers.map((offer) => {
            const theme = offerThemeBySource[offer.source] || {
              accent: "#1d4ed8",
              panel: "#fff",
              badge: "#1d4ed8",
              button: "#1d4ed8",
              border: "#cbd5e1",
            };
            return (
            <article
              key={offer.title}
              style={{
                background: `linear-gradient(180deg, ${theme.panel} 0%, #ffffff 100%)`,
                border: `1px solid ${theme.border}`,
                borderRadius: 14,
                padding: 12,
                boxShadow: "0 8px 20px rgba(15, 23, 42, 0.08)",
                overflow: "hidden",
                display: "flex",
                flexDirection: "column",
                height: "100%",
              }}
            >
              <div
                style={{
                  display: "inline-block",
                  marginBottom: 8,
                  background: theme.badge,
                  color: "#fff",
                  fontWeight: 800,
                  fontSize: 12,
                  letterSpacing: 0.4,
                  padding: "4px 8px",
                  borderRadius: 999,
                }}
              >
                CHOOSE PACKAGE
              </div>
              <div
                style={{
                  position: "relative",
                  borderRadius: 10,
                  overflow: "hidden",
                  marginBottom: 10,
                  border: `1px solid ${theme.border}`,
                }}
              >
                <img
                  src={offer.image}
                  alt={offer.imageAlt}
                  loading="lazy"
                  style={{
                    width: "100%",
                    height: 150,
                    objectFit: offer.imageFit || "cover",
                    objectPosition: offer.imagePosition || "center",
                    background: "#fff",
                    display: "block",
                  }}
                />
                <div
                  style={{
                    position: "absolute",
                    inset: 0,
                    background: "linear-gradient(180deg, rgba(15,23,42,0.04) 0%, rgba(15,23,42,0.48) 100%)",
                  }}
                />
              </div>
              <div style={{ minHeight: 165 }}>
                <h3 style={{ margin: "0 0 4px", color: HOME_THEME.textStrong, fontSize: 17, lineHeight: 1.35, minHeight: 46 }}>
                  {offer.title}
                </h3>
                <p style={{ margin: "0 0 6px", color: theme.accent, fontWeight: 800, fontSize: 15, minHeight: 22 }}>{offer.price}</p>
                <p style={{ margin: "0 0 6px", color: "#0f766e", fontSize: 12, fontWeight: 800, minHeight: 18 }}>
                  Best for: {offer.bestFor}
                </p>
              </div>
              <a
                href={buildPlanFormHref(planIdByOfferSource[offer.source] || "marriage-blueprint")}
                className="at-cta-btn at-cta-offer"
                style={{
                  display: "inline-block",
                  textDecoration: "none",
                  background: theme.button,
                  color: "#fff",
                  fontWeight: 800,
                  fontSize: 13,
                  padding: "9px 12px",
                  borderRadius: 10,
                  alignSelf: "flex-start",
                }}
              >
                Choose This Package
              </a>
            </article>
          )})}

          <article
            style={{
              backgroundColor: "#ffffff",
              border: "1px solid #ddd6fe",
              borderRadius: 14,
              padding: 8,
              boxShadow: "0 8px 20px rgba(15, 23, 42, 0.08)",
              display: "flex",
              flexDirection: "column",
              height: "100%",
            }}
          >
            <div
              style={{
                display: "inline-block",
                marginBottom: 4,
                background: "#6d28d9",
                color: "#fff",
                fontWeight: 800,
                fontSize: 11,
                padding: "3px 7px",
                borderRadius: 999,
              }}
            >
              ONE FORM ONLY
            </div>
            <h3 style={{ margin: "0 0 4px", color: "#111827", fontSize: 14, lineHeight: 1.2 }}>Need help choosing?</h3>
            <p style={{ margin: "0 0 4px", color: HOME_THEME.textBody, fontSize: 11, lineHeight: 1.25 }}>
              Use the same form, share your goal, and we will finalize the right package after submission.
            </p>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 6, color: "#4c1d95", fontSize: 10, fontWeight: 700, lineHeight: 1.2 }}>
              <span>Love and marriage clarity</span>
              <span>Timeline and compatibility</span>
              <span>One clean intake</span>
            </div>
            <p style={{ margin: "auto 0 0", color: "#475569", fontSize: 10, lineHeight: 1.2 }}>
              Pick any package above and continue with one form.
            </p>
          </article>
        </div>

        <div
          style={{
            marginTop: 16,
            padding: "12px 14px",
            borderRadius: 12,
            border: "1px solid #f59e0b",
            background: "linear-gradient(135deg, #fffbeb 0%, #fff7ed 100%)",
            boxShadow: "0 8px 18px rgba(245, 158, 11, 0.12)",
          }}
        >
          <p style={{ margin: 0, color: "#92400e", fontSize: 14, fontWeight: 800, lineHeight: 1.6 }}>
            Prefer external platforms? Fiverr links and testimonials are available below in the footer. Use the single form above for fastest start.
          </p>
        </div>

        <div
          style={{
            marginTop: 12,
            borderRadius: 12,
            padding: "10px 12px",
            background: "#fff1f2",
            border: "1px solid #fecdd3",
            color: "#881337",
            fontSize: 13,
          }}
        >
          <strong>Quality promise:</strong> if your submitted question is unclear, we help you refine it before final interpretation so you receive practical guidance, not a generic response.
        </div>

        <div
          style={{
            marginTop: 12,
            borderRadius: 12,
            padding: "10px 12px",
            background: "#f8fafc",
            border: "1px solid #cbd5e1",
          }}
        >
          <p style={{ margin: "0 0 8px", color: HOME_THEME.textStrong, fontWeight: 800, fontSize: 14 }}>How it works</p>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 8 }}>
            {howItWorks.map((step, index) => (
              <p key={step} style={{ margin: 0, color: HOME_THEME.textBody, fontSize: 13, lineHeight: 1.45 }}>
                <strong>{index + 1}.</strong> {step}
              </p>
            ))}
          </div>
        </div>

        <div
          style={{
            marginTop: 12,
            paddingTop: 12,
            borderTop: "1px dashed #cbd5e1",
            display: "flex",
            flexWrap: "wrap",
            gap: 10,
            alignItems: "center",
            justifyContent: "space-between",
            color: HOME_THEME.textBody,
            fontSize: 13,
          }}
        >
          <strong>Limited daily capacity: 5 paid consultations.</strong>
          <span>Many clients return for clear guidance and timely responses.</span>
        </div>

        <div
          style={{
            marginTop: 12,
            background: "#f8fafc",
            border: "1px solid #cbd5e1",
            borderRadius: 12,
            padding: "10px 12px",
            display: "flex",
            flexWrap: "wrap",
            gap: 10,
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <p style={{ margin: 0, color: HOME_THEME.textBody, fontSize: 14 }}>
            Not ready to book yet? Send "START" on WhatsApp to claim <strong>{currency === "USD" || !discountAmount ? `${discountUsd} off` : `${discountUsd} off (~${discountAmount})`}</strong> on your first paid consultation.
          </p>
          <a
            href={buildWaLink(
              `START - I want ${currency === "USD" || !discountAmount ? `${discountUsd} off` : `${discountUsd} off (~${discountAmount})`} on my first paid consultation. Please guide me. Source: home_offer_discount_start`
            )}
            target="_blank"
            rel="noopener noreferrer"
            className="at-cta-btn at-cta-whatsapp"
            style={{
              display: "inline-block",
              textDecoration: "none",
              background: "#0f766e",
              color: "#fff",
              fontWeight: 700,
              fontSize: 14,
              padding: "9px 12px",
              borderRadius: 10,
              whiteSpace: "nowrap",
            }}
          >
            Get first-time offer details
          </a>
        </div>
      </section>

      <section
        id="nine-planets-section"
        style={{
          margin: "0 0 18px",
          borderRadius: 14,
          overflow: "hidden",
          border: "1px solid #dbe4f0",
          boxShadow: HOME_THEME.shadow,
          background: "linear-gradient(180deg, #ffffff 0%, #f7fbff 100%)",
        }}
      >
        <div style={{ padding: "12px 14px", borderBottom: "1px solid #e2e8f0", background: "linear-gradient(90deg, #e0f2fe 0%, #ecfeff 100%)" }}>
          <h2 style={{ margin: "0 0 6px", color: HOME_THEME.textStrong, fontSize: 22 }}>Key Jyotisha Topics</h2>
          <p style={{ margin: 0, color: HOME_THEME.textBody, fontSize: 14, lineHeight: 1.6 }}>
            Explore high-intent Jyotisha themes and top keywords people search before booking.
          </p>
        </div>

        <div style={{ padding: "12px 14px", display: "grid", gap: 12 }}>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            {keyJyotishaQuickLinks.map((item) => (
              <a
                key={item.label}
                href={item.href}
                className="at-chip-link"
                style={{
                  textDecoration: "none",
                  border: "1px solid #bae6fd",
                  borderRadius: 8,
                  padding: "6px 10px",
                  color: "#0c4a6e",
                  fontWeight: 800,
                  fontSize: 15,
                  background: "#f0f9ff",
                }}
              >
                {item.label}
              </a>
            ))}
          </div>

          <div style={{ border: "1px solid #e2e8f0", borderRadius: 10, overflow: "hidden" }}>
            {keyJyotishaTopics.map((topic) => (
              <HomeRow
                key={topic.title}
                imgSrc={topic.imageUrl}
                imgAlt={topic.imageAlt}
                leftColWidth={170}
                minHeight={165}
                imgStyle={{ height: 120, maxHeight: 120, objectFit: "cover", borderRadius: 8 }}
                leftContent={
                  <span style={{ fontSize: 11, color: "#475569", fontWeight: 700 }}>Jyotisha Topic</span>
                }
              >
                <p style={{ margin: "0 0 4px", color: "#0f172a", fontWeight: 800, fontSize: 18 }}>{topic.title}</p>
                <p style={{ margin: "0 0 8px", color: HOME_THEME.textBody, fontSize: 13, lineHeight: 1.55 }}>{topic.description}</p>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                  {topic.keywords.map((item) => (
                    <a
                      key={item.href + item.label}
                      href={item.href}
                      className="at-chip-link at-chip-link-soft"
                      style={{
                        textDecoration: "none",
                        border: "1px solid #cbd5e1",
                        borderRadius: 999,
                        padding: "5px 9px",
                        color: "#1e3a8a",
                        fontWeight: 700,
                        fontSize: 12,
                        background: "#f8fafc",
                      }}
                    >
                      {item.label}
                    </a>
                  ))}
                </div>
              </HomeRow>
            ))}
          </div>
        </div>
      </section>

      <section
        style={{
          margin: "0 0 24px",
          borderRadius: 16,
          border: "1px solid #dbe4f0",
          boxShadow: HOME_THEME.shadow,
          background: "linear-gradient(180deg, #ffffff 0%, #f7fbff 100%)",
          overflow: "hidden",
        }}
      >
        <HomeRow
          imgSrc="/images/reading.jpg"
          imgAlt="Online astrology consultation"
          leftColWidth={280}
          imgStyle={{ height: 250, maxHeight: 250, objectFit: "cover", borderRadius: 10 }}
        >
          <h2 style={{ margin: "0 0 8px", fontSize: 20, lineHeight: 1.3 }}>
            <a
              href="https://astro.aheadterra.com/online-astrology-consultation"
              style={{ color: "#1e40af", fontWeight: 800, textDecoration: "underline", textUnderlineOffset: 3 }}
            >
              Online Astrology Consultation
            </a>
          </h2>
          <h2 style={{ margin: "0 0 8px", color: HOME_THEME.textStrong, fontSize: 24, lineHeight: 1.3 }}>
            Online Astrology Consultation for Love, Relationship, Career, Finance, and Business Planning
          </h2>
          <p style={{ margin: "0 0 10px", color: HOME_THEME.textBody, lineHeight: 1.7 }}>
            AheadTerra helps you choose the right astrology method for your exact need: Tarot for quick clarity, KP Horary + Numerology for decision-heavy situations, and Vedic deep analysis for long-term planning.
            If your requirement is specific, submit a custom request such as a 12-month business forecast, promotion timing analysis, marriage and relationship guidance, or relationship decision support.
          </p>
          <p style={{ margin: "0 0 10px", color: HOME_THEME.textBody, lineHeight: 1.7 }}>
            If you are specifically looking for relationship timelines, start with
            {" "}
            <a href="https://astro.aheadterra.com/marriage-prediction-by-date-of-birth" style={{ color: "#1e40af", fontWeight: 700 }}>
              marriage prediction by date of birth
            </a>
            {" "}
            for focused guidance.
          </p>
          <p style={{ margin: "0 0 10px", color: HOME_THEME.textBody, lineHeight: 1.7 }}>
            Our online consultation flow is straightforward: choose a package, submit birth details and your question, and complete secure checkout. International users can view USD pricing with local-currency estimates. Start here for
            {" "}
            <a href="https://astro.aheadterra.com/online-astrology-consultation" style={{ color: "#1e40af", fontWeight: 700 }}>
              online astrology consultation
            </a>
            .
          </p>
          <p style={{ margin: 0, color: "#1e40af", fontWeight: 700 }}>
            Common consultation topics include marriage and relationship timing, career planning, financial decisions, business outlook, and personalized life-path guidance.
          </p>
          <p style={{ margin: "10px 0 0", color: HOME_THEME.textBody, lineHeight: 1.6 }}>
            Quick link:{" "}
            <a
              href="https://astro.aheadterra.com/online-astrology-consultation"
              style={{ color: "#1e40af", fontWeight: 800, textDecoration: "underline", textUnderlineOffset: 2 }}
            >
              Online Astrology Consultation
            </a>
          </p>
        </HomeRow>
      </section>

      <section
        style={{
          margin: "0 0 18px",
          borderRadius: 14,
          border: "1px solid #dbe4f0",
          boxShadow: HOME_THEME.shadow,
          background: "linear-gradient(180deg, #ffffff 0%, #f7fbff 100%)",
          overflow: "hidden",
        }}
      >
        <div style={{ padding: "12px 14px", borderBottom: "1px solid #e2e8f0", background: "linear-gradient(90deg, #e0f2fe 0%, #ecfeff 100%)" }}>
          <h2 style={{ margin: "0 0 6px", color: HOME_THEME.textStrong, fontSize: 22 }}>Jyotisha Topics</h2>
          <p style={{ margin: 0, color: HOME_THEME.textBody, fontSize: 14, lineHeight: 1.6 }}>
            Core Jyotishavidya topic map in HomeRow format with direct links to relevant AheadTerra pages. Use this as a quick directory; detailed 9 Graha content is on the dedicated main page.
          </p>
        </div>

        <HomeRow
          id="jyotisha-topics-row"
          imgSrc="/images/jyotisha-topics.jpg"
          imgAlt="Jyotisha study topics"
          leftColWidth={240}
          minHeight={230}
          imgStyle={{ height: 190, maxHeight: 190, objectFit: "cover", borderRadius: 8 }}
          shareTargets={jyotishaTopicRows.map((topic, index) => ({
            key: `jyotisha-topic-${index + 1}`,
            label: topic.title,
            image: topic.imageUrl,
            title: topic.title,
            description: topic.subtitle,
          }))}
          leftContent={<span style={{ fontSize: 11, color: "#475569", fontWeight: 700 }}>Jyotisha Topic</span>}
        >
          <p style={{ margin: "0 0 8px", color: "#0f172a", fontWeight: 800, fontSize: 18 }}>Jyotisha Topics</p>
          <p style={{ margin: "0 0 10px", color: HOME_THEME.textBody, fontSize: 13, lineHeight: 1.6 }}>
            Structured learning map for core Jyotishavidya topics with direct links.
          </p>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))", gap: 8 }}>
            {jyotishaTopicRows.map((topic) => (
              <div key={topic.title} style={{ border: "1px solid #dbe4f0", borderRadius: 10, padding: "8px 9px", background: "#f8fbff" }}>
                <p style={{ margin: "0 0 4px", color: "#475569", fontSize: 11, fontWeight: 700 }}>Jyotisha Topic</p>
                <p style={{ margin: "0 0 4px", color: "#0f172a", fontWeight: 800, fontSize: 14 }}>{topic.title}</p>
                <p style={{ margin: "0 0 8px", color: HOME_THEME.textBody, fontSize: 12, lineHeight: 1.5 }}>{topic.subtitle}</p>
                <a
                  href={topic.href}
                  style={{
                    display: "inline-block",
                    textDecoration: "none",
                    border: "1px solid #cbd5e1",
                    borderRadius: 999,
                    padding: "5px 9px",
                    color: "#1e3a8a",
                    fontWeight: 700,
                    fontSize: 11,
                    background: "#ffffff",
                  }}
                >
                  {topic.linkLabel}
                </a>
              </div>
            ))}
          </div>
        </HomeRow>
      </section>

      <section
        style={{
          margin: "0 0 18px",
          borderRadius: 14,
          border: "1px solid #dbe4f0",
          boxShadow: HOME_THEME.shadow,
          background: "linear-gradient(180deg, #ffffff 0%, #f7fbff 100%)",
          overflow: "hidden",
        }}
      >
        <div style={{ padding: "12px 14px", borderBottom: "1px solid #e2e8f0", background: "linear-gradient(90deg, #e0f2fe 0%, #ecfeff 100%)" }}>
          <h2 style={{ margin: "0 0 8px", color: HOME_THEME.textStrong, fontSize: 20 }}>Popular Search Topics</h2>
          <p style={{ margin: 0, color: HOME_THEME.textBody, fontSize: 14, lineHeight: 1.6 }}>
            Explore high-intent pages people commonly review before booking a consultation.
          </p>
        </div>

        <HomeRow leftColWidth={200} minHeight={160} leftContent={<strong style={{ color: "#0f172a" }}>Popular Search Topics</strong>}>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: 8 }}>
            {popularSearchLinks.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="at-chip-link at-chip-link-wide"
                style={{
                  textDecoration: "none",
                  border: "1px solid #cbd5e1",
                  borderRadius: 10,
                  padding: "8px 10px",
                  color: "#1e3a8a",
                  fontWeight: 700,
                  fontSize: 13,
                  background: "#f8fafc",
                }}
              >
                {item.label}
              </a>
            ))}
          </div>
        </HomeRow>
      </section>

      <section
        style={{
          margin: "0 0 20px",
          borderRadius: 14,
          border: "1px solid #dbe4f0",
          boxShadow: HOME_THEME.shadow,
          background: "linear-gradient(180deg, #ffffff 0%, #f7fbff 100%)",
          overflow: "hidden",
        }}
      >
        <div style={{ padding: "12px 14px", borderBottom: "1px solid #e2e8f0", background: "linear-gradient(90deg, #e0f2fe 0%, #ecfeff 100%)" }}>
          <h2 style={{ margin: "0 0 8px", color: HOME_THEME.textStrong, fontSize: 20 }}>Frequently Asked Questions Before Booking</h2>
        </div>

        {visibleFaq.map((item, idx) => (
          <HomeRow
            key={item.q}
            leftColWidth={200}
            minHeight={140}
            leftContent={<strong style={{ color: "#0f172a", fontSize: 14 }}>{`FAQ ${idx + 1}`}</strong>}
          >
            <p style={{ margin: "0 0 4px", color: "#0f172a", fontWeight: 800, fontSize: 14 }}>{item.q}</p>
            <p style={{ margin: 0, color: HOME_THEME.textBody, fontSize: 13, lineHeight: 1.55 }}>{item.a}</p>
          </HomeRow>
        ))}
      </section>

      <BuildWithUsSection
        whatsappBaseUrl={whatsappBaseUrl}
        contactEmail="himanshu@aheadterra.com"
        contactPhone="+91 9336254564"
      />

      <section
        style={{
          margin: "14px 0 8px",
          padding: "12px",
          borderRadius: 12,
          border: "1px solid #dbeafe",
          background: "linear-gradient(180deg, #ffffff 0%, #f8fbff 100%)",
        }}
      >
        <p
          style={{
            margin: "0 0 6px",
            color: "#1d4ed8",
            fontWeight: 800,
            fontSize: 12,
            letterSpacing: 0.3,
          }}
        >
          SECTION 8: Footer Navigation (Focused)
        </p>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))",
            gap: 8,
          }}
        >
          <a
            href="/marriage-prediction-by-date-of-birth"
            className="at-chip-link"
            style={{ textDecoration: "none", border: "1px solid #cbd5e1", borderRadius: 10, padding: "8px 10px", color: "#1e3a8a", fontWeight: 700, fontSize: 13, background: "#ffffff" }}
          >
            Marriage Prediction
          </a>
          <a
            href="/online-astrology-consultation#career-readings"
            className="at-chip-link"
            style={{ textDecoration: "none", border: "1px solid #cbd5e1", borderRadius: 10, padding: "8px 10px", color: "#1e3a8a", fontWeight: 700, fontSize: 13, background: "#ffffff" }}
          >
            Career Readings
          </a>
          <a
            href="/astrobhai"
            className="at-chip-link"
            style={{ textDecoration: "none", border: "1px solid #cbd5e1", borderRadius: 10, padding: "8px 10px", color: "#1e3a8a", fontWeight: 700, fontSize: 13, background: "#ffffff" }}
          >
            About Himanshu
          </a>
          <a
            href="#footer-contact"
            className="at-chip-link"
            style={{ textDecoration: "none", border: "1px solid #cbd5e1", borderRadius: 10, padding: "8px 10px", color: "#1e3a8a", fontWeight: 700, fontSize: 13, background: "#ffffff" }}
          >
            Contact
          </a>
        </div>

        <div
          id="footer-contact"
          style={{
            marginTop: 10,
            padding: "10px 11px",
            borderRadius: 10,
            border: "1px solid #bfdbfe",
            background: "#eff6ff",
          }}
        >
          <p style={{ margin: "0 0 5px", color: "#0f172a", fontSize: 13, fontWeight: 800 }}>
            Quick Contact
          </p>
          <p style={{ margin: "0 0 8px", color: "#334155", fontSize: 12, lineHeight: 1.5 }}>
            Need help before booking? Use WhatsApp for the fastest reply or email your question.
          </p>

          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            <a
              href={stickyWhatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              style={{ textDecoration: "none", border: "1px solid #16a34a", borderRadius: 8, padding: "7px 10px", background: "#16a34a", color: "#fff", fontWeight: 700, fontSize: 12 }}
            >
              WhatsApp: +91 9336254564
            </a>
            <a
              href="mailto:himanshu@aheadterra.com"
              style={{ textDecoration: "none", border: "1px solid #1d4ed8", borderRadius: 8, padding: "7px 10px", background: "#fff", color: "#1d4ed8", fontWeight: 700, fontSize: 12 }}
            >
              Email: himanshu@aheadterra.com
            </a>
          </div>
        </div>
      </section>

      <section
        style={{
          margin: "0 0 18px",
          padding: "16px",
          borderRadius: 18,
          border: "1px solid #dbe4f0",
          boxShadow: HOME_THEME.shadow,
          background: "linear-gradient(135deg, #fff7ed 0%, #fff 45%, #ecfeff 100%)",
          overflow: "hidden",
        }}
      >
        <div style={{ display: "flex", flexWrap: "wrap", gap: 16, alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ maxWidth: 720 }}>
            <p style={{ margin: "0 0 6px", color: "#b45309", fontWeight: 800, fontSize: 12, letterSpacing: 0.3 }}>
              NEW: Print Store Launch
            </p>
            <h2 style={{ margin: "0 0 8px", color: HOME_THEME.textStrong, fontSize: 24, lineHeight: 1.2 }}>
              Browse Ganesha, rose, zodiac, and custom photo prints with frame and no-frame options.
            </h2>
            <p style={{ margin: 0, color: HOME_THEME.textBody, fontSize: 14, lineHeight: 1.65 }}>
              Choose A5, A4, A3, 24 x 12, 24 x 24, 24 x 36, or 24 x 48 sizes with frame / no-frame options. Preview
              is watermarked and paid file is full-size without watermark.
            </p>
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
            <a
              href="/print"
              style={{
                textDecoration: "none",
                background: "linear-gradient(135deg, #0f766e 0%, #7c3aed 100%)",
                color: "#fff",
                fontWeight: 800,
                borderRadius: 12,
                padding: "12px 16px",
                boxShadow: "0 10px 20px rgba(15, 118, 110, 0.18)",
              }}
            >
              Open Print Store
            </a>
            <a
              href="https://wa.me/919336254564?text=Hi%20I%20want%20to%20order%20a%20print.%20Please%20show%20me%20the%20catalog."
              target="_blank"
              rel="noopener noreferrer"
              style={{
                textDecoration: "none",
                background: "#fff",
                color: "#0f172a",
                fontWeight: 800,
                borderRadius: 12,
                padding: "12px 16px",
                border: "1px solid #cbd5e1",
              }}
            >
              WhatsApp Catalog
            </a>
          </div>
        </div>
      </section>

      <p
        style={{
          marginTop: 18,
          padding: "12px 14px",
          borderRadius: 12,
          border: "1px solid #f59e0b",
          background: "linear-gradient(135deg, #fffbeb 0%, #fff7ed 100%)",
          color: "#92400e",
          fontSize: 14,
          fontWeight: 800,
          lineHeight: 1.5,
          boxShadow: "0 8px 18px rgba(245, 158, 11, 0.14)",
        }}
      >
        GSTIN: 09AIIPT4568L2ZC • Contact: himanshu@aheadterra.com
      </p>

      <FloatingQuickActions whatsappHref={stickyWhatsappHref} />
      </div>
    </main>
  );
}
