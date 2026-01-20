// filepath: c:\Users\Dell\Documents\ServiceMarketplace\frontend\app\api\visitors\route.js
import { NextResponse } from "next/server";
import { getVisitorsCollection } from "@/lib/mongo";
import UAParser from 'ua-parser-js';

const geoUrl = (ip) => (ip ? `https://ipapi.co/${ip}/json/` : "https://ipapi.co/json/");

export async function POST(request) {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const ip = forwarded || request.ip || "";

  // try to parse JSON body for client-sent device info
  let body = {};
  try {
    body = await request.json();
  } catch (e) {
    body = {};
  }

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
    userAgent: (body.ua && typeof body.ua === 'string') ? body.ua : (request.headers.get("user-agent") || ""),
    uaData: body.uaData || null,
    deviceId: body.deviceId || null,
    platform: body.platform || null,
    screenSize: body.screenSize || null,
    deviceMemory: body.deviceMemory || null,
    hwConcurrency: body.hwConcurrency || null,
    touchPoints: body.touchPoints || null,
    referrer: request.headers.get("referer") || "",
    path: request.nextUrl.pathname,
    createdAt,
    createdAtIST: createdAt.toLocaleString("en-IN", { timeZone: "Asia/Kolkata" }),
  };

  // parse UA server-side for normalized labels
  try {
    const uaString = payload.userAgent || '';
    const parser = new UAParser(uaString);
    const parsed = parser.getResult();
    payload.parsed = {
      browser: parsed.browser || null,
      os: parsed.os || null,
      device: parsed.device || null,
      engine: parsed.engine || null,
      ua: uaString
    };
    // Create convenience label with refined rules:
    // 1) client hint model
    // 2) parsed device vendor + model
    // 3) parsed device model
    // 4) parsed OS name/version
    // 5) parsed browser
    let deviceLabel = null;
    if (body.uaData && body.uaData.model) deviceLabel = String(body.uaData.model);
    else if (parsed.device && (parsed.device.vendor || parsed.device.model)) {
      const vendor = parsed.device.vendor ? parsed.device.vendor : '';
      const model = parsed.device.model ? parsed.device.model : '';
      deviceLabel = `${vendor} ${model}`.trim();
    } else if (parsed.device && parsed.device.model) deviceLabel = String(parsed.device.model);
    else if (parsed.os && parsed.os.name) deviceLabel = parsed.os.version ? `${parsed.os.name} ${parsed.os.version}` : parsed.os.name;
    else if (parsed.browser && parsed.browser.name) deviceLabel = parsed.browser.name;

    // Normalize label: strip obvious build tokens and long uppercase codes
    if (deviceLabel) {
      // remove 'Build/...' suffixes
      deviceLabel = deviceLabel.replace(/\s*Build\/.+$/i, '');
      // collapse multiple spaces
      deviceLabel = deviceLabel.replace(/\s+/g, ' ').trim();
      // if label is an opaque uppercase token (like 23076RN4BI), fallback to OS name if available
      if (/^[A-Z0-9]{6,}$/.test(deviceLabel.replace(/\s+/g, ''))) {
        if (parsed.os && parsed.os.name) deviceLabel = parsed.os.name;
        else deviceLabel = 'Other';
      }
    }
    // Keep the refined deviceLabel and also derive a higher-level brand for grouping
    payload.deviceLabel = deviceLabel || null;
    try {
      let deviceBrand = null;
        const pickFromString = (s, parsedLocal, uaStr) => {
          if (!s) return null;
          const raw = s.toString();
          const low = raw.toLowerCase();
          // helper to match whole words or common prefixes
          const has = (re) => re.test(low);
          if (has(/\b(samsung|galaxy)\b/) || /sm-[a-z0-9]/i.test(low)) return 'Samsung';
          if (has(/\b(oneplus)\b/)) return 'OnePlus';
          if (has(/\b(pixel|google)\b/)) return 'Google';
          if (has(/\b(redmi|xiaomi|poco|mi)\b/)) return 'Xiaomi';
          if (has(/\b(huawei|honor)\b/)) return 'Huawei';
          if (has(/\b(moto|motorola)\b/)) return 'Motorola';
          if (has(/\b(lenovo)\b/)) return 'Lenovo';
          if (has(/\b(dell|inspiron|xps)\b/)) return 'Dell';
          if (has(/\b(hp|hewlett-packard)\b/)) return 'HP';
          if (has(/\b(asus)\b/)) return 'Asus';
          if (has(/\b(sony)\b/)) return 'Sony';
          if (has(/\b(oppo)\b/)) return 'Oppo';
          if (has(/\b(vivo)\b/)) return 'Vivo';
          if (has(/\b(realme)\b/)) return 'Realme';
          // Apple should only match when device evidence exists (iPhone/iPad/Mac), not from AppleWebKit tokens
          if (has(/\b(iphone|ipad|macintosh|mac os)\b/)) return 'Apple';
          if (has(/\b(apple)\b/)) {
            // allow 'Apple' only when parsed indicates Apple device or UA contains iPhone/iPad/Mac
            if (parsedLocal && parsedLocal.device && (parsedLocal.device.vendor === 'Apple' || /iphone|ipad|macintosh/i.test(uaStr || ''))) return 'Apple';
          }
          return null;
        };
        if (body.uaData && Array.isArray(body.uaData.brands) && body.uaData.brands.length) {
          for (const b of body.uaData.brands) {
            const brandStr = (b && (b.brand || b)) ? (b.brand || b).toString() : '';
            const cand = pickFromString(brandStr, parsed, payload.userAgent);
            if (cand) { deviceBrand = cand; break; }
          }
        }
        if (!deviceBrand && parsed && parsed.device && parsed.device.vendor) {
          deviceBrand = pickFromString(parsed.device.vendor, parsed, payload.userAgent) || parsed.device.vendor;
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
  // Fetch a larger recent window and reduce to unique entries by
  // city+country+postal/latlon+userAgent so the same city will appear
  // again only when from a different pin/location or device.
  const recent = await col.find({}).sort({ createdAt: -1 }).limit(500).toArray();
  const rawParam = request && request.nextUrl && request.nextUrl.searchParams.get && request.nextUrl.searchParams.get('raw');
  const rawRequested = rawParam === '1' || rawParam === 'true';
  const rawCount = Array.isArray(recent) ? recent.length : 0;
  // Compute the true total number of visitor records in the collection
  let totalCount = 0;
  try {
    totalCount = await col.countDocuments({});
  } catch (e) {
    totalCount = rawCount;
  }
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

  if (rawRequested) {
    return NextResponse.json({ visitors: recent, totalRecent: rawCount, uniqueCount: rawCount });
  }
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
  return NextResponse.json({ visitors: enriched, totalRecent: rawCount, uniqueCount: unique.length, totalToday, uniqueToday });
}
