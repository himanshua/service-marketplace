import { NextResponse } from "next/server";

const SUBDOMAIN_ROOT_MAP = {
  astro: "/astro-home",
  dev: "/web-development",
  realty: "/real-estate",
  tax: "/tax-consultant",
  travel: "/travel",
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
  "/travel": "travel",
  "/hotels": "travel",
  "/cab": "travel",
  "/security": "security",
  "/standards": "security",
  "/privacy": "security",
  "/terms": "security",
  "/services": "others",
};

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

function isAheadterraHost(host) {
  return isMainDomainHost(host) || host.endsWith(".aheadterra.com");
}

function findTargetSubdomain(pathname) {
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
  const subdomain = getSubdomain(host);
  const refererHost = parseRefererHost(request.headers.get("referer"));

  if (subdomain && SUBDOMAIN_ROOT_MAP[subdomain] && pathname === "/" && refererHost === host) {
    const target = new URL(request.url);
    target.protocol = "https:";
    target.host = "aheadterra.com";
    target.pathname = "/";
    target.search = "";
    return NextResponse.redirect(target, 302);
  }

  if (isAheadterraHost(host)) {
    const targetSubdomain = findTargetSubdomain(pathname);
    if (targetSubdomain) {
      const targetHost = `${targetSubdomain}.aheadterra.com`;
      if (host !== targetHost) {
        const redirectUrl = new URL(request.url);
        redirectUrl.protocol = "https:";
        redirectUrl.host = targetHost;
        return NextResponse.redirect(redirectUrl, 301);
      }
    }
  }

  if (subdomain && SUBDOMAIN_ROOT_MAP[subdomain] && pathname === "/") {
    const rewriteUrl = new URL(SUBDOMAIN_ROOT_MAP[subdomain], request.url);
    return NextResponse.rewrite(rewriteUrl);
  }

  if (isMainDomainHost(host)) {
    for (const [pathPrefix, targetSubdomain] of Object.entries(PATH_SUBDOMAIN_MAP)) {
      if (pathname === pathPrefix || pathname.startsWith(`${pathPrefix}/`)) {
        const redirectUrl = buildSubdomainRedirect(request, pathPrefix, targetSubdomain);
        return NextResponse.redirect(redirectUrl, 301);
      }
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|sitemap.xml|robots.txt).*)"],
};
