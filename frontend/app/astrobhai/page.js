import { Suspense } from "react";
import PageClient from "../PageClient";

const SITE_URL = "https://astro.aheadterra.com";

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: "Astrobhai (Nebula Psychic) — Himanshu Tiwari | AheadTerra",
  description:
    "Astrobhai is now Himanshu Tiwari. Formerly available on Nebula (asknebula.com) for psychic, tarot, and astrology chats. Start a chat here or connect on Fiverr.",
  alternates: {
    canonical: "/",
  },
  keywords: [
    "Astrobhai",
    "astro bhai",
    "Nebula psychic",
    "Nebula astrology",
    "Nebula horoscope",
    "asknebula",
    "psychic chat",
    "tarot reading",
    "astrology",
    "Himanshu Tiwari",
    "AheadTerra",
    "Jyotishavidya",
  ],
  openGraph: {
    title: "Astrobhai — Himanshu Tiwari (Former Nebula Psychic)",
    description:
      "Start a private psychic chat with Astrobhai (Himanshu Tiwari). Connect via AheadTerra or Fiverr.",
    url: SITE_URL,
    siteName: "AheadTerra",
    images: [
      {
        url: `${SITE_URL}/images/astrobhai.JPG`,
        width: 1200,
        height: 630,
        alt: "Astrobhai — Himanshu Tiwari",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Astrobhai — Himanshu Tiwari",
    description:
      "Former Nebula psychic Astrobhai is now on AheadTerra. Ask your question and start a chat.",
    images: [`${SITE_URL}/images/astrobhai.JPG`],
  },
};

export default function AstrobhaiPage() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <PageClient />
    </Suspense>
  );
}
