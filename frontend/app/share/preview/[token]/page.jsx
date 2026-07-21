import { decompressFromEncodedURIComponent } from "lz-string";

const DEFAULT_ORIGIN = "https://aheadterra.com";
const FALLBACK_IMAGE = "/images/Himanshu-Tiwari1.jpg";

const CANONICAL_ORIGIN = (() => {
  const raw = process.env.NEXT_PUBLIC_CANONICAL_ORIGIN || process.env.NEXT_PUBLIC_SITE_URL || DEFAULT_ORIGIN;
  try {
    return new URL(raw).origin;
  } catch (_error) {
    return DEFAULT_ORIGIN;
  }
})();

function decodeToken(token) {
  if (typeof token !== "string" || !token) return null;
  try {
    const decompressed = decompressFromEncodedURIComponent(token);
    if (!decompressed) return null;
    const parsed = JSON.parse(decompressed);
    return parsed && typeof parsed === "object" ? parsed : null;
  } catch (_error) {
    return null;
  }
}

function toAbsoluteImage(value) {
  if (typeof value !== "string" || !value.trim()) {
    return `${CANONICAL_ORIGIN}${FALLBACK_IMAGE}`;
  }
  const trimmed = value.trim();
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (trimmed.startsWith("/")) return `${CANONICAL_ORIGIN}${trimmed}`;
  return `${CANONICAL_ORIGIN}/${trimmed}`;
}

function sanitizeText(value, fallback, limit = 180) {
  if (typeof value !== "string") return fallback;
  const cleaned = value.replace(/[\u0000-\u001F\u007F]+/g, "").trim();
  if (!cleaned) return fallback;
  if (cleaned.length <= limit) return cleaned;
  return `${cleaned.slice(0, limit - 1)}…`;
}

function resolveTargetUrl(value) {
  if (typeof value !== "string" || !value.trim()) return CANONICAL_ORIGIN;

  try {
    const base = new URL(CANONICAL_ORIGIN);
    const parsed = new URL(value, CANONICAL_ORIGIN);
    const isAllowedHost = parsed.hostname === base.hostname || parsed.hostname.endsWith(`.${base.hostname}`);
    if (!isAllowedHost) return CANONICAL_ORIGIN;
    return `${parsed.origin}${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch (_error) {
    return CANONICAL_ORIGIN;
  }
}

export function generateMetadata({ params }) {
  const parsed = decodeToken(params?.token);
  const title = sanitizeText(parsed?.t, "AheadTerra Share", 120);
  const description = sanitizeText(parsed?.d, "Shared from AheadTerra.", 260);
  const image = toAbsoluteImage(parsed?.i);
  const canonical = `${CANONICAL_ORIGIN}/share/preview/${params?.token || ""}`;

  return {
    metadataBase: new URL(CANONICAL_ORIGIN),
    title,
    description,
    alternates: {
      canonical,
    },
    openGraph: {
      title,
      description,
      url: canonical,
      type: "article",
      images: [
        {
          url: image,
          secureUrl: image,
          type: image.toLowerCase().endsWith(".png") ? "image/png" : "image/jpeg",
          width: 1200,
          height: 630,
          alt: title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [image],
      creator: "@aheadterra",
    },
    robots: {
      index: true,
      follow: true,
    },
  };
}

export default function SharePreviewPage({ params }) {
  const parsed = decodeToken(params?.token);
  const title = sanitizeText(parsed?.t, "AheadTerra Share", 120);
  const description = sanitizeText(parsed?.d, "Shared from AheadTerra.", 260);
  const image = toAbsoluteImage(parsed?.i);
  const targetUrl = resolveTargetUrl(parsed?.u);
  const redirectScript = `window.location.replace(${JSON.stringify(targetUrl)});`;

  return (
    <main
      style={{
        minHeight: "100vh",
        margin: "0 auto",
        padding: "48px 16px",
        maxWidth: 840,
        textAlign: "center",
      }}
    >
      <script dangerouslySetInnerHTML={{ __html: redirectScript }} />
      <img
        src={image}
        alt={title}
        width={1200}
        height={630}
        style={{ width: "100%", height: "auto", borderRadius: 12, marginBottom: 20 }}
      />
      <h1 style={{ marginTop: 0 }}>{title}</h1>
      <p style={{ color: "#334155", lineHeight: 1.6 }}>{description}</p>
      <p style={{ color: "#475569", lineHeight: 1.6 }}>
        Redirecting you to the original shared page.
        {" "}
        <a href={targetUrl} style={{ color: "#1d4ed8", fontWeight: 700 }}>
          Open it here
        </a>
        .
      </p>
    </main>
  );
}