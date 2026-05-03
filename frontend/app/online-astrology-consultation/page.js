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
  const rowCount = 3;
  const columnCount = 6;

  return (
    <main
      style={{
        width: "min(1320px, 98vw)",
        margin: "14px auto 26px",
        padding: "10px",
        background: "#ffffff",
        border: "1px solid #e2e8f0",
        borderRadius: 12,
      }}
    >
      <div style={{ display: "grid", gap: 10 }}>
        {Array.from({ length: rowCount }).map((_, rowIndex) => (
          <section
            key={`row-${rowIndex + 1}`}
            style={{
              display: "grid",
              gridTemplateColumns: `repeat(${columnCount}, minmax(120px, 1fr))`,
              gap: 10,
            }}
          >
            {Array.from({ length: columnCount }).map((_, colIndex) => {
              const isTopLeft = rowIndex === 0 && colIndex === 0;
              return (
                <div
                  key={`r${rowIndex + 1}-c${colIndex + 1}`}
                  style={{
                    minHeight: 96,
                    border: "1px solid #dbe4f0",
                    borderRadius: 10,
                    background: "#ffffff",
                    padding: isTopLeft ? "10px 12px" : "0",
                    display: "flex",
                    alignItems: "flex-start",
                    justifyContent: "flex-start",
                  }}
                >
                  {isTopLeft ? (
                    <h1 style={{ margin: 0, fontSize: 20, lineHeight: 1.3, color: "#0f172a", fontWeight: 800 }}>
                      Online Astrology Consultation
                    </h1>
                  ) : null}
                </div>
              );
            })}
          </section>
        ))}
      </div>
    </main>
  );
}
