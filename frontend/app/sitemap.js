
import fs from "node:fs";
import path from "node:path";

const BASE_URL = "https://aheadterra.com";

const STATIC_ROUTES = [
  "/",
  "/services",
  "/services/create",
  "/profile",
  "/login",
  "/signup",
  "/tarot",
  "/standards",
  "/terms",
  "/privacy",
  "/how-to-order",
  "/share",
  "/chat",
  "/createpage",
  "/admin",
  "/admin/services",
];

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

const SERVICE_DETAIL_SLUGS = [
  "clairvoyant-session",
  "vedic-astrology",
  "tarot-consultation",
];

const USER_DETAIL_SLUGS = [
  "himanshu-tiwari",
  "astrobhai",
];

function buildEntry(path, { priority = 0.6, changeFrequency = "weekly", lastModified } = {}) {
  return {
    url: `${BASE_URL}${path}`,
    lastModified: lastModified || new Date().toISOString(),
    changeFrequency,
    priority,
  };
}

export default function sitemap() {
  const now = new Date().toISOString();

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

  const serviceDetailEntries = SERVICE_DETAIL_SLUGS.map((slug) =>
    buildEntry(`/services/${slug}`, {
      priority: 0.55,
      changeFrequency: "weekly",
      lastModified: now,
    })
  );

  const userDetailEntries = USER_DETAIL_SLUGS.map((slug) =>
    buildEntry(`/admin/users/${slug}`, {
      priority: 0.5,
      changeFrequency: "monthly",
      lastModified: now,
    })
  );

  return [
    ...staticEntries,
    ...rootNumberEntries,
    ...shareEntries,
    ...tarotShareEntries,
    ...tarotPageEntries,
    ...serviceDetailEntries,
    ...userDetailEntries,
  ];
}