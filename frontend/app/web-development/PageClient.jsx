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
        border: "1px solid #dbe3ee",
        borderRadius: 14,
        background: "#fff",
        boxShadow: "0 3px 10px rgba(0,0,0,0.08)",
        overflow: "hidden",
        minHeight: 255,
      }}
    >
      {previewImage ? (
        <img
          src={previewImage}
          alt={title}
          style={{
            width: "100%",
            height: 126,
            objectFit: "cover",
            display: "block",
            borderBottom: "1px solid #eef2f7",
          }}
        />
      ) : (
        <div
          style={{
            height: 34,
            background: "linear-gradient(90deg,#eef2ff 0%,#f8fafc 100%)",
            borderBottom: "1px solid #eef2f7",
          }}
        />
      )}

      <div style={{ padding: 14 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
          <img src={favicon} alt={`${host} favicon`} width={18} height={18} />
          <strong style={{ fontSize: 15.5, lineHeight: 1.35 }}>{title}</strong>
        </div>

        <div
          style={{
            fontSize: 13.5,
            color: "#475569",
            lineHeight: 1.45,
            minHeight: 56,
            marginBottom: 10,
          }}
        >
          {subtitle || "Hire Himanshu Tiwari via AheadTerra / Terra Enterprises"}
        </div>

        <div style={{ fontSize: 12.5, color: "#2563eb", wordBreak: "break-all", marginBottom: 10 }}>
          {host}
        </div>

        <div
          style={{
            fontSize: 13,
            fontWeight: 600,
            color: "#0f172a",
            background: "#f8fafc",
            border: "1px solid #e2e8f0",
            borderRadius: 8,
            padding: "7px 10px",
            textAlign: "center",
          }}
        >
          Open link ↗
        </div>
      </div>
    </a>
  );
}

function TwoColRow({ imageSrc, imageAlt, children }) {
  return (
    <div>
      <div
        className="home-image-col"
        style={{
          minWidth: "300px",
          maxWidth: "300px",
          width: "300px",
          justifyContent: "flex-start",
          alignItems: "stretch",
          padding: 0,
        }}
      >
        <img
          src={imageSrc}
          alt={imageAlt}
          className="home-hero-image"
          style={{
            width: "100%",
            height: "auto",
            objectFit: "contain",
            display: "block",
            margin: 0,
          }}
        />
      </div>

      <div className="home-content-col">{children}</div>
    </div>
  );
}

export default function PageClient({ hireLinks = [] }) {
  return (
    <main className="home-main">
      <div className="home-container">
        {/* Row 1 */}
        <TwoColRow
          imageSrc="/images/Himanshu-Tiwari.png"
          imageAlt="Himanshu Tiwari - Full Stack Developer"
        >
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
        </TwoColRow>

        {/* Row 2 */}
        <TwoColRow
          imageSrc="/images/Himanshu-Tiwari.png"
          imageAlt="React and Node.js development services"
        >
          <h2>React + Node.js Full-Stack Development</h2>
          <p>
            I build production-ready apps with React/Next.js frontend and Node.js backend using clean
            architecture, reusable components, and scalable APIs.
          </p>
          <ul>
            <li>Modern UI with React, Next.js, and responsive design</li>
            <li>Secure backend with Node.js, Express, JWT/OAuth auth</li>
            <li>MongoDB/PostgreSQL integration, caching, and optimization</li>
            <li>Role-based dashboards, admin panels, and automation flows</li>
          </ul>
        </TwoColRow>

        {/* Row 3 */}
        <TwoColRow
          imageSrc="/images/Himanshu-Tiwari.png"
          imageAlt="Vercel deployment and DevOps support"
        >
          <h2>Vercel Deployment, Performance & Maintenance</h2>
          <p>
            End-to-end deployment and lifecycle support for reliable delivery on Vercel with strong
            SEO, analytics, and uptime practices.
          </p>
          <ul>
            <li>Vercel deployment setup, domains, redirects, and env config</li>
            <li>Performance tuning (Core Web Vitals, bundle optimization, caching)</li>
            <li>Technical SEO implementation and structured metadata</li>
            <li>Long-term maintenance, bug fixes, and feature enhancements</li>
          </ul>
        </TwoColRow>
      </div>
    </main>
  );
}