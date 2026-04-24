
import fs from "node:fs";
import path from "node:path";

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

const SHARE_SLUGS = [
  "default",
  "ganesha",
  "destiny",
  "fortuna",
  "oracle",
  "prosperity",
  "zenith",
];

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

function buildEntry(pathname, { priority = 0.6, changeFrequency = "weekly", lastModified } = {}) {
  return {
    url: resolveUrl(pathname),
    lastModified: lastModified || new Date().toISOString(),
    changeFrequency,
    priority,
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
    dedupedByUrl.set(entry.url, entry);
  }

  return Array.from(dedupedByUrl.values());
}