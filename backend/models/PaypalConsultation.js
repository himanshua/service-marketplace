import mongoose from "mongoose";

const paypalConsultationSchema = new mongoose.Schema(
  {
    paymentDate: {
      type: Date,
      required: true,
    },
    paymentMethod: {
      type: String,
      required: true,
      trim: true,
      enum: ["paypal", "razorpay"],
      default: "paypal",
    },
    referenceId: {
      type: String,
      required: true,
      trim: true,
      maxlength: 64,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 200,
    },
    email: {
      type: String,
      required: true,
      trim: true,
      maxlength: 320,
    },
    birthDate: {
      type: Date,
      required: true,
    },
    birthTime: {
      type: String,
      required: true,
      trim: true,
      maxlength: 50,
    },
    birthPlace: {
      type: String,
      required: true,
      trim: true,
      maxlength: 300,
    },
    questions: {
      type: String,
      required: true,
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

paypalConsultationSchema.index({ createdAt: -1 });
paypalConsultationSchema.index({ email: 1, createdAt: -1 });
paypalConsultationSchema.index({ status: 1, createdAt: -1 });
paypalConsultationSchema.index({ referenceId: 1 }, { unique: true });

export default mongoose.models.PaypalConsultation || mongoose.model("PaypalConsultation", paypalConsultationSchema);
