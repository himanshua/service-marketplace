export const runtime = "nodejs";
export const revalidate = 86400;

const ALLOWED_HOSTS = new Set([
  "upload.wikimedia.org",
  "dummyimage.com",
  "images.unsplash.com",
]);

function isAllowedHost(url) {
  try {
    const { host } = new URL(url);
    return ALLOWED_HOSTS.has(host.toLowerCase());
  } catch (_error) {
    return false;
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
  try {
    upstream = await fetch(src, fetchInit);
  } catch (_error) {
    upstream = null;
  }

  if ((!upstream || !upstream.ok) && !includeBody) {
    try {
      upstream = await fetch(src, { ...fetchInit, method: "GET" });
      actualMethod = "GET";
    } catch (_error) {
      upstream = null;
    }
  }

  if (!upstream) {
    return new Response("Upstream fetch failed", { status: 502 });
  }

  if (!upstream.ok) {
    return new Response("Upstream error", { status: upstream.status });
  }

  const headers = new Headers();
  const contentType = upstream.headers.get("content-type") || "image/jpeg";
  headers.set("content-type", contentType);
  const contentLength = upstream.headers.get("content-length");
  if (contentLength) {
    headers.set("content-length", contentLength);
  }
  headers.set("cache-control", "public, max-age=86400, stale-while-revalidate=86400");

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
