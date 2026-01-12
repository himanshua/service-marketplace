export default function Head() {
  const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://aheadterra.com";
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
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(seoJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />
    </>
  );
}
