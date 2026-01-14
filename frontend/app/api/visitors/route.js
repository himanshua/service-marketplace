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
  // Return the most recent 10 visits (no deduplication) so the widget
  // reflects actual latest activity rather than a reduced set by city.
  const recent = await col.find({}).sort({ createdAt: -1 }).limit(10).toArray();

  return NextResponse.json({ visitors: recent });
  return NextResponse.json({ visitors: unique });
}
