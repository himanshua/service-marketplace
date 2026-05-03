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
    { id: 2, minHeight: 78 },
    { id: 3, minHeight: 78 },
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
        {rows.map((row, rowIndex) => (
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
                flexDirection: rowIndex === 0 ? "column" : "row",
                alignItems: "center",
                justifyContent: "center",
                fontSize: rowIndex === 0 ? 15 : 38,
                color: "#111827",
                fontWeight: 700,
                fontStyle: rowIndex === 0 ? "normal" : "italic",
                textAlign: "center",
                padding: rowIndex === 0 ? "8px 10px" : "0",
                lineHeight: 1.35,
              }}
            >
              {rowIndex === 0 ? (
                <>
                  <span style={{ display: "block", marginBottom: 6, fontWeight: 800 }}>
                    Why online astrology consultation
                  </span>
                  <span style={{ display: "block", fontStyle: "italic" }}>
                    Millionaires don’t use astrology, but billionaires do.
                  </span>
                  <img
                    src="https://upload.wikimedia.org/wikipedia/commons/thumb/d/d0/J.P._Morgan_%28cropped%29.jpg/500px-J.P._Morgan_%28cropped%29.jpg"
                    alt="J. P. Morgan"
                    loading="lazy"
                    style={{ display: "block", width: "100%", maxWidth: 130, margin: "8px auto 0", borderRadius: 4 }}
                  />
                  <span style={{ display: "block", marginTop: 4, fontWeight: 700 }}>
                    J. P. Morgan
                  </span>
                </>
              ) : null}
            </div>
            <div
              style={{
                minHeight: row.minHeight,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: rowIndex === 0 ? 38 : 36,
                color: "#111827",
                fontWeight: 700,
                fontStyle: "italic",
                padding: "8px 12px",
                textAlign: "center",
              }}
            >
              {rowIndex === 0 ? "Online Astrology Consultation" : null}
            </div>
          </section>
        ))}
      </div>
    </main>
  );
}
