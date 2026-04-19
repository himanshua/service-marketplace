import "../globals.css";
import "../profile/profile.css";
import Page16Client from "../16/Page16Client";

export const metadata = {
  metadataBase: new URL("https://astro.aheadterra.com"),
  title: "7th House Marriage Timing (Vedic Astrology)",
  description:
    "Practical Vedic astrology guide for 7th house marriage timing using Venus, Navamsa, Moon triggers, nodal transit checks, and real consultation logic.",
  keywords: [
    "7th house marriage timing",
    "saptam bhava marriage timing",
    "vedic astrology marriage prediction",
    "navamsa marriage indicators",
    "moon transit marriage timing",
    "rahu ketu marriage triggers",
  ],
  alternates: {
    canonical: "https://astro.aheadterra.com/7th-house-marriage-timing-vedic-astrology",
  },
  openGraph: {
    title: "7th House Marriage Timing (Vedic Astrology)",
    description:
      "Practical Vedic astrology guide for marriage timing through 7th house, Moon triggers, Navamsa, and transit convergence.",
    url: "https://astro.aheadterra.com/7th-house-marriage-timing-vedic-astrology",
    images: [
      {
        url: "https://astro.aheadterra.com/images/saptam3.jpeg",
        width: 1200,
        height: 630,
        alt: "7th House in Vedic Astrology - Marriage Timing",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "7th House Marriage Timing (Vedic Astrology)",
    description:
      "7th house marriage timing guide with dasha and transit convergence, Navamsa support, and practical relationship interpretation.",
    images: ["https://astro.aheadterra.com/images/saptam3.jpeg"],
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function Page() {
  return <Page16Client />;
}
