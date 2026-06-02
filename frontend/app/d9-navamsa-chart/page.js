import { HomeRow } from "../components/HomeRow";
import UniversalShareBar from "../components/UniversalShareBar";

export const metadata = {
  title: "D9 (Navamsa) Chart Meaning | Marriage Strength & Maturity",
  description:
    "Learn what D9 (Navamsa) chart shows in Vedic astrology for marriage quality, relationship maturity, and long-term partnership outcomes.",
  alternates: {
    canonical: "/d9-navamsa-chart",
  },
};

export default function D9NavamsaChartPage() {
  const shareUrl = "https://aheadterra.com/d9-navamsa-chart";
  const shareImage = "/images/charts/d9-navamsa-share.svg";
  const shareChoices = ["d9-page"];
  const shareImages = {
    "d9-page": {
      label: "D9 (Navamsa) Chart",
      title: "D9 (Navamsa) Chart Meaning",
      description: "Marriage depth and reality in Vedic astrology.",
      image: shareImage,
      url: shareUrl,
      copy: `D9 (Navamsa) Chart Meaning: ${shareUrl}`,
    },
  };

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
          <div style={{ padding: "12px 14px", borderBottom: "1px solid #e2e8f0", background: "linear-gradient(90deg, #dcfce7 0%, #ecfeff 100%)" }}>
            <p style={{ margin: "0 0 6px", color: "#0f766e", fontWeight: 800, fontSize: 12, letterSpacing: 0.3 }}>
              D9 GUIDE
            </p>
            <h1 style={{ margin: 0, color: "#0f172a", fontSize: "clamp(23px, 3vw, 34px)", lineHeight: 1.2 }}>
              D9 (Navamsa) Chart: Marriage Depth and Reality
            </h1>
          </div>

          <HomeRow
            leftColWidth={240}
            minHeight={220}
            leftContent={<strong style={{ color: "#0f766e" }}>D9 / Navamsa Chart</strong>}
          >
            <UniversalShareBar mode="inline" shareChoices={shareChoices} shareImages={shareImages} shareBaseUrl={shareUrl} />
            <p style={{ margin: "0 0 8px", color: "#1f2937", fontSize: 14, lineHeight: 1.6 }}>
              D9 (Navamsa) is the key divisional chart for marriage quality, emotional maturity,
              and long-term relationship strength. It reveals how partnership karma unfolds over time.
            </p>
            <p style={{ margin: "0 0 8px", color: "#1f2937", fontSize: 14, lineHeight: 1.6 }}>
              In practical reading, D9 is used with D1, transits, and Dasha to avoid generic predictions
              and provide clear compatibility and timing guidance.
            </p>
            <a
              href="/"
              style={{ display: "inline-block", textDecoration: "none", border: "1px solid #0f766e", borderRadius: 8, padding: "7px 10px", color: "#0f766e", fontWeight: 700, fontSize: 13 }}
            >
              Back to Marriage Reading Flow
            </a>
          </HomeRow>
        </section>
      </div>
    </main>
  );
}
