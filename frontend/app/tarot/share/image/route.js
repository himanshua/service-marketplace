export const runtime = "nodejs";
export const revalidate = 86400;

const ALLOWED_HOSTS = new Set([
  "upload.wikimedia.org",
  "dummyimage.com",
  "images.unsplash.com",
]);

const FALLBACK_IMAGE = "https://dummyimage.com/600x900/312e81/ffffff.png&text=Tarot";

function isAllowedHost(url) {
  try {
    const { host } = new URL(url);
    return ALLOWED_HOSTS.has(host.toLowerCase());
  } catch (_error) {
    return false;
  }
}

function upgradeWikimediaUrl(src) {
  try {
    const parsed = new URL(src);
    if (parsed.host.toLowerCase() !== "upload.wikimedia.org") {
      return null;
    }
    const segments = parsed.pathname.split("/");
    const thumbIndex = segments.indexOf("thumb");
    if (thumbIndex === -1) {
      return null;
    }
    if (segments.length <= thumbIndex + 3) {
      return null;
    }
    const hashA = segments[thumbIndex + 1];
    const hashB = segments[thumbIndex + 2];
    const originalFile = segments[thumbIndex + 3];
    if (!hashA || !hashB || !originalFile) {
      return null;
    }
    const rebuilt = ["", "wikipedia", "commons", hashA, hashB, originalFile]
      .filter(Boolean)
      .join("/");
    parsed.pathname = rebuilt || parsed.pathname;
    parsed.search = "";
    parsed.hash = "";
    return parsed.toString();
  } catch (_error) {
    return null;
  }
}

async function proxyImage(request, { includeBody } = { includeBody: true }) {
  const { searchParams } = new URL(request.url);
  const src = searchParams.get("src");
  if (!src) {
    return new Response("Missing src", { status: 400 });
  }

  if (!isAllowedHost(src)) {
    return new Response("Blocked host", { status: 403 });
  }

  const fetchInit = {
    method: includeBody ? "GET" : "HEAD",
    headers: {
      "User-Agent": "AheadTerra Share Proxy/1.0 (+https://aheadterra.com)",
    },
  };
  let actualMethod = fetchInit.method;

  let upstream;
  let attemptedSrc = src;
  let upgradedSrc = null;
  try {
    upstream = await fetch(attemptedSrc, fetchInit);
  } catch (_error) {
    upstream = null;
  }

  if ((!upstream || !upstream.ok) && !includeBody) {
    try {
      upstream = await fetch(attemptedSrc, { ...fetchInit, method: "GET" });
      actualMethod = "GET";
    } catch (_error) {
      upstream = null;
    }
  }

  if (!upstream || !upstream.ok) {
    const candidate = upgradeWikimediaUrl(src);
    if (candidate && candidate !== src) {
      attemptedSrc = candidate;
      try {
        upstream = await fetch(candidate, fetchInit);
      } catch (_error) {
        upstream = null;
      }
      if ((!upstream || !upstream.ok) && !includeBody) {
        try {
          upstream = await fetch(candidate, { ...fetchInit, method: "GET" });
          actualMethod = "GET";
        } catch (_error) {
          upstream = null;
        }
      }
      if (upstream && upstream.ok) {
        upgradedSrc = candidate;
      }
    }
  }

  if (!upstream) {
    const headers = new Headers();
    headers.set("location", FALLBACK_IMAGE);
    headers.set("cache-control", "public, max-age=86400, stale-while-revalidate=86400");
    return new Response(null, { status: 302, headers });
  }

  if (!upstream.ok) {
    const headers = new Headers();
    headers.set("location", FALLBACK_IMAGE);
    headers.set("cache-control", "public, max-age=86400, stale-while-revalidate=86400");
    return new Response(null, { status: 302, headers });
  }

  const headers = new Headers();
  const contentType = upstream.headers.get("content-type") || "image/jpeg";
  headers.set("content-type", contentType);
  const contentLength = upstream.headers.get("content-length");
  if (contentLength) {
    headers.set("content-length", contentLength);
  }
  headers.set("cache-control", "public, max-age=86400, stale-while-revalidate=86400");
  if (upgradedSrc) {
    headers.set("x-aheadterra-image-src", upgradedSrc);
  }

  if (!includeBody) {
    if (actualMethod === "HEAD") {
      // Nothing to drain.
      return new Response(null, { status: 200, headers });
    }
    if (typeof upstream.body?.cancel === "function") {
      await upstream.body.cancel().catch(() => {});
    }
    return new Response(null, { status: 200, headers });
  }

  return new Response(upstream.body, { status: 200, headers });
}

export async function GET(request) {
  return proxyImage(request, { includeBody: true });
}

export async function HEAD(request) {
  return proxyImage(request, { includeBody: false });
}
