"use client";

function LinkCard({ title, href, subtitle, isInternal = false }) {
  const host = isInternal
    ? "aheadterra.com"
    : href.replace(/^https?:\/\/(www\.)?/i, "").split("/")[0];
  const favicon = `https://www.google.com/s2/favicons?domain=${host}&sz=64`;

  return (
    <a
      href={href}
      target={isInternal ? "_self" : "_blank"}
      rel={isInternal ? undefined : "noopener noreferrer"}
      style={{
        display: "block",
        textDecoration: "none",
        color: "inherit",
        border: "1px solid #e5e7eb",
        borderRadius: 12,
        padding: 14,
        background: "#fff",
        boxShadow: "0 1px 3px rgba(0,0,0,0.07)",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
        <img src={favicon} alt={`${host} favicon`} width={16} height={16} />
        <strong style={{ fontSize: 15 }}>{title}</strong>
      </div>
      <div style={{ fontSize: 13, color: "#6b7280", marginBottom: 6 }}>{subtitle}</div>
      <div style={{ fontSize: 12, color: "#2563eb", wordBreak: "break-all" }}>{host}</div>
    </a>
  );
}

export default function PageClient() {
  const hireLinks = [
    {
      title: "Fiverr Web Development Gig",
      href: "https://www.fiverr.com/himanshutiwari/write-any-script-in-html-css-javascript-jquery-php?ref_ctx_id=25df8c7c537544acb5b90fd4a31ed0d3&pckg_id=1&source=seller_page",
      subtitle: "Order directly on Fiverr",
    },
    {
      title: "Fiverr Profile",
      href: "https://www.fiverr.com/himanshutiwari",
      subtitle: "All gigs and seller profile",
    },
    {
      title: "Upwork Profile",
      href: "https://www.upwork.com/freelancers/~0148268e5d6ace517d",
      subtitle: "Hire on Upwork",
    },
    {
      title: "LinkedIn Services",
      href: "https://www.linkedin.com/services/page/4a8a673155b540568a/",
      subtitle: "Book professional services",
    },
    {
      title: "LinkedIn Profile",
      href: "https://www.linkedin.com/in/himanshu-tiwari-b32a602b/",
      subtitle: "Background and experience",
    },
    {
      title: "Google Business (Maps)",
      href: "https://maps.app.goo.gl/zYuZGpu1rZv4eFcX6",
      subtitle: "Location and reviews",
    },
    {
      title: "Google Business Profile",
      href: "https://share.google/hEzFLgNHMisSx3v4O",
      subtitle: "Business listing details",
    },
    {
      title: "Résumé (PDF)",
      href: "/documents/Himanshu_Tiwari.pdf",
      subtitle: "Download CV",
      isInternal: true,
    },
  ];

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
              style={{
                marginTop: 16,
                padding: 14,
                background: "#f8fafc",
                border: "1px solid #e2e8f0",
                borderRadius: 12,
              }}
            >
              <div style={{ fontWeight: 700, marginBottom: 10 }}>Hire me</div>

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                  gap: 12,
                }}
              >
                {hireLinks.map((link) => (
                  <LinkCard
                    key={link.title}
                    title={link.title}
                    href={link.href}
                    subtitle={link.subtitle}
                    isInternal={link.isInternal}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}