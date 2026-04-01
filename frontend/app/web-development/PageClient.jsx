"use client";

function HomeRow({ id, label, imgSrc, imgAlt, children }) {
  return (
    <section id={id} className="home-row" aria-label={label}>
      <div
        className="home-row-inner"
        style={{
          display: "grid",
          gridTemplateColumns: "300px minmax(0, 1fr)",
          alignItems: "stretch",
        }}
      >
        <div
          className="home-row-img"
          style={{
            borderRight: "1px solid #d1d5db",
            background: "#fff",
            minHeight: 240,
          }}
        >
          <img
            src={imgSrc}
            alt={imgAlt || label}
            style={{
              width: "100%",
              height: "100%",
              minHeight: 240,
              objectFit: "cover",
              display: "block",
            }}
          />
        </div>

        <div className="home-row-content" style={{ padding: "24px 22px" }}>
          <h2 style={{ marginTop: 0 }}>{label}</h2>
          {children}
        </div>
      </div>
    </section>
  );
}

export default function PageClient() {
  return (
    <main>
      <HomeRow
        id="full-stack-web-app-section"
        label="Himanshu Tiwari: MERN/Next.js Developer"
        imgSrc="/images/Himanshu-Tiwari.png"
        imgAlt="Himanshu Tiwari - Full Stack Developer"
      >
        <p>
          <strong>
            Build your next web app with an experienced B.Tech + M.Tech computer science engineer.
          </strong>
        </p>
        <p>
          15+ years in software services, specializing in MERN/Next.js for scalable dashboards,
          marketplaces, portals, APIs, and business platforms.
        </p>

        <h3>Key Services</h3>
        <ul>
          <li>Custom dashboards, portals, and marketplaces</li>
          <li>API integration, authentication, and cloud deployment</li>
          <li>Performance tuning, maintenance, and technical consulting</li>
        </ul>

        <div className="home-link-bar" style={{ marginTop: 12, gap: 10, flexWrap: "wrap" }}>
          <span className="home-link-label">Hire me:</span>

          <a
            href="https://www.fiverr.com/himanshutiwari/write-any-script-in-html-css-javascript-jquery-php?ref_ctx_id=25df8c7c537544acb5b90fd4a31ed0d3&pckg_id=1&source=seller_page"
            target="_blank"
            rel="noopener noreferrer"
            className="home-link-chip"
          >
            Fiverr Web Development Gig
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
            href="https://www.upwork.com/freelancers/~0148268e5d6ace517d"
            target="_blank"
            rel="noopener noreferrer"
            className="home-link-chip"
          >
            Upwork Profile
          </a>
          <a
            href="https://www.linkedin.com/services/page/4a8a673155b540568a/"
            target="_blank"
            rel="noopener noreferrer"
            className="home-link-chip"
          >
            LinkedIn Services
          </a>
          <a
            href="https://www.linkedin.com/in/himanshu-tiwari-b32a602b/"
            target="_blank"
            rel="noopener noreferrer"
            className="home-link-chip"
          >
            LinkedIn Profile
          </a>
          <a
            href="https://maps.app.goo.gl/zYuZGpu1rZv4eFcX6"
            target="_blank"
            rel="noopener noreferrer"
            className="home-link-chip"
          >
            Google Business (Maps)
          </a>
          <a
            href="https://share.google/hEzFLgNHMisSx3v4O"
            target="_blank"
            rel="noopener noreferrer"
            className="home-link-chip"
          >
            Google Business Profile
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