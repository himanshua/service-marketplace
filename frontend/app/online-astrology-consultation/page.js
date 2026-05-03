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
      person: "J. P. Morgan (1837-1913)",
      quote: "Millionaires don’t use astrology, but billionaires do.",
      imageSrc:
        "https://upload.wikimedia.org/wikipedia/commons/thumb/d/d0/J.P._Morgan_%28cropped%29.jpg/500px-J.P._Morgan_%28cropped%29.jpg",
      imageAlt: "J. P. Morgan",
    },
    {
      name: "Cheiro",
      timeline: "1866-1936",
      person: "Cheiro (1866-1936)",
      quote:
        "It becomes a study not contrary to the dictates of reason, but in accordance with those natural laws that we observe in the shaping of even inanimate objects.",
      imageSrc: "https://upload.wikimedia.org/wikipedia/en/b/b9/Cheiroy.jpg",
      imageAlt: "Cheiro portrait",
    },
    {
      name: "B. V. Raman",
      timeline: "1912-1998",
      person: "B. V. Raman (1912-1998)",
      quote: "Astrology was a science.",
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
                  <span style={{ display: "block", marginBottom: 2, fontWeight: 800, fontSize: 14 }}>
                    {quoteBlock.name}
                  </span>
                  <span style={{ display: "block", marginBottom: 6, fontWeight: 700, fontSize: 12 }}>
                    {quoteBlock.timeline}
                  </span>
                  <img
                    src={quoteBlock.imageSrc}
                    alt={quoteBlock.imageAlt}
                    loading="lazy"
                    style={{ display: "block", width: "100%", maxWidth: 140, margin: "8px auto 0", borderRadius: 4 }}
                  />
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
    </main>
  );
}
