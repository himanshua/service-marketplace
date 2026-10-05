import mongoose from "mongoose";

const cctvInstallationRequestSchema = new mongoose.Schema(
  {
    referenceId: { type: String, required: true, trim: true, maxlength: 100, unique: true },
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 200 },
    phone: { type: String, required: true, trim: true, maxlength: 50 },
    email: { type: String, trim: true, maxlength: 320 },
    country: { type: String, required: true, trim: true, maxlength: 120 },
    city: { type: String, required: true, trim: true, maxlength: 120 },
    postalCode: { type: String, required: true, trim: true, maxlength: 40 },
    address: { type: String, required: true, trim: true, maxlength: 1000 },
    cameraCount: { type: Number, min: 1, max: 32, default: 1 },
    packagePriceUsd: { type: Number, required: true, enum: [30] },
    requestedRetention: { type: String, default: "6 months" },
    notes: { type: String, trim: true, maxlength: 2000 },
    status: { type: String, trim: true, maxlength: 40, default: "details_received" },
    sourceUrl: { type: String, trim: true, maxlength: 2000 },
    meta: {
      ip: { type: String, trim: true, maxlength: 80 },
      userAgent: { type: String, trim: true, maxlength: 512 },
      referer: { type: String, trim: true, maxlength: 2000 },
    },
  },
  { timestamps: { createdAt: true, updatedAt: true } }
);

cctvInstallationRequestSchema.index({ createdAt: -1 });
cctvInstallationRequestSchema.index({ phone: 1, createdAt: -1 });
cctvInstallationRequestSchema.index({ status: 1, createdAt: -1 });

export default mongoose.models.CctvInstallationRequest || mongoose.model("CctvInstallationRequest", cctvInstallationRequestSchema);
