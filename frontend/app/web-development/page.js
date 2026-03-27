const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://aheadterra.com";

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: "Web Development Services | AheadTerra",
  description:
    "Full-stack web development (MERN/Next.js) by Himanshu Tiwari. Build dashboards, marketplaces, landing pages, and production-ready APIs.",
  alternates: {
    canonical: "/web-development",
  },
  openGraph: {
    title: "Web Development Services | AheadTerra",
    description:
      "Full-stack web development (MERN/Next.js) by Himanshu Tiwari. Build dashboards, marketplaces, landing pages, and production-ready APIs.",
    url: `${SITE_URL}/web-development`,
    siteName: "AheadTerra",
    type: "website",
  },
  robots: {
    index: true,
    follow: true,
  },
};

// add local HomeRow component to avoid undefined reference
function HomeRow({ label, imgSrc, imgAlt, imgStyle, id, children }) {
  return (
    <section id={id} className="home-row" aria-label={label} style={{ marginBottom: 24 }}>
      <div className="home-row-inner" style={{ display: "flex", gap: 20, alignItems: "flex-start", flexWrap: "wrap" }}>
        <div className="home-row-img" style={{ flex: "0 0 auto" }}>
          {imgSrc && <img src={imgSrc} alt={imgAlt || label} style={imgStyle} />}
        </div>
        <div className="home-row-content" style={{ flex: "1 1 320px" }}>
          <h2 style={{ marginTop: 0 }}>{label}</h2>
          {children}
        </div>
      </div>
    </section>
  );
}

export default function WebDevelopmentPage() {
  return (
    <main>
      <h1>Full Stack Web App Services</h1>
      <HomeRow
        label="Himanshu Tiwari: MERN/Next.js Developer"
        imgSrc="/images/Himanshu-Tiwari.png"
        imgAlt="Himanshu Tiwari - Full Stack Developer"
        id="full-stack-web-app-section"
        imgStyle={{
          width: "100%",
          maxWidth: 340,
          height: 220,
          maxHeight: 220,
          objectFit: "cover",
          borderRadius: "12px",
          background: "#fff",
          display: "block",
          margin: "0 auto",
        }}
      >
        <p><strong>Build Your Next Web App with an experienced B.Tech + M.Tech computer science engineer.</strong></p>
        <p>
          Himanshu Tiwari is a B.Tech + M.Tech computer science engineer, certified by IIT Mandi & Wiley, with 15+ years in professional software development services.
          He specializes in MERN-stack (MongoDB, Express.js, React, Node.js) development, delivering secure, scalable web
          applications for startups, spiritual platforms, and enterprise teams.
        </p>
        <h3>Key Services</h3>
        <ul>
          <li>Custom dashboards, portals, and marketplaces</li>
          <li>API integration, authentication, and cloud deployment</li>
          <li>Performance tuning, maintenance, and technical consulting</li>
        </ul>
        <div className="home-link-bar">
          <span className="home-link-label">Hire via Fiverr:</span>
          <a
            href="https://www.fiverr.com/himanshutiwari/write-any-script-in-html-css-javascript-jquery-php"
            target="_blank"
            rel="noopener noreferrer"
            className="home-link-chip"
          >
            Script & Web App Gig
          </a>
          <a
            href="https://www.fiverr.com/himanshutiwari"
            target="_blank"
            rel="noopener noreferrer"
            className="home-link-chip"
          >
            Fiverr Profile
          </a>
          <a
            href="https://www.linkedin.com/in/himanshu-tiwari-b32a602b/"
            target="_blank"
            rel="noopener noreferrer"
            className="home-link-chip"
          >
            LinkedIn
          </a>
          <a
            href="/documents/Himanshu_Tiwari.pdf"
            target="_blank"
            rel="noopener noreferrer"
            className="home-link-chip"
          >
            Résumé (PDF)
          </a>
        </div>
      </HomeRow>

    </main>
  );
}
