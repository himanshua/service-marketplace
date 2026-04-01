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

function HomeRow({ label, imgSrc, imgAlt, imgStyle, id, children }) {
  return (
    <section
      id={id}
      className="home-row"
      aria-label={label}
      style={{
        marginBottom: 0,
        border: "1px solid #d1d5db",
        borderTop: "none",
        background: "#f3f4f6",
      }}
    >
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
            padding: 0,
            minHeight: 240,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          {imgSrc && (
            <img
              src={imgSrc}
              alt={imgAlt || label}
              style={{
                width: "100%",
                height: "100%",
                minHeight: 240,
                objectFit: "cover",
                display: "block",
                ...imgStyle,
              }}
            />
          )}
        </div>

        <div className="home-row-content" style={{ padding: "24px 22px" }}>
          <h2 style={{ marginTop: 0, marginBottom: 14, color: "#1565c0" }}>{label}</h2>
          {children}
        </div>
      </div>

      <style jsx>{`
        @media (max-width: 900px) {
          .home-row-inner {
            grid-template-columns: 1fr !important;
          }
          .home-row-img {
            border-right: none !important;
            border-bottom: 1px solid #d1d5db;
            min-height: 200px !important;
          }
        }
      `}</style>
    </section>
  );
}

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
        boxShadow: "0 1px 3px rgba(0,0,0,0.06)",
        transition: "transform .15s ease, box-shadow .15s ease",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8 }}>
        <img
          src={favicon}
          alt={`${host} favicon`}
          width={18}
          height={18}
          style={{ borderRadius: 4, flexShrink: 0 }}
        />
        <strong style={{ fontSize: 15, lineHeight: 1.3 }}>{title}</strong>
      </div>

      <div style={{ fontSize: 13, color: "#6b7280", marginBottom: 8 }}>{subtitle}</div>

      <div style={{ fontSize: 12, color: "#2563eb", wordBreak: "break-all" }}>{host}</div>
    </a>
  );
}

export default function WebDevelopmentPage() {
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
        <p>
          <strong>
            Build Your Next Web App with an experienced B.Tech + M.Tech computer science engineer.
          </strong>
        </p>
        <p>
          Himanshu Tiwari is a B.Tech + M.Tech computer science engineer, certified by IIT Mandi &
          Wiley, with 15+ years in professional software development services. He specializes in
          MERN-stack (MongoDB, Express.js, React, Node.js) development, delivering secure, scalable
          web applications for startups, spiritual platforms, and enterprise teams.
        </p>

        <h3>Key Services</h3>
        <ul>
          <li>Custom dashboards, portals, and marketplaces</li>
          <li>API integration, authentication, and cloud deployment</li>
          <li>Performance tuning, maintenance, and technical consulting</li>
        </ul>

        <div
          aria-label="Hire me links"
          style={{
            marginTop: 18,
            padding: 16,
            borderRadius: 14,
            background: "#f8fafc",
            border: "1px solid #e2e8f0",
          }}
        >
          <div style={{ fontWeight: 700, marginBottom: 12, fontSize: 16 }}>Hire me</div>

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
      </HomeRow>
    </main>
  );
}
