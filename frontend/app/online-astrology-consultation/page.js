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
  return (
    <main
      style={{
        width: "min(1200px, 96vw)",
        margin: "12px auto 28px",
        padding: "14px",
        borderRadius: 16,
        border: "1px solid rgba(217, 119, 6, 0.35)",
        background:
          "linear-gradient(180deg, rgba(255, 255, 255, 0.96) 0%, rgba(248, 250, 252, 0.96) 100%), repeating-linear-gradient(135deg, rgba(148, 163, 184, 0.07) 0, rgba(148, 163, 184, 0.07) 1px, transparent 1px, transparent 11px)",
        boxShadow: "0 18px 42px rgba(15, 23, 42, 0.12)",
      }}
    >
      <header
        style={{
          marginBottom: 14,
          padding: "12px",
          borderRadius: 12,
          background:
            "linear-gradient(130deg, #fff7ed 0%, #fffbeb 45%, #ecfeff 100%)",
          border: "1px solid rgba(217, 119, 6, 0.3)",
        }}
      >
        <p style={{ margin: "0 0 6px", color: "#92400e", fontWeight: 700, fontSize: 12 }}>
          HOME STYLE PAGE
        </p>
        <h1 style={{ margin: "0 0 6px", color: "#0f172a", fontSize: 28, lineHeight: 1.25 }}>
          Online Astrology Consultation
        </h1>
        <p style={{ margin: 0, color: "#334155", lineHeight: 1.65 }}>
          This page is ready in row and column format. Add your writing section by section about what an online astrology consultation can do for you.
        </p>
      </header>

      <section style={{ marginBottom: 14 }}>
        <h2 style={{ margin: "0 0 10px", color: "#1e293b", fontSize: 22 }}>Content Blocks (Row + Column)</h2>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
            gap: 10,
          }}
        >
          <article
            style={{
              borderRadius: 12,
              border: "1px solid #cbd5e1",
              padding: "12px",
              background: "#ffffff",
            }}
          >
            <h3 style={{ margin: "0 0 8px", color: "#0f172a", fontSize: 18 }}>Column 1: Problem</h3>
            <p style={{ margin: 0, color: "#475569", lineHeight: 1.6 }}>
              Write what users are struggling with: marriage timing, career confusion, money decisions, business uncertainty, or relationship clarity.
            </p>
          </article>
          <article
            style={{
              borderRadius: 12,
              border: "1px solid #cbd5e1",
              padding: "12px",
              background: "#ffffff",
            }}
          >
            <h3 style={{ margin: "0 0 8px", color: "#0f172a", fontSize: 18 }}>Column 2: How Consultation Helps</h3>
            <p style={{ margin: 0, color: "#475569", lineHeight: 1.6 }}>
              Explain expected outcomes, method selection (Tarot, KP Horary, Vedic), and practical decision support with clear next steps.
            </p>
          </article>
        </div>
      </section>

      <section
        style={{
          borderRadius: 12,
          border: "1px solid #cbd5e1",
          padding: "12px",
          background: "#f8fafc",
        }}
      >
        <h2 style={{ margin: "0 0 8px", color: "#0f172a", fontSize: 22 }}>Ready for Your Next Content</h2>
        <p style={{ margin: "0 0 8px", color: "#334155", lineHeight: 1.6 }}>
          Tell me your next text, and I will format it directly into this page in your preferred row and column sections.
        </p>
        <p style={{ margin: 0, color: "#1e40af", fontWeight: 700 }}>
          Internal links: <a href="/">Home</a> | <a href="/services">Services</a> | <a href="/tarot">Tarot</a>
        </p>
      </section>
    </main>
  );
}
