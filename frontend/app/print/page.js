import PrintStoreClient from "./PrintStoreClient";

export const metadata = {
  metadataBase: new URL("https://aheadterra.com"),
  title: "Terra Print Studio | Photo Frames, Wall Prints & Vehicle Windshield Banners",
  description:
    "Order Terra Print Studio photo frames, wall prints, gift posters, rose prints, devotional prints, and custom vehicle windshield banners in Lucknow.",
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
    title: "Terra Print Studio | Photo Frames, Wall Prints & Vehicle Windshield Banners",
    description:
      "Shop protected previews for photo frames, gift posters, devotional wall prints, rose artwork, and custom car or truck windshield banners.",
    url: "https://aheadterra.com/print",
    siteName: "AheadTerra",
    type: "website",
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
    title: "Terra Print Studio | Photo Frames, Wall Prints & Vehicle Windshield Banners",
    description:
      "Photo frames, gift posters, devotional wall prints, rose artwork, and custom vehicle windshield banners with protected previews.",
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
  return <PrintStoreClient />;
}