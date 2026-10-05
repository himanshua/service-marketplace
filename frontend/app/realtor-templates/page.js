import RealtorTemplates from "../components/RealtorTemplates";

const SITE_URL = "https://aheadterra.com";
const PAGE_URL = `${SITE_URL}/realtor-templates`;
const POSTER_URL = `${SITE_URL}/images/promo-poster.jpg`;
const pageTitle = "Real Estate Canva Templates for Realtors | 5 Templates for $9";
const pageDescription =
  "Save design time with 5 premium, editable real estate Canva templates for Just Listed, Sold, and Open House posts. Works with free Canva; instant access for $9.";

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: pageTitle,
  description: pageDescription,
  keywords: [
    "real estate Canva templates",
    "Canva templates for realtors",
    "Just Listed social media template",
    "Just Sold real estate template",
    "Open House Canva template",
    "editable realtor marketing templates",
    "real estate social media graphics",
    "free Canva real estate templates",
    "realtor marketing design pack",
  ],
  authors: [{ name: "AheadTerra" }],
  publisher: "AheadTerra",
  alternates: {
    canonical: "/realtor-templates",
  },
  openGraph: {
    title: pageTitle,
    description: pageDescription,
    url: PAGE_URL,
    siteName: "AheadTerra",
    type: "website",
    locale: "en_US",
    images: [
      {
        url: POSTER_URL,
        secureUrl: POSTER_URL,
        type: "image/jpeg",
        alt: "Preview of 5 premium real estate Canva templates",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: pageTitle,
    description: pageDescription,
    images: [POSTER_URL],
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
  },
};

export default function RealtorTemplatesPage() {
  const productJsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: "5 Premium Real Estate Canva Templates",
    description: pageDescription,
    image: POSTER_URL,
    category: "Digital real estate marketing templates",
    brand: {
      "@type": "Brand",
      name: "AheadTerra",
    },
    offers: {
      "@type": "Offer",
      url: "https://www.paypal.com/ncp/payment/PLB-XCWP8MBR57QT?at_code=CANVA_STP_PLB",
      price: "9.00",
      priceCurrency: "USD",
      availability: "https://schema.org/InStock",
      itemCondition: "https://schema.org/NewCondition",
      description: "One-time purchase of five editable Canva templates with instant access after payment.",
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(productJsonLd) }}
      />
      <RealtorTemplates />
    </>
  );
}
