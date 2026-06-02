import { HomeRow } from "../components/HomeRow";
import UniversalShareBar from "../components/UniversalShareBar";

export const metadata = {
  title: "D1 (Chandra) Chart Meaning | Marriage & Life Foundation",
  description:
    "Understand D1 (Chandra) chart basics in Vedic astrology and how it is used for marriage timing, compatibility signals, and life direction.",
  alternates: {
    canonical: "/d1-rashi-chart",
  },
};

export default function D1RashiChartPage() {
  const shareUrl = "https://aheadterra.com/d1-rashi-chart";
  const shareImage = "/images/charts/d1-chandra-share.svg";
  const shareChoices = ["d1-chandra-page"];
  const shareImages = {
    "d1-chandra-page": {
      label: "D1 (Chandra) Chart",
      title: "D1 (Chandra) Chart Meaning",
      description: "Moon chart basics in Vedic astrology and marriage context.",
      image: shareImage,
      url: shareUrl,
      copy: `D1 (Chandra) Chart Meaning: ${shareUrl}`,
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
          <div style={{ padding: "12px 14px", borderBottom: "1px solid #e2e8f0", background: "linear-gradient(90deg, #dbeafe 0%, #eff6ff 100%)" }}>
            <p style={{ margin: "0 0 6px", color: "#1d4ed8", fontWeight: 800, fontSize: 12, letterSpacing: 0.3 }}>
              D1 GUIDE
            </p>
            <h1 style={{ margin: 0, color: "#0f172a", fontSize: "clamp(23px, 3vw, 34px)", lineHeight: 1.2 }}>
              D1 (Chandra) Chart: Your Core Life Blueprint
            </h1>
          </div>

          <HomeRow
            leftColWidth={240}
            minHeight={220}
            leftContent={<strong style={{ color: "#1e3a8a" }}>D1 (Chandra) Chart</strong>}
          >
            <UniversalShareBar mode="inline" shareChoices={shareChoices} shareImages={shareImages} shareBaseUrl={shareUrl} />
            <p style={{ margin: "0 0 8px", color: "#1f2937", fontSize: 14, lineHeight: 1.6 }}>
              In Vedic astrology, the D1 (Chandra) chart (also called Rashi chart) is the primary map of personality,
              life direction, and overall karmic foundation. It is the base layer before any advanced divisional analysis.
            </p>
            <p style={{ margin: "0 0 8px", color: "#1f2937", fontSize: 14, lineHeight: 1.6 }}>
              For marriage analysis, D1 helps identify relationship temperament, partnership priorities,
              and broad timing context. It is always read together with D9 for depth and confirmation.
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
