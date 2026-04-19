import "../globals.css";
import "../profile/profile.css";
import Page16Client from "./Page16Client";

export const metadata = {
  metadataBase: new URL("https://astro.aheadterra.com"),
  title: "Marriage Timing & 7th House Secrets: Vedic Astrology Guide",
  description: "Discover expert marriage timing techniques using the 7th house, Venus, Navamsa, Dara Karaka, and more. Learn how top astrologers predict marriage in Vedic astrology.",
  keywords: [
    "7th house marriage timing",
    "marriage prediction vedic astrology",
    "7th lord dasha marriage",
    "navamsa marriage indicators",
    "Venus marriage timing",
    "Dara Karaka marriage",
    "Rahu Ketu marriage transit",
    "remedies for late marriage",
    "marriage yoga astrology",
    "best age for marriage astrology",
  ],
  alternates: {
    canonical: "https://astro.aheadterra.com/7th-house-marriage-vedic-astrology",
  },
  openGraph: {
    title: "Marriage Timing & 7th House Secrets: Vedic Astrology Guide",
    description: "Discover expert marriage timing techniques using the 7th house, Venus, Navamsa, Dara Karaka, and more. Learn how top astrologers predict marriage in Vedic astrology.",
    url: "https://astro.aheadterra.com/7th-house-marriage-vedic-astrology",
    images: [
      {
        url: "https://astro.aheadterra.com/images/saptam3.jpeg",
        width: 1200,
        height: 630,
        alt: "7th House in Vedic Astrology - Marriage and Timing",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Marriage Timing & 7th House Secrets: Vedic Astrology Guide",
    description: "Discover expert marriage timing techniques using the 7th house, Venus, Navamsa, Dara Karaka, and more. Learn how top astrologers predict marriage in Vedic astrology.",
    images: ["https://astro.aheadterra.com/images/saptam3.jpeg"],
  },
  robots: {
    index: false,
    follow: true,
  },
};

export default function Page() {
  return <Page16Client />;
}