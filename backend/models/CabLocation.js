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

    placeDisplayName: {
      type: String,
      trim: true,
      maxlength: 1200,
    },
    placeLocality: {
      type: String,
      trim: true,
      maxlength: 200,
    },
    placeCity: {
      type: String,
      trim: true,
      maxlength: 200,
    },
    placePostcode: {
      type: String,
      trim: true,
      maxlength: 30,
    },
    placeState: {
      type: String,
      trim: true,
      maxlength: 200,
    },
    placeCountry: {
      type: String,
      trim: true,
      maxlength: 200,
    },

    placeLat: {
      type: Number,
      min: -90,
      max: 90,
    },
    placeLng: {
      type: Number,
      min: -180,
      max: 180,
    },
    placeUpdatedAt: {
      type: Date,
    },
  },
  { timestamps: { createdAt: true, updatedAt: true } }
);

cabLocationSchema.index({ updatedAt: -1 });

export default mongoose.models.CabLocation || mongoose.model("CabLocation", cabLocationSchema);
