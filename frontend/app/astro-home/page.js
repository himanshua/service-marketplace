import { Suspense } from "react";
import PageClient from "../PageClient";

const SITE_URL = "https://astro.aheadterra.com";

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: "Astrology & Tarot | AheadTerra",
  description: "Astrology and tarot guidance on AheadTerra.",
  keywords: [
    "astrology readings",
    "tarot guidance",
    "vedic astrology consultation",
    "astrobhai aheadterra",
    "online astrology services",
  ],
  alternates: {
    canonical: "/",
  },
  openGraph: {
    title: "Astrology & Tarot | AheadTerra",
    description: "Astrology and tarot guidance on AheadTerra.",
    url: SITE_URL,
    type: "website",
  },
};

export default function AstroHomePage() {
  return (
    <>
      <p style={{ margin: "8px 16px", fontSize: "0.95rem" }}>
        Popular reading: {" "}
        <a href="/16-7th-house-marriage-vedic-astrology">
          7th House Marriage Timing (Vedic Astrology)
        </a>
      </p>
      <Suspense fallback={<div>Loading...</div>}>
        <PageClient />
      </Suspense>
    </>
  );
}
