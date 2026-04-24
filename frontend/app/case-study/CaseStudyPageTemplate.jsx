import "../globals.css";
import "../profile/profile.css";
import { HomeRow } from "../components/HomeRow";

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
      <div className="home-container" style={{ flexDirection: "column", padding: 0 }}>
        <HomeRow
          id={`${data.slug}-section-1`}
          imgSrc={data.images[0]}
          imgAlt={data.imageAlts[0]}
          leftColWidth={320}
          imgStyle={{ height: 320, maxHeight: 320, objectFit: "contain", background: "#fff" }}
        >
          <h1>{data.h1}</h1>
          <p style={{ color: "#274153", lineHeight: 1.7 }}>{data.intro}</p>
          <h2>Historical Anchor</h2>
          <p style={{ color: "#274153", lineHeight: 1.7 }}>{data.historicalAnchor}</p>
        </HomeRow>

        <HomeRow
          id={`${data.slug}-section-2`}
          imgSrc={data.images[1]}
          imgAlt={data.imageAlts[1]}
          leftColWidth={320}
          imgStyle={{ height: 320, maxHeight: 320, objectFit: "contain", background: "#fff" }}
        >
          <h2>Timing Logic Used</h2>
          <ul style={{ marginLeft: 20, color: "#1f2a44", lineHeight: 1.7 }}>
            {data.timingPoints.map((point) => (
              <li key={point}>{point}</li>
            ))}
          </ul>
        </HomeRow>

        <HomeRow
          id={`${data.slug}-section-3`}
          imgSrc={data.images[2]}
          imgAlt={data.imageAlts[2]}
          leftColWidth={320}
          imgStyle={{ height: 320, maxHeight: 320, objectFit: "contain", background: "#fff" }}
        >
          <h2>Interpretation Notes</h2>
          <p style={{ color: "#274153", lineHeight: 1.7 }}>{data.notes}</p>

          <h2>Related Reading</h2>
          <p>
            Return to the main guide:{" "}
            <a href="/16-7th-house-marriage-vedic-astrology" target="_self" rel="noopener noreferrer">
              7th House Marriage Timing (Saptam Bhava)
            </a>
          </p>
        </HomeRow>
      </div>
    </main>
  );
}
