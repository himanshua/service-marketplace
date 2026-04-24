import "../globals.css";
import "../profile/profile.css";

export default function CaseStudyPageTemplate({ data }) {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: data.title,
    description: data.description,
    mainEntityOfPage: data.pageUrl,
    image: data.images,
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

  return (
    <main className="profile-main home-main">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <div className="home-container" style={{ flexDirection: "column", gap: 20, padding: "20px" }}>
        <h1>{data.h1}</h1>
        <p style={{ color: "#274153", lineHeight: 1.7 }}>{data.intro}</p>

        <section style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
          <img
            src={data.images[0]}
            alt={data.imageAlts[0]}
            style={{ width: "min(280px, 100%)", borderRadius: 12, background: "#fff" }}
          />
          <img
            src={data.images[1]}
            alt={data.imageAlts[1]}
            style={{ width: "min(280px, 100%)", borderRadius: 12, background: "#fff" }}
          />
          <img
            src={data.images[2]}
            alt={data.imageAlts[2]}
            style={{ width: "min(560px, 100%)", borderRadius: 12, background: "#fff" }}
          />
        </section>

        <section>
          <h2>Historical Anchor</h2>
          <p style={{ color: "#274153", lineHeight: 1.7 }}>
            {data.historicalAnchor}
          </p>
        </section>

        <section>
          <h2>Timing Logic Used</h2>
          <ul style={{ marginLeft: 20, color: "#1f2a44", lineHeight: 1.7 }}>
            {data.timingPoints.map((point) => (
              <li key={point}>{point}</li>
            ))}
          </ul>
        </section>

        <section>
          <h2>Interpretation Notes</h2>
          <p style={{ color: "#274153", lineHeight: 1.7 }}>{data.notes}</p>
        </section>

        <section>
          <h2>Related Reading</h2>
          <p>
            Return to the main guide:{" "}
            <a href="/16-7th-house-marriage-vedic-astrology" target="_self" rel="noopener noreferrer">
              7th House Marriage Timing (Saptam Bhava)
            </a>
          </p>
        </section>
      </div>
    </main>
  );
}
