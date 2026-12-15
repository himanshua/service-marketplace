import { HomeRow } from "../components/HomeRow";

const SITE_URL = "https://astro.aheadterra.com";
const PAGE_PATH = "/9-graha-in-jyotisha-main-page";
const PAGE_URL = `${SITE_URL}${PAGE_PATH}`;
const OG_IMAGE = "/images/9-planets.png";

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: "9-graha-in-jyotisha Main Page | Navagraha Meaning and Practical Use | AheadTerra",
  description:
    "Learn 9 Graha in Jyotisha: Surya, Chandra, Mangala, Budha, Guru, Shukra, Shani, Rahu, and Ketu. Understand practical use for marriage, career, and wealth decisions.",
  keywords: [
    "9 graha in jyotisha",
    "jyotisha topics",
    "navagraha meaning",
    "surya chandra mangala budha guru shukra shani rahu ketu",
    "graha and bhava analysis",
    "vimshottari dasha and graha timing",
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
    title: "9-graha-in-jyotisha Main Page | AheadTerra",
    description:
      "Practical 9 Graha guide for marriage, relationship, career, and finance timing in Jyotishavidya.",
    url: PAGE_URL,
    type: "article",
    siteName: "AheadTerra",
    images: [
      {
        url: OG_IMAGE,
        width: 1200,
        height: 630,
        alt: "9 Graha in Jyotisha",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "9-graha-in-jyotisha Main Page | AheadTerra",
    description: "Understand Navagraha meaning with practical links to marriage, career, and timing pages.",
    images: [OG_IMAGE],
  },
};

export default function NineGrahaMainPage() {
  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: "https://aheadterra.com/" },
      { "@type": "ListItem", position: 2, name: "9-graha-in-jyotisha Main Page", item: PAGE_URL },
    ],
  };

  const articleJsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: "9-graha-in-jyotisha Main Page",
    description:
      "Learn Surya, Chandra, Mangala, Budha, Guru, Shukra, Shani, Rahu, and Ketu with practical Jyotisha application.",
    mainEntityOfPage: PAGE_URL,
    image: [`${SITE_URL}${OG_IMAGE}`],
    author: { "@type": "Person", name: "Himanshu Tiwari" },
    publisher: { "@type": "Organization", name: "AheadTerra" },
  };

  const grahaRows = [
    {
      title: "Surya (Sun)",
      meaning: "Authority, vitality, ego-direction, father principle, leadership clarity.",
      dimensionLine: "[Surya] - Dimension 7: creation, light, authority, vitality, purpose, identity, will",
      href: "/20",
      linkLabel: "Relevant page: Dasham Bhava (career and karma)",
    },
    {
      title: "Chandra (Moon)",
      meaning: "Mind, emotional rhythm, nurturing behavior, daily psychological stability.",
      dimensionLine: "[Chandra] - Dimension 6: intuition, emotion, memory, nurturing, rhythm, sensitivity",
      href: "/17",
      linkLabel: "Relevant page: Chandra and Nakshatra focus",
    },
    {
      title: "Mangala (Mars)",
      meaning: "Action energy, courage, conflict style, initiative and execution force.",
      dimensionLine: "[Kuja] - Dimension 3: action, courage, desire",
      href: "/15-6th-house-ari-bhava-vedic-astrology",
      linkLabel: "Relevant page: Ari Bhava (effort, challenge, overcoming)",
    },
    {
      title: "Budha (Mercury)",
      meaning: "Communication, learning, trade, analysis, and decision intelligence.",
      dimensionLine: "[Budha] - Dimension 5: thinking, speaking, learning, analysis, logic",
      href: "/services",
      linkLabel: "Relevant page: practical consultation services",
    },
    {
      title: "Guru (Jupiter)",
      meaning: "Wisdom, expansion, dharma guidance, ethics, and blessings in growth.",
      dimensionLine: "[Guru] - Dimension 2: expansion, guidance",
      href: "/19",
      linkLabel: "Relevant page: Navam Bhava (dharma and fortune)",
    },
    {
      title: "Shukra (Venus)",
      meaning: "Relationship quality, attraction, comfort, aesthetics, and marriage dynamics.",
      dimensionLine: "[Shukra] - Dimension 4: love, beauty, harmony, attraction",
      href: "/marriage-prediction-by-date-of-birth",
      linkLabel: "Relevant page: marriage prediction and Venus maturity",
    },
    {
      title: "Shani (Saturn)",
      meaning: "Responsibility, karmic pressure, maturity, discipline, and time-bound outcomes.",
      dimensionLine: "[Shani] - Dimension 1: structure",
      href: "/20",
      linkLabel: "Relevant page: career timing and karmic structure",
    },
    {
      title: "Rahu",
      meaning: "Amplification, obsession, unconventional desire, sudden worldly acceleration.",
      dimensionLine: "[Rahu] - materializing force",
      href: "/16-7th-house-marriage-vedic-astrology",
      linkLabel: "Relevant page: Rahu-Ketu relationship triggers",
    },
    {
      title: "Ketu",
      meaning: "Detachment, spiritualization, past-pattern release, and internalization.",
      dimensionLine: "[Ketu] - spiritualizing force",
      href: "/16-7th-house-marriage-vedic-astrology",
      linkLabel: "Relevant page: Ketu timing context in relationships",
    },
  ];

  return (
    <main style={{ width: "min(1080px, 96vw)", margin: "16px auto 28px", padding: "12px", background: "#ffffff" }}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(articleJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }} />
      <section data-cms-section="hero" style={{ border: "1px solid #dbe4f0", borderRadius: 12, overflow: "hidden", background: "#ffffff" }}>
        <HomeRow
          leftColWidth={240}
          minHeight={180}
          imgSrc="/images/9-planets.png"
          imgAlt="9 graha beej mantra"
          imgStyle={{ height: 150, maxHeight: 150, objectFit: "contain" }}
          leftContent={<strong style={{ color: "#0f172a", fontSize: 14 }}>9 Graha Beej Mantra</strong>}
        >
          <h2 style={{ margin: "0 0 8px", color: "#111827", fontSize: 24, lineHeight: 1.2 }}>9 Graha Beej Mantra</h2>
          <p style={{ margin: 0, color: "#111827", fontSize: 14, lineHeight: 1.7 }}>
            Aum Hreem Hraum Suryayeh Namah, Aum Hreem Shreem Chandraya Namah, Aum Eim Hreem Shreem Mangalayeh Namah, Aum Aim Streem Bam Budhayeh Namah,
            Aum Hreem Brahm Brihaspatayeh Namah, Aum Hreem Shreem Shukrayeh Namah, Aum Hreem Shreem Sam Sanneshcharayeh Namah, Aum Eim Hreem Rahuvey Namah,
            Aum Eim Hreem Ketuvey Namah.
          </p>
        </HomeRow>

        <HomeRow
          leftColWidth={240}
          minHeight={190}
          imgSrc="/images/nakshatra-wheel.png"
          imgAlt="Jyotisha wheel and graha context"
          imgStyle={{ height: 160, maxHeight: 160, objectFit: "contain" }}
          leftContent={<strong style={{ color: "#0f172a", fontSize: 14 }}>Jyotishavidya Core Topic</strong>}
        >
          <h1 data-cms-field="title" style={{ margin: "0 0 8px", color: "#111827", fontSize: 30, lineHeight: 1.2 }}>9-graha-in-jyotisha Main Page</h1>
          <p data-cms-field="subtitle" style={{ margin: 0, color: "#111827", fontSize: 15, lineHeight: 1.65 }}>
            Navagraha means 7 classical planets plus Rahu and Ketu. In practical Jyotisha consultation, graha strength and timing are interpreted with bhava,
            rashi, dasha, and transit context.
          </p>
        </HomeRow>

        <HomeRow leftColWidth={240} minHeight={200} leftContent={<strong style={{ color: "#0f172a", fontSize: 14 }}>Navagraha Overview</strong>}>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 8 }}>
            {grahaRows.map((row) => (
              <div key={row.title} style={{ border: "1px solid #e2e8f0", borderRadius: 10, padding: "8px 9px", background: "#f8fbff" }}>
                <p style={{ margin: "0 0 4px", fontWeight: 800, fontSize: 14 }}>
                  <a href={row.href} style={{ color: "#0f172a", textDecoration: "underline", textUnderlineOffset: 2 }}>
                    {row.title}
                  </a>
                </p>
                <p style={{ margin: 0, color: "#111827", fontSize: 12, lineHeight: 1.55 }}>{row.meaning}</p>
                <p style={{ margin: "5px 0 0", color: "#0f172a", fontSize: 11, lineHeight: 1.5, fontWeight: 700 }}>{row.dimensionLine}</p>
                <a href={row.href} style={{ display: "inline-block", marginTop: 6, color: "#1e40af", fontWeight: 700, fontSize: 11 }}>
                  {row.linkLabel}
                </a>
              </div>
            ))}
          </div>
        </HomeRow>

        <HomeRow leftColWidth={240} minHeight={160} leftContent={<strong style={{ color: "#0f172a", fontSize: 14 }}>Apply to Life Areas</strong>}>
          <ul style={{ margin: 0, paddingLeft: 18, color: "#111827", lineHeight: 1.7 }}>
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
