import { HomeRow } from "../components/HomeRow";
import VenusMaturityPlanner from "../components/VenusMaturityPlanner";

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
    "7th house marriage prediction",
    "venus maturity marriage timing",
    "venus maturity age 24 to 27",
    "navamsha d9 marriage analysis",
    "bhava based marriage prediction",
    "vedic relationship compatibility",
    "online marriage astrology consultation",
    "marriage delay astrology guidance",
    "marriage consultation by date of birth",
    "saptam bhava marriage timing",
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
    images: [
      {
        url: `${SITE_URL}/images/shop1.jpeg`,
        width: 1200,
        height: 630,
        alt: "Marriage prediction consultation guidance",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Marriage Prediction by Date of Birth | AheadTerra",
    description:
      "Practical Vedic astrology guidance for marriage timing, compatibility, and relationship clarity.",
    images: [`${SITE_URL}/images/shop1.jpeg`],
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

  const coreRows = [
    {
      title: "What This Page Helps You With",
      image: "/images/saptam_7th_real.svg",
      imageAlt: "7th house relationship theme",
      points: [
        "Likely timing windows for marriage",
        "Delay indicators and how to plan around them",
        "Compatibility focus areas before commitment",
        "Clear question framework before consultation",
      ],
    },
    {
      title: "Marriage Timing: Venus Maturity Insight",
      image: "/images/navam.jpg",
      imageAlt: "Vedic bhava and timing guidance",
      points: [
        "In marriage analysis, Venus is one of the key relationship planets.",
        "Venus matures from the 24th till the 25th year; around this stage, important relationship developments can happen.",
        "Some practitioners extend this practical maturity window to around 24 to 27 depending on chart context.",
        "If natal Venus is strong, one may meet an important partner. If Venus is challenged, this period often brings a major relationship lesson.",
        "This is also a stage where many people become mature enough for an equal one-to-one relationship.",
      ],
    },
    {
      title: "How Marriage Prediction Works",
      image: "/images/12-house.jpg",
      imageAlt: "12 house style Vedic analysis board",
      points: [
        "A focused reading checks relationship houses, dasha periods, and practical timing alignment.",
        "The goal is clarity and action, not vague statements.",
        "For best accuracy, keep birth date, exact birth time, and birthplace ready before booking.",
      ],
    },
  ];

  return (
    <main style={{ width: "min(1080px, 96vw)", margin: "16px auto 28px", padding: "12px", background: "#ffffff" }}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }} />

      <section style={{ border: "1px solid #dbe4f0", borderRadius: 12, overflow: "hidden", background: "#ffffff" }}>
        <HomeRow
          leftColWidth={230}
          minHeight={170}
          imgSrc="/images/saptam.jpg"
          imgAlt="Marriage prediction by date of birth"
          imgStyle={{ height: 140, maxHeight: 140, objectFit: "cover" }}
          leftContent={<span style={{ fontSize: 11, color: "#475569", fontWeight: 700 }}>Marriage Forecast</span>}
        >
          <h1 style={{ margin: "0 0 8px", color: "#111827", fontSize: 30, lineHeight: 1.2 }}>
            Marriage Prediction by Date of Birth
          </h1>
          <p style={{ margin: 0, color: "#334155", fontSize: 15, lineHeight: 1.6 }}>
            Understand marriage timing, compatibility indicators, and practical next steps through focused Vedic astrology guidance.
          </p>
        </HomeRow>

        {coreRows.map((row) => (
          <div key={row.title}>
            <HomeRow
              leftColWidth={230}
              minHeight={180}
              imgSrc={row.image}
              imgAlt={row.imageAlt}
              imgStyle={{ height: 145, maxHeight: 145, objectFit: "cover" }}
              leftContent={<span style={{ fontSize: 11, color: "#475569", fontWeight: 700 }}>Vedic Guidance</span>}
            >
              <h2 style={{ margin: "0 0 8px", color: "#0f172a", fontSize: 21 }}>{row.title}</h2>
              <ul style={{ margin: 0, paddingLeft: 18, color: "#334155", lineHeight: 1.7 }}>
                {row.points.map((point) => (
                  <li key={point}>{point}</li>
                ))}
              </ul>
            </HomeRow>
            {row.title === "Marriage Timing: Venus Maturity Insight" ? <VenusMaturityPlanner /> : null}
          </div>
        ))}

        {faqItems.map((item, index) => (
          <HomeRow
            key={item.question}
            leftColWidth={230}
            minHeight={145}
            leftContent={<strong style={{ color: "#0f172a", fontSize: 14 }}>{`FAQ ${index + 1}`}</strong>}
          >
            <h3 style={{ margin: "0 0 6px", color: "#0f172a", fontSize: 18 }}>{item.question}</h3>
            <p style={{ margin: 0, color: "#374151", lineHeight: 1.6 }}>{item.answer}</p>
          </HomeRow>
        ))}

        <HomeRow
          leftColWidth={230}
          minHeight={130}
          leftContent={<strong style={{ color: "#0f172a", fontSize: 14 }}>Start Now</strong>}
        >
          <div
            style={{
              margin: "0 0 10px",
              padding: "10px 12px",
              borderRadius: 10,
              border: "1px solid #bfdbfe",
              background: "linear-gradient(180deg, #ffffff 0%, #eff6ff 100%)",
              maxWidth: 560,
            }}
          >
            <p
              style={{
                margin: 0,
                color: "#1e3a8a",
                fontWeight: 700,
                fontSize: 14,
                lineHeight: 1.45,
                fontFamily: "Noto Serif Devanagari, Tiro Devanagari Hindi, serif",
              }}
            >
              क्षणे क्षणे भाग्यं निर्मीयते।
            </p>
            <p style={{ margin: "4px 0 0", color: "#334155", fontSize: 12, lineHeight: 1.45 }}>
              Destiny is shaped in this very moment. Start your focused marriage guidance now.
            </p>
            <img
              src="/images/shop1.jpeg"
              alt="Marriage guidance consultation visual"
              width={560}
              height={260}
              loading="lazy"
              style={{
                width: "100%",
                maxWidth: 560,
                height: "auto",
                marginTop: 8,
                borderRadius: 8,
                border: "1px solid #dbeafe",
                objectFit: "cover",
              }}
            />
          </div>

          <a
            href="https://aheadterra.com/"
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
        </HomeRow>
      </section>
    </main>
  );
}
