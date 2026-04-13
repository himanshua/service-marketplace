import PickACardTarotClient from "./PickACardTarotClient";
import FAQAccordion from "../components/FAQAccordion";
import { HomeRow } from "../components/HomeRow";

const SITE_URL = "https://astro.aheadterra.com";
const TAROT_OG_IMAGE = `${SITE_URL}/images/reading.jpg`;

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: "Pick a Card Tarot – AheadTerra",
  description:
    "Shuffle a digital tarot deck for a rapid one-card draw or upgrade into a ten-card planning spread inside this AheadTerra beta.",
  keywords: [
    "tarot",
    "digital tarot",
    "aheadterra",
    "card reading",
    "planning",
    "one card tarot",
    "ten card spread",
    "online tarot reading",
    "daily tarot reading",
    "free tarot reading online",
    "virtual tarot",
    "tarot for love",
    "career tarot reading",
    "tarot spread for decisions",
    "pick a card reading",
  ],
  category: "Spirituality",
  authors: [{ name: "AheadTerra" }],
  alternates: {
    canonical: "/tarot",
  },
  openGraph: {
    title: "Pick a Card Tarot – AheadTerra",
    description:
      "Draw a rapid insight card or unlock a full ten-card spread with PayPal inside this AheadTerra interactive tarot beta.",
    url: "/tarot",
    siteName: "AheadTerra",
    type: "website",
    locale: "en_US",
    images: [
      {
        url: TAROT_OG_IMAGE,
        width: 1200,
        height: 630,
        alt: "Pick a card tarot spread inside the AheadTerra app",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Pick a Card Tarot – AheadTerra",
    description:
      "Shuffle a digital tarot deck anytime and unlock premium spreads with PayPal in the AheadTerra beta.",
    images: [TAROT_OG_IMAGE],
    creator: "@aheadterra",
  },
  robots: {
    index: true,
    follow: true,
  },
  icons: {
    icon: "/favicon.ico",
    shortcut: "/favicon.png",
  },
};

export default function PickACardTarotPage() {
  const webPageJsonLd = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: "Pick a Card Tarot – AheadTerra",
    url: "https://astro.aheadterra.com/tarot",
    description:
      "Shuffle a digital tarot deck for a rapid one-card draw or unlock a ten-card planning spread. Interactive online tarot readings for daily insight, relationships, career and life decisions.",
    potentialAction: {
      "@type": "ReadAction",
      target: ["https://astro.aheadterra.com/tarot"],
    },
  };

  const FAQ_ITEMS = [
    {
      question: "Is this a free tarot reading?",
      answer:
        "The quick one-card draw is free. The full ten-card planning spread requires a paid session code (purchase via PayPal) to unlock detailed guidance and long-form interpretations.",
    },
    {
      question: "How accurate are the readings?",
      answer:
        "Tarot readings are reflective tools that surface themes and possibilities — accuracy depends on how you reflect on the insight and apply it to your life. Use readings as a prompt for thoughtful action.",
    },
    {
      question: "Is my data private?",
      answer:
        "We do not share your private readings. Session codes and email are used only for unlocking features and sending receipts; see our privacy page for full details.",
    },
    {
      question: "How should I interpret reversed cards?",
      answer:
        "Reversed cards may indicate internalized energy, a blocked expression of the upright meaning, or a reminder to look inward. Read the brief interpretation and consider how it maps to your situation.",
    },
  ];

  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: FAQ_ITEMS.map((it) => ({
      "@type": "Question",
      name: it.question,
      acceptedAnswer: { "@type": "Answer", text: it.answer },
    })),
  };

  return (
    <main className="profile-main home-main">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(webPageJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }} />
      <div className="home-container" style={{ flexDirection: "column", padding: 0 }}>
        <HomeRow
          id="tarot-main"
          imgSrc="/images/reading.jpg"
          imgAlt="Pick a card tarot"
          leftColWidth={320}
          imgStyle={{ objectFit: "cover", height: 320, maxHeight: 320 }}
        >
          <PickACardTarotClient />
          <section style={{ marginTop: 18, color: "#374151", fontSize: "0.95rem", lineHeight: 1.6 }}>
            <p>
              AheadTerra's interactive tarot lets you draw a quick one-card insight or unlock a full ten-card planning
              spread. Use it for daily tarot readings, relationship guidance, career decisions, and deeper spiritual
              exploration. Our digital readings are designed to help you reflect, plan, and take meaningful next steps.
            </p>
            <p>
              Huge following • Trusted reviews • Relationship & career expert
            </p>
          </section>
        </HomeRow>

        <HomeRow
          id="tarot-faq"
          imgSrc="/images/astrobhai.JPG"
          imgAlt="Tarot frequently asked questions"
          leftColWidth={320}
          imgStyle={{ objectFit: "cover", height: 320, maxHeight: 320 }}
        >
          <FAQAccordion items={FAQ_ITEMS} />
        </HomeRow>
      </div>
    </main>
  );
}
