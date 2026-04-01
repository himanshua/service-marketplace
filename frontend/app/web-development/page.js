import PageClient from "./PageClient";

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

const BASE_HIRE_LINKS = [
  {
    title: "Fiverr Web Development Gig",
    href: "https://www.fiverr.com/himanshutiwari/write-any-script-in-html-css-javascript-jquery-php",
    subtitle: "Service / Gig",
  },
  {
    title: "LinkedIn Services",
    href: "https://www.linkedin.com/services/page/4a8a673155b540568a/",
    subtitle: "Service",
  },
  {
    title: "Upwork Project",
    href: "https://www.upwork.com/services/product/lifestyle-your-career-rise-predictions-for-2026-2038525423679142471?ref=project_share",
    subtitle: "Project Catalog",
  },
  {
    title: "Fiverr Profile",
    href: "https://www.fiverr.com/himanshutiwari",
    subtitle: "Profile",
  },
  {
    title: "LinkedIn Profile",
    href: "https://www.linkedin.com/in/himanshu-tiwari-b32a602b/",
    subtitle: "Profile",
  },
  {
    title: "Upwork Profile",
    href: "https://www.upwork.com/freelancers/~0148268e5d6ace517d",
    subtitle: "Profile",
  },
  {
    title: "Google Business Profile",
    href: "https://share.google/hEzFLgNHMisSx3v4O",
    subtitle: "Google listing",
  },
  {
    title: "Google Business (Maps)",
    href: "https://maps.app.goo.gl/zYuZGpu1rZv4eFcX6",
    subtitle: "Map (last)",
  },
];

function extractMeta(html, key, attr = "property") {
  const re = new RegExp(
    `<meta[^>]+${attr}=["']${key}["'][^>]+content=["']([^"']+)["'][^>]*>`,
    "i"
  );
  const m = html.match(re);
  return m?.[1]?.trim() || "";
}

function extractTitle(html) {
  const m = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  return m?.[1]?.replace(/\s+/g, " ").trim() || "";
}

async function fetchLinkDetails(url) {
  try {
    const res = await fetch(url, {
      headers: { "user-agent": "Mozilla/5.0 (compatible; AheadTerraBot/1.0)" },
      next: { revalidate: 86400 },
    });
    if (!res.ok) return null;
    const html = await res.text();

    const ogTitle = extractMeta(html, "og:title");
    const ogDesc = extractMeta(html, "og:description");
    const metaDesc = extractMeta(html, "description", "name");
    const title = ogTitle || extractTitle(html);
    const description = ogDesc || metaDesc;

    return { title, description };
  } catch {
    return null;
  }
}

export default async function WebDevelopmentPage() {
  const hireLinks = await Promise.all(
    BASE_HIRE_LINKS.map(async (link) => {
      const details = await fetchLinkDetails(link.href);
      return {
        ...link,
        fetchedTitle: details?.title || "",
        fetchedDescription: details?.description || "",
      };
    })
  );

  return <PageClient hireLinks={hireLinks} />;
}
