import mongoose from "mongoose";

const feedbackVerificationSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    message: {
      type: String,
      required: true,
      trim: true,
      maxlength: 2000,
    },
    codeHash: {
      type: String,
      required: true,
    },
    expiresAt: {
      type: Date,
      required: true,
      index: true,
    },
    attempts: {
      type: Number,
      default: 0,
    },
    ipHash: {
      type: String,
      required: true,
    },
    userAgent: {
      type: String,
      trim: true,
      maxlength: 512,
    },
  },
  { timestamps: { createdAt: true, updatedAt: true } }
);

feedbackVerificationSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export default mongoose.models.FeedbackVerification ||
  mongoose.model("FeedbackVerification", feedbackVerificationSchema);
