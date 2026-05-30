import { HomeRow } from "../components/HomeRow";

export const metadata = {
  title: "D1 (Lagna) Chart Meaning | Vedic Marriage Foundation",
  description:
    "Learn D1 (Lagna) chart basics in Vedic astrology and how it supports marriage timing, compatibility context, and life-direction analysis.",
  alternates: {
    canonical: "/d1-lagna-chart",
  },
};

export default function D1LagnaChartPage() {
  return (
    <main style={{ width: "100%", background: "linear-gradient(180deg, #f8fafc 0%, #eff6ff 100%)" }}>
      <div style={{ width: "100%", maxWidth: 1140, margin: "0 auto", padding: "16px 14px 32px" }}>
        <section
          style={{
            borderRadius: 14,
            border: "1px solid #dbeafe",
            overflow: "hidden",
            boxShadow: "0 14px 32px rgba(15, 23, 42, 0.08)",
            background: "#fff",
          }}
        >
          <div style={{ padding: "12px 14px", borderBottom: "1px solid #e2e8f0", background: "linear-gradient(90deg, #dbeafe 0%, #eff6ff 100%)" }}>
            <p style={{ margin: "0 0 6px", color: "#1d4ed8", fontWeight: 800, fontSize: 12, letterSpacing: 0.3 }}>
              D1 GUIDE
            </p>
            <h1 style={{ margin: 0, color: "#0f172a", fontSize: "clamp(23px, 3vw, 34px)", lineHeight: 1.2 }}>
              D1 (Lagna): Core Chart for Marriage Context
            </h1>
          </div>

          <HomeRow
            leftColWidth={240}
            minHeight={220}
            leftContent={<strong style={{ color: "#1e3a8a" }}>D1 / Lagna Chart</strong>}
          >
            <p style={{ margin: "0 0 8px", color: "#1f2937", fontSize: 14, lineHeight: 1.6 }}>
              D1 (Lagna) is the foundational birth chart in Vedic astrology. It shows personality wiring,
              life priorities, and broad relationship tendencies.
            </p>
            <p style={{ margin: "0 0 8px", color: "#1f2937", fontSize: 14, lineHeight: 1.6 }}>
              In marriage reading, D1 provides the baseline and is interpreted with D9, transits,
              and Dasha timelines to avoid generic one-line predictions.
            </p>
            <a
              href="/"
              style={{ display: "inline-block", textDecoration: "none", border: "1px solid #1d4ed8", borderRadius: 8, padding: "7px 10px", color: "#1d4ed8", fontWeight: 700, fontSize: 13 }}
            >
              Back to Marriage Reading Flow
            </a>
          </HomeRow>
        </section>
      </div>
    </main>
  );
}
