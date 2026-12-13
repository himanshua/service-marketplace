import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";
export const revalidate = 0;

const GOOGLE_GEOCODING_API_KEY =
  process.env.GOOGLE_GEOCODING_API_KEY || process.env.GOOGLE_MAPS_API_KEY || "";

function asText(value) {
  return typeof value === "string" ? value.trim() : "";
}

function toNum(value) {
  const num = Number(value);
  return Number.isFinite(num) ? num : null;
}

function component(components, type) {
  if (!Array.isArray(components)) return null;
  return components.find((entry) => Array.isArray(entry?.types) && entry.types.includes(type)) || null;
}

function normalizeFromGoogleResult(result) {
  const components = Array.isArray(result?.address_components) ? result.address_components : [];

  const city =
    component(components, "locality")?.long_name ||
    component(components, "postal_town")?.long_name ||
    component(components, "administrative_area_level_2")?.long_name ||
    "";
  const region = component(components, "administrative_area_level_1")?.long_name || "";
  const country = component(components, "country")?.long_name || "";

  const parts = [city, region, country].map((part) => asText(part)).filter(Boolean);
  const label = parts.length ? parts.join(", ") : asText(result?.formatted_address);

  return {
    label,
    source: "google",
  };
}

async function fetchGoogleByQuery(q) {
  if (!GOOGLE_GEOCODING_API_KEY) return [];
  const url = new URL("https://maps.googleapis.com/maps/api/geocode/json");
  url.searchParams.set("address", q);
  url.searchParams.set("key", GOOGLE_GEOCODING_API_KEY);

  const res = await fetch(url.toString(), {
    next: { revalidate: 0 },
    cache: "no-store",
  });
  if (!res.ok) return [];

  const data = await res.json().catch(() => ({}));
  if (data?.status !== "OK" || !Array.isArray(data?.results)) return [];

  return data.results
    .slice(0, 6)
    .map(normalizeFromGoogleResult)
    .filter((item) => asText(item?.label));
}

async function fetchGoogleByLatLng(lat, lng) {
  if (!GOOGLE_GEOCODING_API_KEY) return [];
  const url = new URL("https://maps.googleapis.com/maps/api/geocode/json");
  url.searchParams.set("latlng", `${lat},${lng}`);
  url.searchParams.set("key", GOOGLE_GEOCODING_API_KEY);

  const res = await fetch(url.toString(), {
    next: { revalidate: 0 },
    cache: "no-store",
  });
  if (!res.ok) return [];

  const data = await res.json().catch(() => ({}));
  if (data?.status !== "OK" || !Array.isArray(data?.results)) return [];

  return data.results
    .slice(0, 4)
    .map(normalizeFromGoogleResult)
    .filter((item) => asText(item?.label));
}

async function fetchNominatimByQuery(q) {
  const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=8&featuretype=city&addressdetails=1&accept-language=en&q=${encodeURIComponent(q)}`;
  const res = await fetchWithTimeout(url, {
    headers: {
      "Accept-Language": "en",
      "User-Agent": "AheadTerra/1.0 (contact: himanshu@aheadterra.com)",
    },
  }, 8000);
  if (!res.ok) return [];

  const data = await res.json().catch(() => []);
  if (!Array.isArray(data)) return [];

  return data
    .map((item) => {
      const address = item?.address || {};
      const city = asText(address.city || address.town || address.village || address.municipality || item?.name);
      const country = asText(address.country);
      const label = [city, country].filter(Boolean).join(", ");
      return { label: label || asText(item?.display_name), source: "nominatim" };
    })
    .filter((item) => asText(item?.label))
    .slice(0, 6);
}

async function fetchPhotonByQuery(q) {
  const url = `https://photon.komoot.io/api/?q=${encodeURIComponent(q)}&limit=8&lang=en`;
  const res = await fetchWithTimeout(url, {
    headers: { "Accept-Language": "en" },
  }, 8000);
  if (!res.ok) return [];

  const data = await res.json().catch(() => ({}));
  if (!Array.isArray(data?.features)) return [];

  return data.features
    .map((feature) => {
      const properties = feature?.properties || {};
      if (properties.type && !["city", "town", "village", "municipality", "locality", "state"].includes(properties.type)) return null;
      const city = asText(properties.city || properties.name);
      const country = asText(properties.country);
      const label = [city, country].filter(Boolean).join(", ");
      return label ? { label, source: "photon" } : null;
    })
    .filter(Boolean)
    .slice(0, 6);
}

function uniqueByLabel(items) {
  const map = new Map();
  for (const item of items || []) {
    const label = asText(item?.label);
    if (!label) continue;
    const key = label.toLowerCase();
    if (!map.has(key)) map.set(key, { label, source: item?.source || "unknown" });
  }
  return Array.from(map.values());
}

const suggestionCache = new Map();
const SUGGESTION_CACHE_LIMIT = 200;

async function fetchWithTimeout(url, options = {}, timeoutMs = 8000) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal, cache: "no-store" });
  } finally {
    clearTimeout(timeout);
  }
}

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const q = asText(searchParams.get("q"));
    const lat = toNum(searchParams.get("lat"));
    const lng = toNum(searchParams.get("lng"));

    if (!q && (!Number.isFinite(lat) || !Number.isFinite(lng))) {
      return NextResponse.json({ suggestions: [] });
    }

    if (Number.isFinite(lat) && Number.isFinite(lng)) {
      const googleItems = await fetchGoogleByLatLng(lat, lng).catch(() => []);
      const fallbackItems = googleItems.length ? [] : await fetchNominatimByLatLng(lat, lng).catch(() => []);
      return NextResponse.json({ suggestions: uniqueByLabel([...googleItems, ...fallbackItems]) });
    }

    if (q.length < 2) {
      return NextResponse.json({ suggestions: [] });
    }

    const cacheKey = q.trim().toLowerCase();
    const cached = suggestionCache.get(cacheKey);

    const googleItems = await fetchGoogleByQuery(q).catch(() => []);
    const nominatimItems = await fetchNominatimByQuery(q).catch(() => []);
    const photonItems = await fetchPhotonByQuery(q).catch(() => []);

    const allItems = uniqueByLabel([...googleItems, ...nominatimItems, ...photonItems]);
    if (allItems.length) {
      suggestionCache.set(cacheKey, allItems);
      if (suggestionCache.size > SUGGESTION_CACHE_LIMIT) suggestionCache.delete(suggestionCache.keys().next().value);
    } else if (cached) {
      return NextResponse.json({ suggestions: cached });
    }
    return NextResponse.json({ suggestions: allItems });
  } catch {
    return NextResponse.json({ suggestions: [] }, { status: 200 });
  }
}
