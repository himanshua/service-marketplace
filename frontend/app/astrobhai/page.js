import AstrobhaiClient from "./AstrobhaiClient";

const SITE_URL = "https://astro.aheadterra.com";

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: "Astrobhai (Nebula Psychic) — Himanshu Tiwari | AheadTerra",
  description:
    "Astrobhai is now Himanshu Tiwari. Formerly available on Nebula (asknebula.com) for psychic, tarot, and astrology chats. Start a chat here or connect on Fiverr.",
  alternates: {
    canonical: "/astrobhai",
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
    url: `${SITE_URL}/astrobhai`,
    siteName: "AheadTerra",
    images: [
      {
        url: `${SITE_URL}/images/astrobhai.JPG`,
        width: 1200,
        height: 630,
        alt: "Astrobhai — Himanshu Tiwari",
      },
      {
        url: `${SITE_URL}/images/Ganesha1.JPG`,
        width: 1200,
        height: 630,
        alt: "AheadTerra spiritual consultation",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Astrobhai — Himanshu Tiwari",
    description:
      "Former Nebula psychic Astrobhai is now on AheadTerra. Ask your question and start a chat.",
    images: [`${SITE_URL}/images/astrobhai.JPG`, `${SITE_URL}/images/Ganesha1.JPG`],
  },
};

export default function AstrobhaiPage() {
  return (
    <div className="astro-home-shell">
      <section className="astro-home-banner">
        <p className="astro-home-banner-kicker">Astrology Landing</p>
        <h1 className="astro-home-banner-title">Astrobhai Is Now Himanshu Tiwari</h1>
        <p className="astro-home-banner-text">
          Continue your psychic, tarot, and Jyotisha journey here with a familiar experience and direct support.
        </p>
        <div className="astro-home-banner-actions">
          <a href="/astrobhai" className="at-cta-btn at-cta-primary">
            Start Astrobhai Chat
          </a>
          <a href="/online-astrology-consultation" className="at-cta-btn at-cta-secondary">
            Book Consultation
          </a>
        </div>
      </section>

      <div className="astro-home-content-wrap">
        <AstrobhaiClient />
      </div>
    </div>
  );
}
