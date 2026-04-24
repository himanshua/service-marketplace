import "../globals.css";
import "../profile/profile.css";

const PAGE_URL = "https://astro.aheadterra.com/margaret-thatcher-marriage-timing-vedic-astrology";
const HERO_IMAGE = "https://upload.wikimedia.org/wikipedia/commons/c/cf/Denis_and_Margaret_Thatcher.jpg";

export const metadata = {
  metadataBase: new URL("https://astro.aheadterra.com"),
  title: "Margaret Thatcher Marriage Timing Case Study | Vedic Astrology",
  description:
    "Detailed Vedic astrology case study of Margaret Thatcher marriage timing with dasha-transit synthesis, Navamsa checks, and practical timing filters.",
  alternates: {
    canonical: PAGE_URL,
  },
  keywords: [
    "Margaret Thatcher marriage timing",
    "Vedic astrology case study",
    "7th house marriage timing",
    "Venus Venus dasha marriage",
    "Navamsa marriage timing",
  ],
  openGraph: {
    title: "Margaret Thatcher Marriage Timing Case Study | Vedic Astrology",
    description:
      "Detailed Vedic astrology case study of Margaret Thatcher marriage timing with dasha-transit synthesis and Navamsa checks.",
    url: PAGE_URL,
    type: "article",
    images: [
      {
        url: HERO_IMAGE,
        width: 1200,
        height: 630,
        alt: "Margaret Thatcher and Denis Thatcher",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Margaret Thatcher Marriage Timing Case Study | Vedic Astrology",
    description:
      "A focused Vedic astrology case study with practical marriage-timing logic.",
    images: [HERO_IMAGE],
  },
  robots: {
    index: true,
    follow: true,
  },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "Article",
  headline: "Margaret Thatcher Marriage Timing Case Study",
  description:
    "Detailed Vedic astrology case study of Margaret Thatcher marriage timing with dasha, transit, and Navamsa synthesis.",
  mainEntityOfPage: PAGE_URL,
  image: [
    "https://upload.wikimedia.org/wikipedia/commons/3/3d/Margaret_Thatcher_stock_portrait_%28cropped%29.jpg",
    "https://upload.wikimedia.org/wikipedia/commons/b/be/Denis_Thatcher_%28cropped%29.jpg",
    HERO_IMAGE,
  ],
  author: {
    "@type": "Person",
    name: "Himanshu Tiwari",
  },
  publisher: {
    "@type": "Organization",
    name: "AheadTerra",
    url: "https://aheadterra.com/",
  },
  inLanguage: "en",
};

export default function MargaretThatcherCasePage() {
  return (
    <main className="profile-main home-main">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <div className="home-container" style={{ flexDirection: "column", gap: 20, padding: "20px" }}>
        <h1>Margaret Thatcher Marriage Timing: Focused Vedic Astrology Case Study</h1>
        <p style={{ color: "#274153", lineHeight: 1.7 }}>
          This dedicated page expands the Margaret Thatcher example referenced in our
          7th house guide. It is designed for focused search intent around this specific
          marriage-timing case.
        </p>

        <section style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
          <img
            src="https://upload.wikimedia.org/wikipedia/commons/3/3d/Margaret_Thatcher_stock_portrait_%28cropped%29.jpg"
            alt="Margaret Thatcher portrait"
            style={{ width: "min(280px, 100%)", borderRadius: 12, background: "#fff" }}
          />
          <img
            src="https://upload.wikimedia.org/wikipedia/commons/b/be/Denis_Thatcher_%28cropped%29.jpg"
            alt="Denis Thatcher portrait"
            style={{ width: "min(280px, 100%)", borderRadius: 12, background: "#fff" }}
          />
          <img
            src={HERO_IMAGE}
            alt="Margaret and Denis Thatcher together"
            style={{ width: "min(560px, 100%)", borderRadius: 12, background: "#fff" }}
          />
        </section>

        <section>
          <h2>Historical Anchor</h2>
          <p style={{ color: "#274153", lineHeight: 1.7 }}>
            Margaret Thatcher married Denis Thatcher on <strong>13 December 1951</strong>.
            In Vedic timing practice, we treat this as a validation point and then check whether
            dasha, transit, and divisional support converge around that date.
          </p>
        </section>

        <section>
          <h2>Timing Logic Used</h2>
          <ul style={{ marginLeft: 20, color: "#1f2a44", lineHeight: 1.7 }}>
            <li>
              <strong>Dasha sequence:</strong> marriage-supporting periods are prioritized, with
              Venus-linked windows examined first.
            </li>
            <li>
              <strong>Transit confirmation:</strong> 7th-house and Venus-sensitive triggers are
              checked near the event window.
            </li>
            <li>
              <strong>Navamsa (D9) support:</strong> divisional alignment is used to separate
              temporary attraction from formal commitment.
            </li>
            <li>
              <strong>Convergence rule:</strong> a single indicator is not enough; multiple layers
              should agree before concluding timing.
            </li>
          </ul>
        </section>

        <section>
          <h2>Interpretation Notes</h2>
          <p style={{ color: "#274153", lineHeight: 1.7 }}>
            This example is not used as a celebrity summary. It is used as a timing-method
            benchmark. The objective is to improve prediction discipline: first define a clean
            event date, then test whether the model would have signaled the marriage window
            before the event.
          </p>
        </section>

        <section>
          <h2>Related Reading</h2>
          <p>
            Return to the main guide: {" "}
            <a href="/16-7th-house-marriage-vedic-astrology" target="_self" rel="noopener noreferrer">
              7th House Marriage Timing (Saptam Bhava)
            </a>
          </p>
        </section>
      </div>
    </main>
  );
}
