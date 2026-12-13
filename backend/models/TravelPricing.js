import mongoose from "mongoose";

const ratesSchema = new mongoose.Schema(
  {
    Solo: { type: Number, required: true, min: 0 },
    Couple: { type: Number, required: true, min: 0 },
    "Family with Kids": { type: Number, required: true, min: 0 },
    "Senior Citizens": { type: Number, required: true, min: 0 },
    "Friends/Group": { type: Number, required: true, min: 0 },
    "International Guest": { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const TravelPricingSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true, default: "traveller-pricing" },
    regions: {
      Lucknow: { type: ratesSchema, required: true },
      "Other India": { type: ratesSchema, required: true },
      Nepal: { type: ratesSchema, required: true },
      Hill: { type: ratesSchema, required: true },
    },
    remoteAdjustmentInr: { type: Number, required: true, min: 0, default: 1500 },
  },
  { timestamps: true }
);

export default mongoose.model("TravelPricing", TravelPricingSchema);
