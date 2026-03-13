import express from "express";
import CabLocation from "../models/CabLocation.js";
import fetch from "node-fetch";

const router = express.Router();

const DEFAULT_KEY = "aheadterra-cab";

function pickFirstNonEmpty(...values) {
  for (const v of values) {
    const s = String(v || "").trim();
    if (s) return s;
  }
  return "";
}

function isPlusCodeAddress(addr) {
  const s = String(addr || "").trim();
  if (!s) return false;
  // e.g. "QWX3+548, Sector B, ..." (plus codes)
  return /^[A-Z0-9]{3,8}\+[A-Z0-9]{2,8}\b/i.test(s);
}

function stripPlusCodePrefix(addr) {
  const s = String(addr || "").trim();
  if (!s) return "";
  if (!isPlusCodeAddress(s)) return s;
  const idx = s.indexOf(",");
  if (idx === -1) return s;
  return s.slice(idx + 1).trim();
}

function haversineMeters(lat1, lon1, lat2, lon2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371000;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

async function reverseGeocodeNominatim(lat, lng) {
  const latitude = Number(lat);
  const longitude = Number(lng);
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return null;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 3500);
  try {
    const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&addressdetails=1&zoom=18&accept-language=en&lat=${encodeURIComponent(
      latitude
    )}&lon=${encodeURIComponent(longitude)}`;

    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        "Accept-Language": "en",
        // Nominatim usage policy prefers identifying UA/contact. This is server-side only.
        "User-Agent": "AheadTerraCabTracking/1.0 (contact: himanshu@aheadterra.com)",
      },
    });
    if (!res.ok) return null;
    const data = await res.json();
    const address = data?.address || {};
    const city = String(address.city || address.town || address.village || "").trim();
    const road = String(address.road || "").trim();
    const neighbourhood = String(address.neighbourhood || "").trim();
    const suburb = String(address.suburb || "").trim();
    const cityDistrict = String(address.city_district || "").trim();
    const residential = String(address.residential || "").trim();
    const quarter = String(address.quarter || "").trim();
    const hamlet = String(address.hamlet || "").trim();
    const stateDistrict = String(address.state_district || address.county || "").trim();
    const landmark = String(address.amenity || address.shop || address.leisure || address.tourism || "").trim();

    // Prefer area-style labels a customer understands.
    // Avoid using the district/county when it is the same as city (prevents "Lucknow, Lucknow").
    const candidates = [
      suburb,
      neighbourhood,
      cityDistrict,
      residential,
      quarter,
      hamlet,
      landmark,
      road,
      stateDistrict,
    ].filter((x) => String(x || "").trim());

    const displayName = String(data?.display_name || "").trim();
    let locality = "";

    for (const c of candidates) {
      const s = String(c || "").trim();
      if (!s) continue;
      if (city && s.toLowerCase() === city.toLowerCase()) continue;
      locality = s;
      break;
    }

    // If Nominatim didn't give an explicit locality but display_name has one,
    // use the first segment when it is not the city itself.
    if (!locality && displayName) {
      const first = String(displayName.split(",")[0] || "").trim();
      if (first && (!city || first.toLowerCase() !== city.toLowerCase())) {
        locality = first;
      }
    }

    const postcode = String(address.postcode || "").trim();
    const state = String(address.state || "").trim();
    const country = String(address.country || "").trim();

    return { displayName, locality, city, postcode, state, country };
  } catch (err) {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

async function reverseGeocodeGoogle(lat, lng) {
  const apiKey = String(
    process.env.GOOGLE_MAPS_API_KEY ||
      process.env.GOOGLE_API_KEY ||
      process.env.GOOGLE_GEOCODING_API_KEY ||
      ""
  ).trim();
  if (!apiKey) return null;

  const latitude = Number(lat);
  const longitude = Number(lng);
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return null;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 3500);
  try {
    const url = `https://maps.googleapis.com/maps/api/geocode/json?latlng=${encodeURIComponent(
      `${latitude},${longitude}`
    )}&key=${encodeURIComponent(apiKey)}&language=en`;

    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) return null;
    const data = await res.json();
    if (data?.status !== "OK" || !Array.isArray(data?.results) || !data.results.length) {
      const status = String(data?.status || "");
      const message = String(data?.error_message || "");
      if (status) {
        console.warn("[cab-location] Google geocode failed", { status, message });
      }
      return null;
    }

    const extract = (result) => {
      const comps = Array.isArray(result?.address_components) ? result.address_components : [];
      const get = (type) => {
        const comp = comps.find((c) => Array.isArray(c?.types) && c.types.includes(type));
        return String(comp?.long_name || "").trim();
      };

      const route = get("route");
      const isUnnamedRoute = route ? /\bunnamed\b/i.test(route) : false;

      // Common Google patterns (Lucknow):
      // - sublocality_level_1: broader area (e.g., "LDA Colony")
      // - sublocality_level_2: smaller area (e.g., "Bargawan")
      // - sublocality_level_3: micro (sometimes "Sector B" / "Block A")
      const micro = pickFirstNonEmpty(get("sublocality_level_3"), get("premise"), get("point_of_interest"), get("establishment"));
      const area2 = pickFirstNonEmpty(get("sublocality_level_2"), get("sublocality"));
      const parent = pickFirstNonEmpty(get("sublocality_level_1"), get("neighborhood"), get("colloquial_area"));

      let locality = pickFirstNonEmpty(area2, parent, micro);

      const city = pickFirstNonEmpty(get("locality"), get("administrative_area_level_3"), get("administrative_area_level_2"));
      const state = get("administrative_area_level_1");
      const postcode = get("postal_code");
      const country = get("country");
      const rawDisplayName = String(result?.formatted_address || "").trim();
      const plusCode = isPlusCodeAddress(rawDisplayName);
      const displayName = stripPlusCodePrefix(rawDisplayName);

      // Build a richer, human-friendly locality string:
      // - If micro is generic (Sector/Block/Phase), show it in parentheses under the smaller area.
      // - If parent exists, prefix it.
      const isGenericMicro = micro ? /^(sector|block|phase|ward|pocket)\b/i.test(micro) : false;
      const norm = (s) => String(s || "").trim();
      const eq = (a, b) => norm(a).toLowerCase() === norm(b).toLowerCase();

      const parts = [];
      if (parent && !eq(parent, area2)) parts.push(parent);

      if (area2) {
        if (micro && isGenericMicro && !eq(micro, area2)) {
          parts.push(`${area2} (${micro})`);
        } else if (micro && !isGenericMicro && !eq(micro, area2)) {
          // If micro looks like a named place rather than "Sector", include it as a separate detail.
          parts.push(area2);
          parts.push(micro);
        } else {
          parts.push(area2);
        }
      } else if (micro) {
        parts.push(micro);
      }

      // Append "near <route>" when route adds helpful context.
      if (route && !isUnnamedRoute) {
        const alreadyMentionsRoute = parts.some((p) => String(p).toLowerCase().includes(route.toLowerCase()));
        if (!alreadyMentionsRoute && !eq(route, city) && !eq(route, state)) {
          parts.push(`near ${route}`);
        }
      }

      locality = parts.join(", ");

      // If we still didn't capture a broader parent area, try extracting it from formatted_address.
      // Example formatted_address: "Sector B, Bargawan, LDA Colony, Lucknow, Uttar Pradesh 226012, India"
      if (displayName && area2 && !parent) {
        const segs = displayName
          .split(",")
          .map((s) => String(s || "").trim())
          .filter(Boolean);

        const lower = (s) => String(s || "").trim().toLowerCase();
        const cityIdx = city ? segs.findIndex((s) => lower(s) === lower(city)) : -1;
        const head = cityIdx > 0 ? segs.slice(0, cityIdx) : segs;

        // Remove obvious non-locality tokens.
        const cleaned = head.filter((s) => {
          const ls = lower(s);
          if (country && ls === lower(country)) return false;
          if (state && ls === lower(state)) return false;
          if (city && ls === lower(city)) return false;
          if (postcode && ls.includes(String(postcode).toLowerCase())) return false;
          return true;
        });

        // Find a parent candidate (anything beyond micro/area2).
        const microKey = micro ? lower(micro) : "";
        const area2Key = area2 ? lower(area2) : "";
        const candidates = cleaned.filter((s) => {
          const ls = lower(s);
          if (microKey && ls === microKey) return false;
          if (area2Key && ls === area2Key) return false;
          return true;
        });

        const parentCandidate = candidates.length ? candidates[candidates.length - 1] : "";
        if (parentCandidate) {
          // Rebuild with parentCandidate first.
          const rebuilt = [];
          rebuilt.push(parentCandidate);
          if (micro && isGenericMicro) rebuilt.push(`${area2} (${micro})`);
          else if (area2) rebuilt.push(area2);
          if (route && !isUnnamedRoute) rebuilt.push(`near ${route}`);
          locality = rebuilt.join(", ");
        }
      }

      if (locality && city && locality.toLowerCase() === city.toLowerCase()) {
        locality = "";
      }

      return { displayName, locality, city, postcode, state, country, _plusCode: plusCode };
    };

    // Pick the richest result (more components -> better locality).
    const results = data.results;
    let chosen = extract(results[0]);
    let bestScore = 0;
    const score = (e) => {
      let s = 0;
      if (String(e?.locality || "").trim()) s += 4;
      if (String(e?.postcode || "").trim()) s += 1;
      if (String(e?.city || "").trim()) s += 1;
      if (String(e?.displayName || "").trim()) s += 1;
      // Bonus for extra context like "near" in locality string.
      if (String(e?.locality || "").toLowerCase().includes("near ")) s += 1;
      // Prefer results that aren't plus-code based.
      if (e?._plusCode) s -= 2;
      return s;
    };

    for (const r of results) {
      const e = extract(r);
      const s = score(e);
      if (s > bestScore) {
        bestScore = s;
        chosen = e;
      }
    }

    return chosen;
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

async function reverseGeocode(lat, lng) {
  // Prefer Google when configured (more accurate locality in many cases).
  const google = await reverseGeocodeGoogle(lat, lng);
  if (google) {
    // If Google doesn't provide a useful locality, try merging Nominatim's area label.
    if (!String(google.locality || "").trim()) {
      const osm = await reverseGeocodeNominatim(lat, lng);
      if (osm) {
        return {
          displayName: google.displayName || osm.displayName,
          locality: osm.locality || google.locality,
          city: google.city || osm.city,
          postcode: google.postcode || osm.postcode,
          state: google.state || osm.state,
          country: google.country || osm.country,
        };
      }
    }
    return google;
  }
  return reverseGeocodeNominatim(lat, lng);
}

function shouldRefreshPlace(doc, lat, lng) {
  // With a single driver updating ~once/minute, it's safe to refresh place every update.
  // Still avoid hammering if updates arrive faster than expected.
  const now = Date.now();
  const lastAt = doc?.placeUpdatedAt ? new Date(doc.placeUpdatedAt).getTime() : 0;
  const ageMs = Math.max(0, now - lastAt);

  if (!doc?.placeDisplayName) return true;
  if (!String(doc.placeLocality || "").trim()) return true;

  // Default: refresh at least once per minute.
  if (ageMs >= 55 * 1000) return true;

  // Or if the cab moved a decent distance.
  if (Number.isFinite(doc.placeLat) && Number.isFinite(doc.placeLng)) {
    const moved = haversineMeters(Number(doc.placeLat), Number(doc.placeLng), Number(lat), Number(lng));
    if (moved > 80) return true;
  }

  return false;
}

function requireDriverPin(req, res, next) {
  const expected = String(process.env.CAB_LOCATION_PIN || "").trim();
  if (!expected) {
    return res.status(500).json({ message: "CAB_LOCATION_PIN not set on server" });
  }
  const provided = String(req.get("x-cab-pin") || req.body?.pin || "").trim();
  if (!provided || provided !== expected) {
    return res.status(403).json({ message: "Forbidden" });
  }
  next();
}

function requireViewTokenIfConfigured(req, res, next) {
  const expected = String(process.env.CAB_LOCATION_VIEW_TOKEN || "").trim();
  if (!expected) return next();

  const provided = String(req.query?.token || req.get("x-cab-view-token") || "").trim();
  if (!provided || provided !== expected) {
    return res.status(403).json({ message: "Forbidden" });
  }
  next();
}

router.post("/update", requireDriverPin, async (req, res, next) => {
  try {
    const lat = Number(req.body?.lat);
    const lng = Number(req.body?.lng);
    const accuracy = req.body?.accuracy === undefined ? undefined : Number(req.body?.accuracy);
    const heading = req.body?.heading === undefined ? undefined : Number(req.body?.heading);
    const speed = req.body?.speed === undefined ? undefined : Number(req.body?.speed);
    const clientTimestamp = req.body?.clientTimestamp === undefined ? undefined : Number(req.body?.clientTimestamp);

    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      return res.status(400).json({ message: "lat/lng are required" });
    }
    if (lat < -90 || lat > 90 || lng < -180 || lng > 180) {
      return res.status(400).json({ message: "lat/lng out of range" });
    }

    const doc = await CabLocation.findOneAndUpdate(
      { key: DEFAULT_KEY },
      {
        $set: {
          lat,
          lng,
          accuracy: Number.isFinite(accuracy) ? accuracy : undefined,
          heading: Number.isFinite(heading) ? heading : undefined,
          speed: Number.isFinite(speed) ? speed : undefined,
          clientTimestamp: Number.isFinite(clientTimestamp) ? clientTimestamp : undefined,
          updatedAt: new Date(),
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true, timestamps: true }
    );

    // Best-effort reverse geocode (so users see locality/city/pincode on /19).
    if (shouldRefreshPlace(doc, lat, lng)) {
      const place = await reverseGeocode(lat, lng);
      if (place) {
        doc.placeDisplayName = place.displayName || doc.placeDisplayName;
        doc.placeLocality = place.locality || doc.placeLocality;
        doc.placeCity = place.city || doc.placeCity;
        doc.placePostcode = place.postcode || doc.placePostcode;
        doc.placeState = place.state || doc.placeState;
        doc.placeCountry = place.country || doc.placeCountry;
        doc.placeLat = lat;
        doc.placeLng = lng;
        doc.placeUpdatedAt = new Date();
        await doc.save();
      }
    }

    return res.json({ ok: true, location: doc });
  } catch (err) {
    next(err);
  }
});

router.get("/latest", requireViewTokenIfConfigured, async (req, res, next) => {
  try {
    res.set("Cache-Control", "no-store");
    const doc = await CabLocation.findOne({ key: DEFAULT_KEY }).lean();
    if (!doc) {
      return res.status(404).json({ message: "No cab location available yet" });
    }
    const updatedAt = doc.updatedAt ? new Date(doc.updatedAt).getTime() : Date.now();
    const ageMs = Math.max(0, Date.now() - updatedAt);

    return res.json({
      ok: true,
      location: {
        lat: doc.lat,
        lng: doc.lng,
        accuracy: doc.accuracy,
        heading: doc.heading,
        speed: doc.speed,
        updatedAt: doc.updatedAt,
        ageMs,

        placeDisplayName: doc.placeDisplayName,
        placeLocality: doc.placeLocality,
        placeCity: doc.placeCity,
        placePostcode: doc.placePostcode,
        placeState: doc.placeState,
        placeCountry: doc.placeCountry,
      },
    });
  } catch (err) {
    next(err);
  }
});

export default router;
