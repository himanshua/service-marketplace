import mongoose from "mongoose";

const enquirySchema = new mongoose.Schema(
  {
    enquiryType: {
      type: String,
      trim: true,
      maxlength: 40,
      default: "car",
    },
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 200,
    },
    phone: {
      type: String,
      required: true,
      trim: true,
      maxlength: 50,
    },
    email: {
      type: String,
      trim: true,
      maxlength: 320,
    },
    pickup: {
      type: String,
      trim: true,
      maxlength: 300,
    },
    drop: {
      type: String,
      trim: true,
      maxlength: 300,
    },
    officeLocation: {
      type: String,
      trim: true,
      maxlength: 200,
    },
    website: {
      type: String,
      trim: true,
      maxlength: 500,
    },
    budget: {
      type: String,
      trim: true,
      maxlength: 100,
    },
    timeline: {
      type: String,
      trim: true,
      maxlength: 120,
    },
    date: {
      type: String,
      trim: true,
      maxlength: 50,
    },
    time: {
      type: String,
      trim: true,
      maxlength: 50,
    },
    tripType: {
      type: String,
      trim: true,
      maxlength: 100,
    },
    vehicle: {
      type: String,
      trim: true,
      maxlength: 120,
    },
    passengers: {
      type: String,
      trim: true,
      maxlength: 30,
    },
    message: {
      type: String,
      trim: true,
      maxlength: 3000,
    },
    sourceUrl: {
      type: String,
      trim: true,
      maxlength: 2000,
    },
    status: {
      type: String,
      trim: true,
      maxlength: 50,
      default: "new",
    },
    meta: {
      ip: { type: String, trim: true, maxlength: 80 },
      userAgent: { type: String, trim: true, maxlength: 512 },
      referer: { type: String, trim: true, maxlength: 2000 },
    },
  },
  { timestamps: { createdAt: true, updatedAt: true } }
);

enquirySchema.index({ createdAt: -1 });
enquirySchema.index({ enquiryType: 1, createdAt: -1 });
enquirySchema.index({ phone: 1, createdAt: -1 });
enquirySchema.index({ status: 1, createdAt: -1 });

export default mongoose.models.Enquiry || mongoose.model("Enquiry", enquirySchema);
