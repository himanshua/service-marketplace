import { NextResponse } from "next/server";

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
    headers: { "User-Agent": "service-marketplace-location-suggest" },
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
    headers: { "User-Agent": "service-marketplace-location-suggest" },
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
  const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=6&accept-language=en&q=${encodeURIComponent(q)}`;
  const res = await fetch(url, {
    next: { revalidate: 0 },
    cache: "no-store",
    headers: {
      "Accept-Language": "en",
      "User-Agent": "service-marketplace-location-suggest",
    },
  });
  if (!res.ok) return [];

  const data = await res.json().catch(() => []);
  if (!Array.isArray(data)) return [];

  return data
    .map((item) => ({ label: asText(item?.display_name), source: "nominatim" }))
    .filter((item) => asText(item?.label))
    .slice(0, 6);
}

async function fetchNominatimByLatLng(lat, lng) {
  const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&accept-language=en&lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lng)}`;
  const res = await fetch(url, {
    next: { revalidate: 0 },
    cache: "no-store",
    headers: {
      "Accept-Language": "en",
      "User-Agent": "service-marketplace-location-suggest",
    },
  });
  if (!res.ok) return [];

  const data = await res.json().catch(() => ({}));
  const label = asText(data?.display_name);
  return label ? [{ label, source: "nominatim" }] : [];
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

    const googleItems = await fetchGoogleByQuery(q).catch(() => []);
    const fallbackItems = googleItems.length ? [] : await fetchNominatimByQuery(q).catch(() => []);

    return NextResponse.json({ suggestions: uniqueByLabel([...googleItems, ...fallbackItems]) });
  } catch {
    return NextResponse.json({ suggestions: [] }, { status: 200 });
  }
}
