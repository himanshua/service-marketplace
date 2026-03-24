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

export default function WebDevelopmentPage() {
  return (
    <main className="home-main" style={{ maxWidth: 980, margin: "28px auto", padding: "0 14px" }}>
      <h1 style={{ marginBottom: 8 }}>Web Development Services</h1>
      <p style={{ color: "#1f2a44", lineHeight: 1.7, marginTop: 0 }}>
        If you need a secure, production-ready web app, I can help. I build Next.js + Node.js (MERN) products with
        authentication, payments, dashboards, admin tools, and API integrations.
      </p>

      <section style={{ marginTop: 18, padding: 16, border: "1px solid #cbd6e2", background: "#fff" }}>
        <h2 style={{ marginTop: 0 }}>What I build</h2>
        <ul style={{ color: "#1f2a44", lineHeight: 1.8, margin: 0, paddingLeft: 20 }}>
          <li>Landing pages and lead funnels</li>
          <li>Dashboards, portals, and marketplaces</li>
          <li>APIs, auth (JWT/OAuth), and database design</li>
          <li>Performance tuning, maintenance, and consulting</li>
        </ul>
      </section>

      <section style={{ marginTop: 18, padding: 16, border: "1px solid #cbd6e2", background: "#fff" }}>
        <h2 style={{ marginTop: 0 }}>Contact</h2>
        <p style={{ color: "#1f2a44", lineHeight: 1.7, marginTop: 0 }}>
          Email: <a href="mailto:himanshu@aheadterra.com" style={{ color: "#1976d2" }}>himanshu@aheadterra.com</a>
        </p>
        <p style={{ color: "#1f2a44", lineHeight: 1.7, marginTop: 0 }}>
          Fiverr: <a href="https://www.fiverr.com/himanshutiwari" target="_blank" rel="noopener noreferrer" style={{ color: "#1976d2" }}>
            fiverr.com/himanshutiwari
          </a>
        </p>
      </section>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "WebPage",
            name: "Web Development Services | AheadTerra",
            url: "https://aheadterra.com/web-development",
            about: ["Web development", "Next.js", "Node.js", "MERN"],
            author: {
              "@type": "Person",
              name: "Himanshu Tiwari",
              alternateName: "Astrobhai",
            },
          }),
        }}
      />
    </main>
  );
}
