import "../globals.css";
import "../profile/profile.css";
import { redirect } from "next/navigation";

export const metadata = {
  metadataBase: new URL("https://astro.aheadterra.com"),
  title: "7th House Marriage Timing (Vedic Astrology)",
  description: "Practical Vedic astrology guide for 7th house marriage timing using Venus, Navamsa, Moon triggers, nodal transit checks, and real consultation logic.",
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
    canonical: "https://astro.aheadterra.com/7th-house-marriage-timing-vedic-astrology",
  },
  openGraph: {
    title: "7th House Marriage Timing (Vedic Astrology)",
    description: "Practical Vedic astrology guide for marriage timing through 7th house, Moon triggers, Navamsa, and transit convergence.",
    url: "https://astro.aheadterra.com/7th-house-marriage-timing-vedic-astrology",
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
    title: "7th House Marriage Timing (Vedic Astrology)",
    description: "7th house marriage timing guide with dasha and transit convergence, Navamsa support, and practical relationship interpretation.",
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