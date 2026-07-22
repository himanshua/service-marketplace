import PrintStoreClient from "./PrintStoreClient";
import { products } from "./printData";

const siteUrl = "https://aheadterra.com";
const pageTitle = "Terra Print Studio Lucknow | Photo Frames, Wall Prints & Vehicle Banners";
const pageDescription =
  "Order Terra Print Studio photo frames, gift posters, Siddhivinayak-style Ganesha devotional wall prints, rose artwork, and custom car or truck windshield banners in Lucknow with protected previews.";

export const metadata = {
  metadataBase: new URL(siteUrl),
  title: pageTitle,
  description: pageDescription,
  keywords: [
    "Terra Print Studio",
    "Terra Enterprises printing",
    "custom windshield banner Lucknow",
    "truck windshield print",
    "car windshield banner",
    "photo frame printing Lucknow",
    "gift print poster",
    "AheadTerra print studio",
    "AheadTerra prints",
    "wall prints online",
    "custom wall print",
    "custom photo print",
    "Ganesha print",
    "Siddhivinayak Ganesha print",
    "Lord Ganesha blessing print",
    "Ganpati photo frame print",
    "devotional wall print",
    "rose theme print",
    "red rose wall print",
    "zodiac rose print",
    "astrology zodiac print",
    "custom photo upload print",
    "framed print",
    "no frame print",
    "photo poster print",
    "PP vinyl print",
    "photo paper print",
    "rose bouquet print",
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
        alt: "Terra Print Studio photo frame and gift print catalog preview",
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

export default function PrintPage() {
  const catalogJsonLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "Terra Print Studio catalog",
    description: pageDescription,
    url: `${siteUrl}/print`,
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
      <PrintStoreClient />
    </>
  );
}