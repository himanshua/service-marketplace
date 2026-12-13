import express from "express";
import TravelPricing from "../models/TravelPricing.js";
import { requireAuth, requireRole } from "../middleware/auth.js";

const router = express.Router();
const GROUPS = ["Solo", "Couple", "Family with Kids", "Senior Citizens", "Friends/Group", "International Guest"];
const REGIONS = ["Lucknow", "Other India", "Nepal", "Hill"];

export const DEFAULT_TRAVEL_PRICING = {
  key: "traveller-pricing",
  regions: {
    Lucknow: { Solo: 4000, Couple: 4600, "Family with Kids": 5000, "Senior Citizens": 4600, "Friends/Group": 5400, "International Guest": 5000 },
    "Other India": { Solo: 5000, Couple: 5750, "Family with Kids": 6250, "Senior Citizens": 5750, "Friends/Group": 6750, "International Guest": 6250 },
    Nepal: { Solo: 6000, Couple: 6900, "Family with Kids": 7500, "Senior Citizens": 6900, "Friends/Group": 8100, "International Guest": 7500 },
    Hill: { Solo: 6000, Couple: 6900, "Family with Kids": 7500, "Senior Citizens": 6900, "Friends/Group": 8100, "International Guest": 7500 },
  },
  remoteAdjustmentInr: 1500,
};

async function getOrCreatePricing() {
  let pricing = await TravelPricing.findOne({ key: "traveller-pricing" });
  if (!pricing) pricing = await TravelPricing.create(DEFAULT_TRAVEL_PRICING);
  return pricing;
}

function validatePricing(body) {
  if (!body?.regions || typeof body.regions !== "object") return "regions is required";
  for (const region of REGIONS) {
    if (!body.regions[region] || typeof body.regions[region] !== "object") return `Missing ${region} rates`;
    for (const group of GROUPS) {
      const value = Number(body.regions[region][group]);
      if (!Number.isFinite(value) || value < 0) return `Invalid ${region} rate for ${group}`;
    }
  }
  if (body.remoteAdjustmentInr !== undefined) {
    const remote = Number(body.remoteAdjustmentInr);
    if (!Number.isFinite(remote) || remote < 0) return "Invalid remote adjustment";
  }
  return null;
}

router.get("/", async (_req, res, next) => {
  try {
    const pricing = await getOrCreatePricing();
    res.json({ pricing: { regions: pricing.regions, remoteAdjustmentInr: pricing.remoteAdjustmentInr } });
  } catch (error) {
    next(error);
  }
});

router.get("/admin", requireAuth, requireRole("useradmin"), async (_req, res, next) => {
  try {
    const pricing = await getOrCreatePricing();
    res.json({ pricing: { regions: pricing.regions, remoteAdjustmentInr: pricing.remoteAdjustmentInr } });
  } catch (error) {
    next(error);
  }
});

router.put("/admin", requireAuth, requireRole("useradmin"), async (req, res, next) => {
  try {
    const validationError = validatePricing(req.body);
    if (validationError) return res.status(400).json({ message: validationError });

    const regions = {};
    for (const region of REGIONS) {
      regions[region] = {};
      for (const group of GROUPS) regions[region][group] = Number(req.body.regions[region][group]);
    }

    const pricing = await TravelPricing.findOneAndUpdate(
      { key: "traveller-pricing" },
      {
        $set: {
          regions,
          remoteAdjustmentInr: req.body.remoteAdjustmentInr === undefined
            ? DEFAULT_TRAVEL_PRICING.remoteAdjustmentInr
            : Number(req.body.remoteAdjustmentInr),
        },
      },
      { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true }
    );

    res.json({ pricing: { regions: pricing.regions, remoteAdjustmentInr: pricing.remoteAdjustmentInr } });
  } catch (error) {
    next(error);
  }
});

export default router;
