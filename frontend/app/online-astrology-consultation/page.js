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
    { id: 1, minHeight: 126 },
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
                alignItems: "center",
                justifyContent: "center",
                fontSize: rowIndex === 0 ? 20 : 38,
                color: "#111827",
                fontWeight: 700,
                fontStyle: "italic",
                textAlign: "center",
                padding: rowIndex === 0 ? "8px 10px" : "0",
              }}
            >
              {rowIndex === 0 ? "Millionaires don’t use astrology, but billionaires do." : "image"}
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
              {rowIndex === 0 ? "Online Astrology Consultation" : "content"}
            </div>
          </section>
        ))}
      </div>
    </main>
  );
}
