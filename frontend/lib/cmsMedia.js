const cmsRuntimeEnv = typeof process !== "undefined" ? process.env.NODE_ENV : "production";

export const CMS_PUBLIC_MEDIA_API = cmsRuntimeEnv === "production"
  ? "https://cms.aheadterra.com/api/public-media"
  : "http://localhost:3100/api/public-media";

export const ALLOWED_CMS_IMAGE_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
]);

function safelyDecodeRepeated(value) {
  let decoded = value;

  for (let index = 0; index < 4; index += 1) {
    if (!/%[0-9a-f]{2}/i.test(decoded)) break;

    let next;
    try {
      next = decodeURIComponent(decoded);
    } catch (_error) {
      return null;
    }

    if (next === decoded) break;
    decoded = next;
  }

  if (/%[0-9a-f]{2}/i.test(decoded)) return null;
  return decoded;
}

export function normalizePublicMediaUrl(value) {
  if (typeof value !== "string") return "";
  const trimmed = value.trim();
  if (!trimmed || trimmed !== value) return "";

  try {
    const url = trimmed.startsWith("/") ? new URL(trimmed, "https://cms.aheadterra.com") : new URL(trimmed);

    if (/^https:\/\/[^/]+\.r2\.cloudflarestorage\.com\/aheadterra-media\/aheadterra\/media\/public(?:\/|$)/i.test(trimmed)) {
      const marker = "/aheadterra/media/public/";
      const markerIndex = url.pathname.indexOf(marker);
      if (markerIndex < 0) return "";
      const relativePath = url.pathname.slice(markerIndex + marker.length);
      if (!relativePath || relativePath.includes("//") || /%(?:2f|5c|252f|255c)/i.test(relativePath)) return "";
      const publicPath = relativePath.split("/").map((segment) => encodeURIComponent(decodeURIComponent(segment))).join("/");
      return `https://media.aheadterra.com/aheadterra/media/public/${publicPath}`;
    }

    if (url.origin === "https://media.aheadterra.com") {
      if (url.search || url.hash) return "";
      const publicPrefix = "aheadterra/media/public/";
      let publicPath = decodeURIComponent(url.pathname).replace(/^\/+/, "").replace(/^(?:aheadterra\/media\/public\/)+/i, "");
      if (!publicPath || publicPath.includes("//") || /%(?:2f|5c|252f|255c)/i.test(publicPath)) return "";
      publicPath = publicPath.split("/").map((segment) => encodeURIComponent(decodeURIComponent(segment))).join("/");
      return `https://media.aheadterra.com/${publicPrefix}${publicPath}`;
    }

    if (url.origin === "https://cms.aheadterra.com" || url.origin === "http://localhost:3100") {
      if (url.search || url.hash) return "";
      if (!url.pathname.startsWith("/api/public-media/file/")) return "";
      const filename = decodeURIComponent(url.pathname.slice("/api/public-media/file/".length));
      if (!filename || filename.includes("/") || filename.includes("\\") || /^(?:\.\.?)/.test(filename)) return "";
      return url.origin === "http://localhost:3100"
        ? url.toString()
        : `https://media.aheadterra.com/aheadterra/media/public/${encodeURIComponent(filename)}`;
    }
  } catch (_error) {
    return "";
  }

  return "";
}

export function isAllowedCmsImageMimeType(mimeType) {
  return typeof mimeType === "string" && ALLOWED_CMS_IMAGE_MIME_TYPES.has(mimeType.toLowerCase());
}

export function isSafePayloadPublicMediaUrl(value) {
  if (typeof value !== "string") return false;

  const trimmed = value.trim();
  if (!trimmed || trimmed !== value) return false;
  if (/\u0000|[\u0001-\u001f\u007f]/.test(trimmed)) return false;
  if (trimmed.includes("\\") || (trimmed.includes("//") && !trimmed.startsWith("https://") && !trimmed.startsWith("http://localhost:3100/"))) return false;

  let url;
  try {
    url = trimmed.startsWith("/")
      ? new URL(trimmed, CMS_PUBLIC_MEDIA_API)
      : new URL(trimmed);
  } catch (_error) {
    return false;
  }

  if (url.origin !== "https://cms.aheadterra.com" && url.origin !== "http://localhost:3100" && url.origin !== "https://media.aheadterra.com") return false;
  if (url.username || url.password || url.search || url.hash) return false;

  const rawPath = trimmed.startsWith("/")
    ? trimmed
    : `${url.pathname}${url.search || ""}${url.hash || ""}`;

  if (rawPath.includes("\\") || /%(?:2f|5c|252f|255c)/i.test(rawPath)) return false;

  const decodedPath = safelyDecodeRepeated(url.pathname);
  if (!decodedPath) return false;
  if (/[\u0000-\u001f\u007f]/.test(decodedPath) || decodedPath.includes("\\")) return false;
  if (url.origin === "https://media.aheadterra.com") {
    if (url.search || url.hash) return false;
    const publicPath = decodeURIComponent(url.pathname).replace(/^\/+/, "");
    if (!publicPath.startsWith("aheadterra/media/public/")) return false;
    const objectPath = publicPath.slice("aheadterra/media/public/".length);
    return Boolean(objectPath && !objectPath.includes("//") && !objectPath.includes("\\"));
  }

  if (!decodedPath.startsWith("/api/public-media/file/")) return false;

  const filePath = decodedPath.slice("/api/public-media/file/".length);
  if (!filePath || filePath.startsWith("/") || filePath.includes("//")) return false;

  const segments = filePath.split("/");
  if (segments.some((segment) => !segment || segment === "." || segment === "..")) return false;
  if (/aheadterra\/media\/(?:private|public)(?:\/|$)/i.test(filePath)) return false;

  return true;
}

export function buildPublicMediaQuery({ siteKey, page = 1, limit = 100 }) {
  const safePage = Number.isInteger(page) && page > 0 ? page : 1;
  const safeLimit = Number.isInteger(limit) && limit > 0 && limit <= 100 ? limit : 100;
  const params = new URLSearchParams();

  params.set("depth", "0");
  params.set("limit", String(safeLimit));
  params.set("page", String(safePage));
  params.set("pagination", "true");

  if (typeof siteKey === "string" && siteKey.trim()) {
    params.set("where[siteKey][in]", siteKey.trim());
  }

  return `${CMS_PUBLIC_MEDIA_API}?${params.toString()}`;
}

export function resolveCmsPublicImage({ documents, filename, fallbackSrc }) {
  const safeFallback = normalizeLocalFallbackSrc(fallbackSrc);

  if (!Array.isArray(documents)) return safeFallback;

  const candidate = typeof filename === "string" && filename.trim()
    ? documents.find((document) => document?.filename === filename.trim())
    : documents.find((document) =>
        isAllowedCmsImageMimeType(document?.mimeType)
        && normalizePublicMediaUrl(document?.url)
      );

  if (!candidate) return safeFallback;
  if (!isAllowedCmsImageMimeType(candidate.mimeType)) return safeFallback;

  const publicUrl = normalizePublicMediaUrl(candidate.url);
  if (!publicUrl || !isSafePayloadPublicMediaUrl(publicUrl)) return safeFallback;

  return publicUrl;
}

export async function fetchCmsPublicMedia({
  siteKey,
  filename,
  limit = 100,
  maxPages = 20,
  fetchImpl,
} = {}) {
  const fetchFunction = fetchImpl || globalThis.fetch;
  if (typeof fetchFunction !== "function") return [];

  if (typeof window !== "undefined" && !fetchImpl) {
    throw new Error("CMS public media must be fetched on the server.");
  }

  const documents = [];
  let page = 1;

  for (let pageCount = 0; pageCount < maxPages; pageCount += 1) {
    let response;
    try {
      response = await fetchFunction(buildPublicMediaQuery({ siteKey, page, limit }), {
        method: "GET",
        headers: { Accept: "application/json" },
        next: { revalidate: 300 },
      });
    } catch (_error) {
      break;
    }

    if (!response?.ok) break;

    let payload;
    try {
      payload = await response.json();
    } catch (_error) {
      break;
    }

    if (!Array.isArray(payload?.docs)) break;

    for (const document of payload.docs) {
      if (!isAllowedCmsImageMimeType(document?.mimeType)) continue;
      const publicUrl = normalizePublicMediaUrl(document?.url);
      if (!publicUrl || !isSafePayloadPublicMediaUrl(publicUrl)) continue;
      if (typeof siteKey === "string" && siteKey.trim() && document?.siteKey !== siteKey.trim()) continue;
      if (typeof filename === "string" && filename.trim() && document?.filename !== filename.trim()) continue;
      documents.push({ ...document, url: publicUrl });
    }

    if (payload?.pagination?.hasNextPage === false) break;
    if (payload?.hasNextPage === false) break;

    const nextPage = Number(payload?.pagination?.nextPage ?? payload?.nextPage);
    if (Number.isInteger(nextPage) && nextPage > page) {
      page = nextPage;
      continue;
    }

    if (payload?.pagination?.hasNextPage === true) {
      page += 1;
      continue;
    }

    break;
  }

  return documents;
}

export async function getCmsPublicImage({
  siteKey,
  filename,
  fallbackSrc,
  limit = 100,
  fetchImpl,
} = {}) {
  const documents = await fetchCmsPublicMedia({ siteKey, filename, limit, fetchImpl });
  return resolveCmsPublicImage({ documents, filename, fallbackSrc });
}

export function normalizeLocalFallbackSrc(fallbackSrc) {
  const value = typeof fallbackSrc === "string" ? fallbackSrc.trim() : "";
  if (!value.startsWith("/") || value.includes("\\") || value.includes("//")) return null;
  if (/[\u0000-\u001f\u007f]/.test(value)) return null;
  const segments = value.slice(1).split("/");
  if (segments.some((segment) => !segment || segment === "." || segment === "..")) return null;
  return value;
}

// Browser use is rejected so CMS requests remain server-side.
