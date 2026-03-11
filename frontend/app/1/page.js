import "../globals.css";
import "../profile/profile.css";
import Page1Client from "./Page1Client";

export const metadata = {
  title: "Sun (Surya) — Confidence & Power | Solar Panel Installation (Lucknow, UP, India) — Himanshu Tiwari",
  description:
    "Learn Sun (Surya) meanings in astrology: confidence, leadership, authority, and vitality. Also available: solar panel installation service in Lucknow, Uttar Pradesh, India by Himanshu Tiwari. WhatsApp +91 9336254564.",
  alternates: {
    canonical: "https://aheadterra.com/1",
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
  openGraph: {
    title: "Sun (Surya) — Astrology | Solar Panel Installation (Lucknow) — Himanshu Tiwari",
    description:
      "Sun (Surya) represents confidence, leadership and authority. Contact Himanshu Tiwari in Lucknow, Uttar Pradesh, India for solar panel installation. WhatsApp +91 9336254564.",
    url: "https://aheadterra.com/1",
    siteName: "AheadTerra",
    locale: "en_IN",
    type: "website",
    images: [
      {
        url: "https://aheadterra.com/images/Sun.jpeg",
        width: 1200,
        height: 630,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Sun (Surya) — Astrology | Solar Panel Installation (Lucknow)",
    description:
      "Sun (Surya): confidence, leadership, authority. Solar panel installation in Lucknow, UP, India by Himanshu Tiwari. WhatsApp +91 9336254564.",
    images: ["https://aheadterra.com/images/Sun.jpeg"],
  },
  keywords: [
    "Sun",
    "Surya",
    "Vedic astrology",
    "leadership",
    "authority",
    "confidence",
    "solar panel installation",
    "solar panel installation Lucknow",
    "solar company Lucknow",
    "rooftop solar Lucknow",
    "solar rooftop installation",
    "PV system",
    "photovoltaic",
    "Lucknow",
    "Uttar Pradesh",
    "India",
    "Himanshu Tiwari",
  ],
};

export default function Page1() {
  return <Page1Client />;
}
