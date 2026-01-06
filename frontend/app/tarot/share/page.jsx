import Link from "next/link";

const SITE_BASE = process.env.NEXT_PUBLIC_SITE_URL || "https://aheadterra.com";
const FALLBACK_IMAGE = "https://dummyimage.com/1200x630/312e81/ffffff.png&text=AheadTerra+Tarot+Reading";
const SITE_ORIGIN = (() => {
  try {
    return new URL(SITE_BASE).origin;
  } catch (_error) {
    return "https://aheadterra.com";
  }
})();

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

function buildCanonical(searchParams) {
  const allowedKeys = ["title", "description", "image", "theme", "posture", "card", "spread", "stamp"];
  const query = new URLSearchParams();
  allowedKeys.forEach((key) => {
    const raw = searchParams?.[key];
    if (!raw) return;
    if (key === "image") {
      const url = safeUrl(raw);
      if (url) {
        query.set(key, url);
      }
      return;
    }
    query.set(key, stripControl(raw, 240, ""));
  });
  const queryString = query.toString();
  return queryString ? `${SITE_BASE}/tarot/share?${queryString}` : `${SITE_BASE}/tarot/share`;
}

export function generateMetadata({ searchParams }) {
  const baseTitle = stripControl(searchParams?.title, 120, "AheadTerra Tarot Insight");
  const theme = stripControl(searchParams?.theme, 60, "");
  const composedTitle = theme ? `${baseTitle} · ${theme}` : baseTitle;
  const description = stripControl(
    searchParams?.description,
    260,
    "Reveal the meaning behind this tarot pull with AheadTerra."
  );
  const rawImage = safeUrl(searchParams?.image);
  const cardImageProxy = (() => {
    if (!rawImage) return null;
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
  })();
  const canonical = buildCanonical(searchParams);
  const stamp = stripControlExact(searchParams?.stamp, 80, "");
  const ogParams = new URLSearchParams();
  ogParams.set("title", composedTitle);
  if (description) ogParams.set("description", description);
  if (theme) ogParams.set("theme", theme);
  if (cardImageProxy) ogParams.set("image", cardImageProxy);
  const posture = stripControl(searchParams?.posture, 40, "");
  const spread = stripControlExact(searchParams?.spread, 40, "quick");
  const cardSlug = stripControlExact(searchParams?.card, 120, "");
  if (posture) ogParams.set("posture", posture);
  if (spread) ogParams.set("spread", spread);
  if (cardSlug) ogParams.set("card", cardSlug);
  if (stamp) ogParams.set("stamp", stamp);
  const ogImageUrl = `${SITE_BASE}/tarot/share/og${ogParams.toString() ? `?${ogParams.toString()}` : ""}`;
  const shareImageUrl = cardImageProxy || ogImageUrl || FALLBACK_IMAGE;
  const ogImages = [{ url: ogImageUrl, width: 1200, height: 630, alt: composedTitle }];
  if (cardImageProxy) {
    ogImages.push({ url: cardImageProxy, width: 600, height: 900, alt: `${composedTitle} card art` });
  }

  return {
    title: composedTitle,
    description,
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
      images: [shareImageUrl],
    },
  };
}

export default function TarotSharePage({ searchParams }) {
  const rawImage = safeUrl(searchParams?.image);
  const cardImage = (() => {
    if (!rawImage) return null;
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
  })();
  const cardName = stripControl(searchParams?.title, 160, "AheadTerra Tarot Insight");
  const description = stripControl(searchParams?.description, 320, "A new tarot message is ready for you.");
  const imageUrl = cardImage || FALLBACK_IMAGE;
  const theme = stripControl(searchParams?.theme, 80, "");
  const spread = stripControlExact(searchParams?.spread, 40, "quick");
  const cardSlug = stripControlExact(searchParams?.card, 120, "");

  const primaryCta = `${SITE_BASE}/tarot?spread=${encodeURIComponent(spread || "quick")}${
    cardSlug ? `&card=${encodeURIComponent(cardSlug)}` : ""
  }`;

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
          <Link
            href={primaryCta}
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
