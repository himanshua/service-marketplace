import { Suspense } from "react";
import Home from "./Home";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://aheadterra.com";

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: "AheadTerra — Psychic, Tarot & Vedic Astrology Readings",
  description:
    "Connect with Himanshu Tiwari (Astrobhai) for psychic chat, tarot guidance, and Vedic astrology (Jyotish) readings on AheadTerra.",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    title: "AheadTerra — Psychic, Tarot & Vedic Astrology Readings",
    description:
      "Psychic chat, tarot readings, and Jyotish (Vedic astrology) guidance by Himanshu Tiwari (Astrobhai).",
    url: SITE_URL,
    siteName: "AheadTerra",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "AheadTerra — Psychic, Tarot & Vedic Astrology Readings",
    description:
      "Psychic chat, tarot readings, and Jyotish (Vedic astrology) guidance by Himanshu Tiwari (Astrobhai).",
  },
};

export default function HomePage() {
  return (
    <>
      <section>
        <h1>astrobhai.in</h1>
        <p>10K followers • 0 following</p>
        <p>Find your perfect spouse, career, and life path ✨</p>
        <p>Astrologer | Business Leader | Robotics Engineer</p>
        <p>DM me to secure your future journey 🚀 🔮</p>
      </section>

      <Suspense fallback={<div>Loading…</div>}>
        <Home />
      </Suspense>
    </>
  );
}