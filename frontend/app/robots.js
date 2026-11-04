const DEFAULT_ORIGIN = "https://aheadterra.com";

function resolveCanonicalOrigin() {
  const raw = process.env.NEXT_PUBLIC_CANONICAL_ORIGIN || process.env.NEXT_PUBLIC_SITE_URL || DEFAULT_ORIGIN;
  try {
    return new URL(raw).origin;
  } catch (_error) {
    return DEFAULT_ORIGIN;
  }
}

export default function robots() {
  const origin = resolveCanonicalOrigin();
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