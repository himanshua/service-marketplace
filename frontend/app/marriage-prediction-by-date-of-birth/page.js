const SITE_URL = "https://astro.aheadterra.com";

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: "Marriage Prediction by Date of Birth | Vedic Astrology Guidance | AheadTerra",
  description:
    "Get marriage prediction by date of birth with practical Vedic astrology guidance. Understand timing windows, compatibility factors, and actionable next steps.",
  keywords: [
    "marriage prediction by date of birth",
    "marriage prediction astrology",
    "marriage timing prediction",
    "vedic marriage prediction",
    "kundli marriage prediction",
    "relationship and marriage guidance",
  ],
  robots: {
    index: true,
    follow: true,
  },
  alternates: {
    canonical: `${SITE_URL}/marriage-prediction-by-date-of-birth`,
  },
  openGraph: {
    title: "Marriage Prediction by Date of Birth | AheadTerra",
    description:
      "Know your likely marriage timing and compatibility indicators with focused astrology guidance.",
    url: `${SITE_URL}/marriage-prediction-by-date-of-birth`,
    type: "article",
    siteName: "AheadTerra",
  },
  twitter: {
    card: "summary_large_image",
    title: "Marriage Prediction by Date of Birth | AheadTerra",
    description:
      "Practical Vedic astrology guidance for marriage timing, compatibility, and relationship clarity.",
  },
};

export default function MarriagePredictionByDobPage() {
  const faqItems = [
    {
      question: "Can date of birth help predict marriage timing?",
      answer:
        "Yes. Astrology uses birth date, time, and place to assess timing periods, relationship houses, and supportive or delaying factors.",
    },
    {
      question: "Do I need exact birth time for marriage prediction?",
      answer:
        "Exact birth time improves accuracy. If time is unknown, directional guidance can still be given with careful assumptions.",
    },
    {
      question: "What details should I share before booking?",
      answer:
        "Share your birth date, birth time, birthplace, and your specific marriage or relationship question for a focused reading.",
    },
  ];

  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqItems.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.answer,
      },
    })),
  };

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "Home",
        item: `${SITE_URL}/`,
      },
      {
        "@type": "ListItem",
        position: 2,
        name: "Marriage Prediction by Date of Birth",
        item: `${SITE_URL}/marriage-prediction-by-date-of-birth`,
      },
    ],
  };

  return (
    <main style={{ width: "min(920px, 96vw)", margin: "16px auto 28px", padding: "12px", background: "#ffffff" }}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }} />

      <header style={{ margin: "4px 4px 12px" }}>
        <h1 style={{ margin: "0 0 8px", color: "#111827", fontSize: 30, lineHeight: 1.2 }}>
          Marriage Prediction by Date of Birth
        </h1>
        <p style={{ margin: 0, color: "#334155", fontSize: 15, lineHeight: 1.6 }}>
          Understand marriage timing, compatibility indicators, and practical next steps through focused Vedic astrology guidance.
        </p>
      </header>

      <section style={{ border: "1px solid #dbe4f0", borderRadius: 12, padding: "12px", background: "#f8fbff" }}>
        <h2 style={{ margin: "0 0 8px", color: "#0f172a", fontSize: 22 }}>What This Page Helps You With</h2>
        <ul style={{ margin: 0, paddingLeft: 18, color: "#334155", lineHeight: 1.7 }}>
          <li>Likely timing windows for marriage</li>
          <li>Delay indicators and how to plan around them</li>
          <li>Compatibility focus areas before commitment</li>
          <li>Clear question framework before consultation</li>
        </ul>
      </section>

      <section style={{ marginTop: 14, border: "1px solid #dbe4f0", borderRadius: 12, padding: "12px", background: "#ffffff" }}>
        <h2 style={{ margin: "0 0 8px", color: "#0f172a", fontSize: 21 }}>How Marriage Prediction Works</h2>
        <p style={{ margin: "0 0 8px", color: "#334155", lineHeight: 1.65 }}>
          A focused reading checks relationship houses, dasha periods, and practical timing alignment. The goal is clarity and action, not vague statements.
        </p>
        <p style={{ margin: 0, color: "#334155", lineHeight: 1.65 }}>
          For best accuracy, keep birth date, exact birth time, and birthplace ready before booking.
        </p>
      </section>

      <section style={{ marginTop: 14, border: "1px solid #dbe4f0", borderRadius: 12, padding: "12px", background: "#ffffff" }}>
        <h2 style={{ margin: "0 0 8px", color: "#0f172a", fontSize: 21 }}>Frequently Asked Questions</h2>
        <div style={{ display: "grid", gap: 8 }}>
          {faqItems.map((item) => (
            <details key={item.question} style={{ border: "1px solid #e2e8f0", borderRadius: 8, padding: "8px 10px" }}>
              <summary style={{ cursor: "pointer", fontWeight: 700, color: "#111827" }}>{item.question}</summary>
              <p style={{ margin: "8px 0 0", color: "#374151", lineHeight: 1.6 }}>{item.answer}</p>
            </details>
          ))}
        </div>
      </section>

      <section style={{ marginTop: 16, textAlign: "center" }}>
        <a
          href="https://astro.aheadterra.com/online-astrology-consultation"
          style={{
            display: "inline-block",
            textDecoration: "none",
            background: "#1d4ed8",
            color: "#ffffff",
            borderRadius: 10,
            padding: "10px 14px",
            fontWeight: 800,
          }}
        >
          Start Marriage Consultation Booking
        </a>
      </section>
    </main>
  );
}
