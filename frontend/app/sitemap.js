
import fs from "node:fs";
import path from "node:path";
import { shareItems } from "./share/data";

const BASE_URL = "https://aheadterra.com";
const CANONICAL_ROUTE_URLS = {
  "/15": "https://astro.aheadterra.com/15-6th-house-ari-bhava-vedic-astrology",
  "/15-6th-house-ari-bhava-vedic-astrology": "https://astro.aheadterra.com/15-6th-house-ari-bhava-vedic-astrology",
  "/ari-bhava": "https://astro.aheadterra.com/15-6th-house-ari-bhava-vedic-astrology",
  "/ari-bhava-meaning-6th-house-vedic-astrology": "https://astro.aheadterra.com/15-6th-house-ari-bhava-vedic-astrology",
  "/16": "https://astro.aheadterra.com/16-7th-house-marriage-vedic-astrology",
  "/16-7th-house-marriage-vedic-astrology": "https://astro.aheadterra.com/16-7th-house-marriage-vedic-astrology",
  "/astrobhai": "https://astro.aheadterra.com/astrobhai",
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
  "/services": "https://others.aheadterra.com/",
};

const STATIC_ROUTES = [
  "/",
  "/16-7th-house-marriage-vedic-astrology",
  "/astrobhai",
  "/web-development",
  "/cab",
  "/hotels",
  "/travel",
  "/security",
  "/real-estate",
  "/tax-consultant",
  "/nebulahoroscope",
  "/services",
  "/tarot",
  "/standards",
  "/terms",
  "/privacy",
  "/how-to-order",
  "/share",
  // App-only / utility routes intentionally excluded from sitemap:
  // - /login, /signup
  // - /chat
  // - /services/create
  // - /createpage
  // admin routes removed: not public/indexable1
];

const EXCLUDED_ROUTE_PREFIXES = ["/admin"];
const DEFAULT_IMAGE = "/images/himanshu-tiwari-og.jpg";

const ROUTE_IMAGE_MAP = {
  "/": ["/images/Himanshu-Tiwari1.jpg"],
  "/astrobhai": ["/images/astrobhai.JPG"],
  "/tarot": ["/images/reading.jpg"],
  "/planetpulse": ["/images/focus1.png"],
  "/how-to-order": ["/images/reading.jpg"],
  "/web-development": ["/images/Himanshu-Tiwari1.jpg"],
  "/real-estate": ["/images/realestate1.JPG"],
  "/tax-consultant": ["/images/tax1.JPG"],
  "/travel": ["/images/travel11.jpeg"],
  "/cab": ["/images/travel11.jpeg"],
  "/hotels": ["/images/Travel10.jpg"],
  "/security": ["/images/Terra2.png"],
  "/services": ["/images/Himanshu-Tiwari1.jpg"],
  "/10": ["/images/First.png"],
  "/11": ["/images/Raghuvansh.jpg"],
  "/12": ["/images/sahaj1.png"],
  "/13": ["/images/sukha.jpg"],
  "/14": ["/images/putra.jpg"],
  "/15": ["/images/ari.png"],
  "/15-6th-house-ari-bhava-vedic-astrology": ["/images/ari.png"],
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

const SHARE_SLUGS = Object.keys(shareItems);

const TAROT_SHARE_SLUGS = [
  "love",
  "career",
  "wellness",
  "destiny",
  "focus",
];


function resolveUrl(pathname) {
  if (CANONICAL_ROUTE_URLS[pathname]) return CANONICAL_ROUTE_URLS[pathname];
  return `${BASE_URL}${pathname}`;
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

function buildEntry(pathname, { priority = 0.6, changeFrequency = "weekly", lastModified } = {}) {
  const url = resolveUrl(pathname);
  const images = resolveImagesForPath(pathname, url);

  return {
    url,
    lastModified: lastModified || new Date().toISOString(),
    changeFrequency,
    priority,
    ...(images.length ? { images } : {}),
  };
}

export default function sitemap() {
  const now = new Date().toISOString();

  const discoveredRoutes = readStaticAppRoutes();

  const staticEntries = STATIC_ROUTES.map((route) =>
    buildEntry(route, {
      priority: route === "/" ? 1.0 : 0.6,
      changeFrequency: route === "/" ? "daily" : "weekly",
      lastModified: now,
    })
  );

  const rootNumberEntries = readNumberedRoutes("").map((path) =>
    buildEntry(path, {
      priority: 0.6,
      changeFrequency: "weekly",
      lastModified: now,
    })
  );

  const shareEntries = SHARE_SLUGS.map((slug) =>
    buildEntry(`/share/${slug}`, {
      priority: 0.55,
      changeFrequency: "weekly",
      lastModified: now,
    })
  );

  const tarotShareEntries = TAROT_SHARE_SLUGS.map((slug) =>
    buildEntry(`/tarot/share/${slug}`, {
      priority: 0.55,
      changeFrequency: "weekly",
      lastModified: now,
    })
  );

  const tarotPageEntries = readNumberedRoutes("tarot").map((path) =>
    buildEntry(path, {
      priority: 0.5,
      changeFrequency: "weekly",
      lastModified: now,
    })
  );

  const discoveredEntries = discoveredRoutes.map((route) =>
    buildEntry(route, {
      priority: route === "/" ? 1.0 : 0.6,
      changeFrequency: route === "/" ? "daily" : "weekly",
      lastModified: now,
    })
  );

  const entries = [
    ...discoveredEntries,
    ...staticEntries,
    ...rootNumberEntries,
    ...shareEntries,
    ...tarotShareEntries,
    ...tarotPageEntries,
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