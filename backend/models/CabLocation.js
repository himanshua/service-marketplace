import mongoose from "mongoose";

const cabLocationSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
      unique: true,
      index: true,
    },
    lat: {
      type: Number,
      required: true,
      min: -90,
      max: 90,
    },
    lng: {
      type: Number,
      required: true,
      min: -180,
      max: 180,
    },
    accuracy: {
      type: Number,
      min: 0,
    },
    heading: {
      type: Number,
      min: 0,
      max: 360,
    },
    speed: {
      type: Number,
      min: 0,
    },
    clientTimestamp: {
      type: Number,
    },
  },
  { timestamps: { createdAt: true, updatedAt: true } }
);

cabLocationSchema.index({ updatedAt: -1 });

export default mongoose.models.CabLocation || mongoose.model("CabLocation", cabLocationSchema);
