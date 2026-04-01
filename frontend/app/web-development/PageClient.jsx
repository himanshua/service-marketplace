"use client";

function HomeRow({ label, imgSrc, imgAlt, id, children }) {
  return (
    <section id={id} className="home-row" aria-label={label}>
      <div className="home-row-inner">
        <div className="home-row-img">
          {imgSrc ? (
            <img
              src={imgSrc}
              alt={imgAlt || label}
              style={{
                width: "100%",
                height: "100%",
                objectFit: "cover",
                display: "block",
              }}
            />
          ) : null}
        </div>

        <div className="home-row-content">
          <h2>{label}</h2>
          {children}
        </div>
      </div>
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
      className="home-link-chip"
      style={{ display: "inline-flex", alignItems: "center", gap: 8 }}
    >
      <img
        src={favicon}
        alt={`${host} favicon`}
        width={16}
        height={16}
        style={{ borderRadius: 4, flexShrink: 0 }}
      />
      <span>{title}</span>
      {subtitle ? (
        <span style={{ opacity: 0.75, fontSize: 12, marginLeft: 6 }}>• {subtitle}</span>
      ) : null}
    </a>
  );
}

export default function PageClient() {
  const hireLinks = [
    {
      title: "Fiverr Web Development Gig",
      href: "https://www.fiverr.com/himanshutiwari/write-any-script-in-html-css-javascript-jquery-php?ref_ctx_id=25df8c7c537544acb5b90fd4a31ed0d3&pckg_id=1&source=seller_page",
      subtitle: "direct order",
    },
    {
      title: "Fiverr Profile",
      href: "https://www.fiverr.com/himanshutiwari",
      subtitle: "all gigs",
    },
    {
      title: "Upwork Profile",
      href: "https://www.upwork.com/freelancers/~0148268e5d6ace517d",
      subtitle: "hire on Upwork",
    },
    {
      title: "LinkedIn Services",
      href: "https://www.linkedin.com/services/page/4a8a673155b540568a/",
      subtitle: "book services",
    },
    {
      title: "LinkedIn Profile",
      href: "https://www.linkedin.com/in/himanshu-tiwari-b32a602b/",
      subtitle: "experience",
    },
    {
      title: "Google Business (Maps)",
      href: "https://maps.app.goo.gl/zYuZGpu1rZv4eFcX6",
      subtitle: "reviews",
    },
    {
      title: "Google Business Profile",
      href: "https://share.google/hEzFLgNHMisSx3v4O",
      subtitle: "listing",
    },
    {
      title: "Résumé (PDF)",
      href: "/documents/Himanshu_Tiwari.pdf",
      subtitle: "download CV",
      isInternal: true,
    },
  ];

  return (
    <main>
      <HomeRow
        label="Himanshu Tiwari: MERN/Next.js Developer"
        imgSrc="/images/Himanshu-Tiwari.png"
        imgAlt="Himanshu Tiwari - Full Stack Developer"
        id="full-stack-web-app-section"
      >
        <p>
          <strong>
            Build your next web app with an experienced B.Tech + M.Tech computer science engineer.
          </strong>
        </p>
        <p>
          Himanshu Tiwari is a B.Tech + M.Tech computer science engineer, certified by IIT Mandi &
          Wiley, with 15+ years in software development services.
        </p>

        <h3>Key Services</h3>
        <ul>
          <li>Custom dashboards, portals, and marketplaces</li>
          <li>API integration, authentication, and cloud deployment</li>
          <li>Performance tuning, maintenance, and technical consulting</li>
        </ul>

        <div className="home-link-bar" style={{ marginTop: 12 }}>
          <span className="home-link-label">Hire me:</span>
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
      </HomeRow>
    </main>
  );
}