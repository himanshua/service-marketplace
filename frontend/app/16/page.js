import "../globals.css";
import "../profile/profile.css";
import { redirect } from "next/navigation";

export const metadata = {
  metadataBase: new URL("https://astro.aheadterra.com"),
  title: "7th House Marriage Timing (Vedic Astrology) | Saptam Bhava Guide",
  description:
    "Learn 7th House marriage timing in Vedic astrology using dasha, transit, Navamsa, and practical filters. Saptam Bhava guide with examples and timing framework.",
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
    canonical: "https://astro.aheadterra.com/16-7th-house-marriage-vedic-astrology",
  },
  openGraph: {
    title: "7th House Marriage Timing (Vedic Astrology) | Saptam Bhava Guide",
    description:
      "Learn 7th House marriage timing in Vedic astrology using dasha, transit, Navamsa, and practical filters. Saptam Bhava guide with examples and timing framework.",
    url: "https://astro.aheadterra.com/16-7th-house-marriage-vedic-astrology",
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
    title: "7th House Marriage Timing (Vedic Astrology) | Saptam Bhava Guide",
    description:
      "Learn 7th House marriage timing in Vedic astrology using dasha, transit, Navamsa, and practical filters. Saptam Bhava guide with examples and timing framework.",
    images: ["https://astro.aheadterra.com/images/saptam3.jpeg"],
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function Page() {
  redirect("/16-7th-house-marriage-vedic-astrology");
}