import { NextResponse } from "next/server";
import { shouldRedirectSubdomainRootToMain } from "./lib/canonicalRootRouting";

const SUBDOMAIN_ROOT_MAP = {
  astro: "/astro-home",
  dev: "/web-development",
  realty: "/real-estate",
  tax: "/tax-consultant",
  travel: "/travel-home",
  security: "/security",
  others: "/services",
};

const PATH_SUBDOMAIN_MAP = {
  "/astrobhai": "astro",
  "/tarot": "astro",
  "/planetpulse": "astro",
  "/how-to-order": "astro",
  "/chat": "astro",
  "/nebulahoroscope": "astro",
  "/web-development": "dev",
  "/real-estate": "realty",
  "/tax-consultant": "tax",
  "/travel-home": "travel",
  "/travel": "travel",
  "/travel-guide": "travel",
  "/taj-mahal-agra-from-lucknow": "travel",
  "/travel-partner": "travel",
  "/hotels": "travel",
  "/cab": "travel",
  "/destinations": "travel",
  "/security": "security",
  "/standards": "security",
  "/privacy": "security",
  "/terms": "security",
  "/data-deletion": "security",
  "/services": "others",
  "/gochara-transit": "astro",
  "/gochara-transit-main-page": "astro",
};

const ASTRO_NUMBER_ROUTE_REGEX = /^\/(1|10|11|12|13|14|15|16|17|18|19|20)$/;
const CANONICAL_ASTRO_16_PATH = "/16-7th-house-marriage-vedic-astrology";
const ASTRO_16_ALIASES = new Set([
  "/16",
  "/7th-house-marriage-vedic-astrology",
  "/7th-house-marriage-timing-vedic-astrology",
  "/16-7th-house-marriage-timing-vedic-astrology",
]);
const CANONICAL_ASTRO_15_PATH = "/15-6th-house-ari-bhava-vedic-astrology";
const ASTRO_15_ALIASES = new Set([
  "/15",
  "/ari-bhava",
  "/ari-bhava-meaning-6th-house-vedic-astrology",
]);

const HOME_INTENT_COOKIE = "__at_internal_nav";
const MAIN_DOMAIN_ONLY_PATHS = new Set(["/printing-services", "/furniture-services"]);
const BPHS_CANONICAL_PATH = "/bphs-chapter1";
const LEGACY_BPHS_SLUG_PATH = "/bphs-vedic-marriage-prediction";
const LEGACY_BPHS_PATH = "/Brihat Parashara Hora Shastra (BPHS)";
const PROTECTED_PRINT_IMAGE_PATHS = new Set([
  "/images/Ganesha1.JPG",
  "/images/aries-red-rose.png",
  "/images/taurus-white-rose-ai.jpg",
  "/images/gemini-peach-multicolor-rose-ai.jpg",
  "/images/cancer-pure-white-rose-ai.jpg",
  "/images/leo-orange-golden-rose-ai.jpg",
  "/images/virgo-light-pink-peach-rose-ai.jpg",
  "/images/libra-pink-rose-ai.jpg",
  "/images/scorpio-dark-red-maroon-rose-ai.jpg",
  "/images/sagittarius-yellow-rose-ai.jpg",
  "/images/capricorn-dark-purple-blue-rose-ai.jpg",
  "/images/aquarius-blue-lavender-rose-ai.jpg",
  "/images/pisces-yellow-light-pink-rose-ai.jpg",
  "/images/pflower2.jpg",
  "/images/pflower3.jpg",
  "/images/Golden%20Orchid.jpg",
  "/images/Golden Orchid.jpg",
  "/images/womanreading.jpg",
  "/images/terraprintstudio1.png",
  "/images/terraprintstudio2.png",
  "/images/terraprintstudio3.png",
  "/images/terraprintstudio4.png",
  "/images/terraprintstudio5.png",
]);

function isRscOrDataRequest(request) {
  const rscHeader = String(request.headers.get("rsc") || "").toLowerCase();
  const routerStateHeader = String(request.headers.get("next-router-state-tree") || "");
  const prefetchHeader = String(request.headers.get("next-router-prefetch") || "").toLowerCase();
  const acceptHeader = String(request.headers.get("accept") || "").toLowerCase();
  const hasRscQuery = request.nextUrl.searchParams.has("_rsc");

  return (
    hasRscQuery ||
    rscHeader === "1" ||
    Boolean(routerStateHeader) ||
    prefetchHeader === "1" ||
    acceptHeader.includes("text/x-component")
  );
}

function getHostWithoutPort(request) {
  const host = request.headers.get("host") || "";
  return host.split(":")[0].toLowerCase();
}

function getSubdomain(host) {
  const parts = host.split(".");
  if (parts.length < 3) return null;
  return parts[0];
}

function parseRefererHost(refererHeader) {
  try {
    if (!refererHeader) return "";
    return new URL(refererHeader).host.toLowerCase();
  } catch {
    return "";
  }
}

function isMainDomainHost(host) {
  return host === "aheadterra.com" || host === "www.aheadterra.com";
}

function isDocumentOpen(request) {
  const fetchDest = String(request.headers.get("sec-fetch-dest") || "").toLowerCase();
  const acceptHeader = String(request.headers.get("accept") || "").toLowerCase();
  return fetchDest === "document" || acceptHeader.includes("text/html");
}

function isAheadterraHost(host) {
  return isMainDomainHost(host) || host.endsWith(".aheadterra.com");
}

function findTargetSubdomain(pathname) {
  if (ASTRO_NUMBER_ROUTE_REGEX.test(pathname)) {
    return "astro";
  }

  for (const [pathPrefix, targetSubdomain] of Object.entries(PATH_SUBDOMAIN_MAP)) {
    if (pathname === pathPrefix || pathname.startsWith(`${pathPrefix}/`)) {
      return targetSubdomain;
    }
  }
  return null;
}

function buildSubdomainRedirect(request, pathPrefix, subdomain) {
  const remainder = request.nextUrl.pathname.slice(pathPrefix.length);
  const normalizedRemainder = remainder && remainder !== "/" ? remainder : "";
  const target = new URL(request.url);
  target.protocol = "https:";
  target.host = `${subdomain}.aheadterra.com`;
  // Always preserve /astrobhai path for astro subdomain
  if (subdomain === "astro" && pathPrefix === "/astrobhai") {
    target.pathname = "/astrobhai" + normalizedRemainder;
    return target;
  }
  target.pathname = normalizedRemainder || "/";
  return target;
}

export function middleware(request) {
  const host = getHostWithoutPort(request);
  const pathname = request.nextUrl.pathname;
  const decodedPathname = (() => {
    try {
      return decodeURIComponent(pathname);
    } catch {
      return pathname;
    }
  })();
  const subdomain = getSubdomain(host);
  const refererHost = parseRefererHost(request.headers.get("referer"));
  const hasInternalNavCookie = request.cookies.get(HOME_INTENT_COOKIE)?.value === "1";
  const isRscRequest = isRscOrDataRequest(request);

  if (isAheadterraHost(host) && !isMainDomainHost(host) && (pathname === "/blog" || pathname.startsWith("/blog/"))) {
    const target = new URL(request.url);
    target.protocol = "https:";
    target.host = "aheadterra.com";
    return NextResponse.redirect(target, 308);
  }

  // Canonical Travel subdomain: serve Travel Home at / and permanently redirect /travel-home.
  if (host === "travel.aheadterra.com" && pathname === "/travel-home") {
    const target = new URL("/", request.url);
    target.search = request.nextUrl.search;
    return NextResponse.redirect(target, 308);
  }

  if (host === "travel.aheadterra.com" && pathname === "/") {
    const rewriteUrl = new URL("/travel-home", request.url);
    rewriteUrl.search = request.nextUrl.search;
    const response = NextResponse.rewrite(rewriteUrl);
    response.headers.set("Cache-Control", "no-store, max-age=0, must-revalidate");
    response.headers.set("CDN-Cache-Control", "no-store");
    response.headers.set("Vercel-CDN-Cache-Control", "no-store");
    return response;
  }

  if (isMainDomainHost(host) && isDocumentOpen(request) && PROTECTED_PRINT_IMAGE_PATHS.has(decodedPathname)) {
    const target = new URL(request.url);
    target.pathname = "/image-preview";
    target.search = `?src=${encodeURIComponent(decodedPathname)}`;
    return NextResponse.redirect(target, 302);
  }

  // Force old BPHS URL variants to the stable slug route.
  if (
    pathname === LEGACY_BPHS_PATH ||
    decodedPathname === LEGACY_BPHS_PATH ||
    pathname === LEGACY_BPHS_SLUG_PATH ||
    decodedPathname === LEGACY_BPHS_SLUG_PATH
  ) {
    const target = new URL(request.url);
    target.protocol = "https:";
    target.host = "aheadterra.com";
    target.pathname = BPHS_CANONICAL_PATH;
    return NextResponse.redirect(target, 308);
  }

  // Prevent duplicate cross-subdomain indexing for key service pages.
  if (!isMainDomainHost(host) && MAIN_DOMAIN_ONLY_PATHS.has(pathname)) {
    const target = new URL(request.url);
    target.protocol = "https:";
    target.host = "aheadterra.com";
    return NextResponse.redirect(target, 301);
  }

  if (ASTRO_16_ALIASES.has(pathname)) {
    const target = new URL(request.url);
    target.protocol = "https:";
    target.host = "astro.aheadterra.com";
    target.pathname = CANONICAL_ASTRO_16_PATH;
    target.search = "";
    return NextResponse.redirect(target, 308);
  }

  if (ASTRO_15_ALIASES.has(pathname)) {
    const target = new URL(request.url);
    target.protocol = "https:";
    target.host = "astro.aheadterra.com";
    target.pathname = CANONICAL_ASTRO_15_PATH;
    target.search = "";
    return NextResponse.redirect(target, 308);
  }

  // Canonical property roots remain stable; legacy subdomain roots may still return to main.
  if (shouldRedirectSubdomainRootToMain({
    subdomain,
    pathname,
    host,
    refererHost,
    hasInternalNavCookie,
    knownSubdomain: Boolean(SUBDOMAIN_ROOT_MAP[subdomain]),
    isEditorPreview: Boolean(request.nextUrl.searchParams.get('aheadterraPreviewNonce')),
  })) {
    const target = new URL(request.url);
    target.protocol = "https:";
    target.host = "aheadterra.com";
    target.pathname = "/";
    target.search = "";
    const response = NextResponse.redirect(target, 302);
    response.cookies.delete(HOME_INTENT_COOKIE);
    return response;
  }

  if (isAheadterraHost(host)) {
    const targetSubdomain = findTargetSubdomain(pathname);
    if (targetSubdomain) {
      const targetHost = `${targetSubdomain}.aheadterra.com`;
      const isServicesPath = pathname === "/services" || pathname.startsWith("/services/");
      const shouldKeepAstroServicesSameOrigin = subdomain === "astro" && isServicesPath;

      // Keep /services on astro host to avoid cross-origin RSC fetches with the `rsc` header.
      if (host !== targetHost && !isRscRequest && !shouldKeepAstroServicesSameOrigin) {
        const redirectUrl = new URL(request.url);
        redirectUrl.protocol = "https:";
        redirectUrl.host = targetHost;
        return NextResponse.redirect(redirectUrl, 301);
      }
    }
  }

  if (subdomain && SUBDOMAIN_ROOT_MAP[subdomain] && pathname === "/") {
    const rewriteUrl = new URL(SUBDOMAIN_ROOT_MAP[subdomain], request.url);
    const requestHeaders = new Headers(request.headers);
    requestHeaders.set("x-aheadterra-original-path", "/");
    return NextResponse.rewrite(rewriteUrl, { request: { headers: requestHeaders } });
  }

  if (isMainDomainHost(host)) {
    for (const [pathPrefix, targetSubdomain] of Object.entries(PATH_SUBDOMAIN_MAP)) {
      if (pathname === pathPrefix || pathname.startsWith(`${pathPrefix}/`)) {
        if (isRscRequest) {
          continue;
        }
        const redirectUrl = buildSubdomainRedirect(request, pathPrefix, targetSubdomain);
        return NextResponse.redirect(redirectUrl, 301);
      }
    }
  }

  const response = NextResponse.next();

  if (subdomain && SUBDOMAIN_ROOT_MAP[subdomain] && pathname !== "/") {
    response.cookies.set(HOME_INTENT_COOKIE, "1", {
      path: "/",
      maxAge: 300,
      httpOnly: true,
      sameSite: "lax",
      secure: true,
    });
  }

  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|sitemap.xml|robots.txt).*)"],
};
