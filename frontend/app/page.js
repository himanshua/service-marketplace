import { Suspense } from "react";
import Home from "./Home";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://aheadterra.com";

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: "AheadTerra — Psychic, Tarot & Vedic Astrology Readings",
  description:
    "astrobhai.in — 10K followers • Find your perfect spouse, career, and life path. Astrologer | Business Leader | Robotics Engineer. Connect with Himanshu Tiwari (Astrobhai) for psychic chat, tarot guidance, and Vedic astrology (Jyotish) readings on AheadTerra.",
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
      {/* astrobhai content moved to metadata (not rendered). Render a small badge instead */}
      <div
        className="social-badge"
        style={{
          display: "inline-block",
          padding: "6px 10px",
          borderRadius: 6,
          background: "#f3f4f6",
          color: "#111827",
          fontWeight: 600,
          marginBottom: 16,
        }}
        aria-label="social-badge"
      >
        Huge following • Trusted reviews • Relationship & career expert
      </div>

      {/* render remaining home content/components */}
      <Suspense fallback={<div>Loading…</div>}>
        <Home />
      </Suspense>
    </>
  );
}