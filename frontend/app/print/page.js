import PrintStoreClient from "./PrintStoreClient";

export const metadata = {
  metadataBase: new URL("https://aheadterra.com"),
  title: "AheadTerra Print Studio | Ganesha, Rose & Zodiac Prints",
  description:
    "Browse Ganesha prints, rose theme prints, zodiac rose prints, and custom photo uploads with frame and no-frame options.",
  keywords: [
    "AheadTerra print studio",
    "Ganesha print",
    "rose theme print",
    "zodiac rose print",
    "custom photo upload print",
    "framed print",
    "photo poster print",
    "PP vinyl print",
    "photo paper print",
    "rose bouquet print",
  ],
  alternates: {
    canonical: "/print",
  },
  openGraph: {
    title: "AheadTerra Print Studio | Ganesha, Rose & Zodiac Prints",
    description:
      "A rose-themed print catalog with Ganesha prints, zodiac rose artwork, and custom photo uploads.",
    url: "https://aheadterra.com/print",
    siteName: "AheadTerra",
    type: "website",
    images: [
      {
        url: "https://aheadterra.com/images/Terra2.png",
        secureUrl: "https://aheadterra.com/images/Terra2.png",
        type: "image/png",
        width: 1200,
        height: 630,
        alt: "AheadTerra Print Studio catalog",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "AheadTerra Print Studio | Ganesha, Rose & Zodiac Prints",
    description:
      "Ganesha prints, rose themes, zodiac rose artwork, and custom photo uploads with frame and no-frame options.",
    images: ["https://aheadterra.com/images/Terra2.png"],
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