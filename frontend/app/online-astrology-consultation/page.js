import { Suspense } from "react";
import PageClient from "../PageClient";

const SITE_URL = "https://astro.aheadterra.com";

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: "Online Astrology Consultation | AheadTerra",
  description:
    "Understand what an online astrology consultation can do for you. Explore clarity for love, marriage, career, money, and business decisions.",
  keywords: [
    "online astrology consultation",
    "astrology consultation online",
    "vedic astrology consultation",
    "tarot consultation",
    "career astrology guidance",
  ],
  alternates: {
    canonical: `${SITE_URL}/online-astrology-consultation`,
  },
  openGraph: {
    title: "Online Astrology Consultation | AheadTerra",
    description:
      "Learn how online astrology consultation can support your life decisions with practical guidance.",
    url: `${SITE_URL}/online-astrology-consultation`,
    type: "article",
  },
};

export default function OnlineAstrologyConsultationPage() {
  return (
    <>
      <p style={{ margin: "8px 16px", fontSize: "0.95rem" }}>
        Popular reading:{" "}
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
