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

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const src = searchParams.get("src");
  if (!src) {
    return new Response("Missing src", { status: 400 });
  }

  if (!isAllowedHost(src)) {
    return new Response("Blocked host", { status: 403 });
  }

  let upstream;
  try {
    upstream = await fetch(src, {
      headers: {
        "User-Agent": "AheadTerra Share Proxy/1.0 (+https://aheadterra.com)",
      },
    });
  } catch (_error) {
    return new Response("Upstream fetch failed", { status: 502 });
  }

  if (!upstream.ok) {
    return new Response("Upstream error", { status: upstream.status });
  }

  const headers = new Headers();
  const contentType = upstream.headers.get("content-type") || "image/jpeg";
  headers.set("content-type", contentType);
  headers.set("cache-control", "public, max-age=86400, stale-while-revalidate=86400");

  return new Response(upstream.body, { status: 200, headers });
}
