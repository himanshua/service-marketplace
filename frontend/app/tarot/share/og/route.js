import { ImageResponse } from "next/server";
import { decompressFromEncodedURIComponent } from "lz-string";

export const runtime = "nodejs";
export const revalidate = 0;
export const dynamic = "force-dynamic";

const WIDTH = 1200;
const HEIGHT = 630;

function sanitize(value, fallback = "", limit = 140) {
  if (typeof value !== "string") return fallback;
  const cleaned = value.replace(/[\u0000-\u001F\u007F]+/g, "").trim();
  if (!cleaned) return fallback;
  return cleaned.length > limit ? cleaned.slice(0, limit) : cleaned;
}

function sanitizeSmall(value, fallback = "", limit = 60) {
  return sanitize(value, fallback, limit);
}

function sanitizeUrl(value) {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!/^https?:\/\//i.test(trimmed)) return null;
  if (trimmed.length > 1200) {
    return trimmed.slice(0, 1200);
  }
  return trimmed;
}

const gradientBackground = "linear-gradient(135deg, #1e1b4b 0%, #312e81 40%, #4c1d95 100%)";
const fallbackCard = "https://dummyimage.com/600x900/312e81/ffffff.png&text=Tarot";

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

const compactKeyMap = {
  title: "t",
  description: "d",
  image: "i",
  theme: "m",
  posture: "p",
  card: "c",
  spread: "s",
  stamp: "k",
};

async function buildCardImage(imageUrl) {
  if (!imageUrl || !/^https?:\/\//i.test(imageUrl)) return fallbackCard;
  try {
    const response = await fetch(imageUrl, {
      cache: "no-store",
      headers: {
        "User-Agent": "AheadTerra-OG/1.0 (+https://aheadterra.com)",
      },
    });
    if (!response.ok) {
      return fallbackCard;
    }
    const contentType = response.headers.get("content-type") || "image/jpeg";
    const buffer = Buffer.from(await response.arrayBuffer());
    return `data:${contentType};base64,${buffer.toString("base64")}`;
  } catch (_error) {
    return fallbackCard;
  }
}

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const token = searchParams.get("p");
    const payload = decodeSharePayload(token);
    const read = (key) => {
      let payloadValue = null;
      if (payload) {
        if (typeof payload[key] === "string") {
          payloadValue = payload[key];
        } else {
          const compact = compactKeyMap[key];
          if (compact && typeof payload[compact] === "string") {
            payloadValue = payload[compact];
          }
        }
      }
      if (payloadValue !== null) return payloadValue;
      const raw = searchParams.get(key);
      return typeof raw === "string" ? raw : null;
    };

    const title = sanitize(read("title"), "AheadTerra Tarot Insight", 110);
    const theme = sanitizeSmall(read("theme"), "", 48);
    const description = sanitize(read("description"), "A tarot insight is waiting for you.", 200);
    const spread = sanitizeSmall(read("spread"), "Quick Draw", 40);
    const card = sanitizeSmall(read("card"), "Mystery Card", 60);
    const posture = sanitizeSmall(read("posture"), "", 30);
    const requestImage = sanitizeUrl(read("image"));
    const stamp = sanitizeSmall(read("stamp"), "", 80);
    const cardImage = await buildCardImage(requestImage);

    const footerTextParts = [spread, card];
    if (posture) {
      footerTextParts.push(posture.charAt(0).toUpperCase() + posture.slice(1));
    }
    if (stamp) {
      const stampDate = new Date(stamp);
      if (!Number.isNaN(stampDate.getTime())) {
        footerTextParts.push(
          stampDate.toLocaleDateString("en-GB", { day: "2-digit", month: "short" })
        );
      }
    }
    const footerText = footerTextParts.filter(Boolean).join(" • ");

    return new ImageResponse(
      (
        <div
          style={{
            width: WIDTH,
            height: HEIGHT,
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            padding: "60px 80px",
            background: gradientBackground,
            color: "#e0e7ff",
            fontFamily: "'Segoe UI', 'Helvetica Neue', Arial, sans-serif",
            position: "relative",
          }}
        >
          <div style={{ maxWidth: 640 }}>
            {theme && (
              <div
                style={{
                  textTransform: "uppercase",
                  letterSpacing: "0.24em",
                  fontSize: 20,
                  fontWeight: 600,
                  color: "#c7d2fe",
                  marginBottom: 16,
                }}
              >
                {theme}
              </div>
            )}
            <div
              style={{
                fontSize: 56,
                lineHeight: 1.05,
                fontWeight: 700,
                color: "#f8fafc",
                marginBottom: 28,
              }}
            >
              {title}
            </div>
            <div
              style={{
                fontSize: 26,
                lineHeight: 1.35,
                color: "#c7d2fe",
                maxWidth: 620,
              }}
            >
              {description}
            </div>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              fontSize: 22,
              color: "#e0e7ff",
              gap: 20,
            }}
          >
            <span style={{ fontWeight: 600 }}>AheadTerra Tarot</span>
            <span style={{ opacity: 0.7 }}>{footerText}</span>
          </div>

          <div
            style={{
              position: "absolute",
              bottom: 44,
              right: 64,
              width: 320,
              height: 460,
              borderRadius: 20,
              overflow: "hidden",
              boxShadow: "0 28px 60px rgba(15, 23, 42, 0.4)",
              border: "1px solid rgba(129, 140, 248, 0.35)",
              background: "rgba(30, 64, 175, 0.3)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <img
              src={cardImage}
              alt="Tarot card"
              style={{ width: "100%", height: "100%", objectFit: "cover" }}
            />
          </div>
        </div>
      ),
      {
        width: WIDTH,
        height: HEIGHT,
      }
    );
  } catch (error) {
    console.error("Tarot OG render failed", error);
    return Response.redirect(fallbackCard, 302);
  }
}
