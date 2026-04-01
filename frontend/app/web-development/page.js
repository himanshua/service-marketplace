import PageClient from "./PageClient";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://aheadterra.com";

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: "Web Development Services | AheadTerra",
  description:
    "Full-stack web development (MERN/Next.js) by Himanshu Tiwari. Build dashboards, marketplaces, landing pages, and production-ready APIs.",
  alternates: { canonical: "/web-development" },
  openGraph: {
    title: "Web Development Services | AheadTerra",
    description:
      "Full-stack web development (MERN/Next.js) by Himanshu Tiwari. Build dashboards, marketplaces, landing pages, and production-ready APIs.",
    url: `${SITE_URL}/web-development`,
    siteName: "AheadTerra",
    type: "website",
  },
  robots: { index: true, follow: true },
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
  // handles both orders:
  // <meta property="og:title" content="...">
  // <meta content="..." property="og:title">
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
      return {
        ...link,
        fetchedTitle: details?.title || "",
        fetchedDescription: details?.description || "",
        fetchedImage: details?.image || "",
      };
    })
  );

  return <PageClient hireLinks={hireLinks} />;
}
