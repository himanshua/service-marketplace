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

    // support a raw/history mode (for dev or when NEXT_PUBLIC_SHOW_RAW=1)
    const url = new URL(request.url);
    const searchParams = url.searchParams;
    const rawRequested = searchParams.get("raw") === "1" || searchParams.get("raw") === "true";
    const requestedLimit = Math.min(Math.max(parseInt(searchParams.get("limit") || "500", 10) || 500, 1), 5000);
    const allowRaw = process.env.NODE_ENV !== 'production' || process.env.NEXT_PUBLIC_SHOW_RAW === '1';

    // recent listing (most recent N, default 500)
    let rawRecent = null;
    if (rawRequested && allowRaw) {
      try {
        rawRecent = await col.find({}).sort({ createdAt: -1 }).limit(requestedLimit).toArray();
      } catch (e) {
        rawRecent = null;
      }
    }
    const recent = await col.find({}).sort({ createdAt: -1 }).limit(500).toArray();

    // accurate total count
    let totalCount = 0;
    try {
      totalCount = await col.countDocuments({});
    } catch (e) {
      totalCount = Array.isArray(recent) ? recent.length : 0;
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

    // last 24 hours totals (more intuitive than "today")
    const startLast24h = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    let totalLast24h = 0;
    try {
      totalLast24h = await col.countDocuments({ createdAt: { $gte: startLast24h, $lte: now } });
    } catch (e) {
      totalLast24h = 0;
    }

    // unique devices in last 24h (based on client-side stable deviceId)
    let uniqueDevicesLast24h = 0;
    try {
      const ids = await col.distinct("deviceId", { createdAt: { $gte: startLast24h, $lte: now }, deviceId: { $ne: null } });
      uniqueDevicesLast24h = Array.isArray(ids) ? ids.filter(Boolean).length : 0;
    } catch (e) {
      uniqueDevicesLast24h = 0;
    }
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
      // Compute location counts by iterating the entire collection in JS. This
      // avoids server-side aggregation operators that may be unavailable on
      // older MongoDB versions and ensures counts reflect the full DB.
      const locMap = new Map();
      // include fields needed for device/brand extraction and region
      const cur = col.find({}, { projection: { postal: 1, city: 1, country: 1, region: 1, latitude: 1, longitude: 1, uaData: 1, deviceModel: 1, deviceBrand: 1, userAgent: 1, platform: 1 } });
      const normalizeLabel = (val) => {
        if (!val && val !== 0) return "";
        try {
          let s = String(val || "").trim();
          if (!s) return "";
          s = s.replace(/\s+/g, " ");
          return s;
        } catch (e) {
          return "";
        }
      };

      const tryExtractFromUA = (ua) => {
        try {
          if (!ua) return "";
          const m = String(ua).match(/\(([^)]+)\)/);
          if (!m || !m[1]) return "";
          const parts = m[1].split(';').map(s => s.trim()).filter(Boolean);
          // prefer parts that contain digits or known model words
          for (const p of parts) {
            const low = p.toLowerCase();
            if (/android|linux|windows|cpu|intel|arm|mozilla|applewebkit/.test(low)) continue;
            if (/\b(moto|pixel|sm-|oneplus|redmi|mi |iphone|ipad|galaxy|note|nexus|huawei|oppo|vivo|lenovo)\b/i.test(p) || /\d/.test(p)) return p.split(/\s+build\//i)[0].trim();
          }
          // fallback to longest non-generic segment
          const candidate = parts.filter(p => !/android|linux|windows|cpu|intel|arm|mozilla|applewebkit/i.test(p)).sort((a,b)=>b.length-a.length)[0];
          return candidate ? candidate.split(/\s+build\//i)[0].trim() : "";
        } catch (e) { return ""; }
      };

      await cur.forEach((v) => {
        let postal = v.postal != null ? String(v.postal) : "";
        if (postal.includes(",")) postal = postal.split(",")[0];
        postal = postal.trim().toLowerCase().replace(/[^a-z0-9]/g, "");

        const hasLatLon = v.latitude != null && v.longitude != null;
        const latLonKey = hasLatLon ? `${Number(v.latitude).toFixed(2)}:${Number(v.longitude).toFixed(2)}` : null;

        const city = v.city != null ? String(v.city).trim().toLowerCase().replace(/[^a-z0-9 ]/g, " ") : "";
        const country = v.country != null ? String(v.country).trim().toLowerCase().replace(/[^a-z0-9 ]/g, " ") : "";

        let key = "";
        if (postal) key = postal;
        else if (latLonKey) key = latLonKey;
        else key = `${city}::${country}`;

        const e = locMap.get(key) || { key, postal: postal || null, city: v.city || null, country: v.country || null, count: 0, brands: {} };
        e.count += 1;

        // simple label extraction: prefer uaData.model, then first brand, then deviceModel/deviceBrand, then platform, then short UA
        let label = "";
        try {
          if (v.uaData && v.uaData.model) label = normalizeLabel(v.uaData.model);
          else if (v.uaData && Array.isArray(v.uaData.brands) && v.uaData.brands.length && (v.uaData.brands[0].brand || v.uaData.brands[0])) label = normalizeLabel(v.uaData.brands[0].brand || v.uaData.brands[0]);
          else if (v.parsed && v.parsed.device && (v.parsed.device.model || v.parsed.device.vendor)) {
            label = normalizeLabel(`${v.parsed.device.vendor || ''} ${v.parsed.device.model || ''}`.trim());
          } else if (v.deviceModel) label = normalizeLabel(v.deviceModel);
          else if (v.deviceBrand) label = normalizeLabel(v.deviceBrand);
          else if (v.deviceLabel) label = normalizeLabel(v.deviceLabel);
          else if (v.platform) label = normalizeLabel(v.platform);
          else {
            const fromUa = tryExtractFromUA(v.userAgent || v.userAgentString || "");
            if (fromUa) label = normalizeLabel(fromUa);
            else if (v.userAgent) label = normalizeLabel(String(v.userAgent).substring(0, 64));
          }
        } catch (e) {
          label = "";
        }
        if (label) {
          e.brands[label] = (e.brands[label] || 0) + 1;
        }
        locMap.set(key, e);
      });
      countsByLocation = Array.from(locMap.values()).sort((a, b) => b.count - a.count).slice(0, 200);

      // convert brand objects into sorted arrays for each location
      countsByLocation = countsByLocation.map((c) => {
        const brandsObj = c.brands || {};
        const brandsArr = Object.entries(brandsObj).map(([label, cnt]) => ({ label, count: cnt })).sort((a, b) => b.count - a.count);
        return { ...c, brands: brandsArr };
      });

      // Device counts can be collected from the recent window (optional)
      const devMap = new Map();
      for (const v of recent) {
        const uaData = v.uaData || {};
        let model = uaData.model || "";
        if (!model && Array.isArray(uaData.brands) && uaData.brands.length) model = uaData.brands[0].brand || "";
        model = model ? String(model).trim().toLowerCase().replace(/[^a-z0-9 ]/g, " ") : "";
        let platform = v.platform ? String(v.platform).trim().toLowerCase().replace(/[^a-z0-9 ]/g, " ") : "";
        let uaShort = v.userAgent ? String(v.userAgent).substring(0, 64).toLowerCase() : "";
        const dkey = model || platform || uaShort || "unknown";
        const de = devMap.get(dkey) || { key: dkey, count: 0 };
        de.count += 1;
        devMap.set(dkey, de);
      }
      countsByDevice = Array.from(devMap.values()).sort((a, b) => b.count - a.count).slice(0, 200);

      // Attach per-location counts to the unique visitor entries so the widget
      // can show "postal, city, country - COUNT" next to each entry.
      for (const u of unique) {
        try {
          let postal = u.postal != null ? String(u.postal) : "";
          if (postal.includes(",")) postal = postal.split(",")[0];
          postal = postal.trim().toLowerCase().replace(/[^a-z0-9]/g, "");
          const hasLatLon = u.latitude != null && u.longitude != null;
          const latLonKey = hasLatLon ? `${Number(u.latitude).toFixed(2)}:${Number(u.longitude).toFixed(2)}` : null;
          const city = u.city != null ? String(u.city).trim().toLowerCase().replace(/[^a-z0-9 ]/g, " ") : "";
          const country = u.country != null ? String(u.country).trim().toLowerCase().replace(/[^a-z0-9 ]/g, " ") : "";
          let key = "";
          if (postal) key = postal;
          else if (latLonKey) key = latLonKey;
          else key = `${city}::${country}`;
          const entry = locMap.get(key);
          u.locationCount = entry ? entry.count : 1;
        } catch (e) {
          u.locationCount = 1;
        }
      }
    } catch (e) {
      console.error("visitors aggregation JS error:", e && e.stack ? e.stack : e);
      countsByLocation = [];
      countsByDevice = [];
    }
    // If raw was requested and allowed, return the raw recent list in `visitors`.
    if (rawRecent) {
      return NextResponse.json({
        visitors: rawRecent,
        totalRecent: totalCount,
        raw: true,
        uniqueCount: unique.length,
        totalToday,
        uniqueToday,
        totalLast24h,
        uniqueDevicesLast24h,
        countsByLocation,
        countsByDevice,
      });
    }
      return NextResponse.json({
        visitors: unique,
        totalRecent: totalCount,
        uniqueCount: unique.length,
        totalToday,
        uniqueToday,
        totalLast24h,
        uniqueDevicesLast24h,
        countsByLocation,
        countsByDevice,
      });
    return NextResponse.json({ visitors: unique, totalRecent: totalCount, uniqueCount: unique.length, totalToday, uniqueToday, countsByLocation, countsByDevice });
  } catch (err) {
    console.error("visitors GET error:", err && err.stack ? err.stack : err);
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}

