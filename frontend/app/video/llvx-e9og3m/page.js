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

  return (
    <main
      style={{
        maxWidth: 980,
        margin: "14px auto 28px",
        padding: "0 14px 40px",
      }}
    >
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(videoJsonLd) }} />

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
          `llVx_e9og3M`. Watch the full video below, then continue to your personalized consultation if you want
          guidance based on your own chart.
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
      </section>
    </main>
  );
}
