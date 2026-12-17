import PrintStoreClient from "./PrintStoreClient";
import { products } from "./printData";
import { getCmsPublicImage } from "../../lib/cmsMedia";
import { fetchWebsiteSection, getWebsiteContentImage } from "../../lib/websiteContent";

const siteUrl = "https://aheadterra.com";
const pageTitle = "Terra Print Studio Lucknow | Custom Photo Prints, Posters & Vehicle Banners";
const pageDescription =
  "Order custom photo prints, framed wall art, devotional posters, zodiac rose prints, and car or truck windshield banners in Lucknow from Terra Print Studio with protected preview and secure checkout.";

export const metadata = {
  metadataBase: new URL(siteUrl),
  title: pageTitle,
  description: pageDescription,
  applicationName: "AheadTerra",
  category: "printing",
  keywords: [
    "Terra Print Studio",
    "custom photo prints Lucknow",
    "photo frame printing Lucknow",
    "framed prints online",
    "custom wall print",
    "gift print poster",
    "devotional wall print",
    "Ganesha print",
    "zodiac rose print",
    "custom windshield banner",
    "car windshield banner",
    "truck windshield print",
    "PP vinyl print",
    "photo paper print",
    "AheadTerra print studio",
    "Terra Enterprises printing",
    "online print store India",
  ],
  alternates: {
    canonical: "/print",
  },
  openGraph: {
    title: pageTitle,
    description: pageDescription,
    url: `${siteUrl}/print`,
    siteName: "AheadTerra",
    type: "website",
    locale: "en_IN",
    images: [
      {
        url: "https://aheadterra.com/images/terraprintstudio1-social.jpg",
        secureUrl: "https://aheadterra.com/images/terraprintstudio1-social.jpg",
        type: "image/jpeg",
        width: 1200,
        height: 630,
        alt: "Terra Print Studio catalog preview with framed prints and personalized design options",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: pageTitle,
    description: pageDescription,
    images: ["https://aheadterra.com/images/terraprintstudio1-social.jpg"],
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
  },
};

export default async function PrintPage() {
  const ganeshaCmsImageUrl = await getCmsPublicImage({
    siteKey: "aheadterra",
    filename: "GaneshaandLakshmiTempleBlessings1.png",
    fallbackSrc: "/images/Ganesha1.JPG",
  });

  const [hero, featuredPrint, productCatalog, pricing, orderProcess, zodiacRoseMapping] = await Promise.all([
    fetchWebsiteSection({ siteKey: "print", pageKey: "print-store", sectionKey: "hero", revalidate: 0 }),
    fetchWebsiteSection({ siteKey: "print", pageKey: "print-store", sectionKey: "featured-print", revalidate: 0 }),
    fetchWebsiteSection({ siteKey: "print", pageKey: "print-store", sectionKey: "product-catalog", revalidate: 0 }),
    fetchWebsiteSection({ siteKey: "print", pageKey: "print-store", sectionKey: "pricing", revalidate: 0 }),
    fetchWebsiteSection({ siteKey: "print", pageKey: "print-store", sectionKey: "order-process", revalidate: 0 }),
    fetchWebsiteSection({ siteKey: "print", pageKey: "print-store", sectionKey: "zodiac-rose-mapping", revalidate: 0 }),
  ]);

  const websiteContent = {
    hero,
    featuredPrint,
    productCatalog,
    pricing,
    orderProcess,
    zodiacRoseMapping,
  };

  const catalogJsonLd = {
    "@context": "https://schema.org",
    "@type": "Store",
    name: "Terra Print Studio",
    description: pageDescription,
    url: `${siteUrl}/print`,
    image: `${siteUrl}/images/terraprintstudio1-social.jpg`,
    areaServed: "Lucknow, India",
    address: {
      "@type": "PostalAddress",
      addressLocality: "Lucknow",
      addressCountry: "IN",
    },
    sameAs: ["https://www.instagram.com/aheadterra/", "https://www.facebook.com/aheadterra"],
    priceRange: "$$",
    numberOfItems: products.length,
    itemListElement: products.map((product, index) => ({
      "@type": "ListItem",
      position: index + 1,
      url: `${siteUrl}/print/${product.slug}`,
      name: product.name,
      image: `${siteUrl}${product.shareImage || product.image}`,
    })),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(catalogJsonLd) }}
      />
      <PrintStoreClient ganeshaCmsImageUrl={ganeshaCmsImageUrl} websiteContent={websiteContent} />
    </>
  );
}