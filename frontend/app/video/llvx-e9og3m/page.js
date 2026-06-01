export const metadata = {
  title: "llVx_e9og3M Video Content Page | AheadTerra",
  description:
    "Watch the llVx_e9og3M astrology video content page in simple English for USA viewers. Then continue to booking if you want personalized guidance.",
  keywords: [
    "USA astrology video",
    "astrology reading USA",
    "simple English astrology",
    "online astrology consultation",
    "AheadTerra",
  ],
  openGraph: {
    title: "llVx_e9og3M Video Content Page | AheadTerra",
    description:
      "Watch this astrology video insight for USA viewers in simple English and continue with a personalized reading.",
    url: "https://aheadterra.com/video/llvx-e9og3m",
    type: "website",
    images: [
      {
        url: "https://i.ytimg.com/vi/llVx_e9og3M/hqdefault.jpg",
        width: 480,
        height: 360,
        alt: "USA astrology video insight",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "llVx_e9og3M Video Content Page | AheadTerra",
    description:
      "Simple English video insight for USA viewers. Watch now and continue to personalized astrology guidance.",
    images: ["https://i.ytimg.com/vi/llVx_e9og3M/hqdefault.jpg"],
  },
  alternates: {
    canonical: "https://aheadterra.com/video/llvx-e9og3m",
  },
};

const videoWatchHref =
  "https://www.youtube.com/watch?v=llVx_e9og3M&list=PLMGp3lSkyJrcipxnytq0N8c25wc3cZ6xp&index=4&pp=iAQBsAgC";
const videoEmbedHref = "https://www.youtube-nocookie.com/embed/llVx_e9og3M?rel=0";
const videoTopicTitle = "Understanding Viparita Raja Yoga with an example of Donald Trump";

const transcriptStyleNotes = [
  {
    heading: "What this yoga means in simple words",
    text:
      "Viparita Raja Yoga is often discussed as a reversal pattern where difficult houses can still produce rise, protection, or sudden support under specific chart conditions.",
  },
  {
    heading: "Why this example is used",
    text:
      "The video uses Donald Trump as a practical case so learners can see how a concept is tested on a known public chart instead of only reading textbook definitions.",
  },
  {
    heading: "How to read without overpromising",
    text:
      "The core learning is to check combinations, timing, and supporting factors together. A single yoga name should not be read in isolation for final prediction.",
  },
  {
    heading: "Timing and result quality",
    text:
      "Results are usually tied to periods and context. Strength, dignity, aspects, and overall chart balance decide how strongly the yoga can manifest.",
  },
];

const videoFaq = [
  {
    q: "Is this a word-for-word transcript?",
    a: "This page provides transcript-style study notes in simple English for faster reading. For exact word-by-word text, open the transcript directly on YouTube.",
  },
  {
    q: "Who is this page for?",
    a: "It is made for USA viewers and beginners who want clear language without heavy technical jargon.",
  },
  {
    q: "Can I request a personal reading after watching?",
    a: "Yes. Use the booking button to share your birth details and your main question for a personalized reading.",
  },
];

export default function VideoLlvxPage() {
  const videoJsonLd = {
    "@context": "https://schema.org",
    "@type": "VideoObject",
    name: "llVx_e9og3M Video Content Page",
    description:
      "Astrology video insight in simple English for USA viewers, with clear next steps for personalized guidance.",
    embedUrl: videoEmbedHref,
    contentUrl: videoWatchHref,
    url: videoWatchHref,
    thumbnailUrl: ["https://i.ytimg.com/vi/llVx_e9og3M/hqdefault.jpg"],
    publisher: {
      "@type": "Organization",
      name: "AheadTerra",
      url: "https://aheadterra.com",
    },
    potentialAction: {
      "@type": "WatchAction",
      target: videoWatchHref,
    },
  };

  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: videoFaq.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.a,
      },
    })),
  };

  return (
    <main
      style={{
        maxWidth: 980,
        margin: "14px auto 28px",
        padding: "0 14px 40px",
      }}
    >
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(videoJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }} />

      <section
        style={{
          background: "#ffffff",
          border: "1px solid #dbeafe",
          borderRadius: 16,
          padding: 16,
          boxShadow: "0 10px 22px rgba(15, 23, 42, 0.08)",
        }}
      >
        <h1 style={{ margin: "0 0 8px", color: "#111827", fontSize: "clamp(24px, 3vw, 34px)", lineHeight: 1.18 }}>
          llVx_e9og3M Video Content Page
        </h1>
        <p style={{ margin: "0 0 12px", color: "#4b5563", fontSize: 15, lineHeight: 1.65 }}>
          This page is designed for USA viewers in simple English and is built for your requested YouTube video
          llVx_e9og3M. Watch the full video below, then read the transcript-style notes, key takeaways, and FAQ.
        </p>
        <p style={{ margin: "0 0 12px", color: "#1f2937", fontSize: 14.5, lineHeight: 1.65, fontWeight: 600 }}>
          Video topic: {videoTopicTitle}
        </p>

        <div
          style={{
            position: "relative",
            width: "100%",
            paddingTop: "56.25%",
            borderRadius: 14,
            overflow: "hidden",
            border: "1px solid #bfdbfe",
            background: "#0f172a",
          }}
        >
          <iframe
            src={videoEmbedHref}
            title="llVx_e9og3M Video Content Page"
            loading="lazy"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen
            style={{
              position: "absolute",
              inset: 0,
              width: "100%",
              height: "100%",
              border: 0,
            }}
          />
        </div>

        <div style={{ marginTop: 12, display: "flex", flexWrap: "wrap", gap: 8 }}>
          <a
            href={videoWatchHref}
            target="_blank"
            rel="noreferrer"
            style={{
              textDecoration: "none",
              background: "#0f9d58",
              color: "#ffffff",
              borderRadius: 999,
              padding: "10px 14px",
              fontWeight: 700,
              fontSize: 14,
            }}
          >
            Open on YouTube
          </a>
          <a
            href="/?offer=home_offer_marriage_timing#consultation-full-name"
            style={{
              textDecoration: "none",
              background: "#ffffff",
              color: "#111827",
              borderRadius: 999,
              padding: "10px 14px",
              fontWeight: 700,
              fontSize: 14,
              border: "1px solid #dbeafe",
            }}
          >
            Continue to Booking
          </a>
        </div>

        <div
          style={{
            marginTop: 16,
            padding: 14,
            borderRadius: 14,
            border: "1px solid #dbeafe",
            background: "linear-gradient(180deg, #ffffff 0%, #f8fbff 100%)",
          }}
        >
          <h2 style={{ margin: "0 0 8px", color: "#111827", fontSize: "clamp(20px, 2.3vw, 27px)", lineHeight: 1.25 }}>
            Simple Summary
          </h2>
          <p style={{ margin: "0 0 8px", color: "#4b5563", fontSize: 14.5, lineHeight: 1.65 }}>
            This video explains Viparita Raja Yoga using a public chart example. The practical goal is to understand
            when difficult placements can still produce rise, support, or major life shifts.
          </p>
          <p style={{ margin: 0, color: "#4b5563", fontSize: 14.5, lineHeight: 1.65 }}>
            For learners, the biggest takeaway is method: judge combinations and timing together, not one yoga label
            in isolation.
          </p>
        </div>

        <div
          style={{
            marginTop: 12,
            padding: 14,
            borderRadius: 14,
            border: "1px solid #dbeafe",
            background: "#ffffff",
          }}
        >
          <h2 style={{ margin: "0 0 8px", color: "#111827", fontSize: "clamp(20px, 2.3vw, 27px)", lineHeight: 1.25 }}>
            Transcript-Style Notes
          </h2>
          <p style={{ margin: "0 0 10px", color: "#6b7280", fontSize: 13.5, lineHeight: 1.55 }}>
            Clean notes for readability. For exact wording, use the transcript option on YouTube.
          </p>
          <div style={{ display: "grid", gap: 10 }}>
            {transcriptStyleNotes.map((item) => (
              <div key={item.heading} style={{ border: "1px solid #e5e7eb", borderRadius: 12, padding: "10px 11px" }}>
                <h3 style={{ margin: "0 0 4px", color: "#111827", fontSize: 15, lineHeight: 1.35 }}>{item.heading}</h3>
                <p style={{ margin: 0, color: "#4b5563", fontSize: 14, lineHeight: 1.6 }}>{item.text}</p>
              </div>
            ))}
          </div>
        </div>

        <div
          style={{
            marginTop: 12,
            padding: 14,
            borderRadius: 14,
            border: "1px solid #dbeafe",
            background: "#ffffff",
          }}
        >
          <h2 style={{ margin: "0 0 8px", color: "#111827", fontSize: "clamp(20px, 2.3vw, 27px)", lineHeight: 1.25 }}>
            FAQ
          </h2>
          <div style={{ display: "grid", gap: 10 }}>
            {videoFaq.map((item) => (
              <div key={item.q} style={{ border: "1px solid #e5e7eb", borderRadius: 12, padding: "10px 11px" }}>
                <h3 style={{ margin: "0 0 4px", color: "#111827", fontSize: 15, lineHeight: 1.35 }}>{item.q}</h3>
                <p style={{ margin: 0, color: "#4b5563", fontSize: 14, lineHeight: 1.6 }}>{item.a}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
