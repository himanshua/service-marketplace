import "../globals.css";
import "../profile/profile.css";
import Page15Client from "./Page15Client";

export const metadata = {
  metadataBase: new URL("https://astro.aheadterra.com"),
  title: "Ari Bhava Meaning (6th House) in Vedic Astrology",
  description: "Enemies, health, service, debts, daily work, litigation, and overcoming obstacles.",
  keywords: [
    "ari bhava meaning",
    "6th house vedic astrology",
    "sixth house enemies debt disease",
    "ripu bhava significance",
    "6th house remedies",
    "6th house career service",
  ],
  alternates: {
    canonical: "https://astro.aheadterra.com/15-6th-house-ari-bhava-vedic-astrology",
  },
  openGraph: {
    title: "Ari Bhava Meaning (6th House) in Vedic Astrology",
    description: "Enemies, health, service, debts, daily work, litigation, and overcoming obstacles.",
    url: "https://astro.aheadterra.com/15-6th-house-ari-bhava-vedic-astrology",
    images: [
      {
        url: "https://aheadterra.com/images/ari1.png",
        width: 1200,
        height: 630,
        alt: "6th House – Ari Bhava",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Ari Bhava Meaning (6th House) in Vedic Astrology",
    description: "Enemies, health, service, debts, daily work, litigation, and overcoming obstacles.",
    images: ["https://aheadterra.com/images/ari1.png"],
    site: "@your_twitter_handle",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function Page() {
  return <Page15Client />;
}