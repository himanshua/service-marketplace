import { HomeRow } from "../components/HomeRow";

const SITE_URL = "https://astro.aheadterra.com";
const PAGE_PATH = "/9-graha-in-jyotisha";

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: "9 Graha in Jyotisha | Navagraha Meaning and Practical Use | AheadTerra",
  description:
    "Learn 9 Graha in Jyotisha: Surya, Chandra, Mangala, Budha, Guru, Shukra, Shani, Rahu, and Ketu. Understand practical use for marriage, career, and wealth decisions.",
  keywords: [
    "9 graha in jyotisha",
    "navagraha meaning",
    "rahu ketu in vedic astrology",
    "shukra venus marriage timing",
    "shani career timing",
    "jyotisha graha analysis",
  ],
  alternates: {
    canonical: `${SITE_URL}${PAGE_PATH}`,
  },
  robots: {
    index: true,
    follow: true,
  },
  openGraph: {
    title: "9 Graha in Jyotisha | AheadTerra",
    description:
      "Practical 9 Graha guide for marriage, relationship, career, and finance timing in Jyotishavidya.",
    url: `${SITE_URL}${PAGE_PATH}`,
    type: "article",
    siteName: "AheadTerra",
  },
};

export default function NineGrahaPage() {
  const grahaRows = [
    {
      title: "Surya (Sun)",
      meaning: "Authority, vitality, ego-direction, father principle, leadership clarity.",
    },
    {
      title: "Chandra (Moon)",
      meaning: "Mind, emotional rhythm, nurturing behavior, daily psychological stability.",
    },
    {
      title: "Mangala (Mars)",
      meaning: "Action energy, courage, conflict style, initiative and execution force.",
    },
    {
      title: "Budha (Mercury)",
      meaning: "Communication, learning, trade, analysis, and decision intelligence.",
    },
    {
      title: "Guru (Jupiter)",
      meaning: "Wisdom, expansion, dharma guidance, ethics, and blessings in growth.",
    },
    {
      title: "Shukra (Venus)",
      meaning: "Relationship quality, attraction, comfort, aesthetics, and marriage dynamics.",
    },
    {
      title: "Shani (Saturn)",
      meaning: "Responsibility, karmic pressure, maturity, discipline, and time-bound outcomes.",
    },
    {
      title: "Rahu",
      meaning: "Amplification, obsession, unconventional desire, sudden worldly acceleration.",
    },
    {
      title: "Ketu",
      meaning: "Detachment, spiritualization, past-pattern release, and internalization.",
    },
  ];

  return (
    <main style={{ width: "min(1080px, 96vw)", margin: "16px auto 28px", padding: "12px", background: "#ffffff" }}>
      <section style={{ border: "1px solid #dbe4f0", borderRadius: 12, overflow: "hidden", background: "#ffffff" }}>
        <HomeRow
          leftColWidth={240}
          minHeight={190}
          imgSrc="/images/9-planets.png"
          imgAlt="9 graha in jyotisha"
          imgStyle={{ height: 160, maxHeight: 160, objectFit: "contain" }}
          leftContent={<strong style={{ color: "#0f172a", fontSize: 14 }}>Jyotishavidya Core Topic</strong>}
        >
          <h1 style={{ margin: "0 0 8px", color: "#111827", fontSize: 30, lineHeight: 1.2 }}>9 Graha in Jyotisha</h1>
          <p style={{ margin: 0, color: "#334155", fontSize: 15, lineHeight: 1.65 }}>
            Navagraha means 7 classical planets plus Rahu and Ketu. In practical Jyotisha consultation, graha strength and timing are interpreted with bhava,
            rashi, dasha, and transit context.
          </p>
        </HomeRow>

        <HomeRow leftColWidth={240} minHeight={200} leftContent={<strong style={{ color: "#0f172a", fontSize: 14 }}>Navagraha Overview</strong>}>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 8 }}>
            {grahaRows.map((row) => (
              <div key={row.title} style={{ border: "1px solid #e2e8f0", borderRadius: 10, padding: "8px 9px", background: "#f8fbff" }}>
                <p style={{ margin: "0 0 4px", color: "#0f172a", fontWeight: 800, fontSize: 14 }}>{row.title}</p>
                <p style={{ margin: 0, color: "#334155", fontSize: 12, lineHeight: 1.55 }}>{row.meaning}</p>
              </div>
            ))}
          </div>
        </HomeRow>

        <HomeRow leftColWidth={240} minHeight={160} leftContent={<strong style={{ color: "#0f172a", fontSize: 14 }}>Apply to Life Areas</strong>}>
          <ul style={{ margin: 0, paddingLeft: 18, color: "#334155", lineHeight: 1.7 }}>
            <li>Marriage and relationship timing: Venus, Moon, 7th-house links, and dasha support.</li>
            <li>Career and profession timing: Sun, Saturn, 10th-house factors, and transit triggers.</li>
            <li>Money and business patterning: Jupiter, Mercury, 2nd/11th house indicators.</li>
          </ul>
          <p style={{ margin: "10px 0 0", color: "#1e40af", fontWeight: 700 }}>
            Next steps: use this with <a href="/16-7th-house-marriage-vedic-astrology">7th house marriage timing</a>, <a href="/20">10th house career</a>, and <a href="/marriage-prediction-by-date-of-birth">marriage prediction by date of birth</a>.
          </p>
        </HomeRow>

        <HomeRow leftColWidth={240} minHeight={130} leftContent={<strong style={{ color: "#0f172a", fontSize: 14 }}>Consultation</strong>}>
          <a
            href="https://aheadterra.com/"
            style={{
              display: "inline-block",
              textDecoration: "none",
              background: "#1d4ed8",
              color: "#ffffff",
              borderRadius: 10,
              padding: "10px 14px",
              fontWeight: 800,
            }}
          >
            Start Consultation Booking
          </a>
        </HomeRow>
      </section>
    </main>
  );
}
