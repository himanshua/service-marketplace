"use client";

export default function PageClient() {
  return (
    <main className="home-main">
      <div className="home-container">
        <div>
          <div
            className="home-image-col"
            style={{
              minWidth: "300px",
              maxWidth: "300px",
              width: "300px",
              justifyContent: "center",
              alignItems: "center",
              padding: "10px",
            }}
          >
            <img
              src="/images/Himanshu-Tiwari.png"
              alt="Himanshu Tiwari - Full Stack Developer"
              className="home-hero-image"
              style={{
                width: "100%",
                height: "auto",
                objectFit: "contain",
                display: "block",
              }}
            />
          </div>

          <div className="home-content-col">
            <h2>Himanshu Tiwari: MERN/Next.js Developer</h2>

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

            <div
              className="home-link-bar"
              style={{ marginTop: 12, display: "flex", flexWrap: "wrap", gap: 10, alignItems: "center" }}
            >
              <span className="home-link-label" style={{ fontWeight: 600 }}>Hire me:</span>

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
          </div>
        </div>
      </div>
    </main>
  );
}git add frontend/app/web-development/PageClient.jsx
git commit -m "Increase left column width on web-development page to match homepage style"
git push