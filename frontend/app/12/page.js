import "../globals.css";
import "../profile/profile.css";
import Page12Client from "./Page12Client";

export const metadata = {
  title: "3rd House – Sahaja Bhava",
  description: "Effort, courage, skills, siblings, and progress through one’s own actions.",
  keywords: [
    "3rd house sahaja bhava",
    "courage effort astrology",
    "siblings communication house",
    "third house vedic astrology",
    "parakram bhava meaning",
  ],
  alternates: {
    canonical: "https://astro.aheadterra.com/12",
  },
  openGraph: {
    title: "3rd House – Sahaja Bhava",
    description: "Effort, courage, skills, siblings, and progress through one’s own actions.",
    url: "https://astro.aheadterra.com/12",
    images: [
      {
        url: "https://aheadterra.com/images/sahaj1.png",
        width: 1200,
        height: 630,
        alt: "3rd House – Sahaja Bhava",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "3rd House – Sahaja Bhava",
    description: "Effort, courage, skills, siblings, and progress through one’s own actions.",
    images: ["https://aheadterra.com/images/sahaj1.png"],
    site: "@your_twitter_handle", // optional, replace with your X handle
  },
};

export default function Page12() {
  return <Page12Client />;
}
