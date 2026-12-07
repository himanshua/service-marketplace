import { headers } from "next/headers";

export const dynamic = "force-dynamic";
export const revalidate = 0;

const DEFAULT_ORIGIN = "https://aheadterra.com";
const TRAVEL_ORIGIN = "https://travel.aheadterra.com";

function resolveCanonicalOrigin(hostname = "") {
  const raw = process.env.NEXT_PUBLIC_CANONICAL_ORIGIN || process.env.NEXT_PUBLIC_SITE_URL;
  let configuredOrigin = DEFAULT_ORIGIN;
  if (raw) {
    try {
      configuredOrigin = new URL(raw).origin;
    } catch (_error) {
      configuredOrigin = DEFAULT_ORIGIN;
    }
  }

  const normalizedHost = String(hostname || "").toLowerCase().split(":")[0];
  if (normalizedHost === "travel.aheadterra.com") return TRAVEL_ORIGIN;
  if (configuredOrigin === TRAVEL_ORIGIN) return TRAVEL_ORIGIN;
  return configuredOrigin;
}

export default function robots() {
  let hostname = "";
  try {
    const requestHeaders = headers();
    hostname = requestHeaders.get("x-forwarded-host") || requestHeaders.get("host") || "";
  } catch (_error) {
    hostname = "";
  }
  const origin = resolveCanonicalOrigin(hostname);
  const isProd = process.env.NODE_ENV === "production" && process.env.VERCEL_ENV !== "preview";

  if (!isProd) {
    return {
      rules: {
        userAgent: "*",
        disallow: "/",
      },
      host: origin,
    };
  }

  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/admin", "/pay", "/api", "/createpage", "/services/create"],
      },
      {
        userAgent: "Googlebot",
        allow: "/",
        disallow: ["/admin", "/pay", "/api", "/createpage", "/services/create"],
      },
      {
        userAgent: "Bingbot",
        allow: "/",
        disallow: ["/admin", "/pay", "/api", "/createpage", "/services/create"],
      },
      ...["AhrefsBot", "SemrushBot", "MJ12bot", "DotBot", "BLEXBot", "Bytespider", "GPTBot", "ClaudeBot", "CCBot", "Amazonbot", "meta-externalagent", "YandexAdditional", "DataForSeoBot"].map((userAgent) => ({
        userAgent,
        disallow: "/",
      })),
    ],
    sitemap: `${origin}/sitemap.xml`,
    host: origin,
  };
}