// filepath: c:\Users\Dell\Documents\ServiceMarketplace\frontend\app\api\visitors\route.js
import { NextResponse } from "next/server";
import { getVisitorsCollection } from "@/lib/mongo";

const geoUrl = (ip) => (ip ? `https://ipapi.co/${ip}/json/` : "https://ipapi.co/json/");

export async function POST(request) {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const ip = forwarded || request.ip || "";

  const res = await fetch(geoUrl(ip), {
    headers: { "User-Agent": "ServiceMarketplace/1.0" },
    cache: "no-store",
  });
  if (!res.ok) return NextResponse.json({ error: "geo failed" }, { status: 500 });

  const data = await res.json();
  const createdAt = new Date();

  const payload = {
    city: data.city || "",
    region: data.region || data.region_code || "",
    country: data.country_name || "",
    countryCode: data.country || "",
    latitude: data.latitude || null,
    longitude: data.longitude || null,
    timezone: data.timezone || "",
    postal: data.postal || "",
    ip,
    userAgent: request.headers.get("user-agent") || "",
    referrer: request.headers.get("referer") || "",
    path: request.nextUrl.pathname,
    createdAt,
    createdAtIST: createdAt.toLocaleString("en-IN", { timeZone: "Asia/Kolkata" }),
  };
  if (!payload.city && !payload.country) return NextResponse.json({ ok: true });

  const col = await getVisitorsCollection();
  await col.insertOne(payload);

  return NextResponse.json({ ok: true });
}

  const col = await getVisitorsCollection();
  // Fetch a larger recent window and reduce to unique entries by
  // city+countryCode+userAgent so the same city will appear again
  // only when the visit came from a different device (userAgent).
  const recent = await col.find({}).sort({ createdAt: -1 }).limit(500).toArray();

  const seen = new Set();
  const unique = [];
    const city = (visit.city || "").toLowerCase();
    const country = (visit.countryCode || "").toLowerCase();
    const postal = (visit.postal || "").toLowerCase();
    const lat = typeof visit.latitude === "number" ? visit.latitude : parseFloat(visit.latitude);
    const lon = typeof visit.longitude === "number" ? visit.longitude : parseFloat(visit.longitude);
    // Use postal (pin) when available; otherwise fall back to rounded lat/lon
    const latlon = Number.isFinite(lat) && Number.isFinite(lon) ? `${lat.toFixed(3)}:${lon.toFixed(3)}` : "";
    const locationId = postal || latlon || "";
    const ua = (visit.userAgent || "").slice(0, 120).replace(/\s+/g, " ");
    if (!city && !country && !locationId) continue;
    const key = `${city}-${country}-${locationId}-${ua}`;
    const key = `${city}-${country}-${ua}`;
    if (!key || seen.has(key)) continue;
    seen.add(key);
    unique.push(visit);
    if (unique.length === 10) break;
  }

  return NextResponse.json({ visitors: unique });
  return NextResponse.json({ visitors: recent });
 
}
