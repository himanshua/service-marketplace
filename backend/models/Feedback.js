import mongoose from "mongoose";

const feedbackSchema = new mongoose.Schema(
  {
    message: {
      type: String,
      required: true,
      trim: true,
      maxlength: 2000,
    },
    contact: {
      type: String,
      trim: true,
      maxlength: 200,
    },
    ipHash: {
      type: String,
      required: true,
      index: true,
    },
    userAgent: {
      type: String,
      trim: true,
      maxlength: 512,
    },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

feedbackSchema.index({ createdAt: 1 });

export default mongoose.models.Feedback || mongoose.model("Feedback", feedbackSchema);
