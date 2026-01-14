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
  // If city is missing but we have a postal code, try a quick lookup
  if (!payload.city && payload.postal) {
    try {
      const cc = (payload.countryCode || "").toLowerCase();
      const zurl = `https://api.zippopotam.us/${cc || "us"}/${encodeURIComponent(payload.postal)}`;
      const zres = await fetch(zurl, { headers: { "User-Agent": "ServiceMarketplace/1.0" }, cache: "no-store" });
      if (zres && zres.ok) {
        const zj = await zres.json();
        const place = zj?.places && zj.places[0] && (zj.places[0]["place name"] || zj.places[0]["place"]) ;
        if (place) payload.city = place;
      }
    } catch (e) {
      // ignore
    }
  }
  if (!payload.city && !payload.country) return NextResponse.json({ ok: true });

  const col = await getVisitorsCollection();
  await col.insertOne(payload);

  return NextResponse.json({ ok: true });
}

export async function GET(request) {
  const col = await getVisitorsCollection();
  // Fetch a larger recent window and reduce to unique entries by
  // city+country+postal/latlon+userAgent so the same city will appear
  // again only when from a different pin/location or device.
  const recent = await col.find({}).sort({ createdAt: -1 }).limit(500).toArray();

  const rawParam = request && request.nextUrl && request.nextUrl.searchParams.get && request.nextUrl.searchParams.get('raw');
  const rawRequested = rawParam === '1' || rawParam === 'true';
  const rawCount = Array.isArray(recent) ? recent.length : 0;
  // Compute counts for today (server local date)
  const now = new Date();
  const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
  const endOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
  let totalToday = 0;
  try {
    totalToday = await col.countDocuments({ createdAt: { $gte: startOfDay, $lte: endOfDay } });
  } catch (e) {
    totalToday = 0;
  }

  const seen = new Set();
  const unique = [];
  for (const visit of recent) {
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

    // Do not include userAgent in the dedupe key so the same postal/city
    // pair won't repeat just because the device/UA changed.
    const key = `${city}-${country}-${locationId}`;
    if (!key || seen.has(key)) continue;

    seen.add(key);
    unique.push(visit);
    if (unique.length === 10) break;
  }

  // If raw requested, return recent list immediately with counts (no dedupe/enrichment)
  if (rawRequested) {
    return NextResponse.json({ visitors: recent, totalRecent: rawCount, uniqueCount: rawCount });
  }

  // Enrich the returned visitor objects with a transient `_locality`
  // derived from zippopotam when possible so the client shows place names
  async function serverFetchLocality(postal, countryCode, cityGuess) {
    if (!postal || !countryCode) return "";
    try {
      const cc = (countryCode || "").toLowerCase();
      const zurl = `https://api.zippopotam.us/${cc}/${encodeURIComponent(postal)}`;
      const zres = await fetch(zurl, { headers: { "User-Agent": "ServiceMarketplace/1.0" }, cache: "no-store" });
      if (!zres || !zres.ok) return "";
      const zj = await zres.json();
      const places = Array.isArray(zj.places) ? zj.places.map((p) => p["place name"] || p.place || "").filter(Boolean) : [];
      if (places.length === 0) return "";
      if (places.length === 1) return places[0];
      const diff = (cityGuess || "").toLowerCase();
      const nonCity = places.filter((p) => p.toLowerCase() !== diff);
      const plausible = nonCity.filter((p) => !/\b[A-Za-z]\b/.test(p));
      const candidates = plausible.length ? plausible : nonCity.length ? nonCity : places;
      return candidates.sort((a, b) => b.length - a.length)[0] || "";
    } catch (e) {
      return "";
    }
  }

  const enriched = await Promise.all(unique.map(async (v) => {
    try {
      const postal = (v.postal || "").toString();
      const cc = (v.countryCode || "").toString();
      if (postal && cc) {
        const loc = await serverFetchLocality(postal, cc, v.city || "");
        if (loc) return { ...v, _locality: loc };
      }
    } catch (e) {
      // ignore
    }
    return v;
  }));

  // Calculate today's unique (deduped) count from recent records within today's date
  let uniqueToday = 0;
  try {
    const seenToday = new Set();
    for (const visit of recent) {
      const created = visit.createdAt ? new Date(visit.createdAt) : null;
      if (!created) continue;
      if (created < startOfDay || created > endOfDay) continue;
      const city = (visit.city || "").toLowerCase();
      const country = (visit.countryCode || "").toLowerCase();
      const postal = (visit.postal || "").toLowerCase();
      const lat = typeof visit.latitude === "number" ? visit.latitude : parseFloat(visit.latitude);
      const lon = typeof visit.longitude === "number" ? visit.longitude : parseFloat(visit.longitude);
      const latlon = Number.isFinite(lat) && Number.isFinite(lon) ? `${lat.toFixed(3)}:${lon.toFixed(3)}` : "";
      const locationId = postal || latlon || "";
      const key = `${city}-${country}-${locationId}`;
      if (!key || seenToday.has(key)) continue;
      seenToday.add(key);
      uniqueToday += 1;
    }
  } catch (e) {
    uniqueToday = 0;
  }

  // Build grouped counts for today by city/postal/region/country
  let todayGroups = [];
  try {
    const pipeline = [
      { $match: { createdAt: { $gte: startOfDay, $lte: endOfDay } } },
      { $group: {
        _id: {
          city: { $ifNull: ["$city", ""] },
          postal: { $ifNull: ["$postal", ""] },
          region: { $ifNull: ["$region", ""] },
          country: { $ifNull: ["$country", ""] },
          countryCode: { $ifNull: ["$countryCode", ""] }
        },
        count: { $sum: 1 },
        sample: { $first: "$createdAt" }
      } },
      { $sort: { count: -1, sample: -1 } },
      { $limit: 50 }
    ];
    const agg = await col.aggregate(pipeline).toArray();
    todayGroups = agg.map((g) => ({
      city: g._id.city || "",
      postal: g._id.postal || "",
      region: g._id.region || "",
      country: g._id.country || "",
      countryCode: g._id.countryCode || "",
      count: g.count || 0
    }));
  } catch (e) {
    todayGroups = [];
  }

  return NextResponse.json({ visitors: enriched, totalRecent: rawCount, uniqueCount: unique.length, totalToday, uniqueToday, todayGroups });
}
