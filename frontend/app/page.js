import ServiceDomainMenu from "./components/ServiceDomainMenu";
import ConsultationIntakeAndPay from "./components/ConsultationIntakeAndPay";
import UniversalShareBar from "./components/UniversalShareBar";
import MostAskedQuestionsCard from "./components/MostAskedQuestionsCard";
import SuggestYourPackageCard from "./components/SuggestYourPackageCard";
import { shareItems } from "./share/data";
import { headers } from "next/headers";

const HOME_SHARE_KEYS = ["bestsellers", "himanshu", "ganesha"];

const homeShareItems = HOME_SHARE_KEYS.reduce((acc, key) => {
  if (shareItems?.[key]) acc[key] = shareItems[key];
  return acc;
}, {});

const homeShareChoices = Object.keys(homeShareItems);

const HOME_THEME = {
  pageBg: "linear-gradient(180deg, #f7f9fc 0%, #eef3fb 100%)",
  surface: "#ffffff",
  textStrong: "#0f172a",
  textBody: "#334155",
  textMuted: "#64748b",
  border: "#dbe4f0",
  shadow: "0 14px 36px rgba(15, 23, 42, 0.08)",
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

export const metadata = {
  metadataBase: new URL("https://aheadterra.com"),
  title: "Best Online Astrology Consultation for Love, Career, Marriage & Money | AheadTerra",
  description:
    "Get clear online astrology consultation with Tarot, KP Horary, Numerology, and Vedic Astrology. Book fixed packages or request a custom 3, 6, or 12 month forecast for relationships, career, money, marriage, and life decisions.",
  alternates: {
    canonical: "/",
  },
  category: "Astrology Consultation Services",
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
    "online astrology consultation",
    "astrology consultation online India",
    "best astrologer online",
    "astrology prediction service",
    "custom astrology package",
    "business forecast astrology",
    "12 month business forecast astrology",
    "marriage prediction consultation",
    "career prediction consultation",
    "love relationship prediction",
    "foreign settlement astrology",
    "finance and money astrology",
    "astrology reading packages",
    "tarot reading online",
    "kp horary reading",
    "numerology consultation",
    "vedic astrology consultation",
    "choose astrology method",
    "3 card astrology reading",
    "5 card astrology reading",
    "9 card astrology reading",
    "KP horary astrology",
    "Vimshottari dasha reading",
    "Yogini dasha reading",
    "Jaimini karaka reading",
    "D1 D9 D10 chart reading",
    "career and finance astrology",
    "love and relationship astrology",
    "marriage timing astrology",
    "career card reading",
    "finance card reading",
    "love relationship card reading",
    "success life path reading",
    "travel foreign settlement reading",
    "overall life reading",
    "online astrology consultation",
  ],
  openGraph: {
    title: "Best Online Astrology Consultation for Love, Career, Marriage & Money | AheadTerra",
    description: "Book Tarot, KP Horary + Numerology, and Vedic Astrology readings. Get custom forecasts and practical guidance for relationships, business, finance, and long-term life planning.",
    url: "https://aheadterra.com",
    siteName: "AheadTerra",
    type: "website",
    locale: "en_US",
    images: [
      {
        url: "/images/Suntarot.jpg",
        width: 1200,
        height: 630,
        alt: "AheadTerra service gateway",
      },
    ]
  },
  twitter: {
    card: "summary_large_image",
    title: "AheadTerra: Best Online Astrology Consultation & Custom Forecasts",
    description: "Get online astrology guidance for love, marriage, career, money, and business with Tarot, KP Horary, Numerology, and Vedic Astrology.",
    images: ["/images/Suntarot.jpg"],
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
  const defaultWhatsappBaseUrl = "https://wa.me/919336254564";
  const envWhatsappBaseUrl = process.env.NEXT_PUBLIC_WHATSAPP_URL || "";
  const whatsappBaseUrl = envWhatsappBaseUrl.includes("9336254564")
    ? envWhatsappBaseUrl
    : defaultWhatsappBaseUrl;
  const buildWaLink = (text) => `${whatsappBaseUrl}?text=${encodeURIComponent(text)}`;

  const offerCatalog = [
    {
    title: "Tarot-Focused Clarity Reading",
      priceUsd: 21,
    bestFor: "Love, emotional clarity, quick yes/no",
      detail: `3 cards\nTarot focus on your top concern\nD1/D9/D10 + key transits\nVimshottari + 3-number numerology\n3 Jaimini karakas\n3-page report + 1 revision`,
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
      image: "/images/astro/candle-chart.jpg",
    imageAlt: "Candle-lit natal chart and divination setup",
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

  const packageCardMinHeight = 560;

  const discountUsd = formatUsdBase(5);
  const hasDiscountLocalRate = Number.isFinite(usdToCurrencyRates[currency]) && usdToCurrencyRates[currency] > 0;
  const discountAmount = hasDiscountLocalRate ? formatFromUsd(5, currency, usdToCurrencyRates) : null;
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
      url: `https://aheadterra.com/?offer=${encodeURIComponent(offer.source)}#consultation-intake`,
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
    email: "himanshu@aheadterra.com",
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
        item: "https://aheadterra.com/#consultation-intake",
      },
    ],
  };

  const howItWorks = [
    "Choose a package or ask for custom match",
    "Share birth details + exact question",
    "Get practical guidance with clear next steps",
  ];

  const popularSearchLinks = [
    { href: "/tarot", label: "Online tarot reading for love and relationship" },
    { href: "/services", label: "Best online astrology consultation packages" },
    { href: "/case-study/margaret-thatcher-marriage-timing-vedic-astrology", label: "Marriage timing case study with Vedic astrology" },
    { href: "/case-study/florence-nightingale-sixth-house-case-study-vedic-astrology", label: "Career and service house astrology case study" },
    { href: "/travel-home", label: "Travel and foreign settlement guidance" },
    { href: "/astro-home", label: "Astrology home for life, career, and money guidance" },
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
        maxWidth: 1560,
        width: "100%",
        margin: "4px auto 20px",
         padding: "0 12px 110px",
        background: HOME_THEME.pageBg,
        borderRadius: 18,
        fontFamily: "Merriweather, Georgia, Cambria, Times New Roman, serif",
      }}
    >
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
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
      <h1 style={{ margin: "0 0 2px", color: HOME_THEME.textStrong, fontSize: 18, lineHeight: 1.15, letterSpacing: 0.02 }}>
        AheadTerra by Terra Enterprises: Start here by choosing a pre-built package, or create your own custom package.
      </h1>

      <section
        style={{
          margin: "6px 0 10px",
          padding: "8px",
          borderRadius: 12,
          background: "linear-gradient(135deg, #eff6ff 0%, #ecfeff 100%)",
          border: "1px solid #bfdbfe",
          boxShadow: "0 10px 24px rgba(15, 23, 42, 0.08)",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 8,
            whiteSpace: "normal",
            overflowX: "visible",
            paddingBottom: 2,
          }}
        >
          <span style={{ color: "#0f172a", fontWeight: 800, fontSize: 14, lineHeight: 1.45, flex: "1 1 100%" }}>
            Book faster with confidence • ✓ Clear recommendation in 1 session • ✓ Secure checkout + WhatsApp follow-up • ✓ Human support (not AI auto-replies)
          </span>
          <a
            href="#consultation-full-name"
            style={{
              display: "inline-flex",
              justifyContent: "center",
              textDecoration: "none",
              background: "#1d4ed8",
              color: "#fff",
              fontWeight: 800,
              fontSize: 12,
              padding: "7px 10px",
              borderRadius: 8,
              flex: "1 1 190px",
            }}
          >
            Start Booking Now
          </a>
          <a
            href={buildWaLink("Hi, I want help choosing the best package today. Source: home_quick_help")}
            target="_blank"
            rel="noopener noreferrer"
            style={{
              display: "inline-flex",
              justifyContent: "center",
              textDecoration: "none",
              background: "#0f766e",
              color: "#fff",
              fontWeight: 800,
              fontSize: 12,
              padding: "7px 10px",
              borderRadius: 8,
              flex: "1 1 210px",
            }}
          >
            WhatsApp for Quick Help
          </a>
        </div>
      </section>

      <section
        style={{
          margin: "10px 0 20px",
          padding: "12px",
          borderRadius: 16,
          background: HOME_THEME.surface,
          border: `1px solid ${HOME_THEME.border}`,
          boxShadow: HOME_THEME.shadow,
        }}
      >
        <div style={{ marginBottom: 10 }}>
          <UniversalShareBar
            shareChoices={homeShareChoices}
            shareImages={homeShareItems}
            shareBaseUrl="https://aheadterra.com/share"
          />
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
            gap: 14,
            gridAutoRows: "1fr",
            alignItems: "stretch",
          }}
        >
          <MostAskedQuestionsCard
            currency={currency}
            usdToCurrencyRates={usdToCurrencyRates}
            cardMinHeight={packageCardMinHeight}
          />

          {offers.map((offer) => {
            const theme = offerThemeBySource[offer.source] || {
              accent: "#1d4ed8",
              panel: "#fff",
              badge: "#1d4ed8",
              button: "#1d4ed8",
              border: "#cbd5e1",
            };
            const detailSummary = offer.detail.split("\n").slice(0, 3).join(" • ");
            return (
            <article
              key={offer.title}
              style={{
                background: theme.panel,
                border: `1px solid ${theme.border}`,
                borderRadius: 14,
                padding: 12,
                boxShadow: "0 12px 30px rgba(15, 23, 42, 0.10)",
                overflow: "hidden",
                display: "flex",
                flexDirection: "column",
                height: "100%",
                minHeight: packageCardMinHeight,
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
              <div style={{ height: 165, overflow: "hidden" }}>
                <h3 style={{ margin: "0 0 4px", color: HOME_THEME.textStrong, fontSize: 17, lineHeight: 1.35, minHeight: 46 }}>
                  {offer.title}
                </h3>
                <p style={{ margin: "0 0 6px", color: theme.accent, fontWeight: 800, fontSize: 15, minHeight: 22 }}>{offer.price}</p>
                <p style={{ margin: "0 0 6px", color: "#0f766e", fontSize: 12, fontWeight: 800, minHeight: 18 }}>
                  Best for: {offer.bestFor}
                </p>
              </div>
              <a
                href={`/?offer=${encodeURIComponent(offer.source)}#consultation-full-name`}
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
              <p
                style={{
                  margin: "10px 0 0",
                  color: HOME_THEME.textBody,
                  fontSize: 11,
                  lineHeight: 1.45,
                }}
              >
                {detailSummary}
              </p>
            </article>
          )})}

          <article
            style={{
              background: "#f0fdfa",
              border: "1px solid #99f6e4",
              borderRadius: 14,
              padding: 12,
              boxShadow: "0 12px 30px rgba(15, 23, 42, 0.10)",
              overflow: "hidden",
              display: "flex",
              flexDirection: "column",
              height: "100%",
              minHeight: packageCardMinHeight,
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
              MAKE YOUR OWN
            </div>
            <div
              style={{
                position: "relative",
                borderRadius: 10,
                overflow: "hidden",
                marginBottom: 10,
                border: "1px solid #67e8f9",
              }}
            >
              <img
                src="/images/Himanshu-Tiwari1.jpg"
                alt="Custom make your own consultation package"
                loading="lazy"
                style={{
                  width: "100%",
                  height: 150,
                  objectFit: "cover",
                  display: "block",
                }}
              />
              <div
                style={{
                  position: "absolute",
                  inset: 0,
                  background: "linear-gradient(180deg, rgba(15,23,42,0.04) 0%, rgba(15,23,42,0.42) 100%)",
                }}
              />
            </div>
            <div style={{ height: 165, overflow: "hidden" }}>
              <h3 style={{ margin: "0 0 4px", color: HOME_THEME.textStrong, fontSize: 17 }}>MAKE YOUR OWN PACKAGE</h3>
              <p style={{ margin: "0 0 8px", color: "#0f766e", fontWeight: 800, fontSize: 13 }}>
                Quick custom setup.
              </p>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: 8,
                }}
              >
                <label style={{ display: "grid", gap: 3 }}>
                  <span style={{ color: HOME_THEME.textBody, fontSize: 11, fontWeight: 700 }}>Budget</span>
                  <select defaultValue="not_sure" style={{ padding: "7px", borderRadius: 8, border: "1px solid #67e8f9", fontSize: 12 }}>
                    <option value="not_sure">Not sure</option>
                    <option value="up_to_50">Up to $50</option>
                    <option value="51_120">$51 to $120</option>
                  </select>
                </label>
                <label style={{ display: "grid", gap: 3 }}>
                  <span style={{ color: HOME_THEME.textBody, fontSize: 11, fontWeight: 700 }}>Focus</span>
                  <select defaultValue="not_sure" style={{ padding: "7px", borderRadius: 8, border: "1px solid #67e8f9", fontSize: 12 }}>
                    <option value="not_sure">Not sure</option>
                    <option value="love">Love</option>
                    <option value="career">Career</option>
                    <option value="money">Money</option>
                  </select>
                </label>
              </div>
            </div>
            <a
              href="#consultation-full-name"
              style={{
                display: "inline-block",
                textDecoration: "none",
                background: "#0f766e",
                color: "#fff",
                fontWeight: 800,
                fontSize: 14,
                padding: "10px 14px",
                borderRadius: 9,
                alignSelf: "flex-start",
              }}
            >
              Choose This Package
            </a>
          </article>

          <SuggestYourPackageCard cardMinHeight={packageCardMinHeight} />
        </div>

        <ConsultationIntakeAndPay offers={offers} />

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
          <strong>Risk-reversal promise:</strong> if your submitted question is unclear, we help you refine it before final interpretation so you get a useful answer, not a generic report.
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
          <strong>Only 5 paid slots each day.</strong>
          <span>Many clients come back for clear guidance and fast replies.</span>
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
            Not ready to book? Send "START" on WhatsApp to get <strong>{currency === "USD" || !discountAmount ? `${discountUsd} off` : `${discountUsd} off (~${discountAmount})`}</strong> your first paid
            consultation.
          </p>
          <a
            href={buildWaLink(
              `START - I want ${currency === "USD" || !discountAmount ? `${discountUsd} off` : `${discountUsd} off (~${discountAmount})`} on my first paid consultation. Please guide me. Source: home_offer_discount_start`
            )}
            target="_blank"
            rel="noopener noreferrer"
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
            Claim {discountUsd} Off (~{discountAmount})
          </a>
        </div>
      </section>

      <section
        style={{
          margin: "0 0 24px",
          padding: "18px",
          borderRadius: 16,
          background: "linear-gradient(135deg, #ffffff 0%, #f5f8ff 100%)",
          border: "1px solid #dbe4f0",
          boxShadow: HOME_THEME.shadow,
        }}
      >
        <h2 style={{ margin: "0 0 8px", color: HOME_THEME.textStrong, fontSize: 24, lineHeight: 1.3 }}>
          Online Astrology Consultation for Love, Marriage, Career, Money and Business Forecast
        </h2>
        <p style={{ margin: "0 0 10px", color: HOME_THEME.textBody, lineHeight: 1.7 }}>
          AheadTerra helps you choose the right astrology method for your exact problem: Tarot for fast clarity, KP Horary + Numerology for decision-heavy issues, and Vedic deep analysis for long-term planning.
          If your need is specific, submit a custom request like a 12-month business forecast, promotion timeline, marriage improvement guidance, or relationship decision support.
        </p>
        <p style={{ margin: "0 0 10px", color: HOME_THEME.textBody, lineHeight: 1.7 }}>
          Our online consultation flow is designed for lead-to-conversion clarity: choose package, fill birth details and question, and complete secure checkout. International users can view USD with local currency estimates.
        </p>
        <p style={{ margin: 0, color: "#1e40af", fontWeight: 700 }}>
          Most searched intents we cover: online astrologer for marriage, career astrology consultation, finance prediction reading, business forecast astrology, and personalized life path guidance.
        </p>
      </section>

      <section
        style={{
          margin: "0 0 18px",
          padding: "14px",
          borderRadius: 14,
          background: "#ffffff",
          border: "1px solid #dbe4f0",
          boxShadow: HOME_THEME.shadow,
        }}
      >
        <h2 style={{ margin: "0 0 8px", color: HOME_THEME.textStrong, fontSize: 20 }}>Popular Search Topics</h2>
        <p style={{ margin: "0 0 10px", color: HOME_THEME.textBody, fontSize: 14, lineHeight: 1.6 }}>
          Explore high-intent pages users search for before booking astrology consultation.
        </p>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: 8 }}>
          {popularSearchLinks.map((item) => (
            <a
              key={item.href}
              href={item.href}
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
      </section>

      <section
        style={{
          margin: "0 0 20px",
          padding: "14px",
          borderRadius: 14,
          background: "#ffffff",
          border: "1px solid #dbe4f0",
          boxShadow: HOME_THEME.shadow,
        }}
      >
        <h2 style={{ margin: "0 0 8px", color: HOME_THEME.textStrong, fontSize: 20 }}>Frequently Asked Before Booking</h2>
        <div style={{ display: "grid", gap: 8 }}>
          {visibleFaq.map((item) => (
            <div key={item.q} style={{ border: "1px solid #e2e8f0", borderRadius: 10, padding: "9px 10px", background: "#f8fafc" }}>
              <p style={{ margin: "0 0 4px", color: "#0f172a", fontWeight: 800, fontSize: 14 }}>{item.q}</p>
              <p style={{ margin: 0, color: HOME_THEME.textBody, fontSize: 13, lineHeight: 1.55 }}>{item.a}</p>
            </div>
          ))}
        </div>
      </section>

      <ServiceDomainMenu />

      <p style={{ marginTop: 18, color: HOME_THEME.textMuted, fontSize: 14 }}>
        GSTIN: 09AIIPT4568L2ZC • Contact: himanshu@aheadterra.com
      </p>

      <div
        style={{
          position: "fixed",
          right: 12,
          bottom: 12,
          width: "min(320px, calc(100% - 24px))",
          zIndex: 40,
          display: "flex",
          flexDirection: "column",
          gap: 6,
          justifyContent: "stretch",
          background: "rgba(15, 23, 42, 0.88)",
          borderRadius: 12,
          padding: "6px",
          boxShadow: "0 10px 20px rgba(15, 23, 42, 0.26)",
        }}
      >
        <a
          href="#consultation-full-name"
          style={{
            display: "block",
            textDecoration: "none",
            background: "#2563eb",
            color: "#fff",
            fontWeight: 800,
            fontSize: 13,
            textAlign: "center",
            padding: "8px 10px",
            borderRadius: 8,
          }}
        >
          Book in 60 Seconds
        </a>
        <a
          href={buildWaLink("Hi, I want to start now and need the best package recommendation. Source: home_sticky_cta")}
          target="_blank"
          rel="noopener noreferrer"
          style={{
            display: "block",
            textDecoration: "none",
            background: "#0f766e",
            color: "#fff",
            fontWeight: 800,
            fontSize: 13,
            textAlign: "center",
            padding: "8px 10px",
            borderRadius: 8,
          }}
        >
          WhatsApp Instant Help
        </a>
      </div>
    </main>
  );
}
