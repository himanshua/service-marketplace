import { HomeRow } from "../components/HomeRow";
import UniversalShareBar from "../components/UniversalShareBar";

const D1_ARIES_URL = "https://aheadterra.com/d1-lagna-aries";

export const metadata = {
  title: "D1 (Lagna) - Aries Lagna",
  description:
    "D1 Aries Lagna page with sample chart explanation, full reading notes, and social share options.",
  alternates: {
    canonical: D1_ARIES_URL,
  },
  openGraph: {
    title: "D1 (Lagna) - Aries Lagna",
    description:
      "D1 Aries Lagna page with sample chart explanation, full reading notes, and social share options.",
    url: D1_ARIES_URL,
    images: [
      {
        url: "https://aheadterra.com/images/charts/d1-aries-lagna-sample-share.svg",
        width: 1200,
        height: 630,
        alt: "D1 Aries Lagna sample chart",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "D1 (Lagna) - Aries Lagna",
    description:
      "D1 Aries Lagna page with sample chart explanation, full reading notes, and social share options.",
    images: ["https://aheadterra.com/images/charts/d1-aries-lagna-sample-share.svg"],
  },
};

export default function D1LagnaAriesPage() {
  return (
    <main style={{ width: "100%", background: "linear-gradient(180deg, #f8fafc 0%, #eff6ff 100%)" }}>
      <div style={{ width: "100%", maxWidth: 1140, margin: "0 auto", padding: "16px 14px 32px" }}>
        <UniversalShareBar
          mode="inline"
          shareChoices={["d1-aries-page"]}
          shareImages={{
            "d1-aries-page": {
              label: "D1 (Lagna) - Aries Lagna",
              title: "D1 (Lagna) - Aries Lagna",
              description:
                "D1 (Lagna) chart basics for Aries Lagna with clear sample interpretation and social sharing.",
              url: D1_ARIES_URL,
              image: "/images/charts/d1-aries-lagna-sample-share.svg",
              copy: `D1 (Lagna) - Aries Lagna: ${D1_ARIES_URL}`,
            },
          }}
          shareBaseUrl={D1_ARIES_URL}
        />

        <HomeRow
          leftColWidth={430}
          minHeight={430}
          label="D1 (LAGNA) SAMPLE"
          leftContent={
            <div
              style={{
                margin: "0 auto",
                width: "min(96vw, 430px)",
                border: "2px solid #111111",
                borderRadius: 6,
                overflow: "hidden",
                background: "#ffffff",
              }}
            >
              <img
                src="/images/charts/d1-aries-lagna-sample-share.svg"
                alt="D1 Aries Lagna sample chart"
                width={420}
                height={420}
                style={{ width: "100%", height: "auto", display: "block" }}
              />
            </div>
          }
        >
          <p
            style={{
              margin: "0 0 6px",
              color: "#1d4ed8",
              fontSize: 12,
              fontWeight: 800,
              letterSpacing: "0.08em",
              textTransform: "uppercase",
            }}
          >
            Aries Lagna
          </p>
          <h1 style={{ margin: "0 0 10px", color: "#0f172a", fontSize: 28, lineHeight: 1.2 }}>
            D1 (Lagna) - Aries Lagna
          </h1>
          <p style={{ margin: "0 0 12px", color: "#334155", fontSize: 14, lineHeight: 1.65 }}>
            This page gives the dedicated Aries Lagna reading flow. The chart stays at the top, the core explanation follows below,
            and extra sections can be added later without changing the URL.
          </p>

          <h2 style={{ margin: "18px 0 8px", color: "#0f172a", fontSize: 18, lineHeight: 1.25 }}>
            1. Core Aries Lagna meaning
          </h2>
          <p style={{ margin: "0 0 10px", color: "#334155", fontSize: 14, lineHeight: 1.65 }}>
            D1 (Lagna) chart is the main birth chart used to judge temperament, life direction, marriage promise,
            and the basic strength of relationship houses. The sample chart stays visible here in a familiar HomeRow block.
          </p>
          <p style={{ margin: "0 0 10px", color: "#334155", fontSize: 14, lineHeight: 1.65 }}>
            House numbers are shown in the standard simple North-Indian template, and each house displays its sign and
            any graha currently placed there.
          </p>

          <h2 style={{ margin: "18px 0 8px", color: "#0f172a", fontSize: 18, lineHeight: 1.25 }}>
            2. What this sample shows
          </h2>
          <p style={{ margin: "0 0 10px", color: "#334155", fontSize: 14, lineHeight: 1.65 }}>
            In this Aries rising sample, Moon in the 2nd house can give a strong face and voice. The 7th from the 2nd house is the 8th house,
            so the partner may show 8th-house traits like privacy or secrecy. Now generate your chart and check where your Moon is.
            Comment here or message me to know more.
          </p>

          <h2 style={{ margin: "18px 0 8px", color: "#0f172a", fontSize: 18, lineHeight: 1.25 }}>
            3. Coming next
          </h2>
          <p style={{ margin: "0 0 12px", color: "#334155", fontSize: 14, lineHeight: 1.65 }}>
            More Aries Lagna content will be added here soon.
          </p>
        </HomeRow>
      </div>
    </main>
  );
}
