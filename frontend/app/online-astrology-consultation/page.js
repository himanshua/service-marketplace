const SITE_URL = "https://astro.aheadterra.com";

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: "Online Astrology Consultation for Love, Career, Marriage and Business | AheadTerra",
  description:
    "Book online astrology consultation for love, marriage, career, money, and business decisions. Get practical Vedic guidance with clear next steps for clients across regions.",
  keywords: [
    "online astrology consultation",
    "astrology consultation online",
    "online astrology consultation worldwide",
    "online astrology consultation EU US Canada",
    "vedic astrology consultation",
    "tarot consultation",
    "career astrology guidance",
    "marriage astrology consultation",
    "business astrology consultation",
    "best astrologer online",
    "Bangalore Venkata Raman",
    "Cheiro",
    "J P Morgan astrology quote",
  ],
  robots: {
    index: true,
    follow: true,
  },
  alternates: {
    canonical: `${SITE_URL}/online-astrology-consultation`,
  },
  openGraph: {
    title: "Online Astrology Consultation for Love, Career, Marriage and Business | AheadTerra",
    description:
      "Get practical online astrology guidance for major life decisions with focused Vedic and predictive consultation.",
    url: `${SITE_URL}/online-astrology-consultation`,
    type: "article",
    siteName: "AheadTerra",
    locale: "en_US",
    images: [
      {
        url: `${SITE_URL}/images/wiki/home_bg_peacock_feathers1.jpg`,
        width: 1200,
        height: 630,
        alt: "AheadTerra online astrology consultation",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Online Astrology Consultation for Love, Career, Marriage and Business | AheadTerra",
    description:
      "Get practical online astrology guidance for love, marriage, career, and business decisions.",
    images: [`${SITE_URL}/images/wiki/home_bg_peacock_feathers1.jpg`],
  },
};

export default function OnlineAstrologyConsultationPage() {
  const faqItems = [
    {
      question: "What can I ask in an online astrology consultation?",
      answer:
        "You can ask about career direction, marriage timing, relationship compatibility, finance, business planning, and personal decision-making windows.",
    },
    {
      question: "Is online consultation as useful as offline consultation?",
      answer:
        "Yes. With accurate birth details and focused questions, online sessions provide clear guidance with practical next steps.",
    },
    {
      question: "How should I prepare before booking?",
      answer:
        "Keep your birth date, exact birth time, and birthplace ready. Also prepare 3 to 5 priority questions to make the session more effective.",
    },
    {
      question: "Do you provide remedies and action plans?",
      answer:
        "Yes. Sessions include practical recommendations such as timing strategy, behavioral guidance, and remedy suggestions where relevant.",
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
        name: "Online Astrology Consultation",
        item: `${SITE_URL}/online-astrology-consultation`,
      },
    ],
  };

  const serviceJsonLd = {
    "@context": "https://schema.org",
    "@type": "Service",
    name: "Online Astrology Consultation",
    provider: {
      "@type": "Organization",
      name: "AheadTerra",
      url: SITE_URL,
    },
    areaServed: "Worldwide",
    serviceType: "Astrology Consultation",
    url: `${SITE_URL}/online-astrology-consultation`,
  };

  const rows = [
    { id: 1, minHeight: 260 },
    { id: 2, minHeight: 220 },
    { id: 3, minHeight: 220 },
    { id: 4, minHeight: 78 },
  ];

  const rowQuotes = [
    {
      name: "J. P. Morgan",
      timeline: "1837-1913",
      birthDate: "17 April 1837",
      lifePathNumber: "4",
      importantNumber: "Birth Day Number: 17/8",
      person: "J. P. Morgan (1837-1913)",
      quote:
        "Millionaires don't use astrology, billionaires do. J. P. Morgan had Kumbha Lagna, with Venus as Yogakaraka exalted in the 2nd house, creating a powerful investment Dhana Yoga. Lagna lord Saturn was also exalted in the 9th house, showing a true right-time, right-place personality. The exalted Sun in the 3rd house shows bright and huge fund transactions for him.",
      wikiUrl: "https://en.wikipedia.org/wiki/J._P._Morgan",
      imageSrc:
        "https://upload.wikimedia.org/wikipedia/commons/thumb/d/d0/J.P._Morgan_%28cropped%29.jpg/500px-J.P._Morgan_%28cropped%29.jpg",
      imageAlt: "J. P. Morgan",
    },
    {
      name: "Cheiro",
      timeline: "1866-1936",
      birthDate: "1 November 1866",
      lifePathNumber: "6",
      importantNumber: "Birth Day Number: 1",
      person: "Cheiro (1866-1936)",
      quote:
        "It becomes a study not contrary to the dictates of reason, but in accordance with those natural laws that we observe in the shaping of even inanimate objects.",
      wikiUrl: "https://en.wikipedia.org/wiki/Cheiro",
      imageSrc: "https://upload.wikimedia.org/wikipedia/en/b/b9/Cheiroy.jpg",
      imageAlt: "Cheiro portrait",
    },
    {
      name: "B. V. Raman",
      timeline: "1912-1998",
      birthDate: "8 August 1912",
      lifePathNumber: "11/2",
      importantNumber: "Birth Day Number: 8",
      person: "B. V. Raman (1912-1998)",
      quote: "Astrology was a science.",
      wikiUrl: "https://en.wikipedia.org/wiki/B._V._Raman",
      imageSrc: "/images/Bangalore_Venkata_Raman.jpg",
      imageAlt: "Bangalore Venkata Raman",
    },
  ];

  return (
    <main
      style={{
        width: "min(980px, 96vw)",
        margin: "14px auto 26px",
        padding: "10px",
        background: "#ffffff",
      }}
    >
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(serviceJsonLd) }}
      />

      <header data-cms-section="hero" style={{ margin: "4px 4px 14px" }}>
        <h1 data-cms-field="title" style={{ fontSize: 28, lineHeight: 1.2, margin: "0 0 8px", color: "#111827" }}>
          Online Astrology Consultation With Practical Guidance
        </h1>
        <p data-cms-field="subtitle" style={{ margin: 0, color: "#374151", fontSize: 15, lineHeight: 1.5 }}>
          This consultation page highlights notable figures linked with astrology and helps you explore focused guidance for career, relationships, marriage, finance, and business decisions.
        </p>
      </header>
      <div style={{ display: "grid", gap: 0 }}>
        {rows.map((row, rowIndex) => {
          const quoteBlock = rowQuotes[rowIndex];
          return (
          <section
            key={`row-${row.id}`}
            style={{
              display: "grid",
              gridTemplateColumns: "180px minmax(0, 1fr)",
              borderTop: rowIndex === 0 ? "2px solid #000" : "0",
              borderBottom: "2px solid #000",
            }}
          >
            <div
              style={{
                minHeight: row.minHeight,
                borderRight: "2px solid #000",
                display: "flex",
                flexDirection: rowIndex < 3 ? "column" : "row",
                alignItems: "center",
                justifyContent: "center",
                fontSize: rowIndex < 3 ? 15 : 38,
                color: "#111827",
                fontWeight: 700,
                fontStyle: rowIndex < 3 ? "normal" : "italic",
                textAlign: "center",
                padding: rowIndex < 3 ? "8px 10px" : "0",
                lineHeight: 1.35,
              }}
            >
              {quoteBlock ? (
                <>
                  <img
                    src={quoteBlock.imageSrc}
                    alt={quoteBlock.imageAlt}
                    loading="lazy"
                    style={{ display: "block", width: "100%", maxWidth: 140, margin: "8px auto 0", borderRadius: 4 }}
                  />
                  <span style={{ display: "block", marginTop: 6, fontWeight: 800, fontSize: 14 }}>
                    {quoteBlock.name}
                  </span>
                  <span style={{ display: "block", marginTop: 1, fontWeight: 700, fontSize: 12 }}>
                    {quoteBlock.timeline}
                  </span>
                  <span style={{ display: "block", marginTop: 5, fontWeight: 600, fontSize: 11 }}>
                    DOB: {quoteBlock.birthDate}
                  </span>
                  <span style={{ display: "block", marginTop: 1, fontWeight: 700, fontSize: 11 }}>
                    Life Path: {quoteBlock.lifePathNumber}
                  </span>
                  <span style={{ display: "block", marginTop: 1, fontWeight: 600, fontSize: 11 }}>
                    {quoteBlock.importantNumber}
                  </span>
                </>
              ) : null}
            </div>
            <div
              style={{
                minHeight: row.minHeight,
                display: "flex",
                flexDirection: rowIndex < 3 ? "column" : "row",
                alignItems: "center",
                justifyContent: "center",
                gap: rowIndex < 3 ? 10 : 0,
                fontSize: rowIndex < 3 ? 30 : 36,
                color: "#111827",
                fontWeight: 700,
                fontStyle: rowIndex < 3 ? "normal" : "italic",
                padding: "8px 12px",
                textAlign: "center",
              }}
            >
              {quoteBlock ? (
                <>
                  <span style={{ display: "block", marginBottom: 6, fontWeight: 800, fontSize: 18 }}>
                    {quoteBlock.person} once said:
                  </span>
                  <span style={{ display: "block", fontStyle: "italic", fontSize: 20, lineHeight: 1.45 }}>
                    {quoteBlock.quote}
                  </span>
                  <a
                    href={quoteBlock.wikiUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ fontSize: 14, color: "#1d4ed8", fontWeight: 700, textDecoration: "underline" }}
                  >
                    View Wikipedia Reference
                  </a>
                  {rowIndex === 0 ? (
                  <a
                    href="https://astro.aheadterra.com/"
                    style={{
                      display: "inline-block",
                      textDecoration: "none",
                      background: "#1d4ed8",
                      color: "#ffffff",
                      borderRadius: 8,
                      padding: "8px 12px",
                      fontSize: 16,
                      fontWeight: 800,
                    }}
                  >
                    Take Consultation Now
                  </a>
                  ) : null}
                </>
              ) : null}
            </div>
          </section>
        );})}
      </div>

      <section style={{ marginTop: 16, border: "2px solid #000", padding: "10px 12px" }}>
        <h2 style={{ margin: "0 0 8px", fontSize: 20, color: "#111827" }}>Important Links</h2>
        <p style={{ margin: "0 0 8px", color: "#374151", fontSize: 14 }}>
          Explore related references and key pages from AheadTerra.
        </p>
        <div style={{ display: "grid", gap: 6 }}>
          <a href="https://en.wikipedia.org/wiki/J._P._Morgan" target="_blank" rel="noopener noreferrer" style={{ color: "#1d4ed8", fontWeight: 700 }}>
            J. P. Morgan on Wikipedia
          </a>
          <a href="https://en.wikipedia.org/wiki/Cheiro" target="_blank" rel="noopener noreferrer" style={{ color: "#1d4ed8", fontWeight: 700 }}>
            Cheiro on Wikipedia
          </a>
          <a href="https://en.wikipedia.org/wiki/B._V._Raman" target="_blank" rel="noopener noreferrer" style={{ color: "#1d4ed8", fontWeight: 700 }}>
            B. V. Raman on Wikipedia
          </a>
          <a href="/astro-home" style={{ color: "#111827", fontWeight: 700 }}>
            Astro Home
          </a>
          <a href="/services" style={{ color: "#111827", fontWeight: 700 }}>
            Services
          </a>
          <a href="/tarot" style={{ color: "#111827", fontWeight: 700 }}>
            Tarot
          </a>
          <a href="/privacy" style={{ color: "#111827", fontWeight: 700 }}>
            Privacy Policy
          </a>
          <a href="/terms" style={{ color: "#111827", fontWeight: 700 }}>
            Terms and Conditions
          </a>
        </div>
      </section>

      <section style={{ marginTop: 16, border: "2px solid #000", padding: "12px" }}>
        <h2 style={{ margin: "0 0 8px", fontSize: 22, color: "#111827" }}>Popular Consultation Topics</h2>
        <p style={{ margin: "0 0 10px", color: "#374151", fontSize: 14, lineHeight: 1.55 }}>
          Explore modern and practical astrology guidance for the areas that matter most in day-to-day life.
        </p>
        <div style={{ display: "grid", gap: 8 }}>
          <a href="/marriage-prediction-by-date-of-birth" style={{ color: "#1d4ed8", fontWeight: 700, textDecoration: "underline" }}>
            Marriage Prediction by Date of Birth
          </a>
          <a href="/services" style={{ color: "#1d4ed8", fontWeight: 700, textDecoration: "underline" }}>
            Career and Business Astrology Guidance
          </a>
          <a href="/online-astrology-consultation" style={{ color: "#1d4ed8", fontWeight: 700, textDecoration: "underline" }}>
            Marriage and Relationship Consultation
          </a>
          <a href="/tarot" style={{ color: "#1d4ed8", fontWeight: 700, textDecoration: "underline" }}>
            Tarot Insights for Current Life Decisions
          </a>
          <a href="/astro-home" style={{ color: "#1d4ed8", fontWeight: 700, textDecoration: "underline" }}>
            Daily Astrology, Transit Trends, and Forecast Updates
          </a>
        </div>
      </section>

      <section style={{ marginTop: 16, border: "2px solid #000", padding: "12px" }}>
        <h2 style={{ margin: "0 0 8px", fontSize: 22, color: "#111827" }}>Why Visitors Choose Online Consultation</h2>
        <div style={{ display: "grid", gap: 8, color: "#374151", fontSize: 14, lineHeight: 1.55 }}>
          <p style={{ margin: 0 }}>
            Fast scheduling, focused sessions, and actionable advice help visitors move from confusion to clarity.
          </p>
          <p style={{ margin: 0 }}>
            Guidance is tailored for modern realities: career switches, remote work stress, relationship timing, and business risk planning.
          </p>
          <p style={{ margin: 0 }}>
            Sessions are designed to be practical, respectful, and easy to follow for first-time and returning users.
          </p>
        </div>
      </section>

      <section data-cms-section="faq" style={{ marginTop: 16, border: "2px solid #000", padding: "12px" }}>
        <h2 style={{ margin: "0 0 8px", fontSize: 22, color: "#111827" }}>Frequently Asked Questions</h2>
        <div data-cms-repeatable="faq" style={{ display: "grid", gap: 8 }}>
          {faqItems.map((item) => (
            <details key={item.question} style={{ border: "1px solid #d1d5db", borderRadius: 6, padding: "8px 10px" }}>
              <summary style={{ cursor: "pointer", fontWeight: 700, color: "#111827" }}>{item.question}</summary>
              <p style={{ margin: "8px 0 0", color: "#374151", fontSize: 14, lineHeight: 1.5 }}>{item.answer}</p>
            </details>
          ))}
        </div>
      </section>

      <section data-cms-section="cta" style={{ marginTop: 16, padding: "8px 2px", textAlign: "center" }}>
        <a
          href="https://astro.aheadterra.com/"
          style={{
            display: "inline-block",
            textDecoration: "none",
            background: "#1d4ed8",
            color: "#ffffff",
            borderRadius: 8,
            padding: "10px 14px",
            fontSize: 16,
            fontWeight: 800,
          }}
        >
          Book Your Online Astrology Consultation
        </a>
      </section>
    </main>
  );
}
