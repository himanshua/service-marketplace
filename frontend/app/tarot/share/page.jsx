import Link from "next/link";
import { compressToEncodedURIComponent, decompressFromEncodedURIComponent } from "lz-string";

export const dynamic = "force-dynamic";
export const revalidate = 0;

const SITE_BASE = process.env.NEXT_PUBLIC_SITE_URL || "https://aheadterra.com";
const FALLBACK_IMAGE = "https://dummyimage.com/1200x630/312e81/ffffff.png&text=AheadTerra+Tarot+Reading";
const SITE_ORIGIN = (() => {
  try {
    return new URL(SITE_BASE).origin;
  } catch (_error) {
    return "https://aheadterra.com";
  }
})();
const FALLBACK_CARD = "https://dummyimage.com/600x900/312e81/ffffff.png&text=AheadTerra+Tarot";

function decodeSharePayload(value) {
  if (typeof value !== "string" || !value) return null;
  try {
    const decompressed = decompressFromEncodedURIComponent(value);
    if (decompressed) {
      const parsedCompressed = JSON.parse(decompressed);
      if (parsedCompressed && typeof parsedCompressed === "object") {
        return parsedCompressed;
      }
    }
    const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
    const padding = (4 - (normalized.length % 4 || 4)) % 4;
    const padded = normalized + "=".repeat(padding);
    const json = Buffer.from(padded, "base64").toString("utf8");
    const parsed = JSON.parse(json);
    return parsed && typeof parsed === "object" ? parsed : null;
  } catch (_error) {
    return null;
  }
}

function parseShareParams(searchParams = {}) {
  const token = typeof searchParams.p === "string" ? searchParams.p : null;
  const payload = decodeSharePayload(token);
  const read = (key) => {
    let payloadValue = null;
    if (payload) {
      if (typeof payload[key] === "string") {
        payloadValue = payload[key];
      } else {
        // map compact keys to verbose
        const compactMap = {
          title: "t",
          description: "d",
          image: "i",
          theme: "m",
          posture: "p",
          card: "c",
          spread: "s",
          stamp: "k",
        };
        const compactKey = compactMap[key];
        if (compactKey && typeof payload[compactKey] === "string") {
          payloadValue = payload[compactKey];
        }
      }
    }
    if (payloadValue !== null) return payloadValue;
    const raw = searchParams[key];
    return typeof raw === "string" ? raw : null;
  };

  return {
    token,
    cacheBuster: typeof searchParams.b === "string" ? searchParams.b : null,
    title: read("title"),
    description: read("description"),
    image: read("image"),
    theme: read("theme"),
    posture: read("posture"),
    card: read("card"),
    spread: read("spread"),
    stamp: read("stamp"),
  };
}

function buildCanonical(parsedParams, rawSearchParams = {}) {
  const query = new URLSearchParams();
  if (parsedParams.token) {
    query.set("p", parsedParams.token);
    if (parsedParams.cacheBuster) {
      query.set("b", parsedParams.cacheBuster);
    }
    const qs = query.toString();
    return qs ? `${SITE_ORIGIN}/tarot/share?${qs}` : `${SITE_ORIGIN}/tarot/share`;
  }

  const allowedKeys = ["title", "description", "image", "theme", "posture", "card", "spread", "stamp"];
  allowedKeys.forEach((key) => {
    const raw = rawSearchParams[key];
    if (typeof raw === "string" && raw) {
      query.set(key, raw);
    }
  });
  if (typeof rawSearchParams.b === "string" && rawSearchParams.b) {
    query.set("b", rawSearchParams.b);
  }
  const queryString = query.toString();
  return queryString ? `${SITE_ORIGIN}/tarot/share?${queryString}` : `${SITE_ORIGIN}/tarot/share`;
}

function normalizeShareImage(rawImage) {
  if (typeof rawImage !== "string" || !rawImage) return null;
  if (rawImage.startsWith(`${SITE_ORIGIN}/tarot/share/image`)) {
    return rawImage;
  }
  try {
    const origin = new URL(rawImage).origin;
    if (origin === SITE_ORIGIN) {
      return rawImage;
    }
  } catch (_error) {
    return null;
  }
  return `${SITE_ORIGIN}/tarot/share/image?src=${encodeURIComponent(rawImage)}`;
}

function buildCacheBusterFromStamp(stamp) {
  if (typeof stamp !== "string" || !stamp) return null;
  const millis = Date.parse(stamp);
  if (!Number.isFinite(millis)) return null;
  return Math.max(0, Math.floor(millis / 1000)).toString(36);
}

function stripControl(value, limit = 240, fallback = "") {
  if (typeof value !== "string") return fallback;
  const cleaned = value.replace(/[\u0000-\u001F\u007F]+/g, "").trim();
  if (!cleaned) return fallback;
  return cleaned.length > limit ? `${cleaned.slice(0, limit - 1)}…` : cleaned;
}

function stripControlExact(value, limit = 120, fallback = "") {
  if (typeof value !== "string") return fallback;
  const cleaned = value.replace(/[\u0000-\u001F\u007F]+/g, "").trim();
  if (!cleaned) return fallback;
  return cleaned.slice(0, limit);
}

function safeUrl(value) {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!/^https?:\/\//i.test(trimmed)) {
    return null;
  }
  return trimmed;
}

function resolveTargetUrl(value) {
  if (typeof value !== "string" || !value.trim()) return `${SITE_ORIGIN}/tarot`;

  try {
    const base = new URL(SITE_ORIGIN);
    const parsed = new URL(value, SITE_ORIGIN);
    const isAllowedHost = parsed.hostname === base.hostname || parsed.hostname.endsWith(`.${base.hostname}`);
    if (!isAllowedHost) return `${SITE_ORIGIN}/tarot`;
    return `${parsed.origin}${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch (_error) {
    return `${SITE_ORIGIN}/tarot`;
  }
}

export function generateMetadata({ searchParams }) {
  const parsed = parseShareParams(searchParams);
  const baseTitle = stripControl(parsed.title, 120, "AheadTerra Tarot Insight");
  const theme = stripControl(parsed.theme, 60, "");
  const composedTitle = theme ? `${baseTitle} · ${theme}` : baseTitle;
  const description = stripControl(
    parsed.description,
    260,
    "Reveal the meaning behind this tarot pull with AheadTerra."
  );
  const rawImage = safeUrl(parsed.image);
  const cardImageProxy = normalizeShareImage(rawImage) || FALLBACK_CARD;
  const canonical = buildCanonical(parsed, searchParams);
  const stamp = stripControlExact(parsed.stamp, 80, "");
  const ogParams = new URLSearchParams();
  const posture = stripControl(parsed.posture, 40, "");
  const spread = stripControlExact(parsed.spread, 40, "quick");
  const cardSlug = stripControlExact(parsed.card, 120, "");
  const keywords = [
    "tarot",
    "tarot reading",
    "digital tarot",
    "aheadterra",
    spread ? `${spread} tarot spread` : null,
    theme ? `${theme} tarot meaning` : null,
    cardSlug ? `${cardSlug} tarot card` : null,
  ].filter(Boolean);
  const ogPayload = {
    t: composedTitle,
    d: description,
    i: cardImageProxy,
    m: theme,
    p: posture,
    c: cardSlug,
    s: spread,
    k: stamp,
  };
  const ogToken = compressToEncodedURIComponent(JSON.stringify(ogPayload));
  if (ogToken) {
    ogParams.set("p", ogToken);
  } else {
    if (composedTitle) ogParams.set("title", composedTitle);
    if (description) ogParams.set("description", description);
    if (theme) ogParams.set("theme", theme);
    if (cardImageProxy) ogParams.set("image", cardImageProxy);
    if (posture) ogParams.set("posture", posture);
    if (spread) ogParams.set("spread", spread);
    if (cardSlug) ogParams.set("card", cardSlug);
    if (stamp) ogParams.set("stamp", stamp);
  }
  const cacheBuster = buildCacheBusterFromStamp(stamp);
  if (cacheBuster) {
    ogParams.set("b", cacheBuster);
  }
  const ogImageUrl = `${SITE_BASE}/tarot/share/og${ogParams.toString() ? `?${ogParams.toString()}` : ""}`;
  const primaryImage = cardImageProxy || FALLBACK_IMAGE;
  const ogImages = [
    {
      url: primaryImage,
      secureUrl: primaryImage,
      width: 600,
      height: 900,
      alt: `${composedTitle} card art`,
    },
  ];

  return {
    metadataBase: new URL(SITE_BASE),
    title: composedTitle,
    description,
    keywords,
    alternates: { canonical },
    openGraph: {
      title: composedTitle,
      description,
      url: canonical,
      type: "article",
      images: ogImages,
    },
    twitter: {
      card: "summary_large_image",
      title: composedTitle,
      description,
      images: [primaryImage],
      creator: "@aheadterra",
    },
    robots: {
      index: true,
      follow: true,
    },
  };
}

export default function TarotSharePage({ searchParams }) {
  const parsed = parseShareParams(searchParams);
  const rawImage = safeUrl(parsed.image);
  const cardImage = normalizeShareImage(rawImage) || FALLBACK_CARD;
  const cardName = stripControl(parsed.title, 160, "AheadTerra Tarot Insight");
  const description = stripControl(parsed.description, 320, "A new tarot message is ready for you.");
  const imageUrl = cardImage || FALLBACK_IMAGE;
  const theme = stripControl(parsed.theme, 80, "");
  const spread = stripControlExact(parsed.spread, 40, "quick");
  const cardSlug = stripControlExact(parsed.card, 120, "");

  const primaryCta = `${SITE_BASE}/tarot?spread=${encodeURIComponent(spread || "quick")}${
    cardSlug ? `&card=${encodeURIComponent(cardSlug)}` : ""
  }`;
  const resolvedTargetUrl = resolveTargetUrl(primaryCta);
  const redirectScript = `window.location.replace(${JSON.stringify(resolvedTargetUrl)});`;

  return (
    <main
      style={{
        minHeight: "100vh",
        padding: "48px 16px",
        background: "radial-gradient(circle at top, #eef2ff 0%, #f8fafc 45%, #ffffff 100%)",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
      }}
    >
      <script dangerouslySetInnerHTML={{ __html: redirectScript }} />
      <article
        style={{
          width: "min(720px, 100%)",
          background: "rgba(255,255,255,0.92)",
          borderRadius: 20,
          boxShadow: "0 24px 68px rgba(79, 70, 229, 0.18)",
          border: "1px solid rgba(129, 140, 248, 0.18)",
          overflow: "hidden",
        }}
      >
        <div style={{ position: "relative", paddingBottom: "56.25%", background: "#e0e7ff" }}>
          <img
            src={imageUrl}
            alt={cardName}
            style={{
              position: "absolute",
              inset: 0,
              width: "100%",
              height: "100%",
              objectFit: "cover",
            }}
          />
        </div>
        <div style={{ padding: "28px 24px 32px" }}>
          {theme && (
            <p
              style={{
                margin: "0 0 10px",
                color: "#4338ca",
                fontSize: "0.85rem",
                letterSpacing: "0.08em",
                textTransform: "uppercase",
                fontWeight: 700,
              }}
            >
              Theme · {theme}
            </p>
          )}
          <h1
            style={{
              margin: "0 0 14px",
              fontSize: "1.9rem",
              color: "#111827",
              lineHeight: 1.25,
            }}
          >
            {cardName}
          </h1>
          <p style={{ margin: "0 0 24px", color: "#1f2937", fontSize: "1rem", lineHeight: 1.6 }}>{description}</p>
          <p style={{ margin: "0 0 18px", color: "#475569", fontSize: "0.95rem", lineHeight: 1.6 }}>
            Redirecting you to the full reading.
            {" "}
            <a href={resolvedTargetUrl} style={{ color: "#4338ca", fontWeight: 700 }}>
              Open it here
            </a>
            .
          </p>
          <Link
            href={resolvedTargetUrl}
            style={{
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              padding: "12px 22px",
              borderRadius: 999,
              background: "linear-gradient(135deg, #4f46e5, #7c3aed)",
              color: "#fff",
              fontWeight: 600,
              textDecoration: "none",
              letterSpacing: "0.02em",
            }}
          >
            View the full reading
          </Link>
        </div>
      </article>
    </main>
  );
}
