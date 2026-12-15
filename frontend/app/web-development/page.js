import { Suspense } from "react";
import PageClient from "./PageClient";

const SITE_URL = "https://dev.aheadterra.com";

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: "Web Development Services | Himanshu Tiwari | AheadTerra",
  description:
    "Hire Himanshu Tiwari (AheadTerra / Terra Enterprises) for MERN and Next.js web development: dashboards, marketplaces, custom portals, API integration, Vercel deployment, SEO, and long-term maintenance.",
  keywords: [
    "web development services",
    "MERN developer",
    "Next.js developer",
    "React developer",
    "Node.js developer",
    "Express API developer",
    "MongoDB developer",
    "full stack developer India",
    "hire Himanshu Tiwari",
    "AheadTerra",
    "Terra Enterprises",
    "dashboard development",
    "marketplace development",
    "custom web application",
    "Vercel deployment",
    "technical SEO",
    "website performance optimization",
    "API integration services",
    "Upwork freelancer",
    "Fiverr web developer",
  ],
  alternates: { canonical: "/" },
  category: "technology",
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
  openGraph: {
    title: "Web Development Services | Himanshu Tiwari | AheadTerra",
    description:
      "MERN and Next.js development for business apps, APIs, dashboards, and scalable platforms.",
    url: SITE_URL,
    siteName: "AheadTerra",
    type: "website",
    images: [
      {
        url: `${SITE_URL}/images/Himanshu-Tiwari.png`,
        width: 1200,
        height: 630,
        alt: "Himanshu Tiwari - Web Development Services",
      },
      {
        url: `${SITE_URL}/images/webdeveloper1.jpeg`,
        width: 1200,
        height: 630,
        alt: "React Node Next.js development services",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Web Development Services | Himanshu Tiwari | AheadTerra",
    description:
      "MERN/Next.js web development, API integration, deployment, SEO, and maintenance.",
    images: [
      `${SITE_URL}/images/Himanshu-Tiwari.png`,
      `${SITE_URL}/images/webdeveloper1.jpeg`,
    ],
  },
};

const BASE_HIRE_LINKS = [
  {
    title: "Fiverr Web Development Gig",
    href: "https://www.fiverr.com/himanshutiwari/write-any-script-in-html-css-javascript-jquery-php",
    subtitle: "Hire Himanshu Tiwari on Fiverr • Terra Enterprises",
  },
  {
    title: "LinkedIn Services",
    href: "https://www.linkedin.com/services/page/4a8a673155b540568a/",
    subtitle: "Official services page of Himanshu Tiwari",
  },
  {
    title: "Upwork Project",
    href: "https://www.upwork.com/services/product/lifestyle-your-career-rise-predictions-for-2026-2038525423679142471?ref=project_share",
    subtitle: "Project catalog listing • Himanshu Tiwari",
  },
  {
    title: "Fiverr Profile",
    href: "https://www.fiverr.com/himanshutiwari",
    subtitle: "Fiverr profile of Himanshu Tiwari",
  },
  {
    title: "LinkedIn Profile",
    href: "https://www.linkedin.com/in/himanshu-tiwari-b32a602b/",
    subtitle: "Professional profile • Himanshu Tiwari",
  },
  {
    title: "Upwork Profile",
    href: "https://www.upwork.com/freelancers/~0148268e5d6ace517d",
    subtitle: "Upwork freelancer profile • Himanshu Tiwari",
  },
  {
    title: "Google Business Profile",
    href: "https://share.google/hEzFLgNHMisSx3v4O",
    subtitle: "Terra Enterprises / AheadTerra business listing",
  },
  {
    title: "Google Business (Maps)",
    href: "https://maps.app.goo.gl/zYuZGpu1rZv4eFcX6",
    subtitle: "Map location and reviews • Terra Enterprises",
  },
];

const WEB_DEV_FAQS = [
  {
    q: "What web development services does Himanshu Tiwari provide?",
    a: "Himanshu Tiwari provides full-stack MERN and Next.js web development including dashboards, marketplaces, custom portals, API integration, deployment, SEO improvements, and long-term maintenance.",
  },
  {
    q: "Can I hire Himanshu Tiwari on Fiverr, Upwork, or LinkedIn?",
    a: "Yes. You can hire Himanshu Tiwari through Fiverr gigs, Upwork profile/projects, and LinkedIn services listed on the AheadTerra web development page.",
  },
  {
    q: "Do you deploy web apps on Vercel?",
    a: "Yes. Deployment services include Vercel setup, environment configuration, domain routing, performance optimization, and production support.",
  },
  {
    q: "Do you support existing React or Node.js projects?",
    a: "Yes. Support includes bug fixing, refactoring, feature enhancement, API improvements, and performance tuning for existing projects.",
  },
  {
    q: "Do you offer technical SEO for web applications?",
    a: "Yes. Technical SEO services include metadata optimization, Open Graph setup, schema markup, indexing readiness, and Core Web Vitals improvements.",
  },
];

function decodeHtml(str = "") {
  return str
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

function extractTitle(html) {
  const m = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  return decodeHtml(m?.[1] || "");
}

function getMetaContent(html, key) {
  const re1 = new RegExp(
    `<meta[^>]*\\b(?:property|name)=["']${key}["'][^>]*\\bcontent=["']([^"']+)["'][^>]*>`,
    "i"
  );
  const re2 = new RegExp(
    `<meta[^>]*\\bcontent=["']([^"']+)["'][^>]*\\b(?:property|name)=["']${key}["'][^>]*>`,
    "i"
  );
  const m1 = html.match(re1);
  if (m1?.[1]) return decodeHtml(m1[1]);
  const m2 = html.match(re2);
  if (m2?.[1]) return decodeHtml(m2[1]);
  return "";
}

function looksNoisy(text = "") {
  const t = text.toLowerCase();
  return (
    !t ||
    t.includes("login") ||
    t.includes("log in") ||
    t.includes("sign in") ||
    t.includes("join now") ||
    t.includes("captcha") ||
    t.length < 4
  );
}

async function fetchLinkDetails(url) {
  try {
    const res = await fetch(url, {
      headers: {
        "user-agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36",
        accept: "text/html,application/xhtml+xml",
      },
      redirect: "follow",
      next: { revalidate: 86400 },
    });

    if (!res.ok) return null;
    const html = await res.text();

    const title =
      getMetaContent(html, "og:title") ||
      getMetaContent(html, "twitter:title") ||
      extractTitle(html);

    const description =
      getMetaContent(html, "og:description") ||
      getMetaContent(html, "twitter:description") ||
      getMetaContent(html, "description");

    const image =
      getMetaContent(html, "og:image") ||
      getMetaContent(html, "twitter:image");

    return { title, description, image };
  } catch {
    return null;
  }
}

export default async function WebDevelopmentPage() {
  const hireLinks = await Promise.all(
    BASE_HIRE_LINKS.map(async (link) => {
      const details = await fetchLinkDetails(link.href);
      const finalTitle = looksNoisy(details?.title) ? link.title : details.title;
      const finalDescription = looksNoisy(details?.description)
        ? link.subtitle
        : details.description;

      return {
        ...link,
        fetchedTitle: finalTitle,
        fetchedDescription: finalDescription,
        fetchedImage: details?.image || "",
      };
    })
  );

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "ProfessionalService",
        name: "AheadTerra Web Development Services",
        url: SITE_URL,
        areaServed: "Worldwide",
        provider: {
          "@type": "Person",
          name: "Himanshu Tiwari",
          worksFor: { "@type": "Organization", name: "Terra Enterprises" },
        },
        serviceType: [
          "MERN Stack Development",
          "Next.js Development",
          "React Frontend Development",
          "Node.js API Development",
          "Vercel Deployment",
          "Technical SEO",
          "Web App Maintenance",
        ],
      },
      {
        "@type": "Person",
        name: "Himanshu Tiwari",
        url: SITE_URL,
        jobTitle: "Full-Stack Web Developer",
      },
      {
        "@type": "WebPage",
        name: "Web Development Services",
        url: SITE_URL,
        description:
          "Full-stack web development services by Himanshu Tiwari on AheadTerra.",
      },
      {
        "@type": "FAQPage",
        mainEntity: WEB_DEV_FAQS.map((item) => ({
          "@type": "Question",
          name: item.q,
          acceptedAnswer: {
            "@type": "Answer",
            text: item.a,
          },
        })),
      },
    ],
  };

  return (
    <main className="at-landing-shell">
      <section data-cms-section="hero" className="at-landing-banner">
        <p className="at-landing-banner-kicker">AheadTerra Landing</p>
        <h1 data-cms-field="title" className="at-landing-banner-title">
          AheadTerra Web Development Services
        </h1>
        <p data-cms-field="subtitle" className="at-landing-banner-text">
          MERN and Next.js development for dashboards, portals, marketplaces, and long-term growth.
        </p>
        <div className="at-landing-banner-actions">
          <a href="https://dev.aheadterra.com/" className="at-cta-btn at-cta-primary">Start Now</a>
          <a href="https://others.aheadterra.com/services" className="at-cta-btn at-cta-secondary">Explore More</a>
        </div>
      </section>

      <div className="at-landing-content-wrap">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <Suspense fallback={<div>Loading...</div>}>
          <PageClient hireLinks={hireLinks} />
        </Suspense>
      </div>
    </main>
  );
}
