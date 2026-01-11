import PickACardTarotClient from "./PickACardTarotClient";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://aheadterra.com";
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
  const seoJsonLd = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: "Pick a Card Tarot – AheadTerra",
    url: "https://aheadterra.com/tarot",
    description:
      "Shuffle a digital tarot deck for a rapid one-card draw or unlock a ten-card planning spread. Interactive online tarot readings for daily insight, relationships, career and life decisions.",
    potentialAction: {
      "@type": "ReadAction",
      target: ["https://aheadterra.com/tarot"],
    },
  };
  return (
    <>
      <PickACardTarotClient />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(seoJsonLd) }}
      />
      <section style={{ marginTop: 18, color: '#374151', fontSize: '0.95rem', lineHeight: 1.6 }}>
        <p>
          AheadTerra's interactive tarot lets you draw a quick one-card insight or unlock a full ten-card planning
          spread. Use it for daily tarot readings, relationship guidance, career decisions, and deeper spiritual
          exploration. Our digital readings are designed to help you reflect, plan, and take meaningful next steps.
        </p>
      </section>
      <section style={{ marginTop: 22, color: '#111827' }}>
        <h2 style={{ fontSize: '1.15rem', margin: '10px 0' }}>Frequently asked questions</h2>
        <div style={{ display: 'grid', gap: 12 }}>
          <details>
            <summary style={{ cursor: 'pointer', fontWeight: 600 }}>Is this a free tarot reading?</summary>
            <div style={{ marginTop: 8 }}>
              <p style={{ margin: 0 }}>
                The quick one-card draw is free. The full ten-card planning spread requires a paid session code
                (purchase via PayPal) to unlock detailed guidance and long-form interpretations.
              </p>
            </div>
          </details>

          <details>
            <summary style={{ cursor: 'pointer', fontWeight: 600 }}>How accurate are the readings?</summary>
            <div style={{ marginTop: 8 }}>
              <p style={{ margin: 0 }}>
                Tarot readings are reflective tools that surface themes and possibilities — accuracy depends on how
                you reflect on the insight and apply it to your life. Use readings as a prompt for thoughtful action.
              </p>
            </div>
          </details>

          <details>
            <summary style={{ cursor: 'pointer', fontWeight: 600 }}>Is my data private?</summary>
            <div style={{ marginTop: 8 }}>
              <p style={{ margin: 0 }}>
                We do not share your private readings. Session codes and email are used only for unlocking features
                and sending receipts; see our privacy page for full details.
              </p>
            </div>
          </details>

          <details>
            <summary style={{ cursor: 'pointer', fontWeight: 600 }}>How should I interpret reversed cards?</summary>
            <div style={{ marginTop: 8 }}>
              <p style={{ margin: 0 }}>
                Reversed cards may indicate internalized energy, a blocked expression of the upright meaning, or a
                reminder to look inward. Read the brief interpretation and consider how it maps to your situation.
              </p>
            </div>
          </details>
        </div>
      </section>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: [
              {
                "@type": "Question",
                name: "Is this a free tarot reading?",
                acceptedAnswer: {
                  "@type": "Answer",
                  text: "The quick one-card draw is free. The full ten-card planning spread requires a paid session code (purchase via PayPal) to unlock detailed guidance and long-form interpretations.",
                },
              },
              {
                "@type": "Question",
                name: "How accurate are the readings?",
                acceptedAnswer: {
                  "@type": "Answer",
                  text: "Tarot readings are reflective tools that surface themes and possibilities — accuracy depends on how you reflect on the insight and apply it to your life. Use readings as a prompt for thoughtful action.",
                },
              },
              {
                "@type": "Question",
                name: "Is my data private?",
                acceptedAnswer: {
                  "@type": "Answer",
                  text: "We do not share your private readings. Session codes and email are used only for unlocking features and sending receipts; see our privacy page for full details.",
                },
              },
              {
                "@type": "Question",
                name: "How should I interpret reversed cards?",
                acceptedAnswer: {
                  "@type": "Answer",
                  text: "Reversed cards may indicate internalized energy, a blocked expression of the upright meaning, or a reminder to look inward. Read the brief interpretation and consider how it maps to your situation.",
                },
              },
            ],
          }),
        }}
      />
    </>
  );
}

