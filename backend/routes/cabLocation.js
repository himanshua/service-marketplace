import express from "express";
import CabLocation from "../models/CabLocation.js";

const router = express.Router();

const DEFAULT_KEY = "aheadterra-cab";

async function reverseGeocodeNominatim(lat, lng) {
  const latitude = Number(lat);
  const longitude = Number(lng);
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return null;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 3500);
  try {
    const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&addressdetails=1&accept-language=en&lat=${encodeURIComponent(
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
    const locality = String(
      address.suburb ||
        address.neighbourhood ||
        address.city_district ||
        address.residential ||
        address.quarter ||
        address.hamlet ||
        ""
    ).trim();
    const city = String(address.city || address.town || address.village || "").trim();
    const postcode = String(address.postcode || "").trim();
    const state = String(address.state || "").trim();
    const country = String(address.country || "").trim();
    const displayName = String(data?.display_name || "").trim();

    return { displayName, locality, city, postcode, state, country };
  } catch (err) {
    return null;
  } finally {
    clearTimeout(timeout);
  }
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
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    // Best-effort reverse geocode (so users see locality/city/pincode on /19).
    const place = await reverseGeocodeNominatim(lat, lng);
    if (place) {
      doc.placeDisplayName = place.displayName || doc.placeDisplayName;
      doc.placeLocality = place.locality || doc.placeLocality;
      doc.placeCity = place.city || doc.placeCity;
      doc.placePostcode = place.postcode || doc.placePostcode;
      doc.placeState = place.state || doc.placeState;
      doc.placeCountry = place.country || doc.placeCountry;
      await doc.save();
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
