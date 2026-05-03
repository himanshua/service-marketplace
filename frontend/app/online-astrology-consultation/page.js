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
    <main style={{ width: "min(980px, 96vw)", margin: "18px auto", padding: "8px 10px" }}>
      <p style={{ margin: "0 0 8px", fontSize: 28, fontWeight: 800, color: "#0f172a", lineHeight: 1.2 }}>
        Online Astrology Consultation
      </p>
      <p style={{ margin: "0 0 8px", fontSize: 20, fontWeight: 700, color: "#1e293b", lineHeight: 1.3 }}>
        Online Astrology Consultation
      </p>
      <p style={{ margin: 0, fontSize: 16, fontWeight: 600, color: "#334155", lineHeight: 1.4 }}>
        Online Astrology Consultation
      </p>
    </main>
  );
}
