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
      <div style={{ fontSize: 13, color: "#6b7280", marginBottom: 6 }}>
        {subtitle}
      </div>
      <div style={{ fontSize: 12, color: "#2563eb", wordBreak: "break-all" }}>{host}</div>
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
                    key={link.href}
                    href={link.href}
                    title={link.fetchedTitle || link.title}
                    subtitle={link.fetchedDescription || link.subtitle}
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