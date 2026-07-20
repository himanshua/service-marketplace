import PrintStoreClient from "./PrintStoreClient";

export const metadata = {
  metadataBase: new URL("https://aheadterra.com"),
  title: "AheadTerra Print Studio | Rose, Zodiac, Ganesha & Custom Wall Prints",
  description:
    "Order premium rose, zodiac, Ganesha, devotional, and custom photo wall prints from AheadTerra with photo paper, PP vinyl, frame, and no-frame options.",
  keywords: [
    "AheadTerra print studio",
    "AheadTerra prints",
    "wall prints online",
    "custom wall print",
    "custom photo print",
    "Ganesha print",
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
    title: "AheadTerra Print Studio | Rose, Zodiac, Ganesha & Custom Wall Prints",
    description:
      "Shop protected previews for rose, zodiac, Ganesha, devotional, and custom photo wall prints with frame and no-frame choices.",
    url: "https://aheadterra.com/print",
    siteName: "AheadTerra",
    type: "website",
    images: [
      {
        url: "https://aheadterra.com/images/aries-red-rose-social.jpg",
        secureUrl: "https://aheadterra.com/images/aries-red-rose-social.jpg",
        type: "image/jpeg",
        width: 1200,
        height: 630,
        alt: "AheadTerra premium red rose print catalog preview",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "AheadTerra Print Studio | Rose, Zodiac, Ganesha & Custom Wall Prints",
    description:
      "Premium rose, zodiac, Ganesha, devotional, and custom photo wall prints with protected previews and secure checkout.",
    images: ["https://aheadterra.com/images/aries-red-rose-social.jpg"],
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
  return <PrintStoreClient />;
}