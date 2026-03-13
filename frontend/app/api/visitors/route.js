import { NextResponse } from "next/server";
import { getVisitorsCollection } from "@/lib/mongo";

export const dynamic = "force-dynamic";

const GOOGLE_GEOCODING_API_KEY =
  process.env.GOOGLE_GEOCODING_API_KEY || process.env.GOOGLE_MAPS_API_KEY || null;

function asTrimmedString(value) {
  if (value == null) return "";
  try {
    return String(value).trim();
  } catch {
    return "";
  }
}

function normalizeCityRegionCountry(value) {
  const s = asTrimmedString(value).toLowerCase();
  if (!s) return "";
  return s.replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim();
}

function normalizePostal(value) {
  let s = asTrimmedString(value).toLowerCase();
  if (!s) return "";
  if (s.includes(",")) s = s.split(",")[0];
  return s.replace(/[^a-z0-9]/g, "");
}

function toFiniteNumber(value) {
  if (value == null) return NaN;
  const n = Number(value);
  return Number.isFinite(n) ? n : NaN;
}

async function fetchJsonWithTimeout(url, timeoutMs, init) {
  const controller = new AbortController();
  const t = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { ...init, cache: "no-store", signal: controller.signal });
    if (!res || !res.ok) return null;
    return await res.json();
  } catch {
    return null;
  } finally {
    clearTimeout(t);
  }
}

async function tryEnrichFromIP(ip) {
  const ipStr = asTrimmedString(ip);
  if (!ipStr) return {};

  const data = await fetchJsonWithTimeout(
    `https://ipapi.co/${encodeURIComponent(ipStr)}/json/`,
    2500,
    { headers: { "User-Agent": "ServiceMarketplace/1.0" } }
  );
  if (!data) return {};

  return {
    city: data.city || null,
    region: data.region || data.region_code || null,
    country: data.country_name || data.country || null,
    countryCode: data.country || data.country_code || null,
    postal: data.postal || data.postal_code || null,
    latitude: data.latitude != null || data.lat != null ? Number(data.latitude ?? data.lat) : null,
    longitude: data.longitude != null || data.lon != null ? Number(data.longitude ?? data.lon) : null,
  };
}

async function tryEnrichFromGoogleGeocoding(lat, lon) {
  if (!GOOGLE_GEOCODING_API_KEY) return {};
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return {};

  const url = new URL("https://maps.googleapis.com/maps/api/geocode/json");
  url.searchParams.set("latlng", `${lat},${lon}`);
  url.searchParams.set("key", GOOGLE_GEOCODING_API_KEY);

  const data = await fetchJsonWithTimeout(url.toString(), 2500);
  if (!data || data.status !== "OK" || !Array.isArray(data.results)) return {};

  const getComponent = (components, type) => {
    if (!Array.isArray(components)) return null;
    for (const c of components) {
      if (c && Array.isArray(c.types) && c.types.includes(type)) return c;
    }
    return null;
  };

  const best = data.results.find((r) => getComponent(r.address_components, "country")) || data.results[0];
  if (!best) return {};

  const comps = best.address_components || [];
  // Fine-grained locality (neighborhood / sublocality). This is what you want
  // for outputs like "Indirapuram".
  const subLocality =
    getComponent(comps, "sublocality_level_1") ||
    getComponent(comps, "sublocality") ||
    getComponent(comps, "neighborhood") ||
    getComponent(comps, "premise");

  // City-level locality (Ghaziabad / etc)
  const cityLocality =
    getComponent(comps, "locality") ||
    getComponent(comps, "postal_town") ||
    getComponent(comps, "administrative_area_level_2");
  const region = getComponent(comps, "administrative_area_level_1");
  const country = getComponent(comps, "country");
  const postal = getComponent(comps, "postal_code");

  return {
    locality: subLocality?.long_name || null,
    city: cityLocality?.long_name || null,
    region: region?.long_name || null,
    country: country?.long_name || null,
    countryCode: country?.short_name || null,
    postal: postal?.long_name || null,
  };
}

function extractDeviceLabel(v) {
  try {
    if (v?.uaData?.model) return asTrimmedString(v.uaData.model);
    if (Array.isArray(v?.uaData?.brands) && v.uaData.brands.length) {
      const b = v.uaData.brands[0];
      const brand = b?.brand || b;
      const s = asTrimmedString(brand);
      if (s) return s;
    }
    if (v?.deviceBrand && v?.deviceModel) return `${asTrimmedString(v.deviceBrand)} ${asTrimmedString(v.deviceModel)}`.trim();
    if (v?.deviceModel) return asTrimmedString(v.deviceModel);
    if (v?.deviceBrand) return asTrimmedString(v.deviceBrand);
    if (v?.deviceLabel) return asTrimmedString(v.deviceLabel);
    if (v?.platform) return asTrimmedString(v.platform);
    return "";
  } catch {
    return "";
  }
}

export async function POST(request) {
  try {
    const body = await request.json().catch(() => ({}));
    const col = await getVisitorsCollection();

    const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
    const ipHeader = forwarded || request.headers.get("x-real-ip") || null;
    const uaHeader = request.headers.get("user-agent") || null;

    const payload = {
      ip: body.ip || ipHeader || null,
      locality: body.locality || null,
      city: body.city || null,
      region: body.region || null,
      country: body.country || null,
      countryCode: body.countryCode || null,
      postal: body.postal || null,
      latitude: body.latitude ?? null,
      longitude: body.longitude ?? null,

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

    // Best-effort IP enrichment
    if (payload.ip && (!payload.city || !payload.country || payload.latitude == null || payload.longitude == null)) {
      const geo = await tryEnrichFromIP(payload.ip).catch(() => ({}));
      if (!payload.city && geo.city) payload.city = geo.city;
      if (!payload.region && geo.region) payload.region = geo.region;
      if (!payload.country && geo.country) payload.country = geo.country;
      if (!payload.countryCode && geo.countryCode) payload.countryCode = geo.countryCode;
      if (!payload.postal && geo.postal) payload.postal = geo.postal;
      if (payload.latitude == null && geo.latitude != null) payload.latitude = geo.latitude;
      if (payload.longitude == null && geo.longitude != null) payload.longitude = geo.longitude;
    }

    // Optional Google reverse geocoding (only fills missing fields)
    const lat = toFiniteNumber(payload.latitude);
    const lon = toFiniteNumber(payload.longitude);
    if (
      GOOGLE_GEOCODING_API_KEY &&
      Number.isFinite(lat) &&
      Number.isFinite(lon) &&
      (!payload.locality || !payload.city || !payload.region || !payload.country || !payload.countryCode || !payload.postal)
    ) {
      const geo = await tryEnrichFromGoogleGeocoding(lat, lon).catch(() => ({}));
      if (!payload.locality && geo.locality) payload.locality = geo.locality;
      if (!payload.city && geo.city) payload.city = geo.city;
      if (!payload.region && geo.region) payload.region = geo.region;
      if (!payload.country && geo.country) payload.country = geo.country;
      if (!payload.countryCode && geo.countryCode) payload.countryCode = geo.countryCode;
      if (!payload.postal && geo.postal) payload.postal = geo.postal;
    }

    await col.insertOne(payload);
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("visitors POST error:", err && err.stack ? err.stack : err);
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}

export async function GET(request) {
  try {
    const col = await getVisitorsCollection();

    const url = new URL(request.url);
    const rawRequested = url.searchParams.get("raw") === "1" || url.searchParams.get("raw") === "true";
    const requestedLimit = Math.min(
      Math.max(parseInt(url.searchParams.get("limit") || "500", 10) || 500, 1),
      5000
    );
    const allowRaw = process.env.NODE_ENV !== "production" || process.env.NEXT_PUBLIC_SHOW_RAW === "1";

    const recent = await col.find({}).sort({ createdAt: -1 }).limit(500).toArray();

    let rawRecent = null;
    if (rawRequested && allowRaw) {
      rawRecent = await col.find({}).sort({ createdAt: -1 }).limit(requestedLimit).toArray();
    }

    const totalRecent = await col.countDocuments({}).catch(() => 0);

    const now = new Date();
    const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
    const endOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
    const totalToday = await col
      .countDocuments({ createdAt: { $gte: startOfDay, $lte: endOfDay } })
      .catch(() => 0);

    const startLast24h = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    const totalLast24h = await col
      .countDocuments({ createdAt: { $gte: startLast24h, $lte: now } })
      .catch(() => 0);

    const uniqueDevicesLast24h = await col
      .distinct("deviceId", { createdAt: { $gte: startLast24h, $lte: now }, deviceId: { $ne: null } })
      .then((ids) => (Array.isArray(ids) ? ids.filter(Boolean).length : 0))
      .catch(() => 0);

    // Location counts (based on the recent window)
    const locationMap = new Map();
    for (const v of recent) {
      const postalNorm = normalizePostal(v?.postal);
      const cityNorm = normalizeCityRegionCountry(v?.city);
      const regionNorm = normalizeCityRegionCountry(v?.region);
      const countryNorm = normalizeCityRegionCountry(v?.country);
      if (!postalNorm && !cityNorm && !regionNorm && !countryNorm) continue;

      const key = `${postalNorm}::${cityNorm}::${regionNorm}::${countryNorm}`;
      const existing = locationMap.get(key) || {
        key,
        postal: v?.postal || null,
        city: v?.city || null,
        region: v?.region || null,
        country: v?.country || null,
        count: 0,
        brands: new Map(),
      };
      existing.count += 1;
      const label = extractDeviceLabel(v);
      if (label) existing.brands.set(label, (existing.brands.get(label) || 0) + 1);
      locationMap.set(key, existing);
    }

    let countsByLocation = Array.from(locationMap.values())
      .map((c) => {
        const brandsArr = Array.from(c.brands.entries())
          .map(([label, count]) => ({ label, count }))
          .sort((a, b) => b.count - a.count)
          .slice(0, 10);
        return { ...c, brands: brandsArr };
      })
      .sort((a, b) => b.count - a.count)
      .slice(0, 200);

    const countsByDevice = [];

    // Unique visitor entries for widget (dedupe by location key)
    const seen = new Set();
    const unique = [];
    for (const v of recent) {
      const postalNorm = normalizePostal(v?.postal);
      const cityNorm = normalizeCityRegionCountry(v?.city);
      const regionNorm = normalizeCityRegionCountry(v?.region);
      const countryNorm = normalizeCityRegionCountry(v?.country);
      if (!postalNorm && !cityNorm && !regionNorm && !countryNorm) continue;

      const key = `${postalNorm}::${cityNorm}::${regionNorm}::${countryNorm}`;
      if (seen.has(key)) continue;
      seen.add(key);
      const count = locationMap.get(key)?.count || 1;
      unique.push({ ...v, locationCount: count });
      if (unique.length >= 10) break;
    }

    // Unique today (dedupe by location key within today's window, from recent)
    let uniqueToday = 0;
    try {
      const seenToday = new Set();
      for (const v of recent) {
        const created = v?.createdAt ? new Date(v.createdAt) : null;
        if (!created) continue;
        if (created < startOfDay || created > endOfDay) continue;
        const postalNorm = normalizePostal(v?.postal);
        const cityNorm = normalizeCityRegionCountry(v?.city);
        const regionNorm = normalizeCityRegionCountry(v?.region);
        const countryNorm = normalizeCityRegionCountry(v?.country);
        const key = `${postalNorm}::${cityNorm}::${regionNorm}::${countryNorm}`;
        if (key === "::::") continue;
        if (seenToday.has(key)) continue;
        seenToday.add(key);
        uniqueToday += 1;
      }
    } catch {
      uniqueToday = 0;
    }

    const response = {
      visitors: rawRecent || unique,
      totalRecent,
      raw: Boolean(rawRecent),
      uniqueCount: unique.length,
      totalToday,
      uniqueToday,
      totalLast24h,
      uniqueDevicesLast24h,
      countsByLocation,
      countsByDevice,
    };

    return NextResponse.json(response);
  } catch (err) {
    console.error("visitors GET error:", err && err.stack ? err.stack : err);
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
