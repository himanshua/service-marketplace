import "../globals.css";
import "../profile/profile.css";
import Page16Client from "../16/Page16Client";

export const metadata = {
  metadataBase: new URL("https://astro.aheadterra.com"),
  title: "7th House in Vedic Astrology: Marriage, Spouse Traits, Timing and Remedies",
  description:
    "Understand Saptam Bhava (7th house) for marriage timing, spouse indicators, Navamsha support, transit triggers, and practical relationship guidance in Jyotish.",
  keywords: [
    "7th house in vedic astrology marriage",
    "saptam bhava marriage timing",
    "7th house spouse prediction",
    "navamsha marriage indicators",
    "rahu ketu transit marriage timing",
    "dara karaka marriage",
    "jyotish marriage analysis",
  ],
  alternates: {
    canonical: "https://astro.aheadterra.com/7th-house-marriage-vedic-astrology",
  },
  openGraph: {
    title: "7th House in Vedic Astrology: Marriage, Spouse Traits, Timing and Remedies",
    description:
      "A practical Jyotish guide to Saptam Bhava: marriage timing windows, Navamsha logic, nodal transit triggers, spouse indicators, and real consultation insights.",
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
    title: "7th House in Vedic Astrology: Marriage, Spouse Traits, Timing and Remedies",
    description:
      "Saptam Bhava guide with dasha and transit logic for marriage timing, spouse indicators, and relationship outcomes.",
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
