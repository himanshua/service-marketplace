import { ImageResponse } from "next/server";

export const runtime = "nodejs";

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

const gradientBackground = "linear-gradient(135deg, #1e1b4b 0%, #312e81 40%, #4c1d95 100%)";
const fallbackCard = "data:image/svg+xml;base64,PHN2ZyB3aWR0aD0nMzAwJyBoZWlnaHQ9JzQwMCcgeG1sbnM9J2h0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnJz48cmVjdCBmaWxsPScjZTNlOGZmJyB3aWR0aD0nMzAwJyBoZWlnaHQ9JzQwMCcgcng9JzIwJy8+PHRleHQgeD0nNTAnIHk9JzIwMCcgc3R5bGU9J2ZpbGw6I2EwYTZkOTsgZm9udC1zaXplOjQ4cHg7IGZvbnQtd2VpZ2h0OjcwMDsnPkEgVGFyb3QgdmlzaW9uPC90ZXh0Pjwvc3ZnPiI7");

async function buildCardImage(imageUrl) {
  if (!imageUrl || !/^https?:\/\//i.test(imageUrl)) return fallbackCard;
  try {
    const response = await fetch(imageUrl, { cache: "no-store" });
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
  const { searchParams } = new URL(request.url);
  const title = sanitize(searchParams.get("title"), "AheadTerra Tarot Insight", 110);
  const theme = sanitizeSmall(searchParams.get("theme"), "", 48);
  const description = sanitize(searchParams.get("description"), "A tarot insight is waiting for you.", 200);
  const spread = sanitizeSmall(searchParams.get("spread"), "Quick Draw", 40);
  const card = sanitizeSmall(searchParams.get("card"), "Mystery Card", 60);
  const posture = sanitizeSmall(searchParams.get("posture"), "", 30);
  const requestImage = sanitize(searchParams.get("image"), "", 400);
  const cardImage = await buildCardImage(requestImage);

  const footerTextParts = [spread, card];
  if (posture) {
    footerTextParts.push(posture.charAt(0).toUpperCase() + posture.slice(1));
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
}
