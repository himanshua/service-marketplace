import express from "express";
import CabLocation from "../models/CabLocation.js";

const router = express.Router();

const DEFAULT_KEY = "aheadterra-cab";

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

    return res.json({ ok: true, location: doc });
  } catch (err) {
    next(err);
  }
});

router.get("/latest", requireViewTokenIfConfigured, async (req, res, next) => {
  try {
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
      },
    });
  } catch (err) {
    next(err);
  }
});

export default router;
