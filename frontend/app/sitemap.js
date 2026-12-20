export const dynamic = "force-dynamic";
export const revalidate = 0;

import fs from "node:fs";
import path from "node:path";
import { products as printProducts } from "./print/printData.js";
import { shareItems } from "./share/data.js";
import { ALL_DESTINATIONS } from "./destinations/destinationData.js";
import { fetchBlogPosts } from "../lib/blog.js";

const DEFAULT_ORIGIN = "https://aheadterra.com";
const CANONICAL_ROUTE_URLS = {
  "/15": "https://astro.aheadterra.com/15-6th-house-ari-bhava-vedic-astrology",
  "/15-6th-house-ari-bhava-vedic-astrology": "https://astro.aheadterra.com/15-6th-house-ari-bhava-vedic-astrology",
  "/ari-bhava": "https://astro.aheadterra.com/15-6th-house-ari-bhava-vedic-astrology",
  "/ari-bhava-meaning-6th-house-vedic-astrology": "https://astro.aheadterra.com/15-6th-house-ari-bhava-vedic-astrology",
  "/16": "https://astro.aheadterra.com/16-7th-house-marriage-vedic-astrology",
  "/16-7th-house-marriage-vedic-astrology": "https://astro.aheadterra.com/16-7th-house-marriage-vedic-astrology",
  "/astrobhai": "https://astro.aheadterra.com/astrobhai",
  "/online-astrology-consultation": "https://astro.aheadterra.com/online-astrology-consultation",
  "/marriage-prediction-by-date-of-birth": "https://astro.aheadterra.com/marriage-prediction-by-date-of-birth",
  "/9-graha-in-jyotisha": "https://astro.aheadterra.com/9-graha-in-jyotisha-main-page",
  "/9-graha-in-jyotisha-main-page": "https://astro.aheadterra.com/9-graha-in-jyotisha-main-page",
  "/gochara-transit": "https://astro.aheadterra.com/gochara-transit-main-page",
  "/gochara-transit-main-page": "https://astro.aheadterra.com/gochara-transit-main-page",
  "/tarot": "https://astro.aheadterra.com/tarot",
  "/planetpulse": "https://astro.aheadterra.com/planetpulse",
  "/how-to-order": "https://astro.aheadterra.com/how-to-order",
  "/chat": "https://astro.aheadterra.com/chat",
  "/nebulahoroscope": "https://astro.aheadterra.com/nebulahoroscope",
  "/web-development": "https://dev.aheadterra.com/",
  "/real-estate": "https://realty.aheadterra.com/",
  "/tax-consultant": "https://tax.aheadterra.com/",
  "/travel": "https://travel.aheadterra.com/",
  "/cab": "https://travel.aheadterra.com/cab",
  "/hotels": "https://travel.aheadterra.com/hotels",
  "/security": "https://security.aheadterra.com/",
  "/standards": "https://security.aheadterra.com/standards",
  "/privacy": "https://security.aheadterra.com/privacy",
  "/terms": "https://security.aheadterra.com/terms",
  "/printing-services": "https://aheadterra.com/printing-services",
  "/print": "https://aheadterra.com/print",
  "/furniture-services": "https://aheadterra.com/furniture-services",
  "/services": "https://aheadterra.com/services",
  "/bphs-chapter1": "https://aheadterra.com/bphs-chapter1",
  "/bphs-vedic-marriage-prediction": "https://aheadterra.com/bphs-chapter1",
  "/Brihat Parashara Hora Shastra (BPHS)": "https://aheadterra.com/bphs-chapter1",
  "/Gamini - Jaimini Karak": "https://aheadterra.com/Gamini%20-%20Jaimini%20Karak",
};

const STATIC_ROUTES = [
  "/",
  "/blog",
  "/blog/archive",
  "/diwali-backlit-acrylic",
  "/cctv-camera-installation",
  "/acrylic-led-acp",
  "/16-7th-house-marriage-vedic-astrology",
  "/astrobhai",
  "/web-development",
  "/cab",
  "/hotels",
  "/travel",
  "/security",
  "/real-estate",
  "/tax-consultant",
  "/furniture-services",
  "/nebulahoroscope",
  "/services",
  "/bphs-chapter1",
  "/Gamini - Jaimini Karak",
  "/marriage-prediction-by-date-of-birth",
  "/9-graha-in-jyotisha-main-page",
  "/gochara-transit-main-page",
  "/tarot",
  "/standards",
  "/terms",
  "/privacy",
  "/how-to-order",
  "/print",
  "/destinations",
  // App-only / utility routes intentionally excluded from sitemap:
  // - /login, /signup
  // - /chat
  // - /services/create
  // - /createpage
  // admin routes removed: not public/indexable1
];

const EXCLUDED_ROUTE_PREFIXES = ["/admin", "/pay", "/share", "/tarot/share"];
const EXCLUDED_INDEX_ROUTES = new Set([
  "/createpage",
  "/services/create",
  "/login",
  "/signup",
  "/chat",
  "/bphs-vedic-marriage-prediction",
  "/Brihat Parashara Hora Shastra (BPHS)",
]);
const DEFAULT_IMAGE = "/images/himanshu-tiwari-og.jpg";

const ROUTE_IMAGE_MAP = {
  "/": ["/images/Himanshu-Tiwari1.jpg"],
  "/diwali-backlit-acrylic": ["/images/diwali.jpg", "/images/diwali1.png", "/images/diwali2.png", "/images/diwali3.png"],
  "/astrobhai": ["/images/astrobhai.JPG"],
  "/tarot": ["/images/reading.jpg"],
  "/marriage-prediction-by-date-of-birth": ["/images/reading.jpg"],
  "/9-graha-in-jyotisha": ["/images/9-planets.png"],
  "/9-graha-in-jyotisha-main-page": ["/images/9-planets.png"],
  "/gochara-transit": ["/images/nakshatra-wheel.png"],
  "/gochara-transit-main-page": ["/images/nakshatra-wheel.png"],
  "/planetpulse": ["/images/focus1.png"],
  "/how-to-order": ["/images/reading.jpg"],
  "/web-development": ["/images/Himanshu-Tiwari1.jpg"],
  "/real-estate": ["/images/realestate1.JPG"],
  "/realtor-templates": ["/images/promo-poster.jpg"],
  "/acrylic-led-acp": ["/images/Ramdarbar3.jpg", "/images/Ramdarbar5.jpg", "/images/Ramdarbar6.jpg"],
  "/cctv-camera-installation": ["/images/Ramdarbar7.jpg"],
  "/himanshu-fiverr-seller-astrologer": ["/images/fiverr-gigs/gig1.jpg"],
  "/tax-consultant": ["/images/tax1.JPG"],
  "/printing-services": ["/images/Terra2.png"],
  "/print": ["/images/terraprintstudio1-social.jpg"],
  "/furniture-services": ["/images/carpenter-frame-1.jpg"],
  "/travel": ["/images/travel11.jpeg"],
  "/cab": ["/images/travel11.jpeg"],
  "/hotels": ["/images/Travel10.jpg"],
  "/security": ["/images/Terra2.png"],
  "/services": ["/images/Himanshu-Tiwari1.jpg"],
  "/bphs-chapter1": ["/images/charts/d1-aries-lagna-sample-share.svg"],
  "/bphs-vedic-marriage-prediction": ["/images/charts/d1-aries-lagna-sample-share.svg"],
  "/Brihat Parashara Hora Shastra (BPHS)": ["/images/charts/d1-aries-lagna-sample-share.svg"],
  "/Gamini - Jaimini Karak": ["/images/charts/d1-aries-lagna-sample-share.svg"],
  "/10": ["/images/First.png"],
  "/11": ["/images/Raghuvansh.jpg"],
  "/12": ["/images/sahaj1.jpg"],
  "/13": ["/images/sukha.jpg"],
  "/14": ["/images/putra.jpg"],
  "/15": ["/images/ari.jpg"],
  "/15-6th-house-ari-bhava-vedic-astrology": ["/images/ari.jpg"],
  "/16": ["/images/saptam3.jpeg"],
  "/16-7th-house-marriage-vedic-astrology": ["/images/saptam3.jpeg"],
  "/18": ["/images/ashtam.jpg"],
  "/19": ["/images/navam.jpg"],
  "/20": ["/images/career.jpg"],
};

function readNumberedRoutes(relativeDir) {
  try {
    const absoluteDir = path.join(process.cwd(), "app", relativeDir);
    return fs
      .readdirSync(absoluteDir, { withFileTypes: true })
      .filter((entry) => entry.isDirectory() && /^\d+$/.test(entry.name))
      .map((entry) => (relativeDir ? `/${relativeDir}/${entry.name}`.replace(/\/+/g, "/") : `/${entry.name}`))
      .sort((a, b) => Number(a.match(/\d+/)[0]) - Number(b.match(/\d+/)[0]));
  } catch (_error) {
    return [];
  }
}

function shouldIncludeRoute(route) {
  if (!route || !route.startsWith("/")) return false;
  if (EXCLUDED_ROUTE_PREFIXES.some((prefix) => route === prefix || route.startsWith(`${prefix}/`))) {
    return false;
  }
  if (EXCLUDED_INDEX_ROUTES.has(route)) {
    return false;
  }

  const segments = route.split("/").filter(Boolean);
  if (segments.some((segment) => segment.startsWith("[") || segment.startsWith("(") || segment.startsWith("@"))) {
    return false;
  }

  return true;
}

function readStaticAppRoutes() {
  const appDir = path.join(process.cwd(), "app");
  const routes = new Set();

  function walk(dirPath) {
    const entries = fs.readdirSync(dirPath, { withFileTypes: true });
    const hasPageFile = entries.some(
      (entry) =>
        entry.isFile() && (entry.name === "page.js" || entry.name === "page.jsx" || entry.name === "page.ts" || entry.name === "page.tsx")
    );

    if (hasPageFile) {
      const relative = path.relative(appDir, dirPath).replace(/\\/g, "/");
      const route = relative ? `/${relative}` : "/";
      if (shouldIncludeRoute(route)) {
        routes.add(route);
      }
    }

    for (const entry of entries) {
      if (!entry.isDirectory()) continue;
      walk(path.join(dirPath, entry.name));
    }
  }

  try {
    walk(appDir);
    return Array.from(routes).sort();
  } catch (_error) {
    return [];
  }
}

function getRouteLastModified(pathname, fallbackIso) {
  const normalized = pathname === "/" ? "" : pathname.replace(/^\//, "");
  const routeDir = path.join(process.cwd(), "app", normalized);
  const pageFiles = ["page.js", "page.jsx", "page.ts", "page.tsx"];

  for (const fileName of pageFiles) {
    const candidate = path.join(routeDir, fileName);
    try {
      const stat = fs.statSync(candidate);
      return stat.mtime.toISOString();
    } catch (_error) {
      // Try the next extension.
    }
  }

  return fallbackIso;
}

function resolveUrl(pathname, baseOrigin) {
  if (pathname === "/cab") {
    return "https://travel.aheadterra.com/cab";
  }

  if (pathname === "/destinations" || pathname.startsWith("/destinations/")) {
    return `https://travel.aheadterra.com${pathname}`;
  }

  const mapped = CANONICAL_ROUTE_URLS[pathname];
  if (!mapped) return `${baseOrigin}${pathname}`;

  try {
    const mappedOrigin = new URL(mapped).origin;
    // Keep sitemap URLs on the current site origin for broader same-property discovery.
    if (mappedOrigin !== baseOrigin) {
      return `${baseOrigin}${pathname}`;
    }
    return mapped;
  } catch (_error) {
    return `${baseOrigin}${pathname}`;
  }
}

function toAbsoluteImageUrl(imagePath, pageUrl) {
  if (!imagePath) return null;
  if (/^https?:\/\//i.test(imagePath)) return imagePath;
  try {
    return new URL(imagePath, pageUrl).toString();
  } catch (_error) {
    return null;
  }
}

function resolveImagesForPath(pathname, pageUrl) {
  let candidateImages = ROUTE_IMAGE_MAP[pathname] || [];

  if (pathname.startsWith("/destinations/")) {
    const segments = pathname.split("/").filter(Boolean);
    if (segments.length === 3) {
      const destination = ALL_DESTINATIONS.find((item) => item.country === segments[1] && item.slug === segments[2]);
      if (destination?.image) candidateImages = [destination.image];
    }
  }

  if (pathname.startsWith("/print/")) {
    const slug = pathname.replace("/print/", "");
    const product = printProducts.find((item) => item.slug === slug);
    candidateImages = product ? [product.shareImage || product.image] : candidateImages;
  }

  if (pathname.startsWith("/share/")) {
    const slug = pathname.replace("/share/", "");
    const item = shareItems[slug];
    candidateImages = item ? [item.ogImage || item.image || DEFAULT_IMAGE] : [DEFAULT_IMAGE];
  }

  if (/^\/\d+$/.test(pathname)) {
    const numberItem = shareItems[pathname.slice(1)];
    if (numberItem?.ogImage || numberItem?.image) {
      candidateImages = [numberItem.ogImage || numberItem.image];
    }
  }

  if (pathname === "/share") {
    candidateImages = [DEFAULT_IMAGE];
  }

  const imageSet = new Set(candidateImages.map((img) => toAbsoluteImageUrl(img, pageUrl)).filter(Boolean));
  return Array.from(imageSet);
}

function buildEntry(pathname, baseOrigin, { priority = 0.6, changeFrequency = "weekly", lastModified } = {}) {
  const url = resolveUrl(pathname, baseOrigin);
  const images = resolveImagesForPath(pathname, url);

  return {
    url,
    lastModified: lastModified || new Date().toISOString(),
    changeFrequency,
    priority,
    ...(images.length ? { images } : {}),
  };
}

export default async function sitemap() {
  const now = new Date().toISOString();
  const canonicalOrigin = resolveCanonicalOrigin();

  const discoveredRoutes = readStaticAppRoutes();

  const staticEntries = STATIC_ROUTES.map((route) =>
    buildEntry(route, canonicalOrigin, {
      priority: route === "/" ? 1.0 : route === "/diwali-backlit-acrylic" || route === "/marriage-prediction-by-date-of-birth" || route === "/how-to-order" ? 0.8 : 0.6,
      changeFrequency: route === "/" || route === "/marriage-prediction-by-date-of-birth" || route === "/how-to-order" ? "daily" : "weekly",
      lastModified: getRouteLastModified(route, now),
    })
  );

  const rootNumberEntries = readNumberedRoutes("").map((path) =>
    buildEntry(path, canonicalOrigin, {
      priority: 0.6,
      changeFrequency: "weekly",
      lastModified: getRouteLastModified(path, now),
    })
  );

  const tarotPageEntries = readNumberedRoutes("tarot").map((path) =>
    buildEntry(path, canonicalOrigin, {
      priority: 0.5,
      changeFrequency: "weekly",
      lastModified: getRouteLastModified(path, now),
    })
  );

  const printProductEntries = printProducts.map((product) =>
    buildEntry(`/print/${product.slug}`, canonicalOrigin, {
      priority: 0.7,
      changeFrequency: "weekly",
      lastModified: getRouteLastModified("/print", now),
    })
  );

  const destinationEntries = ALL_DESTINATIONS.map((item) =>
    buildEntry(`/destinations/${item.country}/${item.slug}`, canonicalOrigin, {
      priority: item.image ? 0.7 : 0.55,
      changeFrequency: "weekly",
      lastModified: getRouteLastModified(`/destinations/${item.country}/${item.slug}`, now),
    })
  );

  const discoveredEntries = discoveredRoutes.map((route) =>
    buildEntry(route, canonicalOrigin, {
      priority: route === "/" ? 1.0 : route === "/marriage-prediction-by-date-of-birth" || route === "/how-to-order" ? 0.8 : 0.6,
      changeFrequency: route === "/" || route === "/marriage-prediction-by-date-of-birth" || route === "/how-to-order" ? "daily" : "weekly",
      lastModified: getRouteLastModified(route, now),
    })
  );

  const blogResult = canonicalOrigin === DEFAULT_ORIGIN
    ? await fetchBlogPosts({ limit: 100, page: 1, sort: "-publishedAt" })
    : { docs: [] };
  const blogEntries = blogResult.docs.filter((post) => post.noIndex !== true).map((post) =>
    buildEntry(`/blog/${encodeURIComponent(post.slug)}`, canonicalOrigin, {
      priority: 0.7,
      changeFrequency: "weekly",
      lastModified: post.updatedAt || post.publishedAt || now,
    })
  );

  const entries = [
    ...discoveredEntries,
    ...staticEntries,
    ...rootNumberEntries,
    ...tarotPageEntries,
    ...printProductEntries,
    ...destinationEntries,
    ...blogEntries,
    // admin/user detail entries intentionally omitted
  ];

  const dedupedByUrl = new Map();
  for (const entry of entries) {
    if (!dedupedByUrl.has(entry.url)) {
      dedupedByUrl.set(entry.url, entry);
      continue;
    }

    const existing = dedupedByUrl.get(entry.url);
    const mergedImages = Array.from(new Set([...(existing.images || []), ...(entry.images || [])]));

    dedupedByUrl.set(entry.url, {
      ...existing,
      ...entry,
      images: mergedImages,
      priority: Math.max(existing.priority || 0, entry.priority || 0),
    });
  }

  return Array.from(dedupedByUrl.values());
}

function resolveCanonicalOrigin() {
  const raw = process.env.NEXT_PUBLIC_CANONICAL_ORIGIN || process.env.NEXT_PUBLIC_SITE_URL || DEFAULT_ORIGIN;
  try {
    return new URL(raw).origin;
  } catch (_error) {
    return DEFAULT_ORIGIN;
  }
}