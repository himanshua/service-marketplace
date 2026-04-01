"use client";

function hostFromUrl(href, isInternal) {
  if (isInternal) return "aheadterra.com";
  try {
    return new URL(href).hostname.replace(/^www\./, "");
  } catch {
    return href.replace(/^https?:\/\/(www\.)?/i, "").split("/")[0];
  }
}

function LinkCard({ title, href, subtitle, previewImage, isInternal = false }) {
  const host = hostFromUrl(href, isInternal);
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
        background: "#fff",
        boxShadow: "0 1px 3px rgba(0,0,0,0.08)",
        overflow: "hidden",
      }}
    >
      {previewImage ? (
        <img
          src={previewImage}
          alt={title}
          style={{
            width: "100%",
            height: 110,
            objectFit: "cover",
            display: "block",
            borderBottom: "1px solid #eef2f7",
          }}
        />
      ) : (
        <div
          style={{
            height: 18,
            background:
              "linear-gradient(90deg, rgba(241,245,249,1) 0%, rgba(248,250,252,1) 100%)",
            borderBottom: "1px solid #eef2f7",
          }}
        />
      )}

      <div style={{ padding: 12 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
          <img src={favicon} alt={`${host} favicon`} width={16} height={16} />
          <strong style={{ fontSize: 14, lineHeight: 1.3 }}>{title}</strong>
        </div>
        <div style={{ fontSize: 12.5, color: "#6b7280", marginBottom: 6, lineHeight: 1.35, minHeight: 32 }}>
          {subtitle || "Hire Himanshu Tiwari via AheadTerra / Terra Enterprises"}
        </div>
        <div style={{ fontSize: 12, color: "#2563eb", wordBreak: "break-all" }}>{host}</div>
      </div>
    </a>
  );
}

export default function PageClient({ hireLinks = [] }) {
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
                  gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))",
                  gap: 12,
                }}
              >
                {hireLinks.map((link) => (
                  <LinkCard
                    key={link.href}
                    href={link.href}
                    title={link.fetchedTitle || link.title}
                    subtitle={link.fetchedDescription || link.subtitle}
                    previewImage={link.fetchedImage}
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