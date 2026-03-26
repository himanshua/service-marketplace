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
    <main>
      <h1>Full Stack Web App Services</h1>
      <p>Build Your Next Web App with Himanshu Tiwari</p>
      <p>
        Himanshu Tiwari is a B.Tech + M.Tech computer science engineer,
        certified by IIT Mandi & Wiley, with 15+ years in professional software
        development services. He specializes in MERN-stack (MongoDB, Express.js,
        React, Node.js) development, delivering secure, scalable web
        applications for startups, spiritual platforms, and enterprise teams.
      </p>

      <h2>Services</h2>
      <ul>
        <li>Custom dashboards, portals, and marketplaces</li>
        <li>API integration, authentication, and cloud deployment</li>
        <li>Performance tuning, maintenance, and technical consulting</li>
      </ul>

      <h2>Hire via Fiverr</h2>
      <ul>
        <li>
          <a href="https://www.fiverr.com/your-script-web-app-gig">
            Script & Web App Gig
          </a>
        </li>
        <li>
          <a href="https://www.fiverr.com/himanshutiwari">Fiverr Profile</a>
        </li>
        <li>
          <a href="https://www.linkedin.com/in/your-linkedin">LinkedIn</a>
        </li>
        <li>
          <a href="/resume.pdf">Résumé (PDF)</a>
        </li>
      </ul>
    </main>
  );
}
