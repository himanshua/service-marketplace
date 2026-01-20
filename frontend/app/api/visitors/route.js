// filepath: c:\Users\Dell\Documents\ServiceMarketplace\frontend\app\api\visitors\route.js
import { NextResponse } from "next/server";
import { getVisitorsCollection } from "@/lib/mongo";
import UAParser from 'ua-parser-js';

const geoUrl = (ip) => (ip ? `https://ipapi.co/${ip}/json/` : "https://ipapi.co/json/");

export async function POST(request) {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const ip = forwarded || request.ip || "";
export async function GET(request) {
  try {
    const col = await getVisitorsCollection();

    // Fetch a larger recent window (most recent 500) for UI listing and dedupe.
    const recent = await col.find({}).sort({ createdAt: -1 }).limit(500).toArray();

    const rawParam = request && request.nextUrl && request.nextUrl.searchParams.get && request.nextUrl.searchParams.get('raw');
    const rawRequested = rawParam === '1' || rawParam === 'true';
    const rawCount = Array.isArray(recent) ? recent.length : 0;

    // Compute the true total number of visitor records in the collection.
    let totalCount = rawCount;
    try {
      totalCount = await col.countDocuments({});
    } catch (e) {
      totalCount = rawCount;
    }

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

    // Build unique (deduped) list from recent records
    const seen = new Set();
    const unique = [];
    for (const visit of recent) {
      const city = (visit.city || "").toLowerCase();
      const country = (visit.countryCode || "").toLowerCase();
      const postal = (visit.postal || "").toLowerCase();
      const lat = typeof visit.latitude === "number" ? visit.latitude : parseFloat(visit.latitude);
      const lon = typeof visit.longitude === "number" ? visit.longitude : parseFloat(visit.longitude);
      const latlon = Number.isFinite(lat) && Number.isFinite(lon) ? `${lat.toFixed(3)}:${lon.toFixed(3)}` : "";
      const locationId = postal || latlon || "";

      if (!city && !country && !locationId) continue;

      const key = `${city}-${country}-${locationId}`;
      if (!key || seen.has(key)) continue;

      seen.add(key);
      unique.push(visit);
      if (unique.length === 10) break;
    }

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

    return NextResponse.json({ visitors: enriched, totalRecent: totalCount, uniqueCount: unique.length, totalToday, uniqueToday });
  } catch (err) {
    console.error('visitors API GET error:', err && err.stack ? err.stack : err);
    return NextResponse.json({ error: String(err && err.message ? err.message : err) }, { status: 500 });
  }
}
        }
        if (!deviceBrand && deviceLabel) deviceBrand = pickFromString(deviceLabel, parsed, payload.userAgent) || null;
        if (!deviceBrand && payload.userAgent) deviceBrand = pickFromString(payload.userAgent, parsed, payload.userAgent) || null;
      
      // Derive deviceModel and deviceCategory and attach to payload
      try {
        // deviceModel: prefer client hint, then parsed.device.model, then deviceLabel
        let deviceModel = null;
        if (body.uaData && body.uaData.model) deviceModel = String(body.uaData.model);
        else if (parsed.device && parsed.device.model) deviceModel = String(parsed.device.model);
        else if (deviceLabel) deviceModel = deviceLabel;

        // deviceCategory: prefer parsed.device.type, else infer from UA/os
        let deviceCategory = null; // 'mobile'|'tablet'|'pc'|'unknown'
        if (parsed.device && parsed.device.type) {
          const t = (parsed.device.type || '').toLowerCase();
          if (t === 'mobile' || t === 'tablet') deviceCategory = 'mobile';
          else deviceCategory = t || 'unknown';
        } else {
          const uaLow = (payload.userAgent || '').toLowerCase();
          if (/windows nt|macintosh|mac os|linux/.test(uaLow)) deviceCategory = 'pc';
          else if (/iphone|ipad|android|mobile/.test(uaLow)) deviceCategory = 'mobile';
          else deviceCategory = 'unknown';
        }

        // If brand not detected but OS indicates Apple, preserve Apple as brand
        if (!deviceBrand && parsed && parsed.os && /iphone|ipad|ios|mac os|macintosh/i.test(parsed.os.name || '')) {
          deviceBrand = 'Apple';
          if (!deviceModel && parsed.device && parsed.device.model) deviceModel = parsed.device.model;
          if (!deviceModel && parsed.os && parsed.os.name) deviceModel = parsed.os.name;
        }

        // Special-case: if vendor is LG and UA/OS looks like desktop, mark as PC
        if (deviceBrand && /lg/i.test(deviceBrand)) {
          const uaLow = (payload.userAgent || '').toLowerCase();
          if (/windows nt|macintosh|mac os|linux/.test(uaLow)) deviceCategory = 'pc';
        }

        payload.deviceBrand = deviceBrand || null;
        payload.deviceModel = deviceModel || null;
        payload.deviceCategory = deviceCategory || null;
      } catch (e) {
        payload.deviceBrand = deviceBrand || null;
        payload.deviceModel = null;
        payload.deviceCategory = null;
      }
    } catch (e) {
      payload.deviceBrand = null;
    }
  } catch (e) {
    // ignore
  }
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

  // Fetch a larger recent window (most recent 500) for UI listing and dedupe.
  const recent = await col.find({}).sort({ createdAt: -1 }).limit(500).toArray();

  const rawParam = request && request.nextUrl && request.nextUrl.searchParams.get && request.nextUrl.searchParams.get('raw');
  const rawRequested = rawParam === '1' || rawParam === 'true';
  const rawCount = Array.isArray(recent) ? recent.length : 0;

  // Compute the true total number of visitor records in the collection.
  let totalCount = rawCount;
  try {
    totalCount = await col.countDocuments({});
  } catch (e) {
    totalCount = rawCount;
  }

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

  // Build unique (deduped) list from recent records
  const seen = new Set();
  const unique = [];
  for (const visit of recent) {
    const city = (visit.city || "").toLowerCase();
    const country = (visit.countryCode || "").toLowerCase();
    const postal = (visit.postal || "").toLowerCase();
    const lat = typeof visit.latitude === "number" ? visit.latitude : parseFloat(visit.latitude);
    const lon = typeof visit.longitude === "number" ? visit.longitude : parseFloat(visit.longitude);
    const latlon = Number.isFinite(lat) && Number.isFinite(lon) ? `${lat.toFixed(3)}:${lon.toFixed(3)}` : "";
    const locationId = postal || latlon || "";

    if (!city && !country && !locationId) continue;

    const key = `${city}-${country}-${locationId}`;
    if (!key || seen.has(key)) continue;

    seen.add(key);
    unique.push(visit);
    if (unique.length === 10) break;
  }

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
  return NextResponse.json({ visitors: enriched, totalRecent: totalCount, uniqueCount: unique.length, totalToday, uniqueToday });
  }
}
