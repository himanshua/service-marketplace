// filepath: c:\Users\Dell\Documents\ServiceMarketplace\frontend\app\api\visitors\route.js
import { NextResponse } from "next/server";
import { getVisitorsCollection } from "@/lib/mongo";

// Minimal, robust visitors API: POST inserts a visitor record; GET returns recent
// visitors plus accurate totals. This implementation avoids external network
// enrichment to keep the endpoint reliable during local development.

export async function POST(request) {
  try {
    const body = await request.json().catch(() => ({}));
    const col = await getVisitorsCollection();

    // Prefer fields provided by the client, but fall back to request headers
    const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
    const ipHeader = forwarded || request.headers.get("x-real-ip") || null;
    const uaHeader = request.headers.get("user-agent") || null;

    const payload = {
      ip: body.ip || ipHeader || null,
      city: body.city || null,
      country: body.country || null,
      countryCode: body.countryCode || null,
      postal: body.postal || null,
      latitude: body.latitude || null,
      longitude: body.longitude || null,
      // Client sends `ua` and `uaData` fields from the browser logger
      userAgent: body.ua || body.userAgent || uaHeader || null,
      deviceId: body.deviceId || null,
      uaData: body.uaData || null,
      platform: body.platform || null,
      languages: body.languages || null,
      timezone: body.timezone || null,
      screenSize: body.screenSize || null,
      hwConcurrency: body.hwConcurrency || null,
      deviceMemory: body.deviceMemory || null,
      touchPoints: body.touchPoints || null,
      createdAt: body.createdAt ? new Date(body.createdAt) : new Date(),
      meta: body.meta || null,
    };

    // If we have an IP but no resolved city/country, try a lightweight GeoIP lookup
    async function tryEnrichFromIP(ip) {
      if (!ip) return {};
      try {
        const res = await fetch(`https://ipapi.co/${encodeURIComponent(ip)}/json/`, { headers: { "User-Agent": "ServiceMarketplace/1.0" }, cache: "no-store" });
        if (!res || !res.ok) return {};
        const j = await res.json();
        return {
          city: j.city || null,
          country: j.country_name || j.country_name || j.country || null,
          countryCode: j.country || j.country_code || null,
          postal: j.postal || j.postal_code || null,
          latitude: (j.latitude || j.lat) ? Number(j.latitude || j.lat) : null,
          longitude: (j.longitude || j.lon) ? Number(j.longitude || j.lon) : null,
        };
      } catch (e) {
        return {};
      }
    }

    if (payload.ip && !payload.city && !payload.country) {
      const geo = await tryEnrichFromIP(payload.ip).catch(() => ({}));
      if (geo.city) payload.city = geo.city;
      if (geo.country) payload.country = geo.country;
      if (geo.countryCode) payload.countryCode = geo.countryCode;
      if (geo.postal) payload.postal = geo.postal;
      if (geo.latitude) payload.latitude = geo.latitude;
      if (geo.longitude) payload.longitude = geo.longitude;
    }

    await col.insertOne(payload);
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("visitors POST error:", err && err.stack ? err.stack : err);
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}

export async function GET(request) {
  try {
    const col = await getVisitorsCollection();

    // recent listing (most recent 500)
    const recent = await col.find({}).sort({ createdAt: -1 }).limit(500).toArray();

    // accurate total count
    let totalCount = 0;
    try {
      totalCount = await col.countDocuments({});
    } catch (e) {
      totalCount = Array.isArray(recent) ? recent.length : 0;
    }

    // compute today's totals
    const now = new Date();
    const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
    const endOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
    let totalToday = 0;
    try {
      totalToday = await col.countDocuments({ createdAt: { $gte: startOfDay, $lte: endOfDay } });
    } catch (e) {
      totalToday = 0;
    }

    // dedupe recent into unique list (by city/country/postal or lat/lon)
    const seen = new Set();
    const unique = [];
    for (const visit of recent) {
      const city = (visit.city || "")?.toString().toLowerCase();
      const country = (visit.countryCode || "")?.toString().toLowerCase();
      const postal = (visit.postal || "")?.toString().toLowerCase();
      const lat = visit.latitude != null ? Number(visit.latitude) : NaN;
      const lon = visit.longitude != null ? Number(visit.longitude) : NaN;
      const latlon = Number.isFinite(lat) && Number.isFinite(lon) ? `${lat.toFixed(3)}:${lon.toFixed(3)}` : "";
      const locationId = postal || latlon || "";

      if (!city && !country && !locationId) continue;

      const key = `${city}-${country}-${locationId}`;
      if (seen.has(key)) continue;
      seen.add(key);
      unique.push(visit);
      if (unique.length >= 10) break;
    }

    // today's unique (from recent window)
    let uniqueToday = 0;
    try {
      const seenToday = new Set();
      for (const visit of recent) {
        const created = visit.createdAt ? new Date(visit.createdAt) : null;
        if (!created) continue;
        if (created < startOfDay || created > endOfDay) continue;
        const city = (visit.city || "")?.toString().toLowerCase();
        const country = (visit.countryCode || "")?.toString().toLowerCase();
        const postal = (visit.postal || "")?.toString().toLowerCase();
        const lat = visit.latitude != null ? Number(visit.latitude) : NaN;
        const lon = visit.longitude != null ? Number(visit.longitude) : NaN;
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

    // Aggregations: counts by location (postal/city/country) and by device/brand
    let countsByLocation = [];
    let countsByDevice = [];
    try {
      // Normalize postal/city/country (trim + lowercase) to collapse variants.
      countsByLocation = await col
        .aggregate([
          {
            $match: {
              $or: [
                { postal: { $exists: true, $ne: null, $ne: "" } },
                { city: { $exists: true, $ne: null, $ne: "" } }
              ]
            }
          },
          {
            $project: {
              // If postal contains a comma (e.g. '226010, Lucknow'), take the first part
              postalRaw: { $arrayElemAt: [{ $split: [{ $ifNull: ["$postal", ""] }, ","] }, 0] },
              cityRaw: { $ifNull: ["$city", ""] },
              countryRaw: { $ifNull: ["$country", ""] },
              latitude: 1,
              longitude: 1
            }
          },
          {
            $project: {
              postalNorm: {
                $toLower: {
                  $trim: {
                    input: { $ifNull: ["$postalRaw", ""] }
                  }
                }
              },
              cityNorm: { $toLower: { $trim: { input: { $ifNull: ["$cityRaw", ""] } } } },
              countryNorm: { $toLower: { $trim: { input: { $ifNull: ["$countryRaw", ""] } } } },
              latitude: 1,
              longitude: 1
            }
          },
          {
            $project: {
              postalNorm: { $regexReplace: { input: "$postalNorm", regex: "[^a-z0-9]", replacement: "" } },
              cityNorm: { $regexReplace: { input: "$cityNorm", regex: "[^a-z0-9 ]", replacement: " " } },
              countryNorm: { $regexReplace: { input: "$countryNorm", regex: "[^a-z0-9 ]", replacement: " " } },
              latitude: 1,
              longitude: 1
            }
          },
          {
            $addFields: {
              latRounded: { $cond: [{ $ifNull: ["$latitude", false] }, { $round: ["$latitude", 2] }, null] },
              lonRounded: { $cond: [{ $ifNull: ["$longitude", false] }, { $round: ["$longitude", 2] }, null] }
            }
          },
          {
            $addFields: {
              key: {
                $cond: [
                  { $ne: ["$postalNorm", ""] },
                  "$postalNorm",
                  {
                    $cond: [
                      { $and: [{ $ne: ["$latRounded", null] }, { $ne: ["$lonRounded", null] }] },
                      { $concat: [{ $toString: "$latRounded" }, ":", { $toString: "$lonRounded" }] },
                      { $concat: ["$cityNorm", "::", "$countryNorm"] }
                    ]
                  }
                ]
              }
            }
          },
          { $group: { _id: "$key", count: { $sum: 1 }, postal: { $first: "$postalNorm" }, city: { $first: "$cityNorm" }, country: { $first: "$countryNorm" } } },
          { $sort: { count: -1 } },
          { $limit: 200 }
        ])
        .toArray();

      // Normalize device key: prefer uaData.model or brands[0].brand, else platform, else UA snippet.
      countsByDevice = await col
        .aggregate([
          {
            $project: {
              modelNorm: { $trim: { input: { $toLower: { $ifNull: ["$uaData.model", ""] } } } },
              brand0: { $trim: { input: { $toLower: { $ifNull: ["$uaData.brands.0.brand", ""] } } } },
              platformNorm: { $trim: { input: { $toLower: { $ifNull: ["$platform", ""] } } } },
              uaShort: { $trim: { input: { $toLower: { $substrCP: [{ $ifNull: ["$userAgent", ""] }, 0, 64] } } } }
            }
          },
          {
            $addFields: {
              deviceKey: {
                $cond: [{ $ne: ["$modelNorm", ""] }, "$modelNorm", { $cond: [{ $ne: ["$brand0", ""] }, "$brand0", { $cond: [{ $ne: ["$platformNorm", ""] }, "$platformNorm", "$uaShort"] } ] } ]
              }
            }
          },
          { $group: { _id: "$deviceKey", count: { $sum: 1 } } },
          { $sort: { count: -1 } },
          { $limit: 200 }
        ])
        .toArray();
    } catch (e) {
      console.error("visitors aggregation error:", e && e.stack ? e.stack : e);
      countsByLocation = [];
      countsByDevice = [];
    }

    return NextResponse.json({ visitors: unique, totalRecent: totalCount, uniqueCount: unique.length, totalToday, uniqueToday, countsByLocation, countsByDevice });
  } catch (err) {
    console.error("visitors GET error:", err && err.stack ? err.stack : err);
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
