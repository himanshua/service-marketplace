import { HomeRow } from "../components/HomeRow";
import UniversalShareBar from "../components/UniversalShareBar";

const PAGE_URL = "https://aheadterra.com/Gamini - Jaimini Karak";

export const metadata = {
  title: "Gamini - Jaimini Karak",
  description:
    "Marriage reading support using Jaimini karaka logic alongside D1 Lagna, D1 Chandra, and D9 Navamsa review.",
  alternates: {
    canonical: PAGE_URL,
  },
  openGraph: {
    title: "Gamini - Jaimini Karak",
    description:
      "Marriage reading support using Jaimini karaka logic alongside D1 Lagna, D1 Chandra, and D9 Navamsa review.",
    url: PAGE_URL,
    images: [
      {
        url: "https://aheadterra.com/images/charts/d1-aries-lagna-sample-share.svg",
        width: 1200,
        height: 630,
        alt: "Gamini - Jaimini Karak",
      },
    ],
  },
};

export default function GaminiJaiminiKarakPage() {
  return (
    <main style={{ width: "100%", background: "linear-gradient(180deg, #f8fafc 0%, #eef2ff 100%)" }}>
      <div style={{ width: "100%", maxWidth: 1140, margin: "0 auto", padding: "16px 14px 32px" }}>
        <UniversalShareBar
          mode="inline"
          shareChoices={["gamini-jaimini-karak"]}
          shareImages={{
            "gamini-jaimini-karak": {
              label: "Gamini - Jaimini Karak",
              title: "Gamini - Jaimini Karak",
              description:
                "Jaimini karaka insight for marriage reading with D1 Lagna, D1 Chandra, and D9 Navamsa support.",
              url: PAGE_URL,
              image: "/images/charts/d1-aries-lagna-sample-share.svg",
              copy: `Gamini - Jaimini Karak: ${PAGE_URL}`,
            },
          }}
          shareBaseUrl={PAGE_URL}
        />

        <HomeRow
          leftColWidth={380}
          minHeight={360}
          label="JAIMINI KARAK"
          leftContent={
            <div
              style={{
                border: "2px solid #111827",
                borderRadius: 10,
                padding: "14px 14px 12px",
                background: "#ffffff",
              }}
            >
              <h2 style={{ margin: "0 0 10px", color: "#0f172a", fontSize: 22, lineHeight: 1.25 }}>
                Why this page
              </h2>
              <p style={{ margin: 0, color: "#334155", fontSize: 14, lineHeight: 1.7 }}>
                This section highlights Jaimini karaka logic as an additional marriage-reading layer beside D1,
                Chandra Lagna, and D9 confirmation.
              </p>
            </div>
          }
        >
          <h1 style={{ margin: "0 0 10px", color: "#0f172a", fontSize: 30, lineHeight: 1.2 }}>
            Gamini - Jaimini Karak
          </h1>
          <p style={{ margin: "0 0 10px", color: "#334155", fontSize: 15, lineHeight: 1.7 }}>
            Jaimini karakas add another relationship filter by identifying the key significators that shape spouse,
            partnership dynamics, and long-term compatibility.
          </p>
          <p style={{ margin: "0 0 12px", color: "#1f2937", fontSize: 15, lineHeight: 1.7 }}>
            Core reading flow:
            <a href="https://aheadterra.com/d1-lagna-chart" style={{ color: "#1d4ed8", marginLeft: 6 }}>D1 (Lagna)</a>
            <span> / </span>
            <a href="https://aheadterra.com/d1-rashi-chart" style={{ color: "#1d4ed8" }}>D1 (Chandra)</a>
            <span> / </span>
            <a href="https://aheadterra.com/d9-navamsa-chart" style={{ color: "#1d4ed8" }}>D9 (Navamsa)</a>
          </p>
          <p style={{ margin: "0 0 12px", color: "#334155", fontSize: 14, lineHeight: 1.7 }}>
            For the classical base behind this reading style, also study
            <a href="https://aheadterra.com/Brihat Parashara Hora Shastra (BPHS)" style={{ color: "#1d4ed8", fontWeight: 700, marginLeft: 6 }}>
              Brihat Parashara Hora Shastra (BPHS)
            </a>
            <span>.</span>
          </p>

          <h2 style={{ margin: "18px 0 8px", color: "#0f172a", fontSize: 20, lineHeight: 1.25 }}>
            How Jaimini karak helps
          </h2>
          <p style={{ margin: "0 0 10px", color: "#334155", fontSize: 14, lineHeight: 1.7 }}>
            Dara Karaka and other Jaimini karakas help narrow spouse tendencies, commitment patterns, and the type of
            relational lessons repeated across time.
          </p>
          <p style={{ margin: "0 0 10px", color: "#334155", fontSize: 14, lineHeight: 1.7 }}>
            This page is kept simple for now and can be expanded with karaka definitions, marriage case examples,
            and chart-reading rules as needed.
          </p>
        </HomeRow>
      </div>
    </main>
  );
}